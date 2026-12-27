import assert from 'node:assert/strict'
import {flight} from './test-flight.mjs'
import {fresh} from '../src/world.js'
import {create,exchange} from '../src/session.js'
import {discover,visibleWorld,evolve,newWorld} from '../src/society.js'
import {grid,span,side,plan,cell,coastHeight,province} from '../src/geography.js'

// A second low-word copy of a coordinate used to clone the first province.
for(const [i,j] of [[4,11],[4+2**32,11],[4-2**32,11],[7,11+2**32],[2**40,-(2**40)]]){
 const m=plan(i,j),a=grid(i,j),b=grid(i+1,j),c=grid(i,j+1)
 for(let k=0;k<=side;k++){
  assert.equal(a[k*(side+1)+side],b[k*(side+1)])
  assert.equal(a[(side+1)*side+k],c[k])
 }
 for(const d of [-.25,0,.25]){
  const x=i*span+span*.5+d,z=j*span+span*.5+d
  assert.equal(cell(x),i+(d>=0?1:0))
  assert.equal(cell(z),j+(d>=0?1:0))
  assert(Number.isFinite(coastHeight(x,z)))
 }
 assert.equal(coastHeight(m.x,m.z),m.base)
 assert.equal(province(m.x,m.z).id,m.id)
}
const low=plan(4,11)
for(const k of [2**32,-(2**32)])for(const p of [plan(4+k,11),plan(4,11+k)])
 assert.notEqual(p.offset,low.offset)
assert.equal(low.name,'长渊洲')
assert.equal(low.offset,118.26782878488302)

// Keep sub-frame travel through several diagonal seams and a slow walk
// at the upper end of the serialized coordinate range.
const motion=(x,z,yaw,walk,hz,seconds,boost)=>{
 const f=flight(()=>{}),s=fresh()
 f.spawn({x,y:walk?coastHeight(x,z):860,z,yaw,walk})
 f.steer('KeyW')
 if(boost)f.steer('ShiftLeft')
 for(let frame=0;frame<hz*seconds;frame++)f.move(1/hz,s)
 return [f.p.x-x,f.p.z-z]
}
for(const [hz,yaw,seconds,boost] of [[30,-2.15,83,true],[120,-Math.PI*.5,10,false],[240,.7,12,false]]){
 const normal=motion(1e4,-1e4,yaw,false,hz,seconds,boost)
 const remote=motion(2**49,-(2**49),yaw,false,hz,seconds,boost)
 for(const axis of [0,1])assert(Math.abs(remote[axis]-normal[axis])<.14)
}
const peak=plan(2**40,-(2**40))
const walk=motion(peak.x,peak.z,-Math.PI/2,true,120,3,false)
assert(walk[0]>8.42&&walk[0]<8.81&&Math.abs(walk[1])<.13)

// Entering a distant frontier gives neighbouring settlements time to grow.
// Observation never claims a visit for the player, never fans out recursively,
// and never puts rendered styles or private rosters into the saved record.
const w=newWorld(),before=w.order.length
const visitor={x:peak.x,y:peak.base+11,z:peak.z,name:'看海'}
discover(w,visitor)
const newly=w.order.slice(before)
assert(newly.length>=4&&newly.length<=9)
const neighbor=newly.find(k=>k!==peak.id)
assert.equal(w.cells[neighbor].seen,0)
assert.equal(w.cells[peak.id].by,'看海')
for(let n=0;n<120;n++)discover(w,visitor)
assert.equal(w.order.length,before+newly.length)
evolve(w,60)
assert.equal(w.cells[neighbor].last,2)
const old=w.cells['2,0'],g=w.dynasty.groups[old.owner]
const info=visibleWorld(w,visitor).cells['2,0']
assert.equal(info.sectStyle,g.style)
assert(!('cadres' in info)&&!('sectStyle' in old))
assert.notEqual(old,info)
const world=create(),connections=new Map()
exchange(world,connections,{key:'a',act:'enter',nonce:'1',v:'远客',present:true},0)
const position={x:peak.x,y:957,z:peak.z,yaw:2.2}
exchange(world,connections,{key:'a',present:true,position},20)
for(let i=55;i<=150;i++)grid(-i,i+5)
const saved=JSON.parse(JSON.stringify(world))
const again=exchange(saved,new Map(),{key:'a',present:true},40)
assert.equal(again.p.x,peak.x)
assert.equal(again.p.z,peak.z)
assert.equal(again.s.frontier.cells[peak.id].by,'远客')
assert.equal(coastHeight(peak.x,peak.z),peak.base)
console.log('PASS remote seams, signed high bits, far walking and flight, bounded active frontier, ownership and disk revisit')
