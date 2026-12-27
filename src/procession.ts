import * as T from 'three'
import officers from './wing-indices.json' with {type:'json'}
import hosts from './host-indices.json' with {type:'json'}
import {ramp} from './choreography.ts'

// Keep one set of fitted vertex attributes per costume. Only the triangle
// index changes at the distant cut. Never restart a clip or swap the rig.
const counts={General:3596,Oracle:4195,Elder:3467,Dancer:3701}
const variants=new WeakMap<T.BufferGeometry,T.BufferGeometry>()
function silhouette(id:string,source:T.BufferGeometry){
 const cached=variants.get(source)
 if(cached)return cached
 const n=source.getAttribute('position').count
 const cut=hosts[id]||{count:counts[id],index:officers[id]}
 if(!cut.index||n!==cut.count)return source
 const g=new T.BufferGeometry()
 for(const name of Object.keys(source.attributes))g.setAttribute(name,source.attributes[name])
 g.setIndex(cut.index)
 g.boundingSphere=source.boundingSphere
 g.name=id+' · 远景'
 variants.set(source,g)
 return g
}

export function outerPose(mesh:T.SkinnedMesh,high:number,mid:number){
 // The model-view transform already handles the world position. Keep all
 // bones and skinning calculations in local metres even in distant provinces.
 const root=mesh.skeleton.bones[0]
 root.removeFromParent();mesh.bindMode=T.DetachedBindMode
 const mat=mesh.material as T.MeshStandardMaterial
 mat.alphaToCoverage=true
 let fine=false,remote=false
 function detail(d:number,low:boolean){
  const factor=low?.63:1
  fine=d<(high+(fine?4:0))*factor
  remote=d>(mid-(remote?9:0))*factor
  return fine
 }
 function finish(d:number,reach:number){
  if(remote)mesh.geometry=silhouette(mesh.name,mesh.geometry)
  root.updateMatrixWorld(true)
  mat.opacity=ramp(reach,reach*.84,d)
 }
 return {detail,finish}
}
