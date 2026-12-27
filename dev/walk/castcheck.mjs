import * as T from 'three'
import {NodeIO} from '@gltf-transform/core'
import {composed} from '../../src/walker.ts'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const io=new NodeIO()
for(const id of ['Regent','Scribe','Herbalist','Vanguard','Seer','Tide','Cloud_healer','Cloud_elder','Cloud_sentinel']){
 const file=id.startsWith('Cloud_')?'art/expanse/'+id.slice(6)+'.glb':'art/imperial/'+id+'.glb'
 if(!existsSync(file)){console.log('pending',id);continue}
 const doc=await io.read(file),body=doc.getRoot().listNodes().find(n=>id.startsWith("Cloud_")?n.getMesh():n.getName()===id)
 const p=body.getMesh().listPrimitives()[0],g=new T.BufferGeometry()
 const raw=p.getAttribute('POSITION').getArray(),n=raw.length/3,idx=p.getIndices().getArray()
 g.setAttribute('position',new T.BufferAttribute(raw,3));g.setIndex(new T.BufferAttribute(idx,1))
 const {mesh,pose}=composed(id,new T.Mesh(g,new T.MeshStandardMaterial()))()
 const source=mesh.geometry.getAttribute('position').array
 const target=new Float32Array(source.length),v=new T.Vector3()
 const dist=(p,a,b)=>Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2])
 let drift=0,max=0,head=0
 for(const [x,y,z] of [[1.1,.15,.5],[0,1,1],[3.14,1,-1],[4.2,.3,.05]]){
  pose(x,0,y,z);mesh.updateMatrixWorld(true)
  for(let i=0;i<n;i++){
   v.fromArray(source,3*i);mesh.applyBoneTransform(i,v);v.toArray(target,3*i)
   const delta=v.distanceTo(v.clone().fromArray(source,i*3))
   if(source[3*i+1]<.082)drift=Math.max(drift,delta)
   if(id==='Vanguard'&&source[3*i+2]>.19&&Math.abs(source[3*i])<.05&&source[3*i+1]<1.17)assert.ok(delta<.00001,'Blade bends')
   if(source[3*i+1]>1.76)head=Math.max(head,delta)
  }
  for(let j=0;j<idx.length;j++){
   const a=3*idx[j],b=3*idx[j%3===2?j-2:j+1]
   max=Math.max(max,dist(target,a,b)-dist(source,a,b))
  }
 }
 console.log(id,'sole',drift.toFixed(6),'max edge growth',max.toFixed(5),'head movement',head.toFixed(4))
 assert.ok(drift<.00001&&max<.148&&head>.04)
}
