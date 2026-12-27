import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {NodeIO} from '@gltf-transform/core'
import {fresh,apply,birth,tide,moveTo} from '../src/world.js'
import {climate} from '../src/climate.js'
import {distance,sites} from '../src/land.js'
import {skylights} from '../src/skypaths.js'
const code=(await build({stdin:{contents:"export {tourSample} from './src/tour.ts';export {flight} from './src/flight.ts';export {outline,throneAvoid} from './src/throneground.js';export {heavenAvoid} from './src/heavenground.js';export {relicAvoid} from './src/relicground.js'",resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].text
const {flight,tourSample,outline,throneAvoid,heavenAvoid,relicAvoid}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const io=new NodeIO()
for(const id of ['Sovereign','Belfry','Monastery']){
 const doc=(await io.read('art/imperial/'+id+'.glb')).getRoot()
 const [hi,lo]=[id,id+'Low'].map(n=>doc.listNodes().find(v=>v.getName()===n).getMesh().listPrimitives()[0])
 assert.ok(hi.getIndices().getCount()>lo.getIndices().getCount()*3)
 if(id==='Sovereign'){
  const p=hi.getAttribute('POSITION'),a=p.getArray(),mi=p.getMin([]),ma=p.getMax([])
  outline({count:p.getCount(),getX:i=>a[3*i],getY:i=>a[3*i+1],getZ:i=>a[3*i+2]}, {x:(mi[0]+ma[0])/2,y:mi[1],z:(mi[2]+ma[2])/2},486/(ma[1]-mi[1]))
 }
}
const s=fresh(),p=birth(s,'羽'),q=birth(s,'宁')
assert.ok(!apply(s,p,'edict',0).ok)
moveTo(p,{...sites[1],yaw:0},s);assert.ok(apply(s,p,'repair').ok)
for(const a of [p,q])moveTo(a,{...sites[13],yaw:0},s)
assert.ok(!apply(s,p,'edict',3).ok)
assert.ok(apply(s,q,'lightWay').ok)
for(const a of [-1,6,NaN,'1',null,.1])assert.ok(!apply(s,q,'edict',a).ok)
for(const id of [3,0,2,1,5,4]){
 assert.ok(apply(s,p,'edict',id).ok)
 tide(s,59.75);assert.equal(climate(s.time,s.weather).id,id)
 assert.ok(!apply(s,q,'edict',5).ok)
 tide(s,.25);assert.equal(s.weather,undefined)
}
let sampled=0,flights=0
for(let i=0;i<4;i++){
 moveTo(p,{...sites[13],yaw:0},s)
 assert.ok(!apply(s,p,'beyond',4).ok)
 const start=apply(s,p,'beyond',i).warp
 assert.equal(distance(start,tourSample(i+4,0)),0)
 assert.ok(!apply(s,p,'edict',3).ok)
 for(let t=0;t<30;t+=1/60){
  const a=tourSample(4+i,t)
  for(const d of [0,2.33,-2.33,a.zoom]){
   const b={x:a.x+Math.sin(a.yaw)*d,z:a.z+Math.cos(a.yaw)*d,y:a.y+(d>3?2.43-d*Math.sin(a.pitch):0)},before={...b}
   throneAvoid(b);heavenAvoid(b);relicAvoid(b)
   assert.ok(distance(b,before)<.001,JSON.stringify({i,t,d,b,before}))
   if(i===0&&Math.abs(b.z+519)<38)assert.ok(Math.hypot(b.x-309,b.y-175)>117)
   sampled++
  }
  if(a.end)break
 }
 for(let offset of [0,.4,.68,.98]){
  const a=tourSample(4+i,offset*skylights[i].points.at(-1)[0])
  const sim=flight(()=>{})
  sim.spawn(a);sim.fly(13)
  for(let j=0;j<60*72&&sim.guiding!==-1;j++)sim.move(1/60,s)
  assert.ok(distance(sim.p,sites[13])<5,JSON.stringify({i,offset,p:sim.p}))
  flights++
 }
}
console.log('PASS edict, duration, world lock, actual sculpt,',sampled,'samples,',flights,'interrupted return flights')
