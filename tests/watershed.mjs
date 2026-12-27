import assert from 'node:assert/strict'
import {NodeIO} from '@gltf-transform/core'
import {KHRMaterialsVolume} from '@gltf-transform/extensions'
import {crags,plan,hitsCrag,span} from '../src/geography.js'
import {profiles} from '../src/valleyProfiles.js'
import {build} from 'esbuild'

const io=new NodeIO().registerExtensions([KHRMaterialsVolume])
const models={}
for(const id of ['bedrock','escarp',...Object.keys(profiles).map(k=>'valley_'+k)]){
 const doc=await io.read('art/expanse/'+id+'.glb')
 const prim=doc.getRoot().listMeshes()[0].listPrimitives()[0]
 models[id]=prim.getAttribute('POSITION')
 if(id.startsWith('valley_'))assert.equal(prim.getAttribute('_TINT').getCount(),models[id].getCount())
}
const {outputFiles}=await build({entryPoints:['src/valley.ts'],bundle:true,format:'esm',write:false,minify:true})
const {cliffs}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
let matched=0
cliffs(null,null,([x,z],verts,tint,indices,trees)=>{
 const pair=Object.entries(profiles).find(([k,f])=>f.source[0]===x&&f.source[1]===z)
 if(!pair)return
 const [id,p]=pair,ref=models['valley_'+id]
 const input=new Float32Array(verts)
 const extents=[0,1,2].map(i=>input.filter((v,j)=>j%3===i))
 const low=extents.map(v=>Math.min(...v)),high=extents.map(v=>Math.max(...v))
 const size=Math.max(...low.map((v,i)=>high[i]-v))
 assert.equal(ref.getCount(),input.length/3)
 for(let i=0;i<input.length;i++){
  const a=i%3,v=(input[i]-(a===1?low[a]:(high[a]+low[a])*.5))/size
  assert(Math.abs(ref.getArray()[i]-v)<1e-6,'source changed '+id+' '+i)
 }
 assert.equal(trees.length,p.trees.length);matched++
})
assert.equal(matched,3)
console.log('PASS all three outer ridge meshes use original harbour vertices and plant sites')
const seen=new Set(),first=structuredClone(crags(plan(-9,9)))
let checks=0,ground=0
for(let i=1;i<=90;i++){
 const p=plan(-i,i)
 for(const o of crags(p)){
  assert(o.y<0,'rock has exposed bottom')
  assert(Math.hypot(o.x-p.x,o.z-p.z)-o.rad>=111)
  assert(Math.max(Math.abs(o.x-p.i*span),Math.abs(o.z-p.j*span))+o.rad<320)
  assert(!hitsCrag(p,p.x,p.base+1,p.z))
  if(seen.has(o.id))continue
  seen.add(o.id)
  const v=models[o.id]
  const lo=v.getMin([]),hi=v.getMax([]),scale=Math.max(...lo.map((n,i)=>hi[i]-n))
  for(let j=0;j<v.getCount();j++){
   const [a,b,c]=v.getElement(j,[]).map((n,k)=>(n-(k===1?lo[k]:(hi[k]+lo[k])/2))/scale)
   const x=o.x+o.C*a*o.w+o.S*c*o.d,z=o.z-o.S*a*o.w+o.C*c*o.d,y=o.y+b*o.h
   if(y<0){ground++;continue}
   assert(hitsCrag(p,x,y,z,.11),'miss '+o.id+' '+[j,x,y,z]);checks++
  }
 }
}
assert.equal(seen.size,5)
assert.deepEqual(first,crags(plan(-9,9)))
console.log('PASS exposed vertices',checks,'submerged',ground,'in five profiles, village clearances and repeat generation across 90 provinces')
