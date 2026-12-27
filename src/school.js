import {refused} from './history.js'
import {syncRanks} from './lives.js'
import {muster} from './roster.js'
export {muster} from './roster.js'
import {found as charter,log,occupied,defender,contest,reconcile} from './sects.js'
import {stairTop,isRoyal} from './monuments.js'
import {adjacent,code,plan,province,randomAt} from './geography.js'
import {found as settle} from './society.js'
import {timeOf,cohort,place,theatre} from './battle.js'

const {min,max,ceil,floor,hypot,atan2}=Math
export const ranks=['外门弟子','内门弟子','真传弟子','长老','掌门']
export const crafts=['剑修','阵师','符师']
export const virtues=['剑道','丹道','守御','传道','商道','征伐','禅修','御灵']
export const rites=[
 ['巡守山门',-52,'查验行商，运粮入库',1],
 ['演武击鼓',-26,'召集散修，传授剑诀',2],
 ['温养灵脉',7,'以身引气，充实灵府',3],
 ['授印问剑',41,'校阅弟子，接掌宗印',4]
]
const coord=r=>code(r.i,r.j)
const ok=(msg,warp=undefined)=>({ok:true,msg,warp}),fail=msg=>({ok:false,msg})
function travel(p,warp,msg){
 Object.assign(p,warp);delete p.overlook
 return ok(msg,warp)
}
function schoolGate(p,k,msg){
 const m=place(k)
 return travel(p,{x:m.x-66,z:m.z,y:m.base+2.65,yaw:-Math.PI/2,pitch:.025,walk:false,port:null,hidden:false,room:null,overlook:true},msg)
}
export function taskInfo(w,p){
 const a=p?.school,g=w.dynasty.groups[a?.id]
 if(!g||a.level>=4)return null
 const m=place(g.seat),[name,dx,desc,gain]=rites[a.level]
 return {name,desc,gain,x:m.x+dx,y:m.base+2.4,z:m.z,at:m.name,pass:a.done||a.merit>=(a.level+1)*(a.level+2)/2}
}
export function missionDistance(p,t){return p.room!=null?Infinity:hypot(p.x-t.x,p.z-t.z,p.y-t.y)}
function vacant(w,p){
 const candidates=new Map(),home=p.room==null?province(p.x,p.z):null
 const offer=m=>{
  const r=w.cells[m.id]
  if(!r?.owner&&!r?.keeper&&(!r||!r.people||r.vacant<=w.tick||!r.vacant))
   candidates.set(m.id,{id:m.id,name:m.name,land:m.climate.land})
 }
 if(home)offer(home)
 for(const id of w.order)if(w.cells[id].owner)for(const m of adjacent(place(id)))offer(m)
 if(!candidates.size)for(const id of w.order)for(const m of adjacent(place(id)))offer(m)
 return [...candidates.values()].slice(0,16)
}
function targets(w,g){
 const d=w.dynasty,locked=occupied(w),items=[]
 for(const id of w.order){
  const q=w.cells[id],m=place(id)
  if(!q.people||q.owner===g.id&&q.keeper===g.id)continue
  const kind=q.owner===g.id?'复脉':q.keeper===g.id?'攻城':'夺脉'
  const other=defender(w,q,kind)||q
  const foe=d.groups[kind==='攻城'?q.owner:q.keeper||q.owner]
  const held=locked.has(id)||locked.has(coord(other))
  items.push({id,name:m.name,kind,hold:coord(other),enemy:foe?.name||'无宗驻守',num:foe?other.guard*cohort:0,city:q.city,vein:q.vein,held,
   price:kind==='攻城'?8:kind==='复脉'?3:5,food:kind==='攻城'?12:kind==='复脉'?7:8,
   priority:+held*20+(kind==='攻城'?0:kind==='复脉'?1:foe?2:3),dist:hypot(m.x-place(g.seat).x,m.z-place(g.seat).z)})
 }
 return items.sort((a,b)=>a.priority-b.priority||a.dist-b.dist)
}
function campInfo(w,r){
 const g=w.dynasty.groups[r.owner],held=occupied(w).has(coord(r))
 const available=min(5,26-r.guard,floor((r.food-12)/2),g.energy-8)
 return {id:coord(r),name:plan(r.i,r.j).name,held,guard:r.guard,food:r.food,ore:r.ore,herd:r.herd,roster:muster(r),hire:held?0:max(0,available)}
}
export function schoolBook(w,p){
 const d=w.dynasty,g=d.groups[p.school?.id]
 const out={serial:d.serial,tick:w.tick,groups:Object.values(d.groups).map(a=>({
  id:a.id,name:a.name,master:a.master,seat:place(a.seat).name,style:a.style,chief:!!a.chief,guard:w.cells[a.seat].guard
 })),open:vacant(w,p)}
 if(!g)return out
 const mine=w.order.filter(k=>w.cells[k].owner===g.id).sort((a,b)=>+(b===g.seat)-+(a===g.seat))
 return {...out,g,camps:mine.map(id=>campInfo(w,w.cells[id])),mines:w.order.filter(id=>w.cells[id].keeper===g.id).length,
  fronts:g.chief===p.uid?targets(w,g):[],battle:Object.values(d.wars).find(b=>b.leader===p.uid)?.site,
  history:d.events.filter(a=>a[3].includes(g.name)).slice(0,6)}
}
function release(w,p,g){
 const d=w.dynasty
 if(d.marches?.[p.uid])delete d.marches[p.uid]
 if(g?.chief===p.uid){
  delete g.chief
  g.master=w.ink?.people[w.ink.heads[g.id]]?.name||w.cells[g.seat].clan;g.action='接掌'
  log(w,w.cells[g.seat],'传位',p.name+'卸下宗印，'+g.master+'接掌'+g.name,true)
 }
 delete p.school
}
export function reconcilePlayer(w,p){
 if(!p?.school)return
 const g=w.dynasty.groups[p.school.id]
 if(p.dead||!g){
  if(!p.dead)p.oldSchool=p.school.name
  release(w,p,g)
 }
}
function swear(p,g,chief=false){
 p.school={id:g.id,name:g.name,level:chief?4:0,merit:0,done:false}
 delete p.oldSchool
 if(chief){g.master=p.name;g.chief=p.uid}
}
function command(w,p,g,a,v){
 const d=w.dynasty,t=timeOf(w),army=d.marches?.[p.uid]
 const busy=Object.values(d.wars).some(b=>b.leader===p.uid)
 if(v.move==='recall'){
  if(!army)return fail('当前没有出行的剑阵')
  delete d.marches[p.uid];g.action='回师'
  log(w,w.cells[army.from],'回师',g.name+'收兵，弟子归山')
  return schoolGate(p,army.from,'弟子已归山，出发时所用粮灵不返还')
 }
 if(v.move==='engage'){
  if(!army||army.id!==v.id||t>=army.until)return fail('军令已过期')
  if(p.room!=null||hypot(p.x-army.x,p.z-army.z,p.y-army.y)>145)return fail('请率队抵近目标至 145 丈内')
  const r=w.cells[army.from],q=w.cells[army.site],reserved=occupied(w,p.uid)
  if(!r||!q?.people||r.owner!==g.id||q.owner!==army.owner||q.keeper!==army.keeper||r.guard<army.n||
    [army.from,army.site,army.hold].some(id=>reserved.has(id))||coord(defender(w,q,army.kind)||q)!==army.hold)return fail('战局已变，请回师重整')
  delete d.marches[p.uid]
  const defeated=new Map()
  contest(w,{who:g,from:r,target:q,kind:army.kind,owner:q.owner,keeper:q.keeper,leader:p.uid,
   deployed:army.n,paid:true,squads:muster(r).slice(0,army.n).map(row=>row[1])},defeated)
  if(defeated.size)reconcile(w,defeated)
  syncRanks(w)
  const b=d.wars[army.site]
  if(!b)return ok(d.events[0][3])
  return travel(p,theatre(b),'两军交锋 · K 万剑诀　C 护山阵')
 }
 if(army||busy)return fail('亲征尚未结束')
 const r=Object.hasOwn(w.cells,v.from)&&w.cells[v.from]
 if(!r||r.owner!==g.id||typeof v.from!=='string')return fail('请选择本宗的驻地')
 const info=campInfo(w,r)
 if(info.held)return fail('此处正在交战或整军')
 if(v.move==='hire'){
  const n=info.hire
  if(!n)return fail(r.guard>=26?'本洲已满编':'需保留 12 粮与 8 灵，可先筹粮聚气')
  if(!Number.isInteger(v.craft)||!crafts[v.craft])return fail('请选择授业方向')
  r.food-=2*n;g.energy-=n;r.guard+=n;d.tally.recruited+=n
  syncRanks(w)
  const list=muster(r)
  for(const row of list.slice(-n))row[1]=v.craft
  log(w,r,'收徒',g.name+'在'+info.name+'新收'+n*cohort+'名'+crafts[v.craft])
  return ok(list.at(-n)[0]+'等 '+n*cohort+' 名弟子入门')
 }
 if(v.move==='supply'){
  if(a.next>t)return fail('正在运送物资，还需 '+ceil(a.next-t)+' 秒')
  if(r.levied===w.tick)return fail('本候已经筹过物资了')
  const game=r.herd>=8&&r.food<=152,ore=r.ore>=2&&r.keeper===r.owner&&g.energy<=114
  if(!game&&!ore)return fail('需要至少八头猎物或自有灵脉的两份矿石，并留出仓位')
  if(game){r.herd-=4;r.food+=8}
  if(ore){r.ore-=2;g.energy+=6}
  r.levied=w.tick;a.next=t+8;d.serial++
  return ok([game?'猎物 −4，粮食 +8':'',ore?'矿石 −2，灵气 +6':''].filter(Boolean).join(' · '))
 }
 if(v.move!=='depart')return fail('请重拟军令')
 const target=targets(w,g).find(x=>x.id===v.site)
 if(!target||target.held||v.kind!==target.kind)return fail('战局已变，请重新选择目标')
 if(!Number.isInteger(v.n)||v.n<3||v.n>min(26,r.guard))return fail('每次可带 3 至 26 队，不能超过驻军')
 if(r.food<target.food||g.energy<target.price)return fail('粮灵不足，先在驻地筹粮聚气')
 const q=w.cells[target.id],dest=place(target.id),home=place(v.from)
 r.food-=target.food;g.energy-=target.price
 const yaw=atan2(home.x-dest.x,home.z-dest.z)
 const m={id:p.uid+'@'+d.serial,uid:p.uid,group:g.id,from:v.from,site:target.id,kind:target.kind,name:target.name,
  x:dest.x,z:dest.z,y:dest.base+50,hold:target.hold,owner:q.owner,keeper:q.keeper,n:v.n,until:t+max(300,ceil(hypot(home.x-dest.x,home.z-dest.z)/35)+90)}
 ;(d.marches??={})[p.uid]=m
 g.action='亲征 · '+target.name
 log(w,r,'出征',p.name+'率'+g.name+v.n*cohort+'名弟子前往'+target.name+target.kind,true)
 return travel(p,{x:home.x,z:home.z+150,y:home.base+297,yaw,pitch:-.12,
  room:null,walk:false,hidden:false,port:null,overlook:true},'剑阵已成 · 按 G 引军前往'+target.name)
}
export function actSchool(w,p,v){
 if(!p||p.dead||p.race||!v||typeof v.move!=='string')return fail('当前不能处理宗门事务')
 reconcilePlayer(w,p)
 const d=w.dynasty,a=p.school,g=d.groups[a?.id],seat=w.cells[g?.seat]
 const sworn=Object.values(d.wars).some(b=>b.members[p.uid])
 if(v.move==='vista'){
  if(d.marches?.[p.uid])return fail('领军时不能借道，按 T 收兵')
  const here=province(p.x,p.z)
  const atCourt=here&&p.room==null&&p.y>here.base+183&&hypot(p.x-here.x,p.z-here.z)<320&&isRoyal(here,w.cells[here.id],d.groups[w.cells[here.id]?.owner]?.seat===here.id)
  const m=atCourt?here:place(g?.seat||w.order.find(k=>w.cells[k].owner)||'2,0')
  const title=d.groups[w.cells[m.id]?.owner]?.name||'九阙天廷'
  if(w.cells[m.id].owner&&!w.cells[m.id].palace){w.cells[m.id].palace=true;d.serial++}
  if(p.room==null&&p.y>m.base+183&&province(p.x,p.z)?.id===m.id&&w.cells[m.id].owner){
   const z=m.z-39
   return travel(p,{x:m.x,z,y:stairTop(m,z),yaw:0,pitch:.21,room:null,walk:true,hidden:true,port:null,overlook:true},title+'天阶 · W 登阶　E 宗门议事　P 唤剑')
  }
  return travel(p,{x:m.x,z:m.z+251,y:m.base+299,yaw:0,pitch:.073,room:null,walk:false,hidden:false,port:null,overlook:true},title+' · 飞向主殿，或按 Y 落在天阶')
 }
 if(v.move==='join'){
  if(refused(w,p,v.id))return fail('与此宗有前世旧怨，请按 U 翻阅前缘并化解')
  if(g)return fail('此生已有师承，请先出师')
  const clan=Number.isSafeInteger(v.id)&&d.groups[v.id]
  if(!clan||sworn)return fail('宗门已散或此战尚未结束')
  w.cells[clan.seat].palace=true;swear(p,clan);log(w,w.cells[clan.seat],'入门',p.name+'拜入'+clan.name+'，为外门弟子')
  return schoolGate(p,clan.seat,'已入'+clan.name+' · 前往山门，按 G 巡守')
 }
 if(v.move==='found'){
  if(g)return fail('请先辞别师门再立新宗')
  const name=typeof v.name==='string'?v.name.trim():''
  if(!/^[\p{Script=Han}A-Za-z0-9]{2,8}$/u.test(name))return fail('宗名限 2 至 8 个汉字、字母或数字')
  if(Object.values(d.groups).some(x=>x.name===name))return fail('山中已有同名宗门')
  if(!Number.isInteger(v.style)||!virtues[v.style])return fail('请选择立派之道')
  if(sworn||!vacant(w,p).some(h=>h.id===v.site)||occupied(w).has(v.site))return fail('此地不可立派或交战尚未结束')
  if(!p.stone&&p.qi<12)return fail('开山需要一枚灵石或 12 修为')
  const r=settle(w,place(v.site))
  // A founding party brings its households, seed rice and waterworks.
  r.people=max(r.people,26);r.houses=max(r.houses,5);r.fields=max(3,r.fields)
  r.food=max(90,r.food);r.wood=max(r.wood,23);r.water=max(46,r.water);r.vacant=0
  const clan=charter(w,r,{name,style:v.style,chief:p.name})
  if(!clan)return fail('山门未成，请重新择址')
  if(p.stone)p.stone--;else p.qi-=12
  r.palace=true;clan.energy=44;swear(p,clan,true);syncRanks(w)
  return schoolGate(p,clan.seat,name+'开山 · 按 T 收徒点兵')
 }
 if(!g)return fail('请先选择师门')
 if(v.move==='leave'){
  if(d.marches?.[p.uid]||sworn)return fail('请先回师或待战事结束')
  release(w,p,g);return ok('已辞别'+g.name+'，可自立新宗')
 }
 if(v.move==='return'&&!d.marches?.[p.uid])return schoolGate(p,g.seat,'已回'+g.name)
 if(v.move==='rite'){
  const task=taskInfo(w,p)
  if(!task||a.done||v.level!==a.level)return fail('此阶功课已成')
  if(missionDistance(p,task)>9)return fail('靠近'+task.name+'至九丈内')
  if(!a.level)seat.food=min(160,seat.food+14)
  if(a.level===1)seat.apprentices=min(8,seat.apprentices+4)
  if(a.level===2)g.energy=min(120,g.energy+12)
  if(a.level===3){seat.food=min(160,seat.food+38);g.energy=min(120,g.energy+21)}
  a.merit+=task.gain;a.done=true;p.qi+=task.gain;d.serial++
  return ok(task.name+' · 门功 +'+task.gain+'　按 G 晋升'+ranks[a.level+1])
 }
 if(v.move==='promote'){
  if(!taskInfo(w,p)?.pass||v.level!==a.level)return fail('门功未足或品阶已变')
  if(a.level===3&&g.chief)return fail('同门已先接掌宗印，可留任长老或自立山门')
  a.level++;a.done=false
  if(a.level===4){seat.palace=true;g.master=p.name;g.chief=p.uid;g.action='掌门亲理'}
  log(w,seat,'晋升',p.name+'升任'+g.name+ranks[a.level],a.level===4)
  return ok('晋为'+ranks[a.level]+(a.level===4?' · 按 T 检阅门人':''))
 }
 if(g.chief!==p.uid||a.level!==4)return fail('唯有掌门可发此令')
 return command(w,p,g,a,v)
}

