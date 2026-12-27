// Run with Node 24 from work/tide after generating art/imperial/*.glb.
import {strict as assert} from 'node:assert'
import {NodeIO} from '@gltf-transform/core'
import * as T from 'three'
import {retinue,society} from '../src/retinue.ts'
import {bridgeLevel} from '../src/citadel.js'

const io=new NodeIO(),ensemble=new Map()
const v=new T.Vector3(),u=new T.Vector3()
const jobs=['General','Oracle','Elder','Dancer']
for(let id of jobs){
 const glb=await io.read('art/imperial/'+id+'.glb')
 for(let name of [id,id+'Low']){
  const prim=glb.getRoot().listNodes().find(n=>n.getName()===name).getMesh().listPrimitives()[0]
  const geom=new T.BufferGeometry()
  const raw=prim.getAttribute('POSITION').getArray()
  const buffer=new T.InterleavedBuffer(new Float32Array(raw.length/3*8),8)
  const xyz=new T.InterleavedBufferAttribute(buffer,3,3)
  for(let i=0;i<xyz.count;i++)xyz.setXYZ(i,raw[3*i],raw[3*i+1],raw[3*i+2])
  geom.setAttribute('position',xyz)
  geom.setIndex(new T.BufferAttribute(prim.getIndices().getArray(),1))
  ensemble.set(name,new T.Mesh(geom,new T.MeshStandardMaterial()))
 }
 const actor=society(id,ensemble.get(id),ensemble.get(id+'Low'))()
 const {mesh}=actor
 assert.equal(mesh.skeleton.bones.length,21)
 for(const fine of [false,true]){
  let maxSole=0,armMotion=0
  for(const motion of [[0,0,0,0],[1.44,1,.7,0],[4,1,-.8,0],[6,0,0,1]]){
   const [time,greet,look,flight]=motion
   actor.pose(time,.73,greet,look,flight,fine)
   mesh.updateMatrixWorld(true)
   const {position:p,skinWeight:weight,skinIndex:joint}=mesh.geometry.attributes
   const n=p.count
   assert.equal(n,ensemble.get(id+(fine?'':'Low')).geometry.attributes.position.count)
   const welded=new Map()
   let feet=0
   for(let i=0;i<n;i++){
    let sum=0
    for(let j=0;j<4;j++){
     const x=weight.array[i*4+j]
     assert.ok(x>=0&&x<=1)
     assert.ok(joint.array[i*4+j]<mesh.skeleton.bones.length)
     sum+=x
    }
    assert.ok(Math.abs(sum-1)<1e-6)
    u.fromBufferAttribute(p,i)
    const key=u.toArray().join(',')
    mesh.applyBoneTransform(i,v.copy(u))
    assert.ok(Number.isFinite(v.lengthSq()))
    if(welded.has(key))assert.ok(v.distanceToSquared(welded.get(key))<1e-10)
    welded.set(key,v.clone())
    if(u.y<.075){feet++;maxSole=Math.max(maxSole,v.distanceTo(u))}
    if(Math.abs(u.x)>.4&&u.y>1)armMotion=Math.max(armMotion,v.distanceTo(u))
   }
   assert.ok(feet>=3)
  }
  assert.ok(maxSole<1e-8,'moving feet '+id)
  assert.ok(armMotion>.245,'inert arm '+id)
  console.log(id,fine?'fine':'far','peak sole shift',maxSole.toFixed(8),'arm travel',armMotion.toFixed(2))
 }
}

const scene=new T.Scene()
const tick=retinue(scene,ensemble,()=>new T.Group(),null)
assert.equal(scene.children.length,18)
const officers=scene.children.filter(a=>a.children[1].isMesh)
assert.equal(officers.length,14)
const guards=officers.filter(a=>a.position.z> -354&&Math.abs(a.position.x-309)<6)
assert.equal(guards.length,6)
for(const a of guards){
 const {x,y,z}=a.position
 assert.ok(Math.abs(y-bridgeLevel(z))<.01)
 assert.ok(Math.abs(((-198-z)*144/156)%1-.5)<1e-7)
}
const courtyard=officers.filter(a=>a.position.z<=-354&&Math.abs(a.position.x-309)<6)
assert.equal(courtyard.length,2)
for(const a of courtyard)assert.ok(a.position.z>-357.275&&a.position.y>=142&&a.position.y<142.05,'embedded in stairs')
tick(4,{},new T.Vector3(309,130,-249),false)
assert.ok(guards.every(a=>a.visible))
tick(5,{},new T.Vector3(700,130,1400),true)
assert.ok(scene.children.every(a=>!a.visible))
retinue(new T.Scene(),new Map(),null,null)(0,{},v,true)
console.log('18 actors, valid tread centres, alternate levels of detail, missing models and culling OK')

