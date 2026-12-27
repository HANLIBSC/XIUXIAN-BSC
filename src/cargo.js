import {adjacent,coastHeight,plan,randomAt} from './geography.js'
import {inscribe} from './lives.js'
const {floor,ceil,round,max,min,sin,PI,hypot}=Math
const map=k=>plan(...k.split(',').map(Number))
const pair=(a,b)=>[a,b].sort().join('/')
const d=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const stamp=w=>w.tick*30+w.carry
const fail=msg=>({ok:false,msg})
export const distanceToJob=d
export const blocked=(w,k)=>!w.cells[k]?.people||w.cells[k].blocked>w.tick||!!w.dynasty.wars[k]
export const office=w=>w.guild??={ships:[],bridges:{},active:[],cities:[],next:0,ledger:[],claims:{},
 money:{buy:0,sell:0,levy:0,works:0,spent:0,world:0,creators:0,operations:0,reserve:0},traffic:0}
// All quantities use integer hundredths of a simulated quote unit. Split the
// cumulative levy, so rounding never leaks funds or rewards fragmented orders.
export function simulate(w,side,cents){
 if(!['buy','sell'].includes(side)||!Number.isSafeInteger(cents)||cents<0||cents>100000000)return
 const m=office(w).money
 m[side]+=cents
 const tax=floor(cents/100)
 m.levy+=tax
 const share=p=>floor(m.levy*p/100)
 m.works=share(35);m.creators=share(15);m.operations=share(15);m.reserve=share(10)
 m.world=m.levy-m.works-m.creators-m.operations-m.reserve
 return tax
}
function note(w,text){
 const a=office(w).ledger
 a.unshift([w.tick,text]);a.length=min(a.length,7)
}
const own=(g,k)=>g.bridges[k]
const code=r=>r.i+','+r.j
const cost={wood:4,ore:2,food:2}
export const loadText=o=>['wood','ore','food'].map((k,i)=>o[k]?['木','矿','粮'][i]+o[k]:'').filter(Boolean).join(' · ')
const safe=(r,k)=>max(0,(r[k]||0)-({food:18,wood:14,ore:2})[k])
function send(w,a,b,load,site){
 const g=office(w),r=w.cells[a],line=pair(a,b),bridge=own(g,line)
 if(g.ships.length>=24||blocked(w,a)||blocked(w,b)||Object.keys(load).some(k=>safe(r,k)<load[k]))return false
 const road=bridge||route(a,b)
 const fast=bridge?.stage===8
 for(const k in load)r[k]-=load[k]
 const ship={id:'s'+(++g.next),a,b,load,site,line,start:w.tick*30,end:(w.tick+(fast?1:2))*30,
  y:max(192,road.y+22),guard:{},risk:fast?0:min(56,10+r.wolves*2),from:map(a).name,to:map(b).name}
 g.ships.push(ship);r.trade=b;r.shipped=w.tick
 note(w,ship.from+'发船，运往'+ship.to+' · '+loadText(load))
 return true
}
const heights=new Map()
function route(a,b){
 const src=map(a),dst=map(b),key=pair(a,b)
 const X=dst.x-src.x,Z=dst.z-src.z,len=hypot(X,Z),dx=X/len,dz=Z/len
 let y=heights.get(key)
 if(!y){
  y=max(src.base,dst.base)+54
  for(let l=75;l<len-61;l+=12)for(const h of [-34,0,34])
   y=max(y,coastHeight(src.x+dx*l-dz*h,src.z+dz*l+dx*h)+24)
  if(heights.size>512)heights.clear()
  heights.set(key,ceil(y))
 }
 return {a,b,id:key,x:src.x+dx*87,z:src.z+dz*87,dx,dz,len:len-174,y:y>111&&y<184?184:ceil(y)}
}
export function shipPose(s,t){
 const A=map(s.a),B=map(s.b),L=hypot(A.x-B.x,A.z-B.z),dx=(B.x-A.x)/L,dz=(B.z-A.z)/L
 const v=max(0,min(1,(t-s.start)/(s.end-s.start))),u=74+(L-148)*v
 const lane=24+sin(v*PI)*12
 return {x:A.x+dx*u-dz*lane,z:A.z+dz*u+dx*lane,y:s.y+sin(PI*v)*12+sin(t*.88)*.64,dx,dz,v}
}
export function workPose(b){
 if(b.kind==='city')return b
 const n=b.len*b.stage/8
 return {x:b.x+b.dx*n,z:b.z+b.dz*n,y:b.y,dx:b.dx,dz:b.dz}
}
export function perch(v,kind){
 const city=kind==='city',ship=kind==='ship',side=ship?29:city?10:17,back=ship?10:city?19:21
 const x=v.x-v.dx*back-v.dz*side,z=v.z-v.dz*back+v.dx*side
 return {x,z,y:max(coastHeight(x,z)+5,v.y+(ship?11:city?9:12)),yaw:Math.atan2(x-v.x,z-v.z)+(ship?.26:.29),
  pitch:ship?-.13:-.34,walk:false,room:null,port:null,hidden:false,overlook:true,zoom:10}
}
function receive(w,s){
 const g=office(w),a=w.cells[s.a],b=w.cells[s.b],bad=blocked(w,s.b)||blocked(w,s.a)
 const guarded=Object.entries(s.guard).filter(([,r])=>r.seconds>=6)
 const lost=!bad&&!guarded.length&&randomAt(a.i,a.j,s.start+Number(s.id.slice(1)))<s.risk/100
 const bridge=s.site&&g.bridges[s.site],dest=bad?a:bridge?bridge.stock:b
 const goods={}
 for(const [k,n] of Object.entries(s.load)){
  const amount=lost?floor(n/2):n
  const space=bad||bridge?amount:max(0,({wood:100,food:160,ore:48})[k]-dest[k])
  goods[k]=min(space,amount)
  dest[k]=(dest[k]||0)+goods[k]
  // Rejected surplus returns to the sender's warehouse.
  if(space<amount)a[k]+=amount-space
 }
 if(!bad){
  g.traffic++;a.civic=min(100,a.civic+1);b.civic=min(100,b.civic+2)
  for(const [uid] of guarded)(g.claims[uid]??=[]).push({tick:w.tick,id:s.id,what:'护送'+s.from+'商队到'+s.to+' · '+loadText(goods)})
 }
 const text=s.from+'商队'+(bad?'遇封锁，原货返仓':(guarded.length?'在护送下':lost?'遭劫，折损一半后':'')+'抵达'+s.to)+' · '+(loadText(goods)||'满仓退货')
 note(w,text)
 const destCell=bad?a:b
 destCell.history.unshift([w.tick,text]);destCell.history.length=min(destCell.history.length,5)
}
function allocate(w,work,catchUp){
 const g=office(w),candidates=[]
 for(const [r,p] of work){
  if(blocked(w,p.id)||r.people<6)continue
  for(const q of adjacent(p)){
   const t=w.cells[q.id]
   if(!t||blocked(w,q.id))continue
   catchUp(w,t)
   const id=pair(p.id,q.id),b=g.bridges[id]
   const want= r.food-t.food,wood=t.wood-r.wood
   if(want>12&&safe(r,'food')>=8&&safe(t,'wood')>=4&&r.wood<=96&&
    !g.ships.some(s=>s.line===id)&&g.ships.length<23){
    send(w,p.id,q.id,{food:8},null)
    send(w,q.id,p.id,{wood:4},null)
   }
   if(!b&&r.wood>=25&&t.wood>=22&&r.food>=23&&t.food>=21&&t.people>=6)
    candidates.push({a:p.id,b:q.id,score:want+wood*.6+r.people+t.people+(r.trade===q.id?18:0)})
  }
 }
 if(g.active.length<4&&candidates.length){
  candidates.sort((a,b)=>b.score-a.score)
  const {a,b}=candidates[0],road=route(a,b)
  const name=map(a).name+'至'+map(b).name
  g.bridges[road.id]={...road,kind:'bridge',name,stage:0,stock:{food:0,ore:0,wood:0},start:w.tick,spent:0}
  g.active.push(road.id)
  note(w,name+'开建天桥')
 }
}
function advance(w,b){
 const g=office(w),m=g.money
 if(blocked(w,b.a)||blocked(w,b.b)){
  b.hold='停工 · 航线中断'
  // Unserviceable routes release a slot. Keep foundations and supplies.
  b.closed??=w.tick
  return w.tick-b.closed<6
 }
 delete b.closed
 const cargo=g.ships.filter(s=>s.site===b.id)
 for(const a of [b.a,b.b].sort((x,y)=>w.cells[y].wood-w.cells[x].wood)){
  if(cargo.some(s=>s.a===a)||g.ships.some(s=>s.a===a&&s.line===b.id))continue
  const load={}
  for(const [k,n] of Object.entries(cost)){
   const need=(8-b.stage)*n-b.stock[k]-cargo.reduce((v,s)=>v+(s.load[k]||0),0)
   const qty=min(need,n*2,safe(w.cells[a],k))
   if(qty>0)load[k]=qty
  }
  if(Object.keys(load).length&&send(w,a,a===b.a?b.b:b.a,load,b.id))cargo.push(g.ships.at(-1))
 }
 const missing=Object.keys(cost).find(k=>b.stock[k]<cost[k])
 if(missing){b.hold='等'+({wood:'木材',ore:'矿石',food:'粮食'})[missing]+(cargo.length?' · 运送中':'');return true}
 const paid=m.works-m.spent>=800
 if(!paid&&(w.tick-b.start)%3){b.hold='工钱不足 · 乡民轮班';return true}
 if(paid){m.spent+=800;b.spent+=800}
 build(w,b)
 return b.stage<8
}
function build(w,b){
 for(const [k,n] of Object.entries(cost))b.stock[k]-=n
 b.stage++;b.hold=''
 if(b.stage===8){
  b.done=w.tick
  const text=b.name+'天桥通了，商队改走新桥，航程从 60 秒缩到 30 秒。'
  inscribe(w,'营建',b.name+'天桥合龙',text,0,b.a,4)
  note(w,text)
 }
}
export function dispatch(w,work,catchUp){
 const g=office(w)
 // Turnover is synthetic, tied to population and trade rather than a wallet.
 const base=250+work.reduce((n,[r])=>n+r.people,0)
 if(!g.dry){
  simulate(w,'buy',floor(base*(1+randomAt(w.tick,0,77)))*100)
  simulate(w,'sell',floor(base*(.6+randomAt(w.tick,1,78)))*100)
 }
 g.ships=g.ships.filter(s=>{
  if(s.end>w.tick*30)return true
  catchUp(w,w.cells[s.a]);catchUp(w,w.cells[s.b]);receive(w,s)
  return false
 })
 for(const uid in g.claims)if(g.claims[uid].at(-1).tick+360<w.tick)delete g.claims[uid]
 for(const b of Object.values(g.bridges))if(b.closed&&g.active.length<4&&!blocked(w,b.a)&&!blocked(w,b.b)&&!g.active.includes(b.id))g.active.push(b.id)
 allocate(w,work,catchUp)
 g.active=g.active.filter(id=>advance(w,g.bridges[id]))
}


export function beginCity(w,r){
 const g=office(w),id=code(r),p=map(id)
 r.raising={kind:'city',id:'c'+(++g.next),site:id,owner:r.owner,level:r.city+1,stage:0,start:w.tick,
  x:p.x+18.65,z:p.z+61,y:p.base,dx:0,dz:-1,name:p.name,hold:''}
 g.cities.push(id)
 note(w,p.name+'开始砌城墙，粮木已出仓')
}
export function finishWall(w,r,complete){
 const b=r.raising
 b.stage++
 if(b.stage>=3){
  r.city=b.level;delete r.raising
  note(w,b.name+'新城墙竣工')
  complete(r)
 }
}
export function advanceCities(w,complete){
 const g=office(w)
 g.cities=g.cities.filter(id=>{
  const r=w.cells[id],b=r?.raising
  if(!b)return false
  if(r.owner!==b.owner||r.city+1!==b.level){delete r.raising;return false}
  if(blocked(w,id)||r.people<4)b.hold='停工 · 缺人或战乱'
  else if(!r.ore)b.hold='等矿石'
  else{
   b.hold=''
   r.ore--
   finishWall(w,r,complete)
  }
  return !!r.raising
 })
}
export function works(w){
 const g=office(w)
 return [...g.active.map(id=>g.bridges[id]),...g.cities.map(id=>w.cells[id].raising).filter(Boolean)]
}
export function guildView(w,p){
 const g=office(w),all=works(w)
 const near=b=>p&&hypot(p.x-b.x,p.z-b.z)<1700
 const roads=Object.values(g.bridges).filter(b=>near(b)||g.active.includes(b.id))
 const cities=all.filter(b=>b.kind==='city').map(b=>{
  const r=w.cells[b.site]
  return {...b,stock:{wood:r.wood,ore:r.ore,food:r.food}}
 })
 const ships=g.ships.map(({guard,...s})=>({...s,escort:guard[p?.uid]?.seconds??null}))
 return {money:g.money,ledger:g.ledger,traffic:g.traffic,ships,roads,cities,active:g.active,completed:Object.keys(g.bridges).length-g.active.length-Object.values(g.bridges).filter(b=>b.closed&&!g.active.includes(b.id)).length}
}
function record(w,p,id,what,tick=w.tick){
 p.deed={id:id+'@'+tick,what,tick}
 p.service=(p.service||0)+1
 p.qi+=1
}
export function attend(w,p){
 const g=office(w),claims=g.claims[p.uid]
 for(const claim of claims||[]){
  record(w,p,claim.id,claim.what,claim.tick)
  p.stone++;delete g.claims[p.uid]
  inscribe(w,'行商',p.name+'护送商队',claim.what,p.uid,'',2)
 }
 if(!p.convoy)return
 const s=g.ships.find(s=>s.id===p.convoy)
 const a=s?.guard[p.uid],t=stamp(w)
 if(!a||d(p,shipPose(s,t))>53||p.walk||p.hidden||p.race||w.dynasty.marches?.[p.uid]){delete p.convoy;return}
 const elapsed=t-a.last
 if(elapsed>0&&elapsed<=1.8)a.seconds=min(6,a.seconds+elapsed)
 a.last=t
}
export function freight(w,p,v,complete){
 if(!p||p.dead||p.room!=null||p.zone!=null||p.race||w.dynasty.marches?.[p.uid])return fail('先返回山河，再参与天下工程')
 const g=office(w),t=stamp(w)
 if(v?.move==='leave'){delete p.convoy;return {ok:true,msg:'已结束跟船'}}
 const s=g.ships.find(x=>x.id===v?.id)
 const b=works(w).find(x=>x.id===v?.id)||Object.values(g.bridges).find(x=>x.id===v?.id&&x.done)
 if(!s&&!b)return fail('这里已完工或商队已到港')
 const target=s?shipPose(s,t):workPose(b)
 if(v.move==='go'){
  const warp=perch(target,s?'ship':b.kind)
  delete p.convoy;Object.assign(p,warp)
  return {ok:true,warp,msg:s?'跟上商队了，按 E 开始护送':b.done?'天桥已通，按 Q 落桥':'按 E 出力帮忙'}
 }
 if(v.move!=='help'||d(p,target)>(s?53:37))return fail('请靠近再试')
 if(s){
  if(p.hidden||p.walk)return fail('请先御剑')
  if(s.end-t<6&&s.guard[p.uid]?.seconds!==6)return fail('即将靠岸，请换一艘船')
  p.convoy=s.id;s.guard[p.uid]??={seconds:0,last:t};s.guard[p.uid].last=t
  return {ok:true,msg:'护送中 · 跟船六秒后保证货物安全'}
 }
 if(b.done||b.closed)return fail('这里没有施工')
 if(p.labor===w.tick||b.help===w.tick)return fail('这一轮已帮过忙，下一候再来')
 let what
 if(b.kind==='city'){
  const r=w.cells[b.site]
  if(blocked(w,b.site)||r.owner!==b.owner||r.people<4||!r.ore)return fail('城中缺矿或正遭围困')
  r.ore--;finishWall(w,r,complete)
  what='帮'+b.name+'砌墙 · 矿 1 · 第 '+b.stage+' 段'
 }else{
  if(blocked(w,b.a)||blocked(w,b.b))return fail('航线封锁，暂时停工')
  const missing=Object.keys(cost).filter(k=>b.stock[k]<cost[k])
  if(missing.length)return fail('桥材还没到齐，请等商队靠岸或先去护送')
  build(w,b)
  if(b.done)g.active=g.active.filter(id=>id!==b.id)
  what='帮'+b.name+'铺第 '+b.stage+' 跨 · 木 4 矿 2 粮 2'
 }
 b.help=p.labor=w.tick;w.dynasty.serial++
 record(w,p,b.id,what);note(w,p.name+what)
 inscribe(w,'营建',p.name+'参与施工',what,p.uid,b.a||b.site,2)
 return {ok:true,msg:what+' · 修为 +1'}
}

