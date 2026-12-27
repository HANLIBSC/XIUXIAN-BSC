import assert from 'node:assert/strict'
import {flight} from './test-flight.mjs'
import {create,clock,exchange} from '../src/session.js'
import {evolve,newWorld,visibleWorld,firstState,actWorld} from '../src/society.js'
import {campaigns,summary,report,council,decide,soil,councilSeed,found as establish} from '../src/sects.js'
import {plan,roofAt,stoneHeight,ramparts} from '../src/geography.js'

const clone=x=>JSON.parse(JSON.stringify(x))
const world=newWorld(),db=create(),links=new Map(),begin=1860000000000
const enter=(key,act,v,nonce,position,realm)=>exchange(db,links,{key,present:true,active:false,act,v,nonce,position,realm},50)
clock(db,links,0,0,begin)
enter('one','enter','朔','1')
enter('two','enter','明','2')
const old=clone(db.players)
clock(db,links,1e6,.1,begin+28800000)
assert(!links.size)
assert.deepEqual(old,db.players)
const {p,realm}=enter('one','enter','朔','3',null,-1)
assert.equal(p.away.to-p.away.from,960)
assert.equal(p.away.fallen,realm.tally.fallen)
assert.equal(p.away.taken,realm.tally.taken)
assert.equal(enter('two',null,null,null,null,realm.serial).realm,undefined)
assert.deepEqual(enter('two',null,null,null,null,-1).realm,realm)
const copies=[clone(world),clone(world)]
evolve(copies[0],28800)
for(let n=0;n<960;n++){
 evolve(copies[1],30)
 if(n===515)copies[1]=clone(copies[1])
 const d=copies[1].dynasty,all=Object.values(copies[1].cells)
 assert.equal(d.tally.found-d.tally.fallen,Object.keys(d.groups).length)
 for(const g of Object.values(d.groups)){
  assert.equal(copies[1].cells[g.seat].owner,g.id)
  assert(g.energy>=0)
 }
 for(const r of all){
  for(const k of ['food','wood','guard','apprentices'])assert(r[k]>=0&&Number.isInteger(r[k]),k)
  assert(!r.keeper||d.groups[r.keeper])
  assert(!r.owner||d.groups[r.owner])
  assert(r.city>=0&&r.city<=3)
  if(!r.owner)assert(!r.guard)
 }
}
assert.deepEqual(copies[0],copies[1])
// Only worlds with players have private mail. A passive reader must have no
// effect on the rest of the simulation, including public history and people.
assert.equal(Object.keys(db.frontier.ink.lineages).length,2)
const {lineages,...publicInk}=db.frontier.ink
assert.deepEqual({...db.frontier,ink:publicInk},copies[1])
assert(realm.obituary.some(x=>x[3].includes('所灭')))
assert(realm.past.length>=8&&realm.past.length<=9)
for(const n of Object.values(realm.tally))assert(n>0)
assert(realm.rows.some(row=>row[3]===3))
assert(realm.rows.some(row=>row[2]!==row[1]))
console.log('PASS unattended eight hours matches 960 live ticks and disk restore',summary(db.frontier))

// Same continent, same roll, only the provisions change.
const r=world.cells['2,0'],g=world.dynasty.groups[r.owner]
const action=()=>decide(world,{g,lands:[r]}).kind
r.food=0;assert.equal(action(),'蓄灵')
r.food=18;r.guard=1;assert.equal(action(),'招徒')
r.guard=16;r.food=65;r.wood=70
assert.equal(action(),'筑城')
const timber=r.wood,grain=r.food
world.tick=4;council(world,()=>{})
assert.equal(r.city,0);assert.equal(r.raising.stage,0);assert(r.wood<timber&&r.food<grain)
for(let day=5;day<=7;day++){world.tick=day;council(world,()=>{})}
assert.equal(r.city,1);assert.equal(r.raising,undefined)
const held=world.cells['2,0']
const land=plan(2,0)
for(const part of ramparts(3)){
 assert(stoneHeight(part.x,part.z,3)>0)
}
assert.equal(stoneHeight(58,0,3),0)
// Capture a public snapshot after building. All camps now own private rosters.
held.city=3
const f=flight(()=>{}),s={seals:0,frontier:visibleWorld(world,land)}
assert.equal(s.frontier.cells['2,0'].city,3)
assert(!('cadres' in s.frontier.cells['2,0']))
f.spawn({x:land.x-58,z:land.z+17,y:land.base,yaw:-Math.PI/2,walk:true})
assert(roofAt(f.p.x,f.p.z,s.frontier)>0)
f.move(1/30,s)
assert(f.p.walk&&!roofAt(f.p.x,f.p.z,s.frontier))
assert(Math.hypot(f.p.x-land.x+58,f.p.z-land.z-17)<6)
for(const hz of [12,30,60]){
 f.spawn({x:land.x-68,z:land.z+17,y:land.base+2,yaw:-Math.PI/2})
 f.steer('KeyW');f.steer('ShiftLeft')
 for(let i=0;i<hz*2;i++)f.move(1/hz,s)
 assert(f.p.x<land.x-60,'fortification')
 assert(!roofAt(f.p.x,f.p.z,s.frontier))
 f.spawn({x:land.x-72,z:land.z,y:land.base+2,yaw:-Math.PI/2})
 f.steer('KeyW')
 for(let i=0;i<hz*4;i++)f.move(1/hz,s)
 assert(f.p.x>land.x-47,'open gate')
}

// Defeat one city of a two-province faction, then starve its last town.
const a=newWorld(),seat=a.cells['2,0'],ally=soil(firstState(plan(3,0)))
a.order.push('3,0');a.cells['3,0']=ally
Object.assign(ally,{owner:seat.owner,keeper:seat.owner,people:38,houses:6,guard:7,food:35})
const founder=seat.owner
seat.people=0;a.tick=4;council(a,()=>{})
assert.equal(a.dynasty.groups[founder].seat,'3,0')
ally.people=0;a.tick=8;council(a,()=>{})
assert(!a.dynasty.groups[founder])
assert(a.dynasty.obituary.length)
const storm=newWorld()
for(const c of Object.values(storm.cells)){c.wood=0;c.food=0;c.people=0}
delete storm.dynasty
for(const c of Object.values(storm.cells)){delete c.owner;delete c.keeper;delete c.guard}
councilSeed(storm)
assert.equal(summary(storm).active,0)
assert.equal(summary(storm).found,0)
console.log('PASS ration constraints, costly construction, gate / siege collision, seat relocation and no settlement without people')

// Two independent chiefs bid for the same wild province. Only one can hold it.
const clash=newWorld(),mid=soil(firstState(plan(3,0)))
Object.assign(mid,{people:14,food:8,vein:5})
clash.cells['3,0']=mid;clash.order.push('3,0')
const y=clash.cells['0,2'],claim=clash.dynasty.groups[y.owner]
const next=soil(firstState(plan(4,0)))
Object.assign(next,{owner:y.owner,keeper:y.owner,food:140,wood:0,guard:25,people:57})
clash.cells['4,0']=next;clash.order.push('4,0')
claim.seat='4,0';y.people=0
Object.assign(clash.cells['2,0'],{food:140,guard:25,people:55,wood:0})
for(const id of ['-2,0','0,-3']){clash.cells[id].guard=25;clash.cells[id].food=0}
clash.tick=20;council(clash,()=>{})
assert([next.owner,clash.cells['2,0'].owner].includes(mid.keeper))
assert.equal(mid.history.filter(e=>e[1].includes('占据')).length,1)
assert.equal(mid.owner,0)
const payer=enter('two','sail','2,0','s').p
const saved=db.frontier.cells['2,0']
payer.herb=1;saved.injured=2;saved.food=28
const pos={x:land.x,z:land.z,y:land.base+4,yaw:0}
for(let i=0;i<2;i++)assert(enter('two','supply',null,'aid',pos).result.ok)
assert.equal(payer.herb,0);assert.equal(saved.food,40)
assert(!enter('two','supply',null,'aid2',pos).result.ok)
console.log('PASS one claim per site, two visitors, paid assistance and replay protection')


// Same time, same fort and identical dice. One herb changes the outcome.
function besieged(aid){
 const w=newWorld(),army=w.cells['2,0'],town=w.cells['0,-3']
 const governor=town.owner
 for(const x of Object.values(w.cells))Object.assign(x,{water:55,wood:0,guard:24,food:0})
 Object.assign(army,{guard:14,food:90,people:40,apprentices:0})
 Object.assign(town,{city:2,guard:12,keeper:army.owner,food:11,injured:2})
 const port=plan(0,-3),visitor={x:port.x,y:port.base+2,z:port.z,herb:1,name:'岱'}
 w.tick=19
 if(aid){
  assert(actWorld(w,visitor,'supply').ok)
  assert.equal(visitor.herb,0);assert.equal(town.guard,14)
 }
 w.tick++;council(w,()=>{})
 assert(w.dynasty.groups[army.owner].action.startsWith('攻城'))
 assert.equal(town.owner,governor)
 assert(w.dynasty.wars['0,-3'])
 w.tick+=4;campaigns(w,w.tick*30)
 assert.equal(town.owner,aid?governor:army.owner)
 assert.equal(Boolean(w.dynasty.groups[governor]),aid)
 return w.dynasty.events[0][3]
}
console.log('PASS identical siege, unaided / aided',besieged(false),besieged(true))


// Independent settlements, without a player or a founder choosing for them.
const emergent=newWorld(),paths=new Set()
emergent.tick=100
for(let j=0;j<192;j++){
 const m=plan(j,92),cell=soil(firstState(m))
 Object.assign(cell,{people:36,houses:7,food:62,water:77,wood:45,owner:0})
 emergent.cells[m.id]=cell;emergent.order.push(m.id)
 const g=establish(emergent,cell)
 paths.add(g.style)
 if(g.style===6||g.style===7){
  assert(g.name.includes(g.style===6?'禅寺':'灵谷'))
  assert(g.ethos)
 }
}
assert.equal(paths.size,8)
// The same chief, lands, resources and target. The choice reflects training.
const trial=newWorld(),home=trial.cells['2,0'],lord=trial.dynasty.groups[home.owner]
trial.tick=100
for(const cell of Object.values(trial.cells))if(cell!==home)cell.people=0
const vein=trial.cells['3,0']=soil(firstState(plan(3,0)))
Object.assign(vein,{people:15,owner:0,keeper:0,guard:0,vein:5,since:0})
Object.assign(home,{guard:11,people:38,food:65,city:0,wood:90,apprentices:0})
const trained=style=>decide(trial,{g:{...lord,style},lands:[home]}).kind
assert.equal(trained(6),'筑城')
assert.equal(trained(7),'夺脉')
home.keeper=trial.cells['-2,0'].owner
assert.equal(trained(7),'复脉')
console.log('PASS eight independent schools, contemplative construction, pursuit and recovery of spirit veins')
