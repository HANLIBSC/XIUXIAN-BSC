import {guildView,dispatch} from './cargo.js'
import {reserve} from './works.js'
import {deliver} from './letters.js'
import {register,syncRanks} from './lives.js'
import {battleView,actBattle,timeOf,theatre} from './battle.js'
import {campaigns,councilSeed,council,soil,summary} from './sects.js'
import {plan,adjacent,province,overlook,cell,randomAt,span} from './geography.js'

// A season is a wall-clock interval, independent of the age of any character.
export const period=30
export const gates=['2,0','-2,0','0,2','0,-3']
const {max,min,round,floor}=Math
const cap=(n,top=100)=>min(top,max(0,n))
const dice=(p,t,k)=>randomAt(p.i,p.j,t*87+k)
const offices=['守水','营田','造屋','巡林','行商','迁居']
const names=['辛夷','凌霜','陶朱','白芷','鸣沙','陆秋','白露','青崖','兰舟','霁月','苏禾','长安']
export const steward=p=>names[floor(randomAt(p.i,p.j,56)*names.length)]
export const stage=r=>r.city&&r.people?['','城寨','府城','仙都'][r.city]:!r.people?r.houses?'荒村':'荒野':r.houses>=6?'镇':r.houses>=3?'村':'营地'
export function firstState(p,t=0){
 const c=p.climate,r=dice(p,0,62),settled=gates.includes(p.id)||!p.wild&&r>.53
 const houses=settled?gates.includes(p.id)?6:1+floor(5*p.rich):0
 return {i:p.i,j:p.j,people:settled?houses*5+2:0,houses,
  water:c.water,wood:round(c.fertility*.79+11),herd:8+round(c.fertility*.31),wolves:3+floor(7*p.rich),
  food:settled?24+floor(r*27):0,fields:settled?max(1,floor(houses*.6)):0,
  civic:0,works:0,seen:0,prior:'',last:t,history:[],moved:-100,clan:steward(p)}
}
function note(r,t,msg){
 r.history.unshift([t,msg]);r.history.length=Math.min(5,r.history.length)
}
function worldNote(w,p,msg){
 w.news.unshift([w.tick,p.id,msg]);w.news.length=min(9,w.news.length)
}
export function found(w,p,reason){
 if(w.cells[p.id])return w.cells[p.id]
 const r=soil(firstState(p,w.tick))
 if(w.dynasty)w.dynasty.serial++
 w.cells[p.id]=r;w.order.push(p.id)
 if(reason)note(r,w.tick,reason)
 return r
}
export function newWorld(){
 const w={tick:0,carry:0,order:[],cells:{},news:[],cursor:0,expeditions:0}
 for(const id of gates)found(w,plan(...id.split(',').map(Number)),'勘定海路，立下第一座渡口')
 councilSeed(w)
 register(w)
 return w
}
function eco(r,p,t){
 const c=p.climate
 const rain=Math.sin(t*.147+p.offset)*4+(dice(p,t,11)-.46)*17
 const wet=(c.water-r.water)*.21+rain+1.7*r.works-.48*r.fields
 r.water=cap(round(r.water+wet))
 // Browsing pressure, regeneration, reproduction and predation.
 const growth=.13*(r.water*.6+c.fertility*.4-r.wood)+1.2-r.herd*.042
 r.wood=cap(round(r.wood+growth+dice(p,t,12)-.5))
 r.herd=cap(round(r.herd+(r.wood*.75-r.herd)*.21-r.wolves*.35+dice(p,t,13)*3-1),84)
 r.wolves=cap(round(r.wolves+.17*(r.herd*.22-r.wolves)+dice(p,t,14)*2-.98),25)
}
function turn(r,p,t){
 eco(r,p,t)
 if(!r.people){
  if(r.houses&&t%22===0){r.houses--;note(r,t,'无人修缮，旧屋倾颓')}
  return
 }
 // Ore takes miners and food. A captured vein suspends local extraction.
 if(r.food>=14&&r.water>=14&&r.people>=5&&(!r.owner||r.keeper===r.owner)&&r.ore<48){
  r.ore=min(48,r.ore+min(r.vein,Math.ceil(r.people/10)))
  if(t%4===0)r.food--
 }
 const old=stage(r),cost=Math.ceil(r.people/5)
 const crop=round((2+r.fields*2.1)*min(1.35,r.water/50)*(.58+p.climate.fertility/180))
 r.food=cap(r.food+crop-cost,160)
 // Utility planner. Each chief values water, food, shelter, forestry
 // and trade differently. Hunger takes precedence over expansion.
 const choices=[
  [0,r.works>=5?-1:(58-r.water)*1.43+4],
  [1,57-r.food+max(0,5+cost-crop)*2.8],
  [2,r.wood<15||r.food<22||r.houses>=11?-1:(r.people-r.houses*5)*3+16],
  [3,(56-r.wood)*.91+r.wolves*1.4],
  [4,r.food>45?14+p.rich*14:3]
 ]
 let best=-1,pick=0
 for(const [i,v]of choices){
  if(v<0)continue
  const u=v+dice(p,0,16+i)*11+dice(p,t,i)*6-(r.prior===offices[i]?5:0)
  if(u>best){best=u;pick=i}
 }
 r.prior=offices[pick]
 if(pick===0){
  r.water=cap(r.water+15)
  if(r.wood>=9){r.wood-=6;r.works++;note(r,t,'引山泉入田，新修第'+r.works+'条水渠')}
 }else if(pick===1){
  if(r.fields<6&&r.wood>13&&r.water>30&&crop<=cost+3){
   r.fields++;r.wood-=7;note(r,t,'辟出新田，林地减少')
  }
  r.food=cap(r.food+min(6,floor(r.herd/3)),160)
  r.herd=max(0,r.herd-3)
 }else if(pick===2){
  r.houses++;r.food-=10;r.wood-=12;reserve(r,3,2)
  note(r,t,'伐木营建，现有'+r.houses+'座民居')
 }else if(pick===3){
  r.wood=cap(r.wood+7);r.wolves=max(0,r.wolves-2)
  if(r.wood>=28)reserve(r,1,0)
 }else{r.civic=cap(r.civic+2);if(r.wood>=40)reserve(r,1,0)}
 if(!r.food||r.water<10)r.people=max(0,r.people-2)
 else if(r.food>23&&r.water>28&&r.people<r.houses*6+3&&dice(p,t,49)<.68)r.people++
 if(!r.people){r.fields=0;note(r,t,'断粮后人户散尽，旧址留待后来者')}
 else if(stage(r)!==old)note(r,t,'聚落扩为'+stage(r))
}
function catchCell(w,r){
 const p=plan(r.i,r.j)
 // Cold regions progress analytically across very long gaps, then run
 // the most recent 192 seasonal decisions in full.
 if(w.tick-r.last>192){
  const years=w.tick-r.last-192
  r.wood=round((r.wood+p.climate.fertility*3)/4)
  r.water=p.climate.water
  if(!r.people)r.houses=max(0,r.houses-floor(years/22))
  r.last+=years
 }
 while(r.last<w.tick)turn(r,p,++r.last)
 return p
}
function expedition(w){
 let best=null,score=-1
 // Bound the number of candidates as the atlas grows. The start index
 // rotates so that distant settlements can also become founders.
 const n=w.order.length
 for(let k=0;k<min(48,n);k++){
  const r=w.cells[w.order[(w.tick*13+k)%n]]
  const p=catchCell(w,r)
  if(r.people<15||r.food<25||w.tick-r.moved<10)continue
  for(const q of adjacent(p)){
   if(w.cells[q.id]?.people||w.cells[q.id]?.owner)continue
   // Rough passes slow the colonists. Supplies and a large enough party
   // allow them to cross, so a wilderness belt never walls off the world.
   if(q.wild&&(r.food<46||r.people<23||dice(q,w.tick,443)<.80))continue
   const merit=q.climate.fertility*.3+q.climate.water*.2+r.people*.37+r.food*.21+r.civic*.16+dice(q,w.tick,43)*19-(q.wild?17:0)
   if(merit>score){score=merit;best={p,q,r}}
  }
 }
 if(!best)return
 const {p,q,r}=best
 const newly=!w.cells[q.id],out=found(w,q)
 if(!newly)catchCell(w,out)
 r.people-=6;r.food-=18;r.moved=w.tick;r.prior=offices[5]
 out.people=newly?6:out.people+6;out.food=18;out.houses=newly?1:max(1,out.houses);out.fields=1
 out.last=w.tick;out.origin=p.id;out.vacant=w.tick+12;out.prior='营田'
 note(r,w.tick,'六户携粮出海，前往'+q.name)
 note(out,w.tick,'来自'+p.name+'的六户人家落脚开荒')
 worldNote(w,q,p.name+'六户人家渡海，在'+q.name+'安家')
 w.expeditions++
}
function season(w){
 // A company may have perished between season boundaries. Resolve the last
 // fractional volley before moving the date of the chronicle forward.
 if(Object.keys(w.dynasty.wars).length||Object.keys(w.dynasty.marches||{}).length)
  campaigns(w,(w.tick+1)*period-.000001)
 w.tick++
 campaigns(w,w.tick*period)
 w.dynasty.serial++
 const n=w.order.length,work=[]
 for(let k=0;k<min(n,52);k++){
  const r=w.cells[w.order[(w.cursor+k)%n]]
  work.push([r,catchCell(w,r)])
 }
 w.cursor=(w.cursor+work.length)%n
 if(w.tick===3||w.tick%24===0)expedition(w)
 dispatch(w,work,catchCell)
 council(w,catchCell)
 deliver(w)
}
export function evolve(w,seconds){
 councilSeed(w)
 register(w)
 if(!(seconds>0&&Number.isFinite(seconds)))return false
 // Integer microseconds keep a loaded clock identical after one long
 // catch-up or many world ticks. Existing saves store carry in seconds.
 const unit=1e6,whole=floor(seconds/period)
 const total=round((seconds-whole*period+w.carry)*unit)
 const partial=floor(total/(period*unit))
 let count=whole+partial
 w.carry=(total-partial*period*unit)/unit
 const changed=count>0
 if(count>1440){
  // Resolve battles already in flight before coalescing very old history.
  const to=w.tick+count-1440
  while(w.tick<to&&Object.keys(w.dynasty.wars).length&&count>1440){
   w.tick++
   campaigns(w,w.tick*period)
   count--
  }
  w.tick=to;count=1440
 }
 while(count--)season(w)
 if(Object.keys(w.dynasty.wars).length||Object.keys(w.dynasty.results).length||Object.keys(w.dynasty.marches||{}).length)campaigns(w,timeOf(w))
 return changed
}
// Start each neighbouring coast while it is visible from the rider's
// current reach, before touchdown. This is the same persistent cell used by
// trade, migration and the sect council. Only real arrivals claim first visits.
// Inspect a bounded 3x3 area; creating a cell never recursively creates more.
function openHorizon(w,p,who){
 for(let i=p.i-1;i<=p.i+1;i++)for(let j=p.j-1;j<=p.j+1;j++){
  const q=plan(i,j)
  if(!q.active||w.cells[q.id])continue
  if(Math.hypot(who.x-q.x,who.z-q.z)<=span*1.26)found(w,q)
 }
}
export function discover(w,who){
 const p=province(who.x,who.z)
 if(!p)return
 const r=found(w,p)
 openHorizon(w,p,who)
 catchCell(w,r)
 if(!r.seen){
  r.seen=1;r.by=who.name
  note(r,w.tick,who.name+'首次到访，绘入山海志')
  worldNote(w,p,who.name+'率先探明'+p.name)
 }
}
export function actWorld(w,who,act,id){
 if(who.dead||who.race)return {ok:false,msg:'请先结束当前试炼'}
 if(act==='battle')return actBattle(w,who,id)
 if(act==='sail'){
  const target=w.cells[id]
  if(!target||typeof id!=='string'||!Object.hasOwn(w.cells,id))return {ok:false,msg:'此地尚无航图'}
  const p=catchCell(w,target)
  const b=w.dynasty?.wars[id],warp=b?theatre(b):overlook(p)
  Object.assign(who,warp)
  delete who.overlook
  discover(w,who)
  return {ok:true,warp,msg:b?'':('抵达'+p.name+' · 按 N 查看山海志')}
 }
 const p=province(who.x,who.z)
 if(!p||Math.hypot(who.x-p.x,who.z-p.z)>108||who.y>p.base+32)return {ok:false,msg:'请先靠近聚落中心百丈内，降到离地三十二丈以内'}
 const r=found(w,p)
 if(who.aided===w.tick)return {ok:false,msg:'本候已经出手，待下一候再来'}
 let msg
 if(act==='restore'){
  if(r.wood>=98&&r.water>=98)return {ok:false,msg:'水草充盈，暂时无需养护'}
  r.wood=cap(r.wood+16);r.water=cap(r.water+9);who.qi+=2
  msg='护林引泉，修为 +2'
 }else if(act==='forage'){
  if(r.wood<18||!r.herd)return {ok:false,msg:'山林已稀，暂且休养'}
  r.wood-=12;who.herb+=2;who.qi++
  msg='采得灵草两株，林地减少'
 }else if(act==='supply'){
  if(!r.owner)return {ok:false,msg:'此地暂无驻军'}
  if(who.herb<1)return {ok:false,msg:'需要一株灵草'}
  if(r.food>=160&&(!r.injured||r.guard>=24))return {ok:false,msg:'城中储备充足'}
  if(Object.values(w.dynasty.marches||{}).some(a=>a.from===p.id||a.hold===p.id))return {ok:false,msg:'两军已点兵，待交战后再救治'}
  who.herb--
  const saved=min(2,r.injured||0,max(0,24-r.guard))
  r.injured=(r.injured||0)-saved
  r.guard+=saved;syncRanks(w);r.food=cap(r.food+12,160)
  w.dynasty.serial++
  msg='赠药给'+w.dynasty.groups[r.owner].name+'，治愈'+saved+'队守军，补充军粮'
 }else return {ok:false,msg:'未知行动'}
 if(r.owner&&who.school?.id===r.owner&&act!=='forage'){
  who.school.merit+=act==='supply'?3:1;msg+=' · 门功 +'+(act==='supply'?3:1)
 }
 who.aided=w.tick
 note(r,w.tick,who.name+' · '+msg)
 return {ok:true,msg:p.name+' · '+msg}
}
// Only transmit the nearby simulation, the original ports and recent charts.
export function visibleWorld(w,pos){
 const d=councilSeed(w)
 const cells={},i=cell(pos?.x||0),j=cell(pos?.z||0)
 const add=id=>{
  const r=w.cells[id]
  if(!r||cells[id])return
  catchCell(w,r)
  const {cadres,...publicCell}=r
  publicCell.sectStyle=d.groups[r.owner]?.style
  if(r.owner)publicCell.isSeat=d.groups[r.owner]?.seat===id
  cells[id]=publicCell
 }
 for(const id of gates)add(id)
 for(const id of w.order.slice(-5))add(id)
 for(const e of w.news)add(e[1])
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)add((i+a)+','+(j+b))
 const names={}
 for(const r of Object.values(cells))for(const id of [r.owner,r.keeper])if(id&&d.groups[id])names[id]=d.groups[id].name
 const battle=battleView(w,pos)
 const recent=d.results[i+','+j]||null
 const diary=(d.diary||[]).filter(r=>r.uid===pos?.uid).slice(0,12)
 return {guild:guildView(w,pos),battle,recent,diary,time:timeOf(w),battles:Object.keys(d.wars).length,cells,news:w.news,tick:w.tick,count:w.order.length,expeditions:w.expeditions,names,serial:d.serial,summary:summary(w)}
}

