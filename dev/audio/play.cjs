// Run against an isolated single file or a disposable tour. This test never
// enters a character in a live world. Listen at the game's master bus.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require(process.env.N?process.env.N+'/playwright':'playwright')
const url=process.env.URL||require('node:url').pathToFileURL(path.resolve('play/index.html')).href
const names=Object.fromEntries(fs.readdirSync('art/sound').map(f=>[fs.statSync('art/sound/'+f).size,f.slice(0,-4)]))
const dest=process.env.OUT||'dev/audio/results'
fs.mkdirSync(dest,{recursive:true})
async function run(browser,mode){
 const p=await browser.newPage({viewport:{width:mode==='hall'?1280:1440,height:mode==='hall'?800:900},acceptDownloads:true})
 const errors=[]
 p.on('pageerror',e=>{console.log('error',mode,e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('声音文件无法读取'))errors.push(m.text().slice(0,120))})
 await p.addInitScript(names=>{
  const data=window.probe={spatial:[],notes:[],decoded:[],live:[],levels:[],joins:[],ac:null}
  const C=window.AudioContext
  const stereo=C.prototype.createStereoPanner
  C.prototype.createStereoPanner=function(){
   const v=stereo.call(this),pan=v.pan,record={min:1,max:-1,count:0}
   data.spatial.push(record)
   for(const key of ['setTargetAtTime','setValueAtTime']){
    const fn=pan[key];pan[key]=function(value,...args){
     record.count++
     record.min=Math.min(record.min,value);record.max=Math.max(record.max,value)
     return fn.call(this,value,...args)
    }
   }
   return v
  }
  const read=C.prototype.decodeAudioData,source=C.prototype.createBufferSource,limit=C.prototype.createDynamicsCompressor
  C.prototype.decodeAudioData=async function(a,...rest){
   const key=names[a.byteLength]
   const result=await read.call(this,a,...rest)
   result.trackKey=key;data.decoded.push(key)
   return result
  }
  C.prototype.createDynamicsCompressor=function(){
   const out=limit.call(this)
   data.ac=this
   const peak=this.createAnalyser(),buffer=new Float32Array(peak.fftSize=4096)
   data.bus=this.createMediaStreamDestination();out.connect(data.bus);out.connect(peak)
   setInterval(()=>{peak.getFloatTimeDomainData(buffer);let v=0;for(const n of buffer)v=Math.max(v,Math.abs(n));data.levels.push(v)},40)
   return out
  }
  C.prototype.createBufferSource=function(){
   const o=source.call(this),start=o.start
   o.start=function(...args){
    const id=o.buffer?.trackKey
    data.notes.push([id,+o.context.currentTime.toFixed(2),o.loop,o.loopStart,...args])
    if(o.loop){
     const b=o.buffer,head=Math.round(b.sampleRate*o.loopStart)
     let gap=0
     for(let i=0;i<b.numberOfChannels;i++){
      const a=b.getChannelData(i)
      gap=Math.max(gap,Math.abs(a[b.length-1]-a[head-1]))
     }
     data.joins.push([id,gap])
     data.live.push(id)
     o.addEventListener('ended',()=>data.live.splice(data.live.indexOf(id),1))
    }
    return start.apply(o,args)
   }
   return o
  }
  window.beginFilm=()=>{
   const stream=document.getElementById('ocean').captureStream(30),chunks=[]
   stream.addTrack(data.bus.stream.getAudioTracks()[0])
   const rec=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.4d002a,mp4a.40.2',videoBitsPerSecond:9500000,audioBitsPerSecond:196000})
   rec.ondataavailable=e=>chunks.push(e.data)
   window.finishFilm=()=>new Promise(ok=>{
    rec.onstop=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(chunks,{type:'video/mp4'}));a.download='run.mp4';a.click();ok()}
    rec.stop()
   })
   rec.start(600)
  }
 },names)
 const key=k=>p.keyboard.press(k)
 const wait=ms=>p.waitForTimeout(ms)
 const hit=k=>p.waitForFunction(s=>window.probe.notes.some(n=>n[0]===s),k,{timeout:27000})
 const pic=name=>p.screenshot({path:dest+'/'+name+'.png'})
 const report=async()=>{
  const q=await p.evaluate(()=>{const d=window.probe;return {spatial:d.spatial,notes:d.notes,joins:d.joins,live:d.live,decoded:d.decoded,peak:Math.max(...d.levels),last:Math.max(...d.levels.slice(-5)),state:d.ac?.state}})
  fs.writeFileSync(dest+'/'+mode+'.json',JSON.stringify(q))
  console.log(mode,q.state,q.notes.map(x=>x[0]).join(' '),'peak',q.peak,'active',q.live)
  return q
 }
 try{
  const film=process.env.FILM
  if(!url.startsWith('file:'))assert(['sky-1','hall','battle','vein'].includes(mode))
  const finish=async()=>{
   if(!film)return
   const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>window.finishFilm())])
   await dl.saveAs(dest+'/'+mode+'.mp4')
  }
  await p.goto(url+(mode==='world'?'':'#'+mode),{timeout:55000})
  await p.waitForSelector('#loading',{state:'detached',timeout:55000})
  const speaker=p.locator('button[data-go=sound]').first()
  await speaker.waitFor({timeout:6500})
  if(mode==='world')await key('Enter')
  else await speaker.click()
  await p.waitForFunction(()=>window.probe.ac?.state==='running')
  await wait(530)
  if(mode==='world')await p.waitForSelector('#bar')
  const ok=await speaker.evaluate(b=>{let r=b.getBoundingClientRect();return r.width>=32&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})
  assert(ok,'sound button can be clicked')
  await pic(mode)
  if(process.env.FILM)await p.evaluate(()=>window.beginFilm())
  if(mode==='world'){
   await hit('home');await wait(film?2400:350)
   await p.keyboard.down('w');await hit('flight');await wait(film?3250:1250)
   await p.keyboard.down('Shift');await hit('dash');await wait(1290);await p.keyboard.up('Shift')
   await p.keyboard.up('w');await key('p');await hit('sheath');await wait(850);await key('p');await hit('resonance');await wait(380)
   await p.keyboard.down('w');await wait(film?3200:1250);await p.keyboard.up('w')
   await finish()
   const started=await p.evaluate(()=>window.probe.notes.map(n=>n[0]))
   assert.equal(started.filter(n=>n==='dash').length,1)
   assert.equal(started.filter(n=>n==='flight').length,1)
   assert.equal(started.filter(n=>n==='draw').length,2)
   await key('0');await wait(850)
   const silent=await p.evaluate(()=>Math.max(...window.probe.levels.slice(-4)))
   assert(silent<.0001,'mute '+silent)
   assert.equal(await p.evaluate(()=>localStorage.getItem('wenshan3.music')),'off')
   await speaker.click();await wait(800)
   assert((await p.evaluate(()=>Math.max(...window.probe.levels.slice(-6))))>.00001)
  }else if(mode==='battle'||mode==='vein'){
   await hit('war');await wait(film?5400:2400)
   await key(mode==='battle'?'z':'x');await hit('charge')
   await p.waitForSelector('[data-war=sword]:enabled',{timeout:10500})
   await wait(film?3150:1400);await key('k');await wait(320);await pic(mode+'-strike')
   await p.waitForSelector('[data-war=ward]:enabled',{timeout:28000})
   await key('c');await hit('ward');await hit('qi');await wait(film?4700:2550)
   const count=await p.evaluate(()=>window.probe.notes.filter(v=>v[0]==='ward').length)
   assert.equal(count,1)
  }else if(mode.startsWith('hall')){
   await hit('palace');await hit('temple')
   await key('p');await p.keyboard.down('w');await p.waitForSelector('[data-motion=inside]',{timeout:18000});await p.keyboard.up('w');await wait(1150)
   if(mode.includes('-')){
    await p.keyboard.down('w');await p.keyboard.down('Shift')
    await p.waitForSelector('#hintCourt:enabled',{timeout:24000})
    await p.keyboard.up('Shift');await wait(370);await p.keyboard.up('w')
    await wait(430);await pic(mode+'-meet')
    await key('e');await p.waitForSelector('dialog[open]',{timeout:3300})
    await wait(1180);await pic(mode+'-host');await key('Escape')
   }
   assert.equal(await p.evaluate(()=>window.probe.notes.filter(v=>v[0]==='palace').length),1)
  }else if(mode==='palace'){
   await hit('palace');await hit('temple');await wait(2400)
  }else{
   await hit('flight');await hit('palace');await hit('temple');await wait(1560);await pic(mode+'-ward');await wait(film?12900:3350)
   await p.keyboard.down('w');await wait(1100);await p.keyboard.up('w')
  }
  if(mode!=='world')await finish()
  if(mode==='sky-1'){
   // Reverse the crossfade twice. No second copy of the same music.
   for(const k of ['1','3','1','3']){await key(k);await wait(320)}
   await wait(2670)
  }
  if(['world','sky-1'].includes(mode)){
   for(const hide of [true,false]){
    await p.evaluate(hide=>{
     if(hide)Object.defineProperty(document,'hidden',{configurable:true,value:true})
     else delete document.hidden
     document.dispatchEvent(new Event('visibilitychange'))
    },hide)
    await p.waitForFunction(s=>window.probe.ac.state===s,hide?'suspended':'running',{timeout:2200})
   }
   await wait(360)
  }
  const q=await report()
  if(mode!=='world')assert(!q.decoded.includes('home'),'unexpected start menu music')
  if(mode==='sky-1'){
   assert.equal(q.notes.filter(n=>n[0]==='palace').length,1)
   // A filmed approach dwells >14 seconds. The short run turns back
   // within the ten-second bell cooldown and must stay quiet.
   const bells=q.notes.filter(n=>n[0]==='temple')
   assert.equal(bells.length,film?2:1)
   if(film)assert(bells[1][1]-bells[0][1]>=9.95)
  }
  if(mode==='vein'||mode==='battle'){
   assert(q.notes.some(a=>a[0]==='impact'&&a[4]-a[1]>.6),'player sword impact')
  }
  const selected=mode==='world'?'flight':mode==='vein'||mode==='battle'?'charge':'palace'
  const beds=['canopy','brook','bamboo','night','waterfall','rainbed']
  assert.deepEqual(q.live.filter(k=>!beds.includes(k)).sort(),[selected,'wind'].sort())
  assert.equal(new Set(q.live).size,q.live.length)
  if(mode==='world')for(const key of ['brook','canopy','bamboo','thrush'])assert(q.decoded.includes(key),key)
  if(mode==='sky-1'){
   const crane=q.notes.find(v=>v[0]==='crane')
   assert(crane&&crane[1]-q.notes.find(v=>v[0]==='temple')[1]>1.9,'staggered bird call')
  }
  if(['battle','vein'].includes(mode)){
   assert(q.spatial.some(v=>v.count>3&&v.min<-.09&&v.max>.09),'moving shot')
   assert(q.notes.some(v=>v[0]==='peal'))
  }
  assert(q.joins.every(v=>v[1]<.0001),'loop tail leads into next loop sample')
  if(mode==='battle'&&process.env.FLYBY){
   // Look back mid-volley, then fly up beyond audible range and dive back.
   const count=q.spatial.length
   await p.keyboard.down('d');await wait(2220);await p.keyboard.up('d')
   await p.keyboard.down('Shift');await p.keyboard.down('Space');await hit('flight')
   await wait(2240);await p.keyboard.up('Space');await wait(3550);await pic('far')
   const away=await report()
   assert(away.live.includes('flight')&&!away.live.includes('charge'))
   assert(away.spatial.length>count)
   const n=away.notes.length;await wait(3250)
   const late=await p.evaluate(n=>window.probe.notes.slice(n).map(v=>v[0]),n)
   assert(!late.some(v=>['peal','impact','volley','clash','strike'].includes(v)),'out of earshot')
   await p.keyboard.down('q')
   await p.waitForFunction(()=>window.probe.live.includes('charge'),null,{timeout:21000})
   await p.keyboard.up('q');await p.keyboard.up('Shift');await wait(3800)
   const back=await report()
   assert(back.notes.slice(n).some(v=>v[0]==='clash'))
   console.log('PASS battle rotation, above hearing range and diving back')
  }
  assert(q.peak>.009&&q.peak<.998)
  assert.deepEqual(errors,[])
 }catch(e){await pic(mode+'-error').catch(()=>{});await report();throw e}
 finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal']})
 try{
  for(const id of process.argv.slice(2))await run(b,id)
 }finally{await b.close()}
})()
