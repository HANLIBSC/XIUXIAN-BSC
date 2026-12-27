import assert from 'node:assert/strict'
import {sites,bounds,bridge,height,ceiling} from '../src/land.js'
import {fresh,birth,apply,origin,moveTo,canReach} from '../src/world.js'
import {flight} from './test-flight.mjs'
const s=fresh()
delete s.beacons
const one=birth(s,'远客'),two=birth(s,'青衣')
const go=(player,i)=>Object.assign(player,{x:sites[i].x,y:sites[i].y,z:sites[i].z})
const cast=(p,id,v)=>apply(s,p,id,v).ok===true
assert.ok(!cast(one,'lightWay'))
go(one,9);go(two,9)
assert.ok(cast(one,'lightWay'))
assert.ok(!cast(two,'lightWay'))
assert.equal(s.beacons[9].name,'远客')
assert.ok(!cast(two,'way',9))
assert.ok(!cast(two,'way',10))
go(two,10);assert.ok(cast(two,'lightWay'))
assert.ok(!cast(two,'way','9'))
assert.ok(cast(two,'way',9))
assert.equal(two.x,sites[9].x)
assert.equal(s.events[0].from.uid,one.uid)
go(one,13);assert.ok(!cast(one,'lightWay'));assert.ok(!canReach(s,13))
go(one,1);assert.ok(cast(one,'repair'));assert.ok(canReach(s,13))
for(let i=11;i<14;i++){go(two,i);assert.ok(cast(two,'lightWay'))}
go(one,6);assert.ok(cast(one,'rest'))
const next=birth(s,'后人',one)
go(next,12);assert.ok(cast(next,'way',13));assert.equal(next.y,143)
assert.equal(s.events[0].from.uid,two.uid)
assert.equal(ceiling(fresh()),Infinity)
assert.equal(ceiling(s),Infinity)
moveTo(next,{x:1010,y:220,z:-2010,yaw:0},s)
assert.equal(next.y,220)
moveTo(next,{x:1010,y:133012.65,z:-2010,yaw:0},s)
assert.equal(next.x,1010);assert.equal(next.y,133012.65);assert.equal(next.z,-2010)
for(const hz of [14,30,60]){
 const f=flight(()=>{});f.spawn(origin());f.fly(8)
 let through=false
 for(let i=0;i<hz*18&&f.guiding>=0;i++){
  f.move(1/hz,s)
  if(Math.abs(f.p.z-bridge.z)<1.83){
   assert.ok(f.p.y<6&&Math.abs(f.p.x-bridge.x)<5)
   through=true
  }
 }
 assert.ok(through&&f.guiding<0)
}
assert.ok(height(bridge.x+16,bridge.z,1)>15)
assert.ok(height(bridge.x,bridge.z,16)>12)
console.log('PASS old save, new areas, shared lights, refusal of invalid jumps, 2nd life, bridge')


// Simulate a world saved before the outer lights existed.
const {create,exchange}=await import('../src/session.js')
const {hoops,originalLights}=await import('../src/land.js')
const data=create(),connected=new Map()
delete data.s.beacons
data.s.orbs=Array(originalLights).fill(0);data.s.orbs[2]=18.4;data.s.seals=2
const old=birth(data.s,'旧人')
data.players.local=old
Object.assign(old,{x:0,y:.85,z:70,stone:9,rank:1})
let state=exchange(data,connected,{key:'local',active:true,present:true},1)
assert.equal(state.s.orbs[2],18.4);assert.equal(state.s.orbs.length,58)
assert.ok(state.s.orbs.slice(originalLights).every(x=>x===0))
assert.equal(state.s.seals,2);assert.equal(state.p.z,70)
assert.ok(apply(data.s,old,'south').ok);assert.equal(old.z,origin().z)
assert.equal(old.stone,9);assert.equal(old.rank,1)
for(let j=originalLights;j<hoops.length;j++){
 const [x,y,z]=hoops[j]
 assert.ok(x<bounds.east&&x>bounds.west&&z<bounds.south&&z>bounds.north)
 assert.ok(y<=188&&y>=height(x,z,y)+.84)
}
console.log('PASS 19 to 58 light migration, cooldown and return to south')

