import assert from 'node:assert/strict'
import * as T from 'three'
import {build} from 'esbuild'
import {flight} from './test-flight.mjs'
import {approachPoint,halls,local,inside} from '../src/rooms.js'
import {fresh} from '../src/world.js'

const source=(await build({entryPoints:['src/solid.ts'],bundle:true,format:'esm',write:false})).outputFiles[0].text
const {skySolids}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const scene=new T.Scene(),root=new T.Group()
root.name='太微宫'
scene.add(root)
// A sheet thinner than one simulation step. A test at the end of the
// frame only would miss the leading edge and let the sword through.
const wall=new T.Mesh(new T.BoxGeometry(30,40,.024),new T.MeshBasicMaterial())
wall.name='StoneVaults'
wall.position.set(0,170,20)
root.add(wall)
const solids=skySolids(scene)
const sim=flight(()=>{}),p=sim.p,s=fresh()
sim.setSolids(solids)
const start=new T.Vector3(0,170,24),end=new T.Vector3(0,170,14)
const f=solids.fraction(start,end)
assert(f>.34&&f<.39,'stop short of the far side of a wall')
assert.equal(solids.fraction(start,end.set(0,170,23)),1)
assert(solids.reach(0,170,21,0,0,1)<.4)
assert.equal(solids.reach(0,170,21,1,0,0),1)
for(const hz of [12,30,60]){
 const tick=n=>{for(let i=0;i<n;i++)sim.move(1/hz,s)}
 sim.spawn({x:0,y:170,z:36,yaw:0})
 sim.steer('KeyW');sim.steer('ShiftLeft');tick(hz)
 assert(p.z>22.5&&p.z<22.9,'sword clearance')
 assert.equal(p.y,170)
 sim.clear();sim.steer('KeyS');tick(hz*1.4)
 assert(p.z>27,'retreat')
 sim.spawn({x:0,y:126,z:20,yaw:0})
 sim.steer('Space');sim.steer('ShiftLeft');tick(hz)
 assert(p.y>147&&p.y<148,'a real overhead surface stops a climb')
 sim.clear();sim.steer('KeyS');tick(hz*1.4)
 sim.clear();sim.steer('Space');sim.steer('ShiftLeft');tick(hz*3)
 assert(p.y>225,'can rise after moving out from under the overhang')
 for(const h of halls){
  sim.spawn(approachPoint(h.id))
  sim.steer('ShiftLeft');sim.steer('KeyW')
  for(let i=0;i<hz*2;i++){
   const y=p.y
   tick(1)
   assert(Math.abs(p.y-y)*hz<28.1,'no roof teleport at '+h.name)
  }
  const {v}=local(h,p)
  assert(v>2.99&&v<h.dist-.2,h.name+' airborne gate clearance')
  sim.clear();sim.steer('KeyQ');tick(hz)
  assert(p.walk&&p.hidden,'descend to steps at '+h.name)
  sim.clear();sim.steer('KeyW')
  for(let j=0;j<3*hz&&!inside(p);j++)tick(1)
  assert.equal(p.room,h.id,'walk across threshold at '+h.name)
 }
}
console.log('PASS swept flight, roof, blade, camera arm, Q on stairs and entry at 35 halls × 3 frame rates')
