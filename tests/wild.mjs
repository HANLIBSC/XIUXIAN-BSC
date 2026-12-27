import assert from 'node:assert/strict'
import {flight} from './test-flight.mjs'
import {create,exchange,clock} from '../src/session.js'
import {fresh} from '../src/world.js'
import {newWorld,evolve,gates,visibleWorld} from '../src/society.js'
import {grid,plan,plots,span,side,coastHeight,overlook,province,cell,roofAt,types} from '../src/geography.js'

const entries=[[2,0],[-2,0],[0,-3],[0,2],[-53,-32],[642,392],[-92564,14775],[0,0],[9,-14]]
const original=grid(-53,-32).slice()
const n=side+1
for(const [i,j] of entries){
 const g=grid(i,j),right=grid(i+1,j),south=grid(i,j+1)
 for(let k=0;k<n;k++){
  assert.equal(g[k*n+side],right[k*n],'east edge')
  assert.equal(g[side*n+k],south[k],'south edge')
 }
 assert.equal(g[n*n-1],grid(i+1,j+1)[0])
 assert.equal(cell(i*span-span/2),i)
 let c=plan(i,j)
 if(!c.active)continue
 for(const a of plots(c))assert.equal(coastHeight(a.x,a.z),c.base)
 assert.equal(plan(i,j),province(c.x,c.z))
 assert(plots(c).length>=12)
 assert(Number.isFinite(overlook(c).y))
}
for(let i=0;i<90;i++)grid(i-50,-i-1)
assert.deepEqual(original,grid(-53,-32))
assert.equal(new Set(Array.from({length:128},(_,i)=>plan(i,8).kind)).size,types.length)
console.log('PASS',entries.length,'two-axis seams and corners, negative / distant samples and regeneration after eviction')

const f=flight(()=>{}),s=fresh(),w=newWorld()
for(const [x,z,yaw] of [[840,0,-Math.PI/2],[-560,0,Math.PI/2],[0,-1401,0],[0,519,Math.PI],[813,521,-2.35]]){
 f.spawn({x,y:370,z,yaw})
 f.steer('KeyW');f.steer('ShiftLeft')
 for(let a=0;a<30*70;a++)f.move(1/30,s)
 const d=Math.hypot(f.p.x-x,f.p.z-z)
 assert(d>2500&&d<2650,'continuous flight '+d)
 assert(province(f.p.x,f.p.z))
 assert(Math.abs(f.p.v-37.8)<.01)
 f.p.yaw+=Math.PI
 for(let a=0;a<30*70;a++)f.move(1/30,s)
 assert(Math.hypot(f.p.x-x,f.p.z-z)<12,'return')
}
for(const [y,boost,max] of [[82,false,8.5],[85,true,28],[207,true,37.8]]){
 f.spawn({x:864,y,z:0,yaw:-Math.PI/2})
 f.steer('KeyW')
 if(boost)f.steer('ShiftLeft')
 for(let a=0;a<60*3;a++)f.move(1/60,s)
 assert(Math.abs(f.p.v-max)<.01)
 const x=f.p.x
 f.keys.clear()
 for(let a=0;a<60*2;a++)f.move(1/60,s)
 assert(f.p.x-x<max*.136,'braking')
}
for(const id of gates){
 const r=w.cells[id],c=plan(r.i,r.j)
 s.frontier=visibleWorld(w,c)
 for(const hz of [12,30,60]){
  f.spawn(overlook(c))
  f.steer('KeyQ');f.steer('KeyW')
  for(let k=0;k<hz*8&&!f.p.walk;k++){
   f.move(1/hz,s)
   assert(f.p.y+.01>=coastHeight(f.p.x,f.p.z))
  }
  assert(f.p.walk,'land '+id)
  f.spawn({x:c.x,y:c.base+2,z:c.z,yaw:0})
  f.steer('KeyW');f.steer('ShiftLeft')
  for(let k=0;k<hz*2;k++)f.move(1/hz,s)
  assert(!roofAt(f.p.x,f.p.z-2.33,s.frontier),'blade through the hall')
  assert(f.p.y<c.base+3.5)
  f.steer('Space')
  for(let k=0;k<hz*3;k++)f.move(1/hz,s)
  assert(f.p.z<c.z-18,'fly over the roof')
 }
}
for(const id of gates){
 const r=w.cells[id],c=plan(r.i,r.j)
 s.frontier=visibleWorld(w,c)
 f.spawn(overlook(c));f.fly(8)
 for(let j=0;j<30*110&&f.guiding>=0;j++)f.move(1/30,s)
 assert.equal(f.guiding,-1,'return from '+id)
}
console.log('PASS 5 round trips across old boundaries, cruise speeds, braking, Q landing and rooftops at 12/30/60 FPS')

const legacy=create(),links=new Map()
delete legacy.frontier
const send=(key,act,v,nonce,position)=>exchange(legacy,links,{key,act,v,nonce,position,present:true,active:false},10)
const player=send('a','enter','星河','1').p
send('b','enter','清风','2')
const time=1890000000000
clock(legacy,links,50,.1,time)
assert.equal(send('a','sail','3,4238','3').result.ok,false)
const target=plan(-11,10)
send('a',null,null,null,overlook(target));send('b',null,null,null,overlook(target))
const check=legacy.frontier.cells[target.id]
assert.equal(check.by,'星河')
assert.equal(legacy.frontier.order.filter(id=>id===target.id).length,1)
const c=plan(2,0),center={x:c.x,z:c.z,y:c.base+3,yaw:0}
const r=legacy.frontier.cells['2,0'],before=r.wood
for(let k=0;k<2;k++)assert(send('a','restore',null,'4',center).result.ok)
assert.equal(r.wood,before+16);assert.equal(player.qi,2)
assert(!send('a','forage',null,'5',center).result.ok)
const second=send('b','forage',null,'6',center)
assert.equal(second.p.herb,2);assert.equal(second.s.frontier.cells['2,0'].wood,before+4)
const age=player.days
clock(legacy,links,4500,.45,time+95000)
assert.equal(links.size,0)
assert.equal(legacy.frontier.tick,3)
assert.equal(legacy.frontier.expeditions,1)
assert.equal(player.days,age)
const restored=JSON.parse(JSON.stringify(legacy)),old=legacy.s.time
clock(restored,new Map(),1,.12,time+3600000)
assert.equal(restored.frontier.tick,120)
assert.equal(restored.players.a.days,age)
assert.equal(restored.s.time,old+3505)
assert(Object.values(restored.frontier.cells).some(r=>r.trade))
assert(restored.frontier.order.length>7)
clock(restored,new Map(),1,.1,time+3600000)
assert.equal(restored.frontier.tick,120)
clock(restored,new Map(),1,.1,time+30*86400000)
assert.equal(restored.frontier.tick,86400)
const recent=visibleWorld(restored.frontier,restored.players.a)
assert(Object.keys(recent.cells).length<=43)
assert.equal(recent.cells['2,0'].last,86400)
for(const v of Object.values(restored.frontier.cells)){
 for(const a of ['people','houses','wolves','herd','wood','water','food'])assert(Number.isFinite(v[a])&&v[a]>=0,a)
 assert(v.history.length<=5)
}
const a=newWorld(),b=newWorld()
evolve(a,140*30)
for(let k=0;k<140;k++)evolve(b,30)
assert.deepEqual(a,b)
assert(a.order.length>4&&a.news.length&&a.expeditions>1)
console.log('PASS shared discoveries, cooldown, retry, trade, migration, player clocks, 1h & 30d catch-up, split vs batched evolution')

