// Regression for stretched shins, one-frame pose snaps, shared armatures
// and foot placement on a banked path. Exercise both runtime GLB streams.
import assert from 'node:assert/strict'
import {NodeIO} from '@gltf-transform/core'
import * as T from 'three'
import {bindRider} from '../src/rider.ts'
const art=await new NodeIO().read('art/jade.glb')
for(const id of ['Shen','Far']){
 const p=art.getRoot().listNodes().find(n=>n.getName()===id).getMesh().listPrimitives()[0]
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p.getAttribute('POSITION').getArray(),3))
 g.setIndex(new T.BufferAttribute(p.getIndices().getArray(),1))
 const make=()=>bindRider(g,new T.MeshBasicMaterial())
 const a=make(),b=make(),bones=a.mesh.skeleton.bones
 assert.equal(bones.length,37)
 assert.equal(a.mesh.geometry,b.mesh.geometry)
 const rest=bones.map(v=>v.position.clone())
 const bone=name=>bones.find(o=>o.name===name)
 const {skinIndex,skinWeight}=a.mesh.geometry.attributes
 const mass=new Float32Array(bones.length)
 for(let i=0;i<skinIndex.array.length;i++)mass[skinIndex.array[i]]+=skinWeight.array[i]
 for(let i=0;i<mass.length;i++)assert.ok(mass[i]>.01,id+' unbound '+bones[i].name)
 let frames=0,span=0,peak=0,t=0,diff=0
 const pose=new T.Vector3()
 const climb=(x,z)=>.245*x+.145*z
 for(const fps of [60,14,29])for(let i=0;i<fps*8;i++){
  let dt=(1+.14*Math.cos(i*.48))/fps
  const x=i/fps
  const mode=x<1.5?'sword':x<2.4?'hover':x<6?'walk':'sword'
  const stride=x>=3&&x<5.5?1:0
  t+=dt
  const r=a.update(t,dt,x<6?0:.92,Math.sin(x*2.6),.43*Math.cos(x*2.1),mode,
    stride*4.3*Math.cos(x),stride*3*Math.sin(x),dt*.87,climb,i===0)
  a.mesh.updateMatrixWorld()
  assert.ok(r.ground>=0&&r.ground<=1&&r.blade>=0&&r.blade<=1)
  for(let k=1;k<bones.length;k++){
   span=Math.max(span,rest[k].distanceTo(bones[k].position))
   assert.ok(bones[k].matrixWorld.elements.every(Number.isFinite))
  }
  const knot=a.anchor(new T.Vector3())
  if(i>0)peak=Math.max(peak,knot.distanceTo(pose))
  pose.copy(knot)
  if(x>2.92&&x<3){
   const y=name=>bone(name).getWorldPosition(new T.Vector3()).y
   assert.ok(y('Boot_L')>y('Boot_R')+.033,'wrong foot on slope')
  }
  frames++
 }
 assert.ok(peak<.34,'neck snapped '+peak)
 assert.ok(span<1e-9,'bone stretched '+span)
 assert.ok(b.mesh.skeleton.bones.every(x=>x.quaternion.w===1),'simultaneous players share a skeleton')
 let first=0,late=0
 for(let i=0;i<60;i++){
  a.update(i/60,1/60,.56,i>9?1:0,0,'sword',0,0,0,undefined,i===0)
  if(i===13)first=bone('LooseHair').rotation.z
  if(i===35)late=bone('LooseHair').rotation.z
 }
 diff=Math.abs(late-first)
 assert.ok(diff>.04,'hair fails to follow turn '+diff)
 console.log('PASS',id,frames,'variable steps, rigid segment error',span,'max head travel',peak.toFixed(4),'independent poses and sloped footing')
}
