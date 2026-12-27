// Play the actual fitted skeleton into the long-range index buffers.
// Verify joints and sampled vertices, not just the parent's world position.
import * as T from 'three'
import {NodeIO} from '@gltf-transform/core'
import assert from 'node:assert/strict'
import {fieldCast} from '../src/fieldCast.ts'
import {flightPoses} from '../src/flightCast.ts'
import {retinue} from '../src/retinue.ts'
const models=new Map(),io=new NodeIO(),vec=new T.Vector3()
const walkers=['General','Oracle','Elder','Dancer']
const ids=[...walkers,'Regent','Scribe','Herbalist','Vanguard','Seer','Tide']
for(const id of ids){
 const art=await io.read('art/imperial/'+id+'.glb')
 for(const key of [id,id+'Low']){
  const p=art.getRoot().listNodes().find(o=>o.getName()===key).getMesh().listPrimitives()[0]
  const g=new T.BufferGeometry()
  for(const [a,b,n] of [['position','POSITION',3],['normal','NORMAL',3],['uv','TEXCOORD_0',2]]){
   g.setAttribute(a,new T.BufferAttribute(p.getAttribute(b).getArray(),n))
  }
  g.setIndex(new T.BufferAttribute(p.getIndices().getArray(),1))
  models.set(key,new T.Mesh(g,new T.MeshStandardMaterial()))
 }
}
const bind=fieldCast(models),town=new T.Group()
town.position.set(3e8,1000,-8e8)
const eye=new T.Vector3()
function spawn(id){
 const pivot=new T.Group(),proxy=models.get(id+'Low').clone()
 town.add(pivot);pivot.add(proxy);pivot.userData={mesh:proxy}
 bind(pivot,id,2)
 return pivot
}
function frame(id,pivot,t,d,low=false,flying=false){
 const slot=pivot.userData
 if(walkers.includes(id))slot.travel=t*1.27
 if(flying)pivot.rotation.set(Math.sin(t*2)*.29,t,.176+.15*Math.sin(t),'YXZ')
 eye.set(0,1,d)
 slot.animate(eye,t,.57,low,flying)
 pivot.updateMatrixWorld(true)
 const mesh=pivot.children.find(m=>m.isSkinnedMesh)
 assert.ok(mesh&&pivot.visible&&!slot.mesh.visible,id+' still in the rest pose at '+d)
 return mesh
}
function sample(mesh){
 const {position}=mesh.geometry.attributes
 const index=mesh.geometry.index.array
 const xyz=[]
 for(let j=0;j<index.length;j+=11){
  mesh.applyBoneTransform(index[j],vec.fromBufferAttribute(position,index[j]))
  assert.ok(vec.length()<3)
  xyz.push(vec.clone())
 }
 return xyz
}
function delta(a,b){
 assert.equal(a.length,b.length)
 return a.reduce((peak,v,i)=>Math.max(peak,v.distanceTo(b[i])),0)
}
function matrices(m){return m.skeleton.bones.map(b=>b.matrixWorld.toArray())}
for(const id of ids){
 const pivot=spawn(id),air=id==='Seer'||id==='Vanguard'
 const a=frame(id,pivot,3,154,true,air),skeleton=a.skeleton
 const triangles=a.geometry.index.count/3
 assert.ok(triangles>400&&triangles<=900)
 const before=sample(a)
 const b=frame(id,pivot,3.31,187,true,air)
 const travel=delta(before,sample(b))
 assert.ok(travel>(walkers.includes(id)?.1:.01),id+' motion '+travel)
 // Simulate crossing both thresholds and switching quality at the same
 // instant. The frame must be identical with or without the LOD change.
 const reference=matrices(b)
 const stream=b.geometry.attributes.position
 for(const [d,low] of [[40,false],[21,false],[50,true],[139,false],[179,true]]){
  const m=frame(id,pivot,3.31,d,low,air)
  assert.equal(m.skeleton,skeleton)
  assert.deepEqual(matrices(m),reference)
  if(d>25)assert.equal(m.geometry.attributes.position,stream)
  else assert.ok(m.geometry.attributes.position.count>stream.count)
 }
 const other=spawn(id)
 const c=frame(id,other,4.5,162,false,air)
 assert.equal(c.geometry,b.geometry)
 assert.notEqual(c.skeleton,skeleton)
 const away=air?375:320
 const distant=frame(id,pivot,3.85,away,false,air)
 assert.ok(distant.material.opacity<1&&distant.material.opacity>0)
 pivot.userData.animate({x:700,y:1,z:0},4,.57,false,air)
 assert.ok(!pivot.visible&&pivot.children.length===1)
 const reset=frame(id,pivot,4.5,162,false,air)
 assert.equal(delta(sample(c),sample(reset)),0)
 pivot.userData.disposeActor();other.userData.disposeActor()
 console.log(id,triangles,'triangles, peak movement',travel.toFixed(3))
}
for(const id of walkers){
 const a=flightPoses(id,models.get(id+'Low'))
 let movement=0
 for(let i=0;i<a.veer.count;i++){
  const length=vec.fromBufferAttribute(a.veer,i).length()
  if(a.position.getY(i)<.075)assert.ok(length<.00001)
  movement=Math.max(movement,length)
 }
 assert.ok(movement>.08&&movement<.56,id+' bank displacement '+movement)
}
const scene=new T.Scene(),tick=retinue(scene,models,()=>new T.Group(),null)
const guard=scene.children[0],m=guard.children[0]
eye.copy(guard.position);eye.z+=206
tick(1,{},eye,false)
const p=sample(m)
tick(2.71,{},eye,false)
assert.ok(guard.visible&&m.geometry.index.count/3<=700&&delta(p,sample(m))>.035)
console.log('PASS live distant villagers, courtiers, patrols, battle bank and both level-of-detail transitions')
