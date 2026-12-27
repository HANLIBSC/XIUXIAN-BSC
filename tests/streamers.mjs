// Exercise the production rider and the two free strips. Contact is checked
// against actual skinned triangles, independently of the capsule solver.
import assert from 'node:assert/strict'
import * as T from 'three'
import {MeshBVH} from 'three-mesh-bvh'
import {NodeIO} from '@gltf-transform/core'
import {bindRider} from '../src/rider.ts'
import {streamers} from '../src/streamers.ts'

const doc=await new NodeIO().read('art/jade.glb')
for(const name of ['Shen','Far']){
 const primitive=doc.getRoot().listNodes().find(n=>n.getName()===name).getMesh().listPrimitives()[0]
 const g=new T.BufferGeometry()
 const src=primitive.getAttribute('POSITION').getArray()
 g.setAttribute('position',new T.BufferAttribute(src,3))
 g.setIndex(new T.BufferAttribute(primitive.getIndices().getArray(),1))
 const rig=bindRider(g,new T.MeshBasicMaterial()),sk=rig.mesh.skeleton
 const figure=new T.Group(),ribbons=streamers(figure,sk)
 const deformed=g.clone(),point=new T.Vector3()
 const body=new MeshBVH(deformed)
 const free=figure.children.map(s=>{
  const f=s.geometry
  const shell=new T.BufferGeometry()
  shell.setAttribute('position',f.attributes.position)
  const idx=Array.from(f.index.array).slice(24)
  shell.setIndex(idx)
  return shell
 })
 const streamer=new MeshBVH(free[0])
 const transform=new T.Matrix4()
 const end=free.map(()=>new T.Vector3())
 let t=0,frames=0,probes=0,errors=0,stretch=0,bend=0,speed=0,near=2,fly=0,low=0
 function step(dt,wind,bank,rise,mode,pace,reset,probe){
  t+=dt
  const pose=rig.update(t,dt,wind,bank,rise,mode,pace,0,0,undefined,reset)
  rig.mesh.updateMatrixWorld()
  ribbons(t,dt,wind,bank,rise,pose.ground,reset)
  frames++
  if(probe){
   for(let i=0;i<src.length/3;i++){
    rig.mesh.applyBoneTransform(i,point.fromArray(src,3*i))
    point.toArray(deformed.attributes.position.array,i*3)
   }
   body.refit()
   probes++
  }
  const pos=[],dir=new T.Vector3(),old=new T.Vector3()
  for(const [k,shell] of free.entries()){
   const a=shell.attributes.position
   const n=a.count/5-1,len=(k?1.32:1.49)/n
   const chain=Array.from({length:n+1},(_,i)=>new T.Vector3().fromBufferAttribute(a,i*5+2))
   pos.push(chain)
   if(!reset)speed=Math.max(speed,end[k].distanceTo(chain[n])/dt)
   end[k].copy(chain[n])
   for(let i=1;i<chain.length;i++){
    dir.subVectors(chain[i],chain[i-1])
    stretch=Math.max(stretch,Math.abs(dir.length()-len))
    if(i>1)bend=Math.max(bend,dir.angleTo(old))
    old.copy(dir)
   }
   const rel=point.copy(chain[n]).sub(chain[0])
   if(rise<-.8)fly=Math.max(fly,rel.y)
   if(mode==='walk'&&pace===0)low=Math.min(low,rel.y)
   if(probe)shell.computeBoundingBox()
   if(probe&&body.intersectsGeometry(shell,transform)){
    errors++
    if(errors<=6)console.log('contact',name,k,t.toFixed(3),mode,wind,bank,rise)
   }
  }
  if(probe){
   streamer.refit()
   assert.equal(streamer.intersectsGeometry(free[1],transform),false,'tails intersect outside the tie')
  }
  for(let i=5;i<pos[0].length;i++)near=Math.min(near,pos[0][i].distanceTo(pos[1][i]))
 }
 for(const fps of [60,15,32]){
  const n=fps*8
  for(let i=0;i<n;i++){
   const x=i/fps,dt=(1+.19*Math.sin(i*.21))/fps
   const mode=x<3.8?'sword':x<4.5?'hover':x<6.7?'walk':'sword'
   const pace=x>5.35&&mode==='walk'?6.45:0
   const bank=Math.sin(2.75*x),rise=x<1?.86:x<2.33?0:x<4.5?-1:x>6.7?.9:0
   const wind=mode==='walk'?pace*.08:x<.4?.08:x<2.3?.85:1
   step(dt,wind,bank,rise,mode,pace,!i,fps===32&&i%8===0)
  }
 }
 assert.ok(stretch<1e-5,'ribbon stretched')
 assert.ok(bend<1.3&&speed<15,'strip folds backwards or jerks')
 assert.ok(near>.046,'strips collapsed together')
 assert.ok(fly>.12&&low<-.75,'vertical drag')
 assert.equal(errors,0,'body contact outside the hidden knot')
 console.log('PASS streamers',name,frames,'frames',probes,'posed triangle checks, max link error',stretch)
}
