import {NodeIO} from '@gltf-transform/core'
import * as T from 'three'
import {bindRider} from '../../src/rider.ts'
import assert from 'node:assert/strict'
const io=new NodeIO(),doc=await io.read('art/jade.glb')
let prim=doc.getRoot().listMeshes()[0].listPrimitives()[0]
let pos=prim.getAttribute('POSITION').getArray(),indices=prim.getIndices().getArray(),n=pos.length/3
const G=new T.BufferGeometry()
G.setAttribute('position',new T.BufferAttribute(pos,3));G.setIndex(new T.BufferAttribute(indices,1))
const rig=bindRider(G,new T.MeshBasicMaterial())
const bones=rig.mesh.skeleton.bones,boot=bones.filter(x=>x.name.startsWith('Boot_'))
const sw=rig.mesh.geometry.getAttribute('skinWeight').array,si=rig.mesh.geometry.getAttribute('skinIndex').array
const info=a=>pos.slice(a*3,a*3+3).map(x=>Math.round(100*x)).join(',')+' '+[0,1,2,3].filter(k=>sw[4*a+k]>.04).map(k=>bones[si[4*a+k]].name+(~~(100*sw[4*a+k]))).join('+')
const dist=(p,a,b)=>Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2])
let pts=new Float32Array(pos.length),v=new T.Vector3(),feet=[]
for(let i=0;i<n;i++)if(pos[3*i+1]<.119)feet.push(i)
let total=0
for(const [mode,F,X] of [['walk',0,0],['walk',1.48,0],['walk',2.38,0],['walk',4.8,0],['walk',0,2],['walk',-1.73,0],['walk',1.9,-1.85],['hover',0,0],['hover',1,0]]){
 let peak=0,active=0,under=1,highest=-1,maxEdge=0,edge='',saw=[false,false],minY=1
 for(let frame=0;frame<211;frame++){
  rig.update(total/60,1/60,mode==='hover'?F:0,0,0,mode,F,X)
  total++
  if(frame<90)continue
  rig.mesh.updateMatrixWorld()
  let feetY=[9,9]
  const slow=!(frame%10)
  for(let j=0;j<(slow?n:feet.length);j++){
   const k=slow?j:feet[j]
   rig.mesh.applyBoneTransform(k,v.fromArray(pos,3*k))
   minY=Math.min(minY,v.y)
   if(pos[k*3+1]<.119){const side=pos[3*k]>0?1:0;feetY[side]=Math.min(feetY[side],v.y)}
   if(slow)v.toArray(pts,3*k)
  }
  if(slow)for(let j=0;j<indices.length;j++){
   let a=indices[j],b=indices[j%3===2?j-2:j+1]
   if(a>b)continue
   let d=dist(pts,a,b)-dist(pos,a,b)
   if(d>maxEdge){maxEdge=d;edge=info(a)+'  '+info(b)}
  }
  for(let j=0;j<2;j++){
   saw[j]||=feetY[j]>.052
   if(feetY[j]>.052)active+=j?1:-1
  }
  peak=Math.max(peak,...feetY);under=Math.min(under,...feetY);highest=Math.max(highest,Math.min(...feetY))
 }
 console.log(mode,F,X,'min foot/high foot/pair air/min geom/longest edge',...[under,peak,highest,minY,maxEdge].map(x=>x.toFixed(4)),edge)
 assert.ok(under>=-.0001,'sole clipping')
 if(mode==='walk'&&Math.hypot(F,X)<2.1)assert.ok(highest<.003,'walk should have at least one planted foot')
 if(F||X)assert.ok(saw.every(Boolean),'each leg lifts')
}
// Reproject contact to the room frame. Flat sole progress should cancel
// movement of the root, in any direction, at both live control speeds.
for(const pace of [2.92,6.45])for(const [a,b]of [[1,0],[-1,0],[0,1],[0,-1],[Math.SQRT1_2,Math.SQRT1_2]]){
 let last=[],largest=0,stance=0,drift=0
 const fwd=a*pace,side=b*pace,hz=90
 for(let frame=0;frame<342;frame++){
  rig.update(frame/hz,1/hz,0,0,0,'walk',fwd,side)
  rig.mesh.updateMatrixWorld()
  if(frame<120)continue
  for(let i=0;i<2;i++){
   const leg=boot[i]
   const p=leg.getWorldPosition(new T.Vector3())
   p.z+=fwd*frame/hz;p.x-=side*frame/hz
   const neutral=.119+.0008-Math.min(...feet.filter(k=>(pos[k*3]>0?1:0)===i).map(k=>pos[k*3+1]))
   const flat=Math.abs(leg.getWorldQuaternion(new T.Quaternion()).x)<.00001&&Math.abs(p.y-neutral)<.00012
   if(flat&&last[i]){
    const d=p.distanceTo(last[i]);drift+=d
    largest=Math.max(largest,d);stance++
   }
   last[i]=flat?p:null
  }
 }
 console.log('plant',pace,a.toFixed(2),b.toFixed(2),stance,'peak',largest.toFixed(6),'mean',(drift/stance).toFixed(6))
 assert.ok(stance>30&&largest<.003,'stance slide')
}
