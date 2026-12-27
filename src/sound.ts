import {movingPoint,acousticPoint} from './acoustics.js'
import {listener} from './soundscape.js'

// All cues are recorded Sound assets embedded by build.mjs, including wind.
// [gain, crossfade into loop head (s), initial trim (s)]
const music={home:[.45,1.5,0],flight:[.54,1.3,0],palace:[.405,1.83,0],war:[.64,1.23,0],charge:[.98,.97,0]}
const ambience={canopy:4.8,brook:2.19,bamboo:10.1,night:4.2,waterfall:.61,rainbed:4.33}
const effects={
 // gain, leading silence to skip, playback rate
 draw:[.52,.175,1],sheath:[.46,.178,.94],resonance:[.255,.073,.86],
 wind:[1.18,0,1],dash:[.97,.03,1],strike:[.69,.065,.95],volley:[1.69,.67,1.18],
 clash:[.43,.163,.97],impact:[1.35,0,.97],ward:[1.06,.093,1],qi:[.58,.08,1],
 temple:[1.38,.04,.58],crane:[1,.05,1],thrush:[1,.78,1],wings:[1,.03,1],peal:[1.23,.03,.95],jade:[1.04,0,1]
}
let ac:AudioContext, master:GainNode,score:GainNode,wind:GainNode
let enabled=false,hidden=false,requested='',track=null,generation=0,level=-1,menu=false
const clips=new Map<string,Promise<AudioBuffer>>(),held=new Set<AudioBufferSourceNode>()
const last=new Map(),positions=new Map(),sample=listener()
// Reversing a transition should bring back the same playing source at
// its current playhead. Retire it only after the fade has finished.
const fading=new Map()
function retire(){
 for(const [id,old] of fading){
  if(ac.currentTime<old.until)continue
  const elapsed=old.offset+old.until-old.at
  const loop=old.node.loopStart,end=old.b.duration
  positions.set(id,elapsed<end?elapsed:loop+(elapsed-end)%(end-loop))
  old.node.stop()
  fading.delete(id)
  clips.delete(id)
 }
}

// Move the wrap into the recording. The last sample now leads into the
// sample at loopStart, including on a stalled frame or in a sleeping tab.
function smoothEnd(b:AudioBuffer,head:number,offset:number){
 const n=Math.floor(head*b.sampleRate),start=Math.floor(offset*b.sampleRate)
 if(n*2+start>=b.length)return
 for(let k=0;k<b.numberOfChannels;k++){
  const a=b.getChannelData(k)
  for(let i=0;i<n;i++){
   const u=i/n,w=u*u*(3-2*u),j=b.length-n+i
   a[j]=a[j]*(1-w)+a[start+i]*w
  }
 }
}
function read(id:string){
 if(!clips.has(id)){
  const take=async()=>{
   const text=document.getElementById('sound-'+id)?.textContent?.trim()
   if(!text)throw Error('missing '+id)
   const bytes=atob(text),raw=new Uint8Array(bytes.length)
   for(let i=0;i<raw.length;i++)raw[i]=bytes.charCodeAt(i)
   const b=await ac.decodeAudioData(raw.buffer)
   if(id in music)smoothEnd(b,music[id][1],music[id][2])
   if(id==='wind')smoothEnd(b,1.4,0)
   if(id in ambience)smoothEnd(b,1.35,0)
   return b
  }
  clips.set(id,take().catch(e=>{console.warn('声音文件无法读取',id,e);return null}))
 }
 return clips.get(id)
}
function glide(param:AudioParam,to:number,s:number){
 const now=ac.currentTime
 if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now)
 else{const v=param.value;param.cancelScheduledValues(now);param.setValueAtTime(v,now)}
 param.linearRampToValueAtTime(to,now+s)
}
async function switchMusic(id:string){
 if(requested===id)return
 if(requested&&track?.id!==requested&&!fading.has(requested))clips.delete(requested)
 requested=id
 const ticket=++generation
 if(track?.id===id)return
 const b=await read(id)
 if(ticket!==generation||!b||!enabled||hidden)return
 const [level,seam,offset]=music[id],at=ac.currentTime
 const fade=!track ? .36 : (id==='charge'||id==='war') ? .95 : 2.35
 if(track){
  glide(track.g.gain,0,fade)
  track.until=at+fade+.03
  fading.set(track.id,track)
 }
 if(fading.has(id)){
  track=fading.get(id)
  fading.delete(id)
  glide(track.g.gain,level,fade)
  return
 }
 const next=ac.createBufferSource(),g=ac.createGain()
 const start=positions.get(id)??offset
 next.buffer=b;next.loop=true;next.loopStart=offset+seam;next.loopEnd=b.duration
 next.connect(g);g.connect(score);g.gain.setValueAtTime(0,at)
 g.gain.linearRampToValueAtTime(level,at+fade)
 next.onended=()=>{next.disconnect();g.disconnect()}
 next.start(at,start);track={id,node:next,g,b,offset:start,at}
}
// The stage is relative to the player's ears, with the rendered camera's
// orientation. Keep long tails in world space, even while circling a fight.
let ears=null,right=null,worldTime=0,epoch=0
const passing=new Map(),beds=new Map()
function spatial(node,source,start){
 const g=ac.createGain(),f=ac.createBiquadFilter(),pan=ac.createStereoPanner()
 f.type='lowpass';f.Q.value=-.6
 node.connect(f);f.connect(pan);pan.connect(g);g.connect(master)
 const room=ears?.room
 function align(initial=false){
  const now=ac.currentTime
  const place=movingPoint(source,worldTime,now-start)
  const set=(param,value)=>initial?param.setValueAtTime(value,now):param.setTargetAtTime(value,now,.042)
  if(!ears||room!==ears.room){set(g.gain,0);return}
  const a=acousticPoint(ears,place,right,source.reach,source.near)
  set(g.gain,a.gain);set(f.frequency,Math.min(a.hz,ac.sampleRate*.48));set(pan.pan,a.pan)
 }
 align(true)
 return {align,release(){f.disconnect();pan.disconnect();g.disconnect()}}
}
function scenery(mix){
 const now=ac.currentTime
 for(const [id,volume] of Object.entries(ambience)){
  const amount=(mix.beds?.[id]||0)*(mix.reading?.37:1)*(mix.music==='charge'?.5:mix.music==='war'?.66:1)
  let layer=beds.get(id)
  if(!layer&&amount>.014){
   layer={amount,vol:volume,level:0,source:mix.source}
   beds.set(id,layer)
   read(id).then(b=>{
    if(!b||beds.get(id)!==layer)return
    const node=ac.createBufferSource(),g=ac.createGain()
    g.gain.value=0;node.buffer=b;node.loop=true;node.loopStart=1.35
    node.connect(g)
    if(id==='waterfall')layer.place=spatial(g,{...layer.source,reach:120,near:91},ac.currentTime)
    else g.connect(master)
    node.onended=()=>{node.disconnect();g.disconnect();layer.place?.release()}
    node.start();Object.assign(layer,{node,g})
   })
  }
  if(!layer?.g)continue
  layer.place?.align()
  const level=amount>.009?volume*amount:0
  if(level>0)layer.until=now+2.7
  if(level===0&&now>=(layer.until||0)){
   layer.node.stop();beds.delete(id);clips.delete(id);continue
  }
  if(Math.abs(level-layer.level)>.005||level===0&&layer.level){
   layer.g.gain.setTargetAtTime(level,now,level>layer.level?.33:.23);layer.level=level
  }
 }
}
async function one(id:string,amplitude=1,pan=0,rate=1,delay=0,source=null){
 if(!enabled||hidden||!ac||amplitude<.012)return
 const distance=source&&ears?acousticPoint(ears,movingPoint(source,worldTime,0),right,source.reach,source.near).distance:0
 const when=ac.currentTime+delay+Math.min(.32,distance*.00145),ticket=epoch
 if(when-(last.get(id)??-1)<.105&&amplitude<.8)return
 last.set(id,when)
 const b=await read(id)
 if(!b||ticket!==epoch||hidden||!enabled||ac.currentTime-when>.35||held.size>=24)return
 const [volume,offset,speed]=effects[id]
 const node=ac.createBufferSource(),g=ac.createGain()
 node.buffer=b;node.playbackRate.value=speed*rate
 node.connect(g)
 const at=Math.max(when,ac.currentTime),end=at+(b.duration-offset)/node.playbackRate.value
 let stereo=null
 if(source)passing.set(node,spatial(g,source,at))
 else if(pan){stereo=ac.createStereoPanner();stereo.pan.value=pan;g.connect(stereo);stereo.connect(master)}
 else g.connect(master)
 g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(volume*amplitude,at+.005)
 g.gain.setValueAtTime(volume*amplitude,end-.08);g.gain.linearRampToValueAtTime(0,end)
 held.add(node)
 node.onended=()=>{
  passing.get(node)?.release();passing.delete(node);held.delete(node)
  node.disconnect();g.disconnect();stereo?.disconnect()
 }
 node.start(at,offset)
}
function cue(id:string,gain=1,pan=0,rate=1,source=null){
 const path=source?.self?source.path:source
 one(id,gain,pan,rate,0,source?.self?null:source)
 if(id==='draw')one('resonance',gain*.89,pan,rate,.087)
 if(id==='ward')one('qi',gain*.84,pan,.75*rate,.094,source?.self?null:path)
 if(id==='strike'&&(source?.self||!path||path.span===.71)){
  one('volley',gain*.82,pan,1.43,.077,path?.to?path:null)
  one('impact',gain*1.07,pan,1,.71,path?.to)
 }
}
function updateMix(mix){
 retire()
 for(const o of passing.values())o.align()
 scenery(mix)
 switchMusic(mix.music)
 if(Math.abs(level-mix.wind)>.012||mix.wind<.012&&level>0){
  level=mix.wind<.012?0:mix.wind
  wind.gain.setTargetAtTime(level*effects.wind[0],ac.currentTime,.105)
 }
 if(menu!==mix.reading){menu=mix.reading;glide(score.gain,menu?.54:1,.35)}
 for(const event of mix.fx)cue(event.name,event.gain,event.pan,event.rate,event.source)
}
function unlock(){
 if(!enabled||hidden)return
 if(!ac){
  try{
   ac=new AudioContext()
   master=ac.createGain();score=ac.createGain();wind=ac.createGain()
   const guard=ac.createDynamicsCompressor()
   guard.threshold.value=-8;guard.knee.value=5;guard.ratio.value=8;guard.attack.value=.005;guard.release.value=.18
   score.connect(master);wind.connect(master);master.connect(guard);guard.connect(ac.destination)
   master.gain.value=.84;wind.gain.value=0
   read('wind').then(b=>{
    if(!b)return
    const src=ac.createBufferSource();src.buffer=b;src.loop=true;src.loopStart=1.4
    src.connect(wind);src.start()
   })
   for(const id of Object.keys(effects))read(id)
  }catch(e){console.warn('浏览器未启用声音',e);return}
 }
 if(ac.state!=='running')ac.resume().catch(()=>{})
}
function resetRequest(){
 if(requested&&track?.id!==requested&&!fading.has(requested))clips.delete(requested)
 requested='';generation++
}
export const sound={
 init(on:boolean){
  enabled=on;hidden=document.hidden
  if(ac)glide(master.gain,on?.84:0,.063)
  if(on)unlock()
  else {
   resetRequest();epoch++;last.clear()
   for(const node of held)node.stop(ac.currentTime+.07)
  }
 },
 unlock,
 frame(dt,p,atlas,uid,reading=false,world={},axes=null,time=0){
  if(!enabled||hidden||!ac)return
  ears=p;right=axes;worldTime=time
  updateMix(sample(dt,p,atlas,uid,reading,world,time))
 },
 ping(){one('jade',.77)},
 win(){one('qi',1);one('jade',.96,0,.9,.19)},
 strike(){cue('strike')},
 hide(flag){
  hidden=flag
  if(!ac)return
  if(hidden){
   resetRequest()
   ac.suspend().catch(()=>{})
  }else if(enabled)unlock()
 }
}
