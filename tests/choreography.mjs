// Actual skinning on the game meshes. Test stride jitter by advancing a
// non-uniform clock, and hold one foot in world space through every stance.
import assert from 'node:assert/strict'
import * as T from 'three'
import {NodeIO} from '@gltf-transform/core'
import {society} from '../src/retinue.ts'
import {fieldCast} from '../src/fieldCast.ts'
import {cycleLength,reception,street} from '../src/choreography.ts'
import {flightPoses,releaseAt,action} from '../src/flightCast.ts'

const io=new NodeIO(),models=new Map()
const v=new T.Vector3(),parent=new T.Group()
const walk=['General','Oracle','Dancer','Elder']
for(const id of walk){
 const doc=await io.read('art/imperial/'+id+'.glb')
 for(const name of [id,id+'Low']){
  const prim=doc.getRoot().listNodes().find(o=>o.getName()===name).getMesh().listPrimitives()[0]
  const g=new T.BufferGeometry()
  for(const [a,b,k] of [['position','POSITION',3],['normal','NORMAL',3],['uv','TEXCOORD_0',2]]){
   g.setAttribute(a,new T.BufferAttribute(prim.getAttribute(b).getArray(),k))
  }
  g.setIndex(new T.BufferAttribute(prim.getIndices().getArray(),1))
  models.set(name,new T.Mesh(g,new T.MeshStandardMaterial()))
 }
 const actor=society(id,models.get(id),models.get(id+'Low'))()
 const {mesh}=actor
 const feet=['RFoot','LFoot'].map(label=>mesh.skeleton.bones.find(o=>o.name===id+'_'+label))
 const last=[null,null],lift=[0,0]
 let maxSlip=0,minY=1,maxGround=0,distance=0,maxEdge=0
 for(let f=0;f<212;f++){
  const fine=f>107
  distance+=[1/60,1/90,1/24,1/60][f%4]
  mesh.position.z=distance
  actor.pose(distance,.83,0,0,0,fine,distance)
  mesh.updateMatrixWorld(true)
  let ground=1
  for(let j=0;j<2;j++){
   feet[j].getWorldPosition(v)
   ground=Math.min(ground,v.y-.089)
   lift[j]=Math.max(lift[j],v.y-.089)
   const contact=(distance/cycleLength+j*.5)%1<.57
   if(contact&&last[j])maxSlip=Math.max(maxSlip,last[j].distanceTo(v))
   last[j]=contact?v.clone():null
  }
  maxGround=Math.max(maxGround,ground)
  if(f%7)continue
  const {position}=mesh.geometry.attributes
  const pos=position.array,idx=mesh.geometry.index.array
  const xyz=new Float32Array(pos.length)
  for(let i=0;i<position.count;i++){
   mesh.applyBoneTransform(i,v.fromBufferAttribute(position,i))
   assert.ok(Number.isFinite(v.lengthSq()))
   minY=Math.min(minY,v.y)
   v.toArray(xyz,i*3)
  }
  const len=(p,a,b)=>Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2])
  for(let i=0;i<idx.length;i++){
   const a=3*idx[i],b=3*idx[i%3===2?i-2:i+1]
   maxEdge=Math.max(maxEdge,len(xyz,a,b)-len(pos,a,b))
  }
 }
 console.log(id,'slip, ground gap, lift, clipping, edge growth',...[maxSlip,maxGround,Math.min(...lift),minY,maxEdge].map(x=>x.toFixed(5)))
 assert.ok(maxSlip<1e-6&&maxGround<1e-6&&lift.every(x=>x>.091),id+' planted stance')
 assert.ok(Math.abs(minY)<.0001&&maxEdge<.212,id+' visible hem or torn panel')
 const poses=flightPoses(id,models.get(id+'Low'))
 for(const name of ['glide','drawPose','invoke','recover']){
  const p=poses[name].array,o=poses.position.array
  let peak=0
  for(let i=0;i<o.length;i+=3){
   const d=Math.hypot(o[i]-p[i],o[i+1]-p[i+1],o[i+2]-p[i+2])
   if(o[i+1]<.075)assert.ok(d<.0001,id+' flight contact')
   peak=Math.max(peak,d)
  }
  assert.ok(peak>.046,id+' '+name)
 }
}
const bind=fieldCast(models)
for(let i=0;i<4;i++){
 const id=walk[i],pivot=new T.Group(),proxy=models.get(id+'Low').clone()
 pivot.add(proxy);pivot.userData={mesh:proxy};parent.add(pivot)
 bind(pivot,id,1.84)
 street(pivot,0,i,.92)
 const p=pivot.position.clone();p.z+=2
 pivot.userData.animate(p,0,0,false,false)
 assert.equal(proxy.visible,false)
 assert.ok(pivot.children.some(o=>o.isSkinnedMesh))
 pivot.userData.animate({x:700,y:2,z:1},.05,0,false,false)
 assert.equal(proxy.visible,true)
 assert.equal(pivot.children.length,1)
 let prev=pivot.position.clone()
 for(let j=1;j<4200;j++){
  street(pivot,j/30,i,.92)
  assert.ok(Math.abs(prev.distanceTo(pivot.position)-1.34/30)<.00001)
  prev.copy(pivot.position)
 }
}
for(const fps of [12,30,60,120]){
 const cue=reception(),frames=[]
 for(let i=0;i<fps*4;i++)frames.push({...cue.update(1/fps,1,.97)})
 const start=key=>frames.findIndex(f=>f[key]>.15)
 assert.ok(start('turn')<start('clasp')&&start('clasp')<start('bow'))
 assert.ok(frames.at(-1).bow<.001&&frames.at(-1).clasp<.001&&frames.at(-1).focus>.99)
}
const out=new T.InstancedBufferAttribute(new Float32Array(4),4)
for(const seed of [0,.63,1]){
 const trigger=releaseAt(seed)
 assert.ok(trigger>.49&&trigger+1.32*1.06<3)
 for(const [time,expected] of [[-.5,[0,0,0]],[-.16,[1,0,0]],[0,[0,1,0]],[.4,[0,0,1]],[.9,[0,0,0]]]){
  action(out,0,1,.5,time,0)
  assert.deepEqual([...out.array],[-1.5,...expected])
 }
}
console.log('PASS grounded walking, staged greetings, roaming actors, mounted attacks and recovery')
