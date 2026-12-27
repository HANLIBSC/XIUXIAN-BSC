import {bridgeDeck} from './geography.js'
import {trail,registerView,closest,stamp,sailAlong,routes} from './freightUI'
import {face,item,money,equipment,iconFor} from './artwork'
import {mailbox} from './post'
import {reader,whisper} from './annals'
import {orderPanel} from './orderpanel'
import {ranks,missionDistance} from './school.js'
import {warHud} from './warhud'
import {powerBook} from './power'
import {direction} from './pilgrimage.js'
import {scenicBook,chartBook} from './charts'
import {isRoyal} from './monuments.js'
import {skyStep,province} from './geography.js'
import {stage} from './society.js'
import {inside,halls,talking} from './rooms.js'
import {directory,courtStatus,statusMark} from './hallmenu'
import {openRitual} from './ritual'
import {skylights} from './skypaths.js'
import {climate,weatherNames} from './climate.js'
import {startTour} from './tour'
import {createView} from './view'
import {flight} from './flight'
import {connect,multi,storage,trial} from './net'
import {sound} from './sound'
import {regions,skySite,realms,sites,hoops,originalLights,course,hills,clamp,distance,delta,bearing} from './land.js'
import {fresh,age,origin,costs,forecast,year,patrons,pathNames} from './world.js'
import glyphs from './glyphs.json'
const $=(id:string)=>document.getElementById(id),app=$('app'),canvas=$('ocean'),target=$('target'),modal=$('modal') as HTMLDialogElement
const icon=(name)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${glyphs[name]}</svg>`
const sigil=`<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path d="M16 0 26 10 22 14 16 8 10 14 6 10ZM16 32 6 22 10 18 16 24 22 18 26 22ZM0 16 4 12 8 16 4 20ZM24 16 28 12 32 16 28 20ZM12 16 16 12 20 16 16 20Z"/></svg>`
const button=(id,content,cls='',label='')=>`<button type="button" class="${cls}" data-go="${id}" ${label?'title="'+label+'" aria-label="'+label+'"':''}>${content}</button>`
const action=(id,name,hint='',off=false)=>`<button class="option" data-go="${id}" ${off?'disabled':''}>${iconFor(id)}<span><b>${name}</b>${hint?`<small>${hint}</small>`:''}</span>${icon('ChevronRight')}</button>`
const escape=(s)=>String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const key=a=>`<kbd>${a}</kbd>`
const span=(k,s)=>{let el=$(k);if(el&&el.textContent!==String(s))el.textContent=s}
let toastTimer
function tell(s){
 if(!s)return
 $('toast').textContent=s;$('toast').className='show'
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').className='',2440)
}
const flightSim=flight(tell),{p}=flightSim
let view,engine,s=fresh(),me,others=[],playing=false,mode='fly',page='',choose=8,arrived=-1,selected=8,aiming=false
let busy=false,tone=storage.get('music')!=='off',low=storage.get('quality')==='low',meter=null,round=0,startAt=0,lastUI=0,ready=false
let lastSeq=-1,draft='',modalStatus='',readyPick=0,lastField='',lastSignal=false
const point=(id=choose)=>sites[id]
const km=(o)=>Math.ceil(distance(p,o))+' 丈'
let school,power,fieldHud
let foldInk=storage.get('foldInk')==='yes'
const historyBook=reader(()=>{modalStatus='';engine?.sync()},(act,v)=>{
 if(act==='redraw'){modalStatus='';render()}else perform(act,v)
},trial)
const postOffice=mailbox(()=>{modalStatus='';engine?.sync()},perform,show,closePage,trial,()=>engine?.waitYears())
function read(){return {mail:page==='mail'?postOffice.query():undefined,book:page==='annals'?historyBook.query():undefined,school:page==='school'?school?.serial??-1:undefined,realm:page==='power'?power?.serial??-1:undefined,active:playing&&!page&&!document.hidden,present:playing&&!document.hidden,position:playing?p:null}}
let following='',lastShip='',lastSite='',lastWall='',syncAt=0
function dropShip(){
 following=''
 if(me?.convoy&&!busy)perform('freight',{move:'leave'})
}
function industry(id){
 if(!playing||me?.dead)return false
 if(id==='works'){if(page==='works')closePage();else show('works');return true}
 if(['sign65','proof65'].includes(id)){stamp(id,engine.desk,me);return true}
 if(['step','buyVolume','sellVolume'].includes(id)&&location.hash==='#trade'){
  const n=id==='step'?5:id==='buyVolume'?6:7
  engine.demo(n)
  if(n===5)tell('山河向前推了一候 · 30 秒')
  else if(page==='works'){render();span('message','模拟成交 1,000 · 税收 +10 · 工程 +3.50')}
  return true
 }
 if(busy||!s.frontier?.guild||me.race||p.zone!=null||inside(p)||s.frontier.march)return false
 if(['job1','job2','job3'].includes(id)){
  const ship=id==='job1',site=id==='job2'
  const b=closest(s.frontier,p,ship?'ship':site?'bridge':'city',ship?lastShip:site?lastSite:lastWall)
  if(!b){
   const m=ship?'暂时没有商船，请下候再来':site?'还没有相邻洲开工修桥':'暂时没有宗门在筑城'
   if(page)span('message',m);else tell(m)
   return true
  }
  if(ship)lastShip=b.id;else if(site)lastSite=b.id;else lastWall=b.id
  following=''
  return perform('freight',{move:'go',id:b.id})
 }
 if(id==='releaseBoat'||id==='interact'&&!page&&me.convoy){dropShip();return true}
 if(id==='assist'||id==='interact'&&!page){
  const b=closest(s.frontier,p)
  if(!b)return false
  if(!b.kind)flightSim.clear()
  return perform('freight',{move:'help',id:b.id})
 }
 return false
}

function update(r){
 syncAt=performance.now()
 const tick=s.frontier?.tick, racing=me?.race
 const oldDeed=me?.deed?.id
 s=r.s;me=r.p;others=r.others
 if(playing&&me?.deed&&me.deed.id!==oldDeed&&me.deed.id.startsWith('s'))tell(me.deed.what+' · 灵石 +1　修为 +1')
 if(page==='works'&&me&&!me.dead&&(tick!==s.frontier.tick||oldDeed!==me.deed?.id))render()
 if(page==='mail'&&postOffice.receive(r.mail)&&!r.result)render()
 if(page==='annals'&&historyBook.receive(r.book)&&!r.result)render()
 if(r.school){
  school=r.school
  if(page==='school'&&!r.result&&!modal.querySelector('input:focus,select:focus'))render()
 }
 if(r.realm)power=r.realm
 if(page==='power'&&r.realm)render()
 if(racing&&!me?.race){
  flightSim.clear();choose=4
  if(!r.result?.ok&&!me?.dead)tell('五十六息已过，回港可再试剑')
 }
 if(!playing){
  if(ready&&$('cover')&&me&&document.querySelector('.alias span')?.textContent!=='道号　'+me.name)title()
  if(ready)span('enterText',me?(me.dead?'再入轮回':'续此一生'):'入山修行')
  return
 }
 if(page==='journal'&&tick!==s.frontier?.tick&&s.frontier?.diary?.length)render()
 if(page==='frontier'&&tick!==s.frontier?.tick){modalStatus='';render()}
 if(me.dead&&page!=='end')show('end')
 if(lastSeq!==s.seq&&s.events[0]?.who.uid!==me.uid&&lastSeq>=0){
  if(!page&&s.events[0])tell(s.events[0].who.name+' · '+s.events[0].what)
  if(page==='spot'&&!modal.querySelector('input'))render()
 }
 if(page==='spot'&&selected===0){
  let desc=s.grass+'|'+forecast(s)
  if(desc!==lastField&&modal.querySelector('p')){
   if(lastField.split('|')[0]!==String(s.grass))render()
   modal.querySelector('p').textContent='药田余 '+s.grass+' / 12 株。'+remain()+'。煞气越高，再生越慢。';lastField=desc
  }
 }
 if(page==='spot'&&selected===8&&!!s.signal!==lastSignal)render()
 lastSignal=!!s.signal
 lastSeq=s.seq
}
const tool=(id,g,label)=>button(id,icon(g),'round',label)
let activated=false
const audioLabel=()=>activated&&tone?'关闭声音':'开启声音'
const speaker=()=>tool('sound',activated&&tone?'Volume2':'VolumeX',audioLabel())
function syncSound(){
 document.querySelectorAll('button[data-go=sound]').forEach(o=>{
  o.innerHTML=icon(activated&&tone?'Volume2':'VolumeX')
  o.setAttribute('aria-label',audioLabel());o.setAttribute('title',audioLabel()+'（0）')
 })
}
function toggleSound(){
 tone=!(activated&&tone);activated=true
 storage.set('music',tone?'on':'off');sound.init(tone);syncSound()
}
// Browser audio unlock must run in the gesture, before any server round trip.
function gesture(e:PointerEvent|KeyboardEvent){
 if(e instanceof KeyboardEvent){
  if(e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement)return
  if(e.code==='Digit0'||e.code==='Numpad0'){e.preventDefault();toggleSound();return}
 }
 if((e.target as Element)?.closest?.('[data-go=sound]'))return
 if(!activated){activated=true;sound.init(tone);syncSound()}
 else if(tone)sound.unlock()
}
document.addEventListener('pointerdown',gesture,true)
document.addEventListener('keydown',gesture,true)
const top=()=>`${speaker()}${tool('help','CircleHelp','御剑指引 H')}`
function title(){
 app.innerHTML=`<nav class="corner">${top()}</nav>
 <section id="cover"><div class="word"><h1>问山</h1><i>御剑</i></div>
 <div class="minor"><span></span>云 岫 仙 境<span></span></div>
 ${button('enter','<em></em><strong id="enterText">'+(me?(me.dead?'再入轮回':'续此一生'):'入山修行')+'</strong><em></em>','begin')}
 ${button('name',face(0,'nameStamp')+'<span>道号　'+escape(me?.name||draft||'沈鹤')+'</span>','alias')}
 <div class="visits">${button('training','宗门试战','visit','在临时世界参加攻城战，不影响正式存档')}${button('wild','远游新洲','visit','自由试飞四海，不存档')}${button('visit','试游云上京','visit','御剑试游天宫，不计入存档')}${button('inside','入殿试游','visit','拜访殿主，不计入存档')}</div>
 ${button('lettersDemo',item(8)+'试试收徒和回信','tryPost','独立试游，不写入正式存档')}
 </section><footer><div class="where"><i></i>${multi?'同一山河 · 本机共游':'独行 · 本地存档'}</div>${button('about',sigil+'<b>BINANCE</b><span>×</span><b>GMGN</b><span>主题同人</span>','credit')}</footer>`
 document.body.className='title'
}
function hud(){
 document.body.className='play'
 app.innerHTML=`<section id="stats">${button('cultivate',face()+'<b id="realm"></b>','disc','修行与破境 R')}
 <div class="traits"><div class="line"><strong id="name"></strong><span class="lifetime">${item(7)}<span id="age"></span></span></div><div id="xp"><i></i></div>
 <div class="line"><span>${item(5)}<span id="qi"></span></span><span>${item(4)}<span id="stone"></span></span><span>${item(6)}<span id="herb"></span></span></div></div></section>
 <nav class="corner">${button('port',sigil+'<span id="seals"></span>','badge','币安天枢港')}${button('mail',item(8)+'<b id="newPost"></b>','round envelope','师徒来信 O')}${button('map',item(13),'round','山河图 M')}${button('journal',item(10),'round','因果簿 J')}${top()}</nav>
 <button id="schoolSign" data-go="school">${item(14)}<kbd>T</kbd><span id="sectLabel"></span></button><div id="decree"></div>
 <div class="paperRail"><aside id="courier"></aside><aside id="inkNotice" aria-label="天下纪事"></aside></div><div id="peer"></div><div id="players"></div><div id="report"></div><div id="ready"></div>
 <section id="nav">${button('map',icon('Compass')+'<b id="place"></b><span id="dist"></span>','trail')}<div id="action"></div></section>
 <div id="op"></div><div id="bar">${button("halls",item(14)+key("B")+"诸殿")}${button("sword",item(0)+key("P")+"<span id=blade>收剑</span>")}${button('frontier',item(3)+key('N')+'山海志')}${button('power',item(2)+key('L')+'势力图','wars')}${button('map',item(13)+key('M')+'山河图')}${button('journal',item(10)+key('J')+'因果簿')}${button('cultivate',item(12)+key('R')+'修行')}${button('perspective',key('V')+'视角')}</div>`
 app.insertAdjacentHTML('beforeend',routes())
 document.body.classList.toggle('cargoDemo',location.hash==='#trade')
 fieldHud=warHud(app,v=>perform('battle',v))
 refresh()
}
function campaignOrder(){
 const {march,task}=s.frontier
 if(march){
  if(missionDistance(p,march)<=145){flightSim.clear();perform('school',{move:'engage',id:march.id})}
  else {mode='fly';flightSim.lead()}
 }else if(task){
  if(!task.pass&&missionDistance(p,task)>9){tell(task.name+' · 靠近至九丈内再按 G');return}
  perform('school',{move:task.pass?'promote':'rite',level:me.school.level})
 }else show('school')
}
function schoolHud(){
 const {march,task}=s.frontier
 span('sectLabel',(trial?'试游 · ':'')+(me.school?me.school.name+' · '+ranks[me.school.level]:'宗门'))
 let line=''
 if(!me.race&&!me.dead&&p.room==null&&p.zone==null){
  if(march){
   const d=missionDistance(p,march)
   line=`<b>${march.kind}　${march.name}　·　${march.n*10} 名弟子</b>${button('order',key('G')+(d<=145?'下令'+march.kind:flightSim.leading?'停止引军':'引军前往')+'　'+Math.ceil(d)+' 丈　余 '+Math.max(0,Math.ceil(march.until-s.frontier.time))+' 秒')}`
  }else if(task){
   const d=missionDistance(p,task),angle=delta(p.yaw,bearing(p,task))
   const dir=Math.abs(angle)<.27?'前方':angle>0?'左转':'右转'
   const hint=d<9?task.name:d>135?'按 T 回山':(Math.hypot(p.x-task.x,p.z-task.z)<8?'按 Q 降低':dir)+' '+Math.ceil(d)+' 丈　·　靠近后按 G'
   line=`<b>${task.at}　·　${task.name}</b>${task.pass?button('order',key('G')+'晋升'+ranks[me.school.level+1]):button(d<9?'order':'school',(d<9?key('G'):'')+hint)}`
  }
 }
 markup('decree',line)
}
function refresh(){
 if(!playing||!me||!$('stats'))return
 schoolHud()
 const active=!me.race&&!me.dead&&p.zone==null&&!inside(p)&&!s.frontier.march
 const prompt=active&&s.frontier.guild?trail(s.frontier,p,me):''
 markup('freight',prompt)
 document.body.classList.toggle('handling',!!prompt)
 const letters=s.frontier.post
 span('newPost',letters?.count?Math.min(99,letters.count):'')
 markup('courier',!me.race&&letters?.count?button('mail',item(8)+'<span><small>'+escape(letters.from)+' · '+letters.count+' 封未读</small><strong>'+escape(letters.last)+'</strong></span>'+key('O'),'paperTip'):'')
 markup('inkNotice',me.race?'':whisper(s.frontier.headline,foldInk,s.frontier.echo))
 fieldHud?.sync(me.dead||me.race||p.zone!=null||inside(p)?null:s.frontier,p)
 let cost=costs[me.rank]||1
 const close=sites.map(a=>distance(a,p)).map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0])[0]
 arrived=!inside(p)&&close[0]<=8.4?close[1]:-1
 if(flightSim.guiding>=0)choose=flightSim.guiding
 const enemy=s.hp&&distance(p,sites[5])<=22,at=point(arrived>=0&&flightSim.guiding<0?arrived:choose)
 span('name',me.name);span('realm',realms[me.rank]);span('age',age(me)+' / '+me.limit+' 岁')
 span('qi','修为 '+me.qi+' / '+cost);span('herb','灵草 '+me.herb);span('stone','灵石 '+me.stone);span('seals','金印 '+s.seals+' / 4')
 $('xp').firstElementChild['style'].width=Math.min(100,me.qi/cost*100)+'%'
 span('place',at.name);span('dist',km(at))
 const act=flightSim.guiding>=0?button('cancel',key('F')+'停止御剑'):arrived>=0?button('interact',key('E')+'入境交互'):button('auto',key('F')+'御剑前往')
 markup('action',act)
 markup('peer',`${multi?button('invite','同游 '+(1+others.length)+' 人　+','invite','打开新窗口，另一位玩家入山'):''}<span>山历 ${Math.floor(s.time/year)+1} 年　${climate(s.time,s.weather).name}　煞气 ${s.sha}</span>`)
 markup('ready',p.zone==null&&me.qi>=cost?button('cultivate',item(12)+key('R')+(me.rank===4?'引动天劫':'可破境'),'shine'):'')
 markup('op',enemy?button('strike','山魈　'+s.hp+'　'+key('K')+'出剑　'+(s.time%3.4<.82?'破绽 · 双倍':'蓄势'),'combat'):mode==='portrait'?'拖动环视人物　·　按 V 返回':performance.now()-startAt<14000?'W S 进退　 A D 转向　 空格升空　 Q 降落　 Shift 加速':'')
 markup('players',others.map(o=>{
  let m=view.projectAt(o,2.63)
  return m&&m.x>84&&m.x<innerWidth-84&&m.y>113&&m.y<innerHeight-135&&distance(p,o)>.88&&distance(p,o)<87?`<small style="left:${m.x}px;top:${m.y}px">${escape(o.name)} · ${realms[o.rank]}</small>`:''
 }).join(''))
 const a=p.zone==null?courtStatus(p):null
 statusMark(app,p,a)
 span('blade',inside(p)?'已收剑':p.hidden?'唤剑':'收剑')
 const far=province(p.x,p.z)
 const quest=excursion()
 if(quest){
  span('place',quest.name);span('dist',quest.goal.name+' · '+(quest.done?'已点亮':quest.course))
  const canLight=quest.near&&(!quest.done||quest.link>=0)
  markup('action',canLight?button('interact',key('E')+quest.prompt):p.zone!=null?button('auto',key('F')+'返回出发处'):quest.done?button('scenic',key('N')+'查看奇境'):button('auto',key('F')+(flightSim.seeking?'停止御剑':'飞向'+quest.goal.name)))
  markup('op',quest.wind?'热浪正在把你往上推　·　飞向崖边，或按 Shift 和 Q 压低剑身':'海拔 '+Math.round(p.y)+' 丈　·　空格上升　Q 下降　·　'+(p.zone!=null?'F 返回出发处':quest.done?'N 查看其他奇境':'靠近光柱，按 E 点亮'))
  markup('report','');target.style.display='none';return
 }
 if(p.walk&&bridgeDeck(p.x,p.z,s.frontier)){
  span('place','云中天桥');span('dist','海拔 '+Math.round(p.y)+' 丈');markup('op','沿桥步行　·　P 御剑')
  markup('action',button('works',key('4')+'天下工程'));return
 }
 if(far&&!me.race&&flightSim.guiding<0){
  const village=s.frontier?.cells[far.id],dist=Math.round(Math.hypot(p.x-far.x,p.z-far.z))
  if(!s.frontier.march&&isRoyal(far,village)&&p.y>far.base+183&&dist<320){
   const stair=skyStep(p.x,p.y,p.z,s.frontier),walking=p.walk&&stair
   const landmark=['双龙天阙','流泉丹台','守山钟楼','观星台','云港月门','盘龙战台','金莲梵钟','灵兽云台'][village.sectStyle]||'云上主殿'
   span('place',s.frontier.names?.[village.owner]||'九阙天廷')
   span('dist',landmark+' · 海拔 '+Math.floor(p.y)+' 丈')
   markup('action',walking?button('school',key('E')+'宗门议事'):button('vista',key('Y')+'落在天阶'))
   markup('op',walking?'W S 登阶　·　E 宗门议事　·　P 唤剑':stair?'按 Q 落在阶上　·　P 收剑':'飞向'+landmark+'　·　Y 登阶')
   markup('report','');target.style.display='none';return
  }
  span('place',far.name);span('dist',(s.frontier?.names?.[village?.owner]||far.climate.land)+' · '+dist+' 丈')
  markup('action',button('frontier',key('E')+(village?.people?stage(village)+' · '+village.people+' 户':'查看山海志')))
  markup('op',s.frontier.march?'W A S D 手动领军　·　T 收兵回山':s.frontier.task?'沿长街御剑　·　空格上升　Q 下降　G 完成功课':'海拔 '+Math.floor(p.y)+' 丈　·　'+(p.y>far.base+32?'按 Q 降低，靠近聚落':'按 N 查看本洲记事')+'　·　Y 云上巨殿')
  markup('report','');target.style.display='none'
  return
 }
 if(a&&!me.race&&flightSim.guiding<0){
  span('place',a.h.name);span('dist',inside(p)?a.h.npc+'　'+a.dist+' 丈':a.h.sector)
  markup('action',inside(p)?a.near?button('interact',key('E')+'拜访'+a.h.npc):button('auto',key('F')+'出殿'):button('sword',key('P')+(p.hidden?'唤剑':'收剑落地')))
  markup('op',inside(p)?(a.near?a.h.trial+'　·　E 拜访　F 出殿':'沿中道前行　A D 横移　拖动转向　Shift 奔跑　F 出殿'):a.text)
  markup('report','');target.style.display='none'
  return
 }
 if(!me.race&&(p.walk||p.hidden||p.y>560))markup('op',p.walk?'W S 进退　A D 横移　拖动转向　P 唤剑':Math.floor(p.y).toLocaleString('zh-CN')+' 丈　　空格升高　Q 下降　Shift 加速　P '+(p.hidden?'唤剑':'收剑'))
 if(me.race){
  arrived=-1;span('report','')
  const ring=course[me.race.leg],x=view.projectAt(ring),diff=delta(p.yaw,bearing(p,ring)),alt=ring.y-p.y
  span('place','币安巡天　'+me.race.leg+' / 5');span('dist',(56-me.race.elapsed).toFixed(1)+' 秒')
  markup('action',button('stopRace',key('F')+'退出试剑'))
  markup('ready','')
  markup('op','W 前行　 A D 转向　 空格升高　 Q 下降')
  const vis=x&&x.x>100&&x.x<innerWidth-100&&x.y>120&&x.y<innerHeight-85
  target.style.display=page?'none':'block'
  target.style.transform='translate('+(vis?x.x:innerWidth/2-clamp(diff,-1.67,1.67)*innerWidth*.227)+'px,'+(vis?clamp(x.y-74,143,innerHeight-160):150)+'px) translate(-50%,-50%)'
  markup('target','<span class="dest">'+(Math.abs(diff)>.32?(diff>0?'向左 · ':'向右 · '):'')+km(ring)+'　'+(Math.abs(alt)>3?alt>0?'升高':'下降':'穿环')+'</span>')
  return
 }
 let report=me.mentor===0?'金衡观势　·　灵草 '+s.grass+'/12　'+remain():''
 if(me.mentor===1){
  const best=hoops.map(([x,y,z],i)=>({x,y,z,active:s.orbs[i]<=s.time})).filter(a=>a.active).sort((a,b)=>distance(a,p)-distance(b,p))[0]
  if(best){
   let a=delta(p.yaw,bearing(p,best))
   report='陆隐寻光　·　'+(Math.abs(a)<.27?'前方':Math.abs(a)>2.85?'身后':a>0?'左转 '+Math.round(a*57.3)+'°':'右转 '+Math.round(-a*57.3)+'°')+'　'+km(best)+(Math.abs(best.y-p.y)>6?best.y>p.y?'　升高':'　下降':'')
  }
 }
 if(s.signal)report+='　'+s.signal.name+' 传讯 · 拾光 +3　'+Math.ceil(s.signal.until-s.time)+' 息'
 span('report',report)
 const angle=delta(p.yaw,bearing(p,at))
 target.style.display=page||mode==='portrait'?'none':'block'
 let pr=view.projectAt(at,3.15)
 const visible=pr&&pr.x>103&&pr.x<innerWidth-103&&pr.y>118&&pr.y<innerHeight-174&&Math.abs(angle)<1.5
 let xx=visible?pr.x:innerWidth/2-clamp(angle,-1.67,1.67)*innerWidth*.237
 const yy=visible?Math.min(pr.y,Math.abs(xx-innerWidth*.5)<innerWidth*.115?innerHeight*.263:innerHeight*.76):Math.max(133,innerHeight*.174)
 target.style.transform=`translate(${xx}px,${yy}px) translate(-50%,-50%)`
 markup('target',arrived>=0&&flightSim.guiding<0?button('interact',key('E')+at.name,'meet'):button('auto',`<i>${visible?'◇':angle>0?'‹':'›'}</i> ${at.name}　${km(at)}`,'dest'))
}
function markup(id,html){const e=$(id);if(e&&e.dataset.last!==html){e.innerHTML=html;e.dataset.last=html}}
let releaseDialog
function releasePage(){releaseDialog?.();releaseDialog=null}
function closePage(){
 if(page==='end'&&me?.dead)return
 historyBook.leave();releasePage();page='';meter=null
 modal.close();modal.innerHTML='';document.body.classList.remove('reading');engine.sync()
 if(playing)refresh()
}
function show(kind,subject=0){
 if(kind==='mail')postOffice.reset(subject)
 if(kind==='annals')historyBook.reset(subject?'lives':'world',subject)
 else historyBook.leave()
 document.body.classList.remove('unframed')
 if(kind==='school'){
  for(const k of ['ordTab','style','size','camp','dest','confirm','craft','site','name'])delete modal.dataset[k]
  if(s.frontier.march)modal.dataset.ordTab='attack'
  school=null
 }
 if(kind==='power'){
  modal.dataset.province=page==='frontier'?modal.dataset.selected||'':''
  modal.dataset.era='live';modal.dataset.mag='1';modal.dataset.list='lords'
 }
 if(kind==='frontier')modal.dataset.selected=''
 releasePage();page=kind;flightSim.clear();meter=null;modalStatus='';aiming=false
 target.style.display='none';document.body.classList.add('reading');render()
 if(!modal.open){modal.showModal();if(kind==='annals'||kind==='mail'||kind==='cultivate')modal.focus({preventScroll:true})}
 modal.scrollTop=0;engine?.sync()
}
function panel(title,subtitle,html,cls=''){
 modal.className=cls;modal.innerHTML=`<header><div><small>${subtitle}</small><h2>${title}</h2></div>${page==='end'?'':tool('close','X','关闭 Escape')}</header>${html}<div id="message" role="status">${escape(modalStatus)}</div>`
}
const inv=()=>money(me)
const layer=()=>`山历 ${Math.floor(s.time/year)+1} 年　·　${climate(s.time,s.weather).name}　·　煞气 ${s.sha}`
const input=(placeholder,val='',n=9)=>`<input id="text" autocomplete="off" placeholder="${placeholder}" maxlength="${n}" value="${escape(val)}">`
const onMap=(k,txt)=>action('to'+k,txt||sites[k].name,sites[k].hint)
const remain=()=>s.grass>=12?'药田已满':'约 '+forecast(s)+' 息后再生一株'
function spot(){
 let k=selected,here=sites[k],xs=''
 if(k>=9){
  const lit=s.beacons||{},entry=lit[k]
  const count=Object.keys(lit).length
  const words=['潮退三尺，九柄古剑从西海升起。','桃花落进溪水，花灯沿水路漂流。','引水入阵，七重光环托起瀑布。','随潮汐转动的星环为归舟引路。','云海之上，三重天轮照亮长街。']
  xs+='<p>'+words[k-9]+'</p>'
  if(!entry)xs+=action('lightWay',regions[k-9],'修为 +25，煞气至多减八。引路灯会留给后来人。')
  else{
   xs+=`<p>点灯人　<b>${escape(entry.name)}</b>　·　引路灯 ${count} / 5</p>`
   if(k===13){
    xs+=`<div class="beyond"><p>登临天外天　<small>借引路灯前往，按 F 飞回</small></p>
     <div>${skylights.map(({name},i)=>button('beyond'+i,name)).join('')}</div>
     <p>司天令　<small>${s.weatherUntil>s.time?weatherNames[s.weather]+'当令，稍后可再施令':'为同一山河的所有人改天象，持续六十息'}</small></p>
     <div>${weatherNames.map((name,i)=>button('edict'+i,name,s.weather===i?'active':'')).join('')}</div></div>`
   }
   if(count===1)xs+='<p>再点亮一处外境，即可从两地借光往来。</p>'
   for(const dest of sites.slice(9))if(dest.i!==k&&lit[dest.i])xs+=action('way'+dest.i,'借光去'+dest.name,escape(lit[dest.i].name)+' 所点的灯')
  }
  const next=sites.find(o=>o.i>=9&&o.i!==k&&!lit[o.i]&&(!skySite(o.i)||s.gate))
  if(next)xs+=onMap(next.i,'御剑去'+next.name)
  else if(!s.gate)xs+=onMap(1,'去玄天观打开云路')
  xs+=onMap(8,'返回天枢港')
 }else if(k===8){
  const roles=[['金衡','观势','常察药田涨落。每次拾光额外获得 3 点修为。'],['陆隐','追踪','感知最近的灵光，拾取距离由四丈增至九丈。'],['绛书','传讯','以六点修为燃灯，所有人拾光增益一分钟。']]
  xs+=`<div class="goldbar">${sigil}<strong>BINANCE</strong><span>四方金印　${s.seals} / 4</span></div>`
  xs+=action('beginRace','巡天试剑　·　五十六息','手动连穿五环，得 20 修为，替全境点一印。'+(s.best?' 最快 '+escape(s.best.name)+' '+s.best.seconds.toFixed(1)+' 秒。':''))
  xs+=action('seal',s.seals===4?'四印齐明 · 药田再生翻倍':'献一枚灵石　点亮金印','每印全员剑速 +8%，拾光修为 +1。献印者修为 +10。',!me.stone||s.seals===4)
  xs+=`<p class="sub">GMGN 三修　·　任选一道，随时可换　${button('all','看全貌','wideShot')}</p>`
  roles.forEach(([n,a,h],i)=>xs+=action('role'+i,n+'　'+a+(i===me.mentor?'　·　已习':''),h,false))
  if(me.mentor===2)xs+=action('beacon',s.signal?'传讯灯已亮':'燃灯传讯','全员拾光修为 +3',!!s.signal||me.qi<6)
  xs+=onMap(0,'去青枫渡采药')
 }else if(k===0){
  xs+=`<p>药田余 <b>${s.grass} / 12</b> 株。${remain()}。煞气越高，再生越慢。</p>`
  xs+=action('pick','剪叶采药','灵草 +2　煞气 +2',s.grass<2)+action('strip','连根拔取','灵草 +4　煞气 +18',s.grass<4)+action('plant','分株还田','消耗一株，药田长出两株。修为 +6，煞气 −7。',!me.herb||s.grass>10)+onMap(3,'携药去丹霞谷')+onMap(4,'去洗心泉净煞')
 }else if(k===1){
  xs+=s.gate?`<p>${escape(s.gate.name)} 修复了云阵。如今人人皆可御剑飞上悬空山。</p>`+action('lift','借阵登天','直抵悬空山'):action('repair','重燃云阵','消耗一枚灵石。全境开放高空，修为 +12。',!me.stone)
  if(!s.gate&&!me.stone)xs+=onMap(5,'去伏魔峰取灵石')
 }else if(k===2){
  xs+=s.sect?`<p>${escape(s.sect.by.name)} 开创了「${escape(s.sect.name)}」，已有 ${s.sect.students} 位传人。</p>`+action('learn',me.learned?'已得心法':'研习心法','此生拾光额外获得 4 点修为。',me.learned):`<p>在书院留下心法。书院会建起一座塔，后来者可以从中修习你的心法。</p>`+input('心法名','听松剑诀',8)+action('found','书院传法','需筑基与一枚灵石，修为 +12。',me.rank<1||!me.stone)
  xs+=action('school','前往宗门','拜师、开宗立派、收徒与亲征。')
 }else if(k===3)xs+=action('furnace','开炉炼丹','消耗两株灵草。看准火候按空格，修为 +19 或 +36。',me.herb<2)+onMap(0,'去青枫渡采药')
 else if(k===4)xs+=action('wash','引泉净煞','最多净去 24 煞气，获得至多 14 点修为。每十八息可施一次。',!s.sha)+onMap(0,'回药田查看')
 else if(k===5)xs+=s.hp?action('combat','迎战山魈','按 K 出剑。破绽时伤害翻倍。最后一击得灵石与额外修为。'):`<p>山魈已伏，约 ${Math.ceil(s.nextBeast-s.time)} 息后再现。</p>`
 else if(k===6)xs+=input('写给后来人的话',me.note,32)+action('write','刻下心愿','将刻文留在山中，其他玩家可在因果簿阅读。')+action('retire','在此归隐','结束这一世，山河与传承仍在。')
 else if(k===7)xs+=action('bless',me.blessing?'已悟剑意':'感悟剑意','寿元 +8，修为 +28。每生一次。',me.blessing)+action('thunder','引天雷','化神后积满 112 点修为，连过三重雷劫方可飞升。',me.rank!==4||me.qi<112)+onMap(6,'返回长明祠')
 panel(here.name,layer(),inv()+xs,'side'+(k===8?' port':''))
}
function atlas(){
 const project=(x,n,a,b)=>50+Math.sign(x)*(Math.min(Math.abs(x),n)*a+Math.max(0,Math.abs(x)-n)*b)
 const xy=(x,z)=>[clamp(project(x,104,.269,.046),2,98),clamp(project(z+13,148,.178,.051),2,98)],dot=(x,z)=>{const [u,v]=xy(x,z);return 'left:'+u+'%;top:'+v+'%'}
 const shapes=hills.map(([x,z,w,d,h],seed)=>{
  const [u,v]=xy(x,z),rx=xy(x+w,z)[0]-u,rz=xy(x,z+d)[1]-v,r=Math.min(rx,rz*1.61+.66),b=Math.min(rz,rx*1.93+.55)
  return [1.24,1,.78,.58,.38,.18].map((k,i)=>{
   const ring=Array.from({length:30},(_,m)=>{
    let a=m*Math.PI/15,s=k*(1+.147*Math.sin(a*5+seed)+.102*Math.cos(a*8+i*.54))
    return ((u+r*s*Math.cos(a))*8).toFixed(1)+','+((v+b*s*Math.sin(a))*5-k*2-i*h*.031).toFixed(1)
   }).join(' ')
   return `<polygon points="${ring}" stroke="#9bbd9b" stroke-opacity=".244" stroke-width=".76" fill="${i?'#9fae89':'#4e806a'}" fill-opacity="${i?.095:.216}"/>`
  }).join('')
 }).join('')
 const lit=s.beacons||{}
 let pins=sites.map((a,i)=>{
  const offset=i===8?[14,21]:i===0?[-10,-12]:i===6?[-8,3]:[0,0]
  return `<button class="pin ${i>=9?lit[i]?'lit':'outer':''} ${i===choose?'tracked':''}" data-go="to${i}" style="${dot(a.x+offset[0],a.z+offset[1])}" title="${a.hint}"><i>${i===8?sigil:a.tag}</i><b>${a.name}${skySite(i)&&!s.gate?' · 封':lit[i]?' · 明':''}</b></button>`
 }).join('')
 let lights=hoops.map(([x,y,z],i)=>s.orbs[i]>s.time?'':`<u class="${i>=originalLights?'seaLight':''}" style="${dot(x,z)}"></u>`).join('')
 const players=others.map(o=>`<mark title="${escape(o.name)}" style="${dot(o.x,o.z)}"></mark>`).join('')
 const top=`<div class="atlas"><svg viewBox="0 0 800 500" preserveAspectRatio="none">${shapes}</svg>${lights}${pins}${players}<mark class="self" style="${dot(p.x,p.z)};transform:rotate(${-p.yaw}rad)"></mark><i class="north">北</i></div>`
 panel('山河图',layer(),top+`<div class="legend"><span>青色为你　·　点击地名御剑前往　·　外境引路灯 ${Object.keys(lit).length} / 5</span><span>灵草 ${s.grass}/12　金印 ${s.seals}/4</span>${button('frontier','山海志','returning')}${button('south','回南浦','returning','回到入山时的渡口')}</div>`,'wide')
}
function render(){
 switch(page){
 case 'works':panel('天下工程',('第 '+s.frontier.tick+' 候　·　'+(location.hash==='#trade'?'独立试游，不存档':'已出力 '+(me.service||0)+' 次')),registerView(s.frontier,me),'workBook');stamp('read',engine.desk,me);return
 case 'mail':releasePage();releaseDialog=postOffice.render(modal,me,modalStatus,render);return
 case 'annals':releasePage();releaseDialog=historyBook.render(modal,me,closePage,modalStatus);return
 case 'school':releasePage();releaseDialog=orderPanel(modal,school,{...me,...p},s.frontier,trial,(op,v)=>{
  if(op==='redraw'){modalStatus='';render()}else perform(op,v)
 },closePage,modalStatus);return
 case 'power':releasePage();releaseDialog=powerBook(modal,power,p,me,(kind,id)=>{
  if(kind==='frontier'){show('frontier');if(s.frontier.cells[id]){modal.dataset.selected=id;render()}}
  else perform(kind,id)
 },closePage);return
 case 'scenic':releasePage();releaseDialog=scenicBook(modal,p,me,i=>perform('journey',i),closePage,()=>show('frontier'),modalStatus,s.frontier.discoveries);return
 case 'frontier':releasePage();releaseDialog=chartBook(modal,s.frontier,p,me,(a,v)=>a==='power'||a==='scenic'?show(a):perform(a,v),closePage,modal.dataset.selected,modalStatus);return
 case 'halls':releasePage();releaseDialog=directory(modal,me,i=>perform('visitHall',i),closePage);return
 case 'rite':releasePage();releaseDialog=openRitual(modal,halls[p.room],s,me,v=>engine.send('rite',v),closePage);return
 case 'map':return atlas()
 case 'spot':return spot()
 case 'name':return panel('题名入山','道号',me?`<p>此世道号为 ${escape(me.name)}。下一世可重取道号。</p>`+action('enter','回到山中'):input('为自己取个道号',draft||'沈鹤')+action('choose','落笔','至多九字'))
 case 'about':return panel('问山','关于此境','<p>一座以修仙、币安和 GMGN 社群为灵感的原创同人世界。所有修士均为虚构，灵石与金印仅在游戏内使用。未连接钱包或真实交易，无官方隶属关系。</p><p>角色原画与 Meshy 高模经 Blender 和实时渲染加工。题字采用马善政书体，图标来自 Lucide。</p>')
 case 'help':return panel('御剑指引','问山　·　行止',`<div class="help">${[['W / S','进退'],['A / D','飞行转向，步行横移'],['拖动鼠标','调整视野'],['滚轮','推拉镜头'],['空格 / Q','上升或下降'],['Shift','加速'],['N','山海志 · 跨洲远游'],['O','师徒来信 · 收徒、传功和相认'],['U','问山史记 · 本纪、世家、列传、前缘'],['T','宗门 · 拜师、开宗、出征'],['G','门中功课、引军、开战'],['Y','云上巨殿'],['L','势力图 · 交战中可御剑赴战'],['Z / X','助攻方或守方，本场不可换边'],['K / C','参战后施万剑诀或护山阵'],['V','背后、第一人称、环视'],['M','山河图，点选地点'],['P','收剑、落地或唤剑'],['B','天宫殿录，选殿登阶'],['0','开启或关闭声音'],['I','隐藏或恢复界面'],['F','启停自动御剑或出殿'],['E','进入当前地点'],['K','在伏魔峰出剑'],['R','炼化灵石或破境'],['J','查看因果与前世'],['Esc','关闭或暂停']].map(([k,t])=>`<div>${key(k)} ${t}</div>`).join('')}</div>
 <p>按 B 前往殿前，P 收剑，按住 W 从正门入殿。靠近殿主按 E 受试。走出大门后按 P 唤剑。高空中收剑可以继续凌空，按 Q 降落。</p>
 <p>飞近金色灵光可获得修为，每三点灵光凝出一枚灵石。满修为后按 R 破境。云阵开启后可登悬空山，化神再渡劫便能飞升。</p>
 <p>御剑十二秒过一年。翻阅面板或切到后台时，个人寿元暂停。${multi?'右上角同游可打开第二个角色，共用山河。':'从本地服务进入可与其他窗口同游。'}</p>
 ${action('quality',low?'画质 · 流畅':'画质 · 精细','点击切换画质与水面反射精度')}`,'guide')
 case 'pause':return panel('暂歇','山中无日月',action('close','继续修行')+action('help','查看操作')+action('home',trial?'离开试游':'回到山门',trial?'回到正式标题，试游进度不保留。':'此生保留，山河如故。'))
 case 'journal':{
  let rows=s.events.map(e=>`<article><time>山历 ${e.t} 年</time><div><b>${escape(e.who.name)}</b>　${escape(e.what)}${e.from?`<small>缘起　${escape(e.from.name)} · 第 ${e.from.uid} 位入山者</small>`:''}</div></article>`).join('')
  const wars=s.frontier?.diary?.map(e=>`<article><time>第 ${e.tick} 候</time><div>${escape(e.text)}</div></article>`).join('')
  let memorial=s.ancestors.map(a=>`<article><time>${a.age} 岁</time><div>${escape(a.name)}　${a.end}　${escape(a.note)}</div></article>`).join('')
  return panel('因果簿',layer(),`<p>金印 ${s.seals}/4　·　${s.gate?'云路由 '+escape(s.gate.name)+' 打开':'云路未通'}　·　${s.sect?escape(s.sect.name)+' 传人 '+s.sect.students:'书院无门派'}</p><div class="log">${wars?'<h3>此生战绩</h3>'+wars:''}${memorial?'<h3>先行者</h3>'+memorial:''}<h3>山中近事</h3>${rows}</div>`,'journal')
 }
 case 'retire':return panel('归隐山林','长明祠',`<p>归隐后，这一世的修为与行囊将留在山中。亲手修建的云路、宗门和金印仍由后人使用。此举无法撤回。</p>`+action('rest','了却此生')+action('spot','再走一程'))
 case 'end':return panel('此生已结','第 '+me.life+' 世　·　'+escape(me.dead),`<p>${escape(me.name)}　·　${realms[me.rank]}　·　${age(me)} 岁</p><p>${me.note?'「'+escape(me.note)+'」':''}</p><div class="log">${s.events.filter(e=>e.who.uid===me.uid).slice(1,6).map(e=>`<article><time>${e.age} 岁</time><div>${escape(e.what)}</div></article>`).join('')}</div><p>山河仍在。${s.seals} 方金印与${s.sect?'「'+escape(s.sect.name)+'」':'山间书院'}将伴随下一世。</p>${input('下一世的道号，可留空')}${action('next','再入轮回','从十六岁重新出发')}`)
 case 'cultivate':{
  const cap=costs[me.rank]
  return panel(escape(me.name),'第 '+me.life+' 世　·　'+realms[me.rank],face(0,'heroFace')+inv()+equipment(me,p,s.frontier.post)+`<p>${age(me)} 岁，寿元 ${me.limit} 岁。${me.mentor>=0?'随'+patrons[me.mentor]+'研习'+pathNames[me.mentor]+'。':''}${me.learned?'已得宗门心法。':''}</p>
  <p>拾光 ${me.seen} 次。再拾 ${3-me.seen%3} 次就能得到一枚灵石。</p>`+
  (me.rank<4?action('break','突破至'+realms[me.rank+1],`修为 ${me.qi} / ${cap}　·　寿元 +14` ,me.qi<cap):onMap(7,'去悬空山渡劫'))+action('spend','炼化灵石','灵石 −1，修为 +22。',me.stone<1)+action('mail','师徒来信','收徒、传功和相认')+onMap(3)+onMap(2)+onMap(6),'profileBook')
 }
 case 'meter':
  return panel(meter==='pill'?'候火成丹':'引雷渡劫',meter==='pill'?'丹霞谷':'第 '+(round+1)+' 道天雷',`<p>等白线进入金色区域，按空格或点击下方按钮。${meter==='pill'?'错过火候仍可得寻常灵丹。':'连续接住三道天雷后，此世飞升。'}</p><div class="scale"><b></b><i id="needle"></i></div>${action('hit',meter==='pill'?'收丹':'接雷','空格')}`)
 }
}
function inputVal(){return ($('text') as HTMLInputElement)?.value||''}
function go(i){
 if(skySite(i)&&!s.gate){tell('先去玄天观修复云阵');i=1}
 choose=i;closePage();mode='fly';flightSim.fly(i);refresh()
}
let returnBearing=8,returnZoom=6.38,returnPitch=0
async function perform(act,v:any=null){
 if(busy)return
 busy=true
 const r=await engine.send(act,v)
 busy=false;if(!r)return
 if(act==='freight'&&r.ok&&me.convoy&&v?.move==='help')following=me.convoy
 if(r.warp){
  following=act==='freight'&&s.frontier.guild.ships.some(q=>q.id===v?.id)?v.id:''
  if(r.warp.zone!=null&&p.zone==null){returnBearing=choose;returnZoom=p.zoom;returnPitch=p.pitch}
  flightSim.spawn(r.warp)
  if(act==='journey'&&v==='back'){p.zoom=returnZoom;p.pitch=returnPitch}
  else if(r.warp.zoom)p.zoom=r.warp.zoom
 }
 if(act==='school'&&v?.move==='engage'&&r.ok)flightSim.clear()
 if(act==='enter'||act==='next'){
  if(!me)return
  playing=true;flightSim.spawn(me);choose=8;startAt=performance.now();lastSeq=s.seq
  closePage();mode='fly';hud()
  if(me.dead)show('end')
  else if(s.frontier.echo)tell('前世尚有 '+s.frontier.echo+' 段旧缘 · 按 U 翻阅前缘')
  else if(me.away&&me.away.to-me.away.from>=4)tell('离山期间 '+me.away.fallen+' 宗覆灭，'+me.away.taken+' 次易主 · 按 U 查离山小纪')
  return
 }
 if(!playing)return
 if(page==='school'&&act==='school'&&!r.warp&&r.ok&&v?.move==='promote')delete modal.dataset.ordTab
 if(act==='school'&&v?.move==='leave'&&r.ok){
  delete modal.dataset.ordTab;delete modal.dataset.confirm
 }
 if(act==='mail'&&page==='mail'){
  if(r.ok&&['accept','invite','teach'].includes(v.move)){postOffice.ask('inbox');return}
  modalStatus=r.msg;render();refresh();return
 }
 if(act==='mail'&&r.ok&&v.move==='invite'){show('mail');return}
 if(act==='battle'){
  if(!r.ok)tell(r.msg)
  refresh();return
 }
 if(r.ok){
  if(['break','ascend','lift','seal','found','lightWay','way'].includes(act)||act==='cross'&&!me.race){sound.win();view.cast(act==='ascend'||act==='lift')}
  else if(act==='strike')sound.strike()
  else if(!r.warp)sound.ping()
  view.flash(act==='strike')
 }
 if(me.dead){show('end');return}
 if(r.ok&&act==='break'){closePage();tell(r.msg);return}
 if(r.warp){closePage();choose=me.race?8:(act==='journey'&&v==='back'?returnBearing:act==='visitHall'?13:r.warp.site??7);mode='fly';tell(r.msg)}
 else if(page&&act!=='orb'){
  if(page==='meter'){meter=null;page='spot'}
  modalStatus=r.msg;render()
 }else if(r.msg)tell(r.msg)
 refresh()
}
let hitStart=0
function cycle(t){return .5-.5*Math.cos((t-hitStart)*(.0039+round*.0007))}
function release(){
 if(!meter||busy)return
 const pass=Math.abs(cycle(performance.now())-.5)<=.136
 if(meter==='pill'){meter=null;perform('pill',pass);return}
 if(!pass){show('spot');span('message','雷势已散，可再次引雷');return}
 round++;view.cast(true)
 if(round===3){meter=null;perform('ascend',3);return}
 sound.ping();hitStart=performance.now();render()
}
function excursion(){
 if(me.race||inside(p)||flightSim.guiding>=0||s.frontier.march)return
 const q=direction(p,me)
 if(!q||p.zone!=null)return q
 const local=province(p.x,p.z)
 if(flightSim.seeking||!local||Math.hypot(local.x-p.x,local.z-p.z)>124)return q
}
function act(id){
 if(ready&&industry(id))return
 if(following&&['auto','sword','vista','halls','port'].includes(id))dropShip()
 if(!id||!ready||busy&&['enter','next'].includes(id))return
 if(playing&&me?.race&&!me?.dead&&['mail','annals','school','order','vista','halls','frontier','power','map','port','auto','interact','cultivate','strike','perspective'].includes(id)){
  if(id==='auto')perform('stopRace');else tell('巡天试剑中 · 按 F 可退出')
  return
 }
 if(playing&&!me?.dead&&!page&&p.zone==null&&id==='auto'){
  if(flightSim.seeking){flightSim.clear();return}
  const a=excursion()
  if(a&&!a.done&&!a.near){flightSim.seek(a.goal);mode='fly';return}
 }
 if(playing&&!me?.dead&&id==='interact'&&!page){
  const a=excursion()
  if(a){
   if(a.near&&(!a.done||a.link>=0))perform('journey',a.done?8+a.link:'light')
   else tell(a.prompt)
   return
  }
 }
 if(playing&&!me?.dead&&p.zone!=null){
  if(id==='auto'){perform('journey','back');return}
  if(id==='frontier'){show('scenic');return}
  if(['school','order','vista','halls','power','map','port','cultivate','strike'].includes(id)){tell('按 F 返回出发处后再操作');return}
 }
 if(/^pupil[0-9]+$/.test(id)){show('mail',+id.slice(5));return}
 if(/^person[0-9]+$/.test(id)){show('annals',+id.slice(6));return}
 if(id.startsWith('to')&&/^to\d+$/.test(id)){go(+id.slice(2));return}
 if(/^edict[0-5]$/.test(id)){perform('edict',+id.slice(-1));return}
 if(/^beyond[0-3]$/.test(id)){perform('beyond',+id.slice(-1));return}
 if(/^way(9|1[0-3])$/.test(id)){perform('way',+id.slice(3));return}
 if(id.startsWith('role')){view.observe(+id.slice(4));if(me.mentor===+id.slice(4))return;perform('mentor',+id.slice(4));return}
 switch(id){
 case 'foldInk':foldInk=!foldInk;storage.set('foldInk',foldInk?'yes':'no');refresh();break
 case 'annals':show('annals');break
 case 'lettersDemo':location.hash='letters';break
 case 'mail':show('mail');break
 case 'training':location.hash='battle';break
 case 'wild':location.hash='wild';break
 case 'order':campaignOrder();break
 case 'vista':perform('school',{move:'vista'});break
 case 'school':case 'power':case 'frontier':case 'scenic':show(id);break
 case 'inside':location.hash='hall';break
 case 'halls':show(id);break
 case 'sword':mode='fly';flightSim.dismount();refresh();break
 case 'visit':location.hash='sky';break
 case 'enter':perform('enter',draft||'沈鹤');break
 case 'next':perform('next',inputVal());break
 case 'choose':draft=inputVal().trim().slice(0,9);closePage();title();break
 case 'close':closePage();break
 case 'sound':toggleSound();break
 case 'quality':low=!low;storage.set('quality',low?'low':'high');view.quality(low);render();break
 case 'all':view.observe(-1);return
 case 'port':if(distance(p,sites[8])<8.4){selected=8;show('spot')}else go(8);break
 case 'help':case 'map':case 'name':case 'cultivate':case 'journal':case 'about':case 'retire':case 'spot':show(id);break
 case 'perspective':if(inside(p)){mode=mode==='first'?'fly':'first';flightSim.clear();refresh();break}mode=mode==='fly'?'first':mode==='first'?'portrait':'fly';p.orbit=Math.PI;flightSim.clear();refresh();break
 case 'auto':if(inside(p)){mode='fly';flightSim.leave();refresh();break}if(flightSim.guiding>=0)flightSim.clear();else go(choose);break
 case 'cancel':flightSim.clear();refresh();break
 case 'interact':if(p.walk&&skyStep(p.x,p.y,p.z,s.frontier)){show('school');break}if(province(p.x,p.z)){show('frontier');break}if(inside(p)){if(talking(p))show('rite');else tell(courtStatus(p).text);break}if(courtStatus(p)&&!p.walk&&!p.hidden){act('sword');break}if(arrived>=0){selected=arrived;show('spot')}else tell('飞近地点八丈内，按 E 交互');break
 case 'invite':window.open(location.origin+'/?guest','_blank','noopener');break
 case 'home':if(trial){location.hash='';return}playing=false;closePage();flightSim.spawn(origin());title();engine.sync();break
 case 'write':case 'found':perform(id,inputVal());break
 case 'furnace':case 'thunder':showMeter(id);break
 case 'hit':release();break
 case 'combat':closePage();break
 default:perform(id)
 }
}
function showMeter(id){round=0;modalStatus='';hitStart=performance.now();page='meter';meter=id==='thunder'?'thunder':'pill';render()}

const bindings={KeyO:'mail',KeyU:'annals',KeyT:'school',KeyG:'order',KeyY:'vista',KeyL:'power',KeyN:'frontier',KeyB:'halls',KeyP:'sword',KeyE:'interact',KeyR:'cultivate',KeyF:'auto',KeyJ:'journal',KeyM:'map',KeyH:'help',KeyK:'strike',KeyV:'perspective'}
const moves=new Set(['ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD','Space','ShiftLeft','ShiftRight','KeyQ'])
document.addEventListener('keydown',e=>{
 if(e.isComposing||!ready||e.altKey||e.ctrlKey||e.metaKey)return
 const k=e.code
 if(k==='Escape'){
  e.preventDefault()
  if(document.body.classList.contains('unframed')){document.body.classList.remove('unframed');return}
  if(page)closePage();else if(playing)show('pause')
  return
 }
 if(page==='annals'&&e.target instanceof HTMLInputElement)return
 if(page==='school'&&(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)){
  if(!e.isComposing&&k==='Enter'&&(e.target as HTMLInputElement).dataset.choice==='name')modal.querySelector<HTMLButtonElement>('[data-order="found"]')?.click()
  return
 }
 if(e.target instanceof HTMLInputElement){
  if(k==='Enter')act(page==='end'?'next':page==='name'?'choose':selected===2?'found':'write')
  return
 }
 if(e.repeat)return
 if(playing&&(!page||page==='works')&&/^Digit[1-7]$/.test(k)){
  const n=Number(k.slice(5))
  if(n<=4||location.hash==='#trade'&&(n===5||page==='works')){
   e.preventDefault();act(['','job1','job2','job3','works','step','buyVolume','sellVolume'][n]);return
  }
 }
 if(page){
  if(page==='meter'&&k==='Space'){e.preventDefault();release()}
  else if(page==='frontier'&&k==='KeyL'||page==='power'&&k==='KeyN'){e.preventDefault();act(bindings[k])}
  else if(page==='scenic'&&k==='KeyN'||bindings[k]===page||k==='KeyE'&&page==='spot'){e.preventDefault();closePage()}
  return
 }
 if(!playing){if(k==='Enter'){e.preventDefault();act('enter')}return}
 if(k==='KeyI'){document.body.classList.toggle('unframed');return}
 if(fieldHud?.issue(k)){e.preventDefault();return}
 if(moves.has(k)){
  e.preventDefault()
  if(mode==='portrait')mode='fly'
  if(following)dropShip()
  flightSim.steer(k)
 }else if(bindings[k]){e.preventDefault();act(bindings[k])}
})
document.addEventListener('keyup',e=>flightSim.keys.delete(e.code))
modal.addEventListener('cancel',e=>{if(skyTour)return;e.preventDefault();closePage()})
document.addEventListener('click',e=>{
 if(skyTour)return
 const b=(e.target as Element).closest<HTMLButtonElement>('button[data-go]')
 if(b){b.blur();act(b.dataset.go)}
 else if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePage()}
})
canvas.addEventListener('pointerdown',(e:PointerEvent)=>{
 if(page||!playing)return
 flightSim.manualView();aiming=true;canvas.setPointerCapture(e.pointerId)
 if(flightSim.guiding>=0)flightSim.clear()
})
for(const id of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(id,()=>aiming=false)
canvas.addEventListener('pointermove',(e:PointerEvent)=>{
 if(!aiming||page||!playing)return
 if(mode==='portrait')p.orbit-=e.movementX*.01
 else {p.yaw-=e.movementX*.0058;p.pitch=clamp(p.pitch-e.movementY*.004,-1.13,1.05)}
})
canvas.addEventListener('wheel',(e:WheelEvent)=>{if(playing&&!page)p.zoom=clamp(p.zoom+e.deltaY*.009,4.86,11.5)})
addEventListener('blur',()=>{aiming=false;flightSim.keys.clear()})
document.addEventListener('visibilitychange',()=>{sound.hide(document.hidden);if(document.hidden)flightSim.clear()})
function loop(now){
 const dt=clamp((now-lastTime)/1000,0,.085);lastTime=now
 if(!document.hidden){
  if(s.frontier)s.frontier.motion=s.frontier.time+clamp((now-syncAt)*.001,0,.55)
  if(playing&&!page&&!me.dead){
   if(following&&sailAlong(s.frontier,p,following)){
    p.v=0;p.forward=0
   }else{following='';flightSim.move(dt,s)}
   if(!busy&&me.race&&distance(p,course[me.race.leg])<4.76){
    perform('cross',me.race.leg)
   }else if(p.zone==null&&!inside(p)&&now>readyPick&&!busy){
    const i=hoops.findIndex(([x,y,z],n)=>s.orbs[n]<=s.time&&distance(p,{x,y,z})<(me.mentor===1?8.8:4.16))
    if(i>=0){readyPick=now+321;perform('orb',i)}
   }
  }
  view.draw(dt,p,s,playing?(page==='rite'?'audience':page==='spot'&&selected===8?'harbor':mode):'title',playing?others:[],playing?me:null)
  sound.frame(dt,playing&&!me.dead?p:null,s.frontier,me?.uid,!!page,s,view.listenerAxes,view.seconds)
  if(meter&&$('needle'))$('needle').style.left=100*cycle(now)+'%'
  if(playing&&now-lastUI>75){refresh();lastUI=now}
 }
 requestAnimationFrame(loop)
}
let lastTime=0
const isSky=()=>['#forest','#cliff','#wild','#battle','#vein'].includes(location.hash)||/^#(?:reach-(?:[1-9]|10|11)|court-[1-8]|sky(?:-[1-8])?|hall(?:-(?:[1-9]|[12][0-9]|3[0-5]))?)$/.test(location.hash)
const skyTour=isSky()
addEventListener('hashchange',()=>{if(skyTour||isSky()||trial||['#trade','#letters','#annals','#sect','#palace'].includes(location.hash))location.reload()})
async function start(){
 if(skyTour){
  view=await createView(canvas)
  if(low)view.quality(true)
  startTour(view,canvas,app)
  $('backToGame').insertAdjacentHTML('beforebegin',speaker())
  const audioButton=app.querySelector<HTMLButtonElement>('button[data-go=sound]')
  audioButton.onclick=()=>{toggleSound();audioButton.blur()};syncSound()
  $('loading').remove()
  return
 }
 engine=await connect(read,update,tell)
 view=await createView(canvas)
 if(low)view.quality(true)
 flightSim.setSolids(view.solids)
 ready=true;title();lastTime=performance.now();loop(lastTime)
 if(trial){
  await perform('enter','沈鹤')
  if(location.hash==='#trade')await industry('job1')
  else if(location.hash==='#letters')show('mail')
  else if(location.hash==='#annals')show('annals')
  else if(location.hash==='#palace')await perform('school',{move:'vista'})
  else show('school')
 }
 $('loading').remove()
}
start().catch(e=>{console.error(e);$('loading').innerHTML='<p>场景加载失败，请用启用 WebGL 2 的桌面浏览器重新打开。</p>'})

