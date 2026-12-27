import {names} from './wonders.js'
import {direction,journey} from './pilgrimage.js'
import {sound} from './sound'
import {warHud} from './warhud'
import {theatre} from './battle.js'
import {powerBook} from './power'
import {report,found as establish} from './sects.js'
import {chartBook,scenicBook} from './charts'
import {province,plan,overlook} from './geography.js'
import {newWorld,found as settle,evolve,discover,actWorld,visibleWorld} from './society.js'
import {skylights} from './skypaths.js'
import {weatherNames} from './climate.js'
import {flight} from './flight'
import {fresh} from './world.js'
import {clamp,lerp} from './land.js'

// The touring camera flies a normal character in a private copy of the world.
// Each control point is [seconds, x, y, z, yaw, pitch, trailing distance].
// Hermite interpolation uses real segment durations, including the final ease.
const routes=[
 {name:'步天长阶',sun:81.4,points:[
  [0,309,261,-29,0,-.031,9.45],[3.8,309,218,-87,0,-.027,9.11],
  [6.3,309,181,-123,0,-.046,8.16],[9.9,309,162,-167,0,-.006,7.87],
  [13.7,309,139,-222,0,.059,7.57],[17.0,309,135,-262,0,.084,7.26],
  [19.9,309,137,-297,0,.101,6.54],[21.9,309,140.8,-318,0,.084,6.04],
  [24.9,309,144,-346,0,.187,6.7],[27.1,309,144,-354,0,.214,7.16]]},
 {name:'听泉西阁',sun:46,points:[
  [0,226,146,-254,-.116,.087,7.74],[4.5,228,142,-288,.013,.137,7.55],
  [7.4,233,145,-316,-.119,.151,6.94],[9.8,247,149,-321,-.64,.115,6.87],[12,266,159,-323,-.735,.037,7.27],
  [16,285,178,-329,-.436,-.041,8.47],[20,309,197,-335,0,-.071,8.58]]},
 {name:'星阙夜游',sun:205,points:[
  [0,309,157,-178,0,.02,8.77],[5,309,157,-234,0,.028,8.18],
  [10,309,178,-287,0,.016,7.9],[15,309,203,-342,0,-.072,8.7],
  [19,309,205,-408,0,-.092,8.17],[23,309,187.5,-454,0,.076,7.34]]},
 {name:'俯瞰天城',sun:7,points:[
  [0,194,231,-146,-.52,-.185,9.1],[6,255,214,-177,-.235,-.172,9.1],
  [11,309,207,-196,0,-.177,8.75],[16,370,212,-220,.342,-.202,8.47],
  [21,423,230,-264,.767,-.286,8.47],[25,451,245,-318,1.121,-.299,8.85]]},...skylights
]
export function tourSample(index,t){
 const {points}=routes[index]
 let j=0
 while(j<points.length-2&&points[j+1][0]<t)j++
 const a=points[Math.max(0,j-1)],b=points[j],c=points[j+1],d=points[Math.min(points.length-1,j+2)]
 const dt=c[0]-b[0],u=clamp((t-b[0])/dt,0,1)
 const [x,y,z,yaw,pitch,zoom]=b.slice(1).map((v,k)=>{
  const i=k+1,r=(c[i]-a[i])/(c[0]-a[0]),s=d===c?0:(d[i]-v)/(d[0]-b[0])
  return lerp(v,c[i],u*u*(3-2*u))+u*(1-u)*dt*((1-u)*r-u*s)
 })
 return {x,y,z,yaw,pitch,zoom,end:t>=points.at(-1)[0]}
}
import {approachPoint,halls,inside,talking} from './rooms.js'
import {birth,apply} from './world.js'
import {directory,courtStatus,statusMark} from './hallmenu'
import {openRitual} from './ritual'

export function startTour(view,canvas,app){
 const sim=flight(()=>{}),p=sim.p,s=fresh(),me=birth(s,'沈鹤',null)
 const w=newWorld()
 let lastPort='2,0'
 sim.setSolids(view.solids)
 const modal=document.querySelector<HTMLDialogElement>('#modal')
 s.gate={};s.beacons[13]={name:'沈鹤'}
 let route=4,door=0,elapsed=0,onPath=true,drag=false,last=performance.now(),prev=0,page='',release
 const exit=()=>{history.replaceState(null,'',location.pathname+location.search);location.reload()}
 document.body.className='tour'
 app.innerHTML=`<div class="tourHead"><span>云上京</span><small>试游 · 不存档</small><button id="cycleWeather" title="切换天象"><kbd>G</kbd><span aria-live="polite"></span></button></div>
  <div class="tourLinks"><button id="travel"><kbd>N</kbd>山海志</button><button id="showCourts"><kbd>B</kbd>诸殿</button>${routes.map(({name},i)=>`<button data-route="${i}" title="${name}"><kbd>${i+1}</kbd>${['天阶','听泉','夜游','天城','天阙','道君','神剑','悬钟'][i]}</button>`).join('')}</div>
  <button id="hintCourt"></button><div class="tourKeys"><span></span>
  <button id="backToGame"><kbd>Enter</kbd>返回山门</button></div>`
 let training=location.hash==='#battle'||location.hash==='#vein'
 const fieldHud=warHud(app,v=>{
  view.warLens.stop()
  survey()
  actWorld(w,me,'battle',v);survey();refresh()
 })
 const buttons=app.querySelectorAll('[data-route]')
 const switcher=app.querySelector('#cycleWeather'),head=app.querySelector('.tourHead>span')
 const foot=app.querySelector('.tourKeys>span'),hint=app.querySelector('#hintCourt')
 function weather(which){
  s.weather=which
  switcher.querySelector('span').textContent=weatherNames[which]
 }
 function change(){weather((s.weather+1)%weatherNames.length);switcher.blur()}
 switcher.onclick=change
 function choose(index,replay=false){
  view.warLens.stop()
  leg=-1;sightseeing=-1
  if(!replay)weather(routes[index].weather??0)
  if(location.hash!=='#sky' || index!==4)history.replaceState(null,'','#sky-'+(index+1))
  route=index;elapsed=0;onPath=true;drag=false;s.time=routes[route].sun
  sim.spawn(tourSample(index,0));p.zoom=routes[index].points[0][6]
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
 }
 function arrive(index){
  leg=-1;sightseeing=-1
  if(!halls[index])index=0
  route=-1;door=index;elapsed=0;onPath=drag=false
  if(location.hash!=='#hall'||index!==0)history.replaceState(null,'','#hall-'+(index+1))
  buttons.forEach(b=>b.setAttribute('aria-pressed','false'))
  sim.spawn(approachPoint(index));p.zoom=6.38
 }
 // Find a genuine encounter in a disposable world. No authored alliances,
 // troop counts or winning side. Do not connect to the shared server.
 function practice(){
  const siege=location.hash!=='#vein'
  let selected
  for(let n=0;n<480;n++){
   evolve(w,120-(w.tick%4)*30-w.carry)
   const wars=Object.values(w.dynasty.wars)
   selected=wars.find((b:any)=>b.siege===siege&&(!siege||w.cells[b.site].city>=2)&&b.teams.every(a=>a.size>=(n<250?150:70)))
   if(selected)break
  }
  if(selected)evolve(w,10.57)
  roam(selected?.site||'2,0',true)
 }
 // Free flight from two near-field viewpoints. These use normal world
 // generation and controls, without connecting to the saved campaign.
 function lowPass(){
  const rock=location.hash==='#cliff'
  const m=plan(9,-9)
  route=-2;leg=sightseeing=-1;elapsed=0;onPath=drag=training=false
  lastPort=rock?'2,0':m.id
  buttons.forEach(b=>b.setAttribute('aria-pressed','false'))
  weather(0);s.time=rock?49:45
  sim.spawn(rock?{x:-61,y:22,z:-21,yaw:-.67,pitch:.045}:
   {x:m.x+23.4,y:m.base+3.8,z:m.z-14.7,yaw:-.79,pitch:.17})
  p.zoom=rock?8.4:9.4
  survey()
 }
 function roam(id='2,0',preview=false){
  leg=-1;sightseeing=-1;lastPort=id
  if(!preview){history.replaceState(null,'','#wild');training=false}
  route=-2;elapsed=0;onPath=drag=false;weather(0);s.time=15
  const b=w.dynasty.wars[id]
  sim.spawn(b?theatre(b):overlook(plan(...id.split(',').map(Number))));p.zoom=6.66
  buttons.forEach(b=>b.setAttribute('aria-pressed','false'))
  survey()
 }
 // Eight stops in one throwaway world. Use normal state, progression,
 // city and collision code. No changes to a shared player's holdings.
 let sightseeing=-1,lower=false,leg=-1,notice='',until=0
 function vista(which){
  const back=which==='back'
  const r=journey(w,me,which)
  if(!r.warp)return
  sim.spawn(r.warp);p.zoom=r.warp.zoom||8.6
  if(back){
   const q=direction(p,me)
   leg=q?.q?.k??-1;route=-2;training=onPath=drag=false
   history.replaceState(null,'',leg<0?'#wild':'#reach-'+(leg+1));survey();refresh();return
  }
  leg=which;sightseeing=-1;training=onPath=drag=false;route=-3
  history.replaceState(null,'','#reach-'+(which+1))
  buttons.forEach(b=>b.setAttribute('aria-pressed','false'))
  s.time=[44,75,58,28,206,34,48,64][leg]??40
  weather(0);notice='';survey();refresh()
 }
 const stops=['2,0','0,-3','4,-4','-5,3','-2,0','0,2','5,2','-4,-3']
 function visitCourt(i,ground=false){
  const id=stops[i],m=plan(...id.split(',').map(Number))
  const r=settle(w,m)
  if(!r.owner){
   Object.assign(r,{people:38,houses:7,water:76,food:67,wood:59})
   establish(w,r,{style:i,name:['照阙剑宗','明光丹阁','赤霄道院','问星玄门','崇川仙盟','玉潮剑派','玉泉禅寺','碧岚灵谷'][i]})
  }
  r.palace=true
  roam(id,true);sightseeing=i;lower=ground
  history.replaceState(null,'','#court-'+(i+1))
  s.time=38
  sim.spawn(ground?{x:m.x-48,y:m.base+49,z:m.z+78,yaw:-.47,pitch:-.45}:
    {x:m.x-78,y:m.base+369,z:m.z+270,yaw:-.132,pitch:-.186})
  p.zoom=8.35;survey()
 }
 function survey(){
  Object.assign(me,{x:p.x,y:p.y,z:p.z,room:p.room,zone:p.zone,yaw:p.yaw})
  if(p.zone==null)discover(w,me);s.frontier=visibleWorld(w,p.zone!=null?null:me)
 }
 function charts(id='',message=''){
  release?.()
  survey()
  release=chartBook(modal,s.frontier,p,me,(action,v)=>{
   if(action==='scenic'){
    release?.();page='scenic'
    release=scenicBook(modal,p,me,i=>{close();vista(i)},close,()=>open('frontier'))
    return
   }
   if(action==='power'){open('power');return}
   const result=actWorld(w,me,action,v)
   if(result.warp){close();roam(v)}
   else charts(modal.dataset.selected,result.msg)
  },close,id,message)
 }
 function powers(){
  release?.();survey()
  release=powerBook(modal,report(w),p,me,(act,v)=>{
   if(act==='frontier'){page='frontier';charts(v)}
   else if(w.cells[v]){close();roam(v)}
  },close,()=>{
   evolve(w,8*3600);modal.dataset.era='live'
   modal.dataset.list='news';modal.dataset.mag='1';powers()
  })
 }
 function close(){
  release?.();release=null;page=''
  modal.close();modal.innerHTML=''
  document.body.classList.remove('reading')
 }
 function open(kind){
  if(kind==='power'){
   modal.dataset.province=page==='frontier'?modal.dataset.selected||'':''
   modal.dataset.era='live';modal.dataset.mag='1';modal.dataset.list='lords'
  }
  sim.clear();drag=false;page=kind
  document.body.classList.remove('unframed');document.body.classList.add('reading')
  if(kind==='power'){steer();powers()}
  else if(kind==='frontier'){steer();charts()}
  else if(kind==='halls')release=directory(modal,me,i=>{close();arrive(i)},close)
  else release=openRitual(modal,halls[p.room],s,me,async v=>{
   Object.assign(me,{x:p.x,y:p.y,z:p.z,room:p.room,zone:p.zone,yaw:p.yaw})
   return apply(s,me,'rite',v)
  },close)
  if(!modal.open)modal.showModal();modal.scrollTop=0
 }
 modal.addEventListener('cancel',e=>{e.preventDefault();close()})
 modal.addEventListener('click',e=>{
  if(e.target!==modal)return
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 })
 buttons.forEach((b,i)=>b.addEventListener('click',()=>{b.blur();choose(i)}))
 app.querySelector('#backToGame').onclick=exit
 app.querySelector('#travel').onclick=e=>{e.currentTarget.blur();open('frontier')}
 app.querySelector('#showCourts').onclick=e=>{e.currentTarget.blur();open('halls')}
 function steer(){view.warLens.stop();if(onPath){onPath=false;sim.clear()}}
 function interact(){
  if(leg>=0){
   const a=direction(p,me)
   if(a?.done&&a.near&&a.link>=0){vista(8+a.link);return}
   survey();notice=journey(w,me,'light').msg;until=performance.now()+2600;return
  }
  if(province(p.x,p.z))open('frontier')
  else if(talking(p))open('rite')
  else if(!inside(p)&&courtStatus(p)){steer();if(!p.walk||Math.cos(p.yaw-courtStatus(p).h.angle)<0)sim.dismount()}
 }
 hint.onclick=()=>{hint.blur();interact()}
 document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.repeat)return
  const k=e.code
  if(page==='frontier'&&k==='KeyL'||page==='power'&&k==='KeyN'){e.preventDefault();open(k==='KeyL'?'power':'frontier');return}
  if(page){if(k==='Escape'||k==='KeyL'&&page==='power'||k==='KeyN'&&(page==='frontier'||page==='scenic')||k==='KeyB'&&page==='halls'){e.preventDefault();close()}return}
  if(e.target instanceof HTMLButtonElement&&(k==='Enter'||k==='Space'))return
  if(training&&k==='KeyH'&&s.frontier?.battle){
   e.preventDefault();sim.keys.clear();drag=false;view.warLens.pick();return
  }
  if(view.warLens.active&&k!=='KeyI'&&k!=='KeyG'){
   view.warLens.stop()
   if(k==='Escape'){e.preventDefault();return}
  }
  if(k==='Escape'&&document.body.classList.contains('unframed')){document.body.classList.remove('unframed');return}
  if(fieldHud.issue(k)){e.preventDefault();return}
  if(k==='Enter'||k==='Escape')exit()
  else if(k==='KeyI')document.body.classList.toggle('unframed')
  else if(k==='KeyN')open('frontier')
  else if(k==='KeyL')open('power')
  else if(k==='KeyB')open('halls')
  else if(k==='KeyP'){steer();sim.dismount()}
  else if(k==='KeyE')interact()
  else if(k==='KeyY'&&leg>=0)vista(leg)
  else if(k==='KeyF'&&leg>=0)vista((leg+1)%names.length)
  else if(k==='KeyY'&&sightseeing>=0)visitCourt(sightseeing,!lower)
  else if(k==='KeyF'&&sightseeing>=0)visitCourt((sightseeing+1)%8,lower)
  else if(k==='KeyF'){if(inside(p))sim.leave();else if(route===-2){if(training)practice();else if(['#forest','#cliff'].includes(location.hash))lowPass();else roam(lastPort)}else if(route<0)arrive(door);else choose(route,true)}
  else if(k==='KeyG')change()
  else if(/^Digit[1-8]$/.test(k))choose(+k.slice(-1)-1)
  else if(['KeyW','KeyS','KeyA','KeyD','KeyQ','Space','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight'].includes(k)){
   e.preventDefault();steer();sim.steer(k)
  }
 })
 document.addEventListener('keyup',e=>sim.keys.delete(e.code))
 addEventListener('blur',()=>{sim.keys.clear();drag=false})
 canvas.addEventListener('pointerdown',e=>{steer();drag=true;canvas.setPointerCapture(e.pointerId)})
 canvas.addEventListener('lostpointercapture',()=>drag=false)
 canvas.addEventListener('pointermove',e=>{
  if(!drag)return
  p.yaw-=e.movementX*.0058;p.pitch=clamp(p.pitch-e.movementY*.0037,-1.13,1.085)
 })
 canvas.addEventListener('wheel',e=>{steer();p.zoom=clamp(p.zoom+e.deltaY*.009,4.86,11.5)})
 function changeText(node,t){if(node.textContent!==t)node.textContent=t}
 function refresh(){
  fieldHud.sync(inside(p)||leg>=0?null:s.frontier,p)
  if(leg>=0){
   const info=direction(p,me)
   changeText(head,info?.name||names[leg])
   changeText(foot,'F 下一境　Y 重游　W 前行　空格升　Q 降　P 收剑　I 隐藏界面')
   hint.hidden=false;hint.disabled=false
   changeText(hint,notice&&performance.now()<until?notice:info?.wind?'热浪正在托起飞剑 · Shift 和 Q 压低剑身':info?(info.near&&!info.done||info.done&&info.link>=0&&info.near?'E ':'')+info.prompt:'御剑远游 · Y 回到起点')
   return
  }
  const a=courtStatus(p)
  statusMark(app,p,a)
  const far=province(p.x,p.z)
  changeText(head,a?.h.name||(sightseeing>=0&&far?.id===lastPort&&s.frontier?.names[w.cells[lastPort]?.owner])||far?.name||(route===-2?'四海':'云上京'))
  hint.hidden=!a
  hint.disabled=!!a&&!a.near&&p.walk&&(inside(p)||Math.cos(p.yaw-a.h.angle)>0)
  if(a)changeText(hint,a.text)
  if(view.warLens.active){
   changeText(foot,view.warLens.label+'　　H 换人　Esc 回到自己　I 隐藏界面')
   return
  }
  changeText(foot,sightseeing>=0?'F 下一宗　Y '+(lower?'云上主殿':'山下街市')+'　W A S D 移动　拖动转向　空格升　Q 降　I 隐藏界面':(far?'L 势力图　':'')+(p.walk?'W S 进退　A D 横移　拖动转向　Shift 跑　'+(inside(p)?'E 拜访　F 出殿':'P 唤剑　F 重游')+'　I 隐藏界面':
   Math.floor(p.y).toLocaleString('zh-CN')+' 丈　　W A S D 御空　拖动转向　空格升　Q 降　Shift 加速　P '+(p.hidden?'唤剑':'收剑')+(training?(s.frontier?.battle?'　H 跟看弟子　F 下一战':'　F 下一战'):'　F 重游')+'　I 隐藏界面'))
 }
 function draw(now){
  let dt=clamp((now-last)/1000,0,.085);last=now
  if(!document.hidden){
   const changed=evolve(w,dt)
   if(changed&&page==='frontier')charts(modal.dataset.selected)
   if(changed&&page==='power')powers()
   if(!page){
    s.time+=dt
    if(onPath){
     elapsed+=dt
     const shot=tourSample(route,elapsed)
     p.v=dt?Math.hypot(shot.x-p.x,shot.z-p.z)/dt:0
     Object.assign(p,shot)
     if(shot.end)steer()
    }else sim.move(dt,s)
   }
   if(!onPath&&(now-prev>70||changed))survey()
   view.draw(dt,p,s,page==='rite'?'audience':'fly',[],null)
   sound.frame(dt,p,s.frontier,me.uid,!!page,s,view.listenerAxes,view.seconds)
   if(now-prev>70){prev=now;refresh()}
  }
  requestAnimationFrame(draw)
 }
 if(training)practice()
 else if(location.hash.startsWith('#reach-'))vista(+location.hash.split('-')[1]-1)
 else if(location.hash.startsWith('#court-'))visitCourt(+location.hash.slice(-1)-1)
 else if(['#forest','#cliff'].includes(location.hash))lowPass()
 else if(location.hash==='#wild')roam()
 else if(location.hash.startsWith('#hall')){s.time=59;weather(0);arrive(Number(location.hash.split('-')[1]||1)-1)}
 else choose(Number(location.hash.split('-')[1]||5)-1)
 refresh();draw(last)
}

