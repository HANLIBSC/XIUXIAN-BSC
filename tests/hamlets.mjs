import assert from 'node:assert/strict'
import {plan,types,structures,ramparts,roofAt} from '../src/geography.js'
import {housePlan,sectStyle} from '../src/sectstyle.js'

// The local X axis rotates towards -Z, as in the Three.js meshes.
// Use all four separating axes, so narrow angled alleys are tested too.
function box(x,z,w,d,a){
 const c=Math.cos(a),s=Math.sin(a)
 return {x,z,u:w/2,v:d/2,axes:[[c,-s],[s,c]]}
}
function reach(b,x,z){
 return Math.abs(b.axes[0][0]*x+b.axes[0][1]*z)*b.u+Math.abs(b.axes[1][0]*x+b.axes[1][1]*z)*b.v
}
function gap(a,b){
 let g=-Infinity
 for(const [x,z] of [...a.axes,...b.axes])
  g=Math.max(g,Math.abs((a.x-b.x)*x+(a.z-b.z)*z)-reach(a,x,z)-reach(b,x,z))
 return g
}
const walls=ramparts(3).map(b=>box(b.x,b.z,b.w+.66,b.d+.66,b.a))
const samples=new Map(),runs=[]
let buildings=Infinity,wall=Infinity,street=Infinity,n=0
const states=[{owner:0},...Array.from({length:8},(_,sectStyle)=>Array.from({length:48},(_,i)=>({owner:i+1,sectStyle}))).flat()]
for(let i=-10;i<=10;i++)for(let j=11;j<17;j++){
 const p=plan(i,j)
 samples.set(p.kind,p)
 for(const r of states){
  const plots=housePlan(p,r)
  const boxes=plots.map(h=>{
   assert([h.x,h.z,h.w,h.depth,h.h,h.rot].every(Number.isFinite))
   assert(h.w>0&&h.depth>0&&h.h>0)
   return box(h.x-p.x,h.z-p.z,h.w,h.depth,h.rot)
  })
  for(let k=0;k<boxes.length;k++){
   const a=boxes[k]
   street=Math.min(street,Math.abs(a.z)-reach(a,0,1))
   for(let l=0;l<k;l++){
    const g=gap(a,boxes[l])
    if(g<=0)assert.fail(JSON.stringify({tile:p.id,...r,k,l,g}))
    buildings=Math.min(buildings,g)
   }
   for(const b of walls)wall=Math.min(wall,gap(a,b))
  }
  if(n++%317===0)runs.push({p,r,plots:structuredClone(plots)})
 }
}
assert.equal(samples.size,types.length)
assert(buildings>1&&wall>1&&street>3.5)
for(const {p,r,plots} of runs.reverse())assert.deepEqual(housePlan(p,r),plots)

// Legacy maps store each style on the ruling group instead of its cells.
for(const p of samples.values()){
 const signatures=new Set()
 for(let style=0;style<8;style++){
  const owner=205,old={owner,city:3,houses:20},r={...old,sectStyle:style}
  const atlas={cells:{[p.id]:old},dynasty:{groups:{[owner]:{style}}}}
  const fresh={cells:{[p.id]:r}}
  const plots=housePlan(p,r)
  signatures.add(plots[0].name)
  assert.equal(plots[0].name,sectStyle(r).sanctum)
  assert.notDeepEqual(plots,housePlan(p,{...r,owner:206}))
  assert.equal(structures(p,{}),0)
  assert.equal(structures(p,{...r,houses:2}),3)
  assert.equal(structures(p,r),plots.length)
  for(const b of plots){
   const c=Math.cos(b.rot),s=Math.sin(b.rot)
   for(const side of [-1,1]){
    const dx=b.w*.49*side,dz=b.depth*.49
    const x=b.x+c*dx+s*dz,z=b.z-s*dx+c*dz
    assert.equal(roofAt(x,z,atlas),p.base+b.h+.13)
    assert.equal(roofAt(x,z,fresh),roofAt(x,z,atlas))
   }
  }
  for(let x=-64;x<=64;x++)for(const z of [-2,0,2])assert.equal(roofAt(p.x+x,p.z+z,atlas),0)
 }
 assert.equal(signatures.size,8)
}
console.log('PASS',n,'settlements, all climates, legacy ownership, rotated collisions, cache replay. Minimum house, wall and street-center clearances:',...[buildings,wall,street].map(v=>v.toFixed(2)))
