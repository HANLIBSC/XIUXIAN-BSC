import assert from 'node:assert/strict'
import {plan} from '../src/geography.js'
import {precinct,palaceBlock} from '../src/monuments.js'
import {sectStyle} from '../src/sectstyle.js'

const island=plan(-8,-13)
const templates=new Set(),runs=new Set()
let minGap=Infinity,minEaves=Infinity,count=0
const layouts=new Set()
function canopyGap(a,b){
 const project=(p,t)=>.5*(Math.abs(Math.cos(p.rotation-t))*p.w+Math.abs(Math.sin(p.rotation-t))*p.d)
 return Math.max(...[a.rotation,b.rotation,a.rotation+Math.PI/2,b.rotation+Math.PI/2].map(t=>
  Math.abs((a.x-b.x)*Math.cos(t)-(a.z-b.z)*Math.sin(t))-project(a,t)-project(b,t)))
}
const base={owner:9,city:3,sectStyle:3}
const original=precinct(island,base)
const barrier=(r,x,y,z)=>palaceBlock(island,r,island.x+x,island.base+y,island.z+z)
for(let sect=0;sect<8;sect++)for(let owner=1;owner<=256;owner++){
 const r={owner,city:3,sectStyle:sect}
 const {buildings,pads,spans}=precinct(island,r)
 assert(buildings.length<=9&&buildings.length>=8)
 const kind=sectStyle(r).kind
 assert.equal(kind,sect)
 templates.add(buildings.map(b=>b.id).join(','))
 runs.add(JSON.stringify(buildings))
 const landing=pads.find(p=>p.threshold)
 assert.equal(landing.y,219.86)
 for(const x of [-10.32,0,10.32])for(const z of [6,22,37.4]){
  assert(barrier(r,x,218,z),'missing landing floor')
  assert(!barrier(r,x,225,z),'landing obstructed')
 }
 if(owner===1)layouts.add(JSON.stringify(pads.map(({x,y,z})=>[Math.round(x/10),Math.round(y/10),Math.round(z/10)])))
 for(const p of pads){
  assert(p.bottom>100&&p.roots.length>=8)
  for(const root of p.roots){
   // Narrow satellite ends must block a rider independently of the core.
   assert(barrier(r,root.x,p.y-root.h*.72-2,root.z))
  }
  assert(!barrier(r,p.x,p.bottom-4,p.z),'invisible rock below broken root')

  assert(Math.abs(p.x)+p.w/2<255)
  assert(Math.abs(p.z)+p.d/2<255)
  for(const other of pads){
   if(other===p)continue
   const gap=Math.max(Math.abs(p.x-other.x)-(p.w+other.w)/2,Math.abs(p.z-other.z)-(p.d+other.d)/2)
   minGap=Math.min(minGap,gap)
   assert(gap>5,kind+' '+gap)
  }
  assert(barrier(r,p.x,p.y-2,p.z))
 }
 for(const b of buildings){
  assert(b.y+b.h<448)
  for(const other of buildings)if(other!==b)minEaves=Math.min(minEaves,canopyGap(b,other))
  if(b.id!=='TitanArch')assert(barrier(r,b.x,b.y+1,b.z))
 }
 for(const [x,z,u,v,h,dh]of spans){
  assert(Math.abs(dh)<Math.hypot(u-x,v-z)*.69)
  for(const t of [.12,.5,.87])assert(barrier(r,x+t*(u-x),h+t*dh-1,z+t*(v-z)))
 }
 for(const z of [251,150,90,0,-39,-73,-80])assert(!barrier(r,0,299,z))
 assert(barrier(r,0,299,-88))
 assert(barrier(r,0,236,-39))
 assert(!barrier(r,0,245,-39))
 assert(!barrier(r,0,2,0))
 count++
}
assert(minEaves>15)
assert.equal(layouts.size,8)
assert.equal(templates.size,24)
assert.equal(runs.size,count)
assert.deepEqual(precinct(island,base),original)
assert.notDeepEqual(precinct(island,{...base,owner:18}),original)
assert.notDeepEqual(precinct(island,{...base,sectStyle:1}),original)
assert(!barrier({...base,owner:0},0,299,-88))
assert(!barrier({...base,city:2},0,299,-88))
console.log('PASS',count,'distinct sect skylines, eight lineages, 24 landmark sets, min floating terrace gap',minGap.toFixed(2),'min eave gap',minEaves.toFixed(2),'clear approach, vacancy, rebuild and owner turnover')
