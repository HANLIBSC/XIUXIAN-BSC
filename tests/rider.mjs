// Run from the project root. Node 22.18+ / 24, matching the animation exporter.
import assert from 'node:assert/strict'
import {NodeIO} from '@gltf-transform/core'
import * as T from 'three'
import {bindRider} from '../src/rider.ts'
const io=new NodeIO()
const d=await io.read('art/jade.glb')
const primitive=d.getRoot().listMeshes()[0].listPrimitives()[0]
const packed=primitive.getAttribute('POSITION').getArray()
const normal=primitive.getAttribute('NORMAL').getArray(),uv=primitive.getAttribute('TEXCOORD_0').getArray()
const size=packed.length/3,raw=new Float32Array(size*8)
for(let i=0;i<size;i++){
 raw.set(packed.subarray(3*i,3*i+3),8*i)
 raw.set(normal.subarray(3*i,3*i+3),8*i+3)
 raw.set(uv.subarray(2*i,2*i+2),8*i+6)
}
function prepare(position){
 const g=new T.BufferGeometry()
 g.setAttribute('position',position)
 g.setIndex(new T.BufferAttribute(primitive.getIndices().getArray(),1))
 return bindRider(g,new T.MeshBasicMaterial())
}
const base=prepare(new T.BufferAttribute(packed,3))
const rig=prepare(new T.InterleavedBufferAttribute(new T.InterleavedBuffer(raw,8),3,0))
const mesh=rig.mesh,joints=mesh.geometry.attributes.skinIndex.array,weights=mesh.geometry.attributes.skinWeight.array
for(const a of ['skinIndex','skinWeight','drapeMask','lining'])assert.deepEqual(mesh.geometry.attributes[a].array,base.mesh.geometry.attributes[a].array,'GLB interleaved and separate attributes must yield the same binding')
for(let i=0;i<size;i++){
 let sum=0
 for(let j=i*4;j<i*4+4;j++){
  assert.ok(weights[j]>=0&&weights[j]<=1&&joints[j]<mesh.skeleton.bones.length)
  sum+=weights[j]
 }
 assert.ok(Math.abs(sum-1)<2e-6)
}
const origin=new T.Vector3(),v=new T.Vector3(),expected=new T.Vector3(),poses=[]
let maxDrift=0,maxEdgeDelta=0
const p=new Float32Array(size*3)
const idx=mesh.geometry.index.array
const len=(buf,a,b)=>Math.hypot(buf[a]-buf[b],buf[a+1]-buf[b+1],buf[a+2]-buf[b+2])
const actions=[[0,0,0],[1,0,0],[.46,0,1],[.89,0,-1],[.78,1,0],[.78,-1,0],[1,1,-1],[1,-1,1]]
for(const action of actions){
 for(let k=0;k<86;k++){
  rig.update(k/60,1/60,...action)
  mesh.updateMatrixWorld()
  const knot=rig.anchor(origin)
  expected.set(0,.203,-.084).applyMatrix4(mesh.getObjectByName('Head').matrixWorld)
  assert.ok(knot.distanceTo(expected)<1e-6)
 }
 poses.push(origin.clone())
 for(let i=0;i<size;i++){
  v.fromArray(packed,i*3)
  mesh.applyBoneTransform(i,v)
  v.toArray(p,3*i)
  if(packed[3*i+1]<.119)maxDrift=Math.max(maxDrift,v.distanceTo(expected.fromArray(packed,3*i)))
 }
 for(let j=0;j<idx.length;j++){
  let a=3*idx[j],b=3*idx[j%3===2?j-2:j+1]
  maxEdgeDelta=Math.max(maxEdgeDelta,len(p,a,b)-len(packed,a,b))
 }
}
assert.ok(maxDrift<.0001,'Both soles must remain on the sword, drift '+maxDrift)
assert.ok(maxEdgeDelta<.14,'Check the seam between sleeves, hem and boots, stretch '+maxEdgeDelta)
assert.ok(poses[4].x>poses[0].x+.13&&poses[5].x<poses[0].x-.13,'Shoulders must lean into each turn')
assert.ok(poses[3].z>poses[2].z+.17&&poses[1].z>poses[0].z+.09,'Dive and sprint must lean forward')
console.log('PASS rider',size,'vertices',mesh.skeleton.bones.length,'bones',actions.length,'poses, maximum foot drift',maxDrift,'maximum edge stretch',maxEdgeDelta)

