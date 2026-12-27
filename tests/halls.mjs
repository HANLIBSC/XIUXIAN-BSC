import assert from 'node:assert/strict'
import {flight} from './test-flight.mjs'
import {halls,approach,inside,talking} from '../src/rooms.js'
import {fresh,birth,apply,moveTo} from '../src/world.js'
const sim=flight(()=>{}),{p}=sim,s=fresh(),me=birth(s,'流照')
assert.equal(new Set(halls.map(h=>h.npc)).size,halls.length)
assert.equal(new Set(halls.map(h=>h.game)).size,12)
const tick=(n,gate=()=>false,dt=1/60)=>{
 for(let i=0;i<n&&!gate();i++){
  sim.move(dt,s)
  if(i%6===0)moveTo(me,p,s)
 }
 moveTo(me,p,s)
}
const bad=[]
for(const h of halls)for(const mode of [0,1]){
 try{
 const a=apply(s,me,'visitHall',h.id)
 assert.ok(a.ok)
 sim.spawn(a.warp)
 assert.equal(approach(p)?.h.id,h.id)
 if(mode){sim.steer('KeyQ');tick(60,()=>p.walk);sim.keys.clear()}
 else sim.dismount()
 assert.ok(p.walk&&p.hidden&&!inside(p),'walk')
 sim.steer('KeyW')
 if(mode)sim.steer('ShiftLeft')
 tick(880,()=>inside(p),mode?1/24:1/60)
 assert.equal(p.room,h.id,'enter '+h.name)
 assert.equal(p.room,me.room,'save')
 tick(750,()=>talking(p))
 assert.ok(talking(p)&&talking(me),'talk')
 sim.clear()
 if(mode){sim.steer('KeyS');tick(930,()=>!inside(p));sim.clear()}
 else sim.leave()
 assert.ok(!inside(p)&&p.walk,'leave')
 assert.equal(approach(p)?.h.id,h.id,'return')
 sim.dismount();assert.ok(!p.walk&&!p.hidden,'summon')
 }catch(e){bad.push([h.id,mode,e.message.slice(0,42),p.x.toFixed(1),p.y.toFixed(1),p.z.toFixed(1),p.room,me.room])}
}
if(bad.length){console.log(JSON.stringify(bad));throw Error('hall transitions failed')}
sim.spawn({x:0,y:120,z:138,yaw:0})
sim.dismount();assert.ok(!p.walk&&p.hidden)
sim.steer('Space');sim.steer('ShiftLeft');tick(60*52)
assert.ok(p.y>800000&&p.y===me.y)
const peak=p.y
sim.dismount();assert.ok(!p.walk&&!p.hidden)
sim.keys.delete('Space');sim.steer('KeyQ');tick(60*65,()=>p.y<100)
assert.ok(p.y<100)
console.log('PASS',halls.length,'halls via P + Q, slow walk + sprint, talk, backtrack + leave, sword, altitude',Math.round(peak))
