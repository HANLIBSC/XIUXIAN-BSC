import * as T from 'three'
import {society} from './retinue.ts'
import type {Role} from './retinue.ts'
import {beat} from './choreography.ts'

// Both the projectile and its caster run from this same instant in the round.
// Leave time on each side of the volley for the wind-up and follow-through.
export {releaseAt} from './battle.js'
export function action(out:T.InstancedBufferAttribute,i:number,side:number,glide:number,time:number,exit:number){
 const draw=beat(time,-.49,-.19,-.153,0)
 const cast=beat(time,-.153,0,.109,.377)
 const recoil=Math.max(beat(time,.116,.349,.429,.864),Math.min(1,exit*3))
 out.setXYZW(i,(side?-1:1)*(1+glide),draw,cast,recoil)
}

// Sample the very same rig that walks the town. Bake the low mesh only once
// per garment. Both index streams and all copies use these shared attributes.
export function flightPoses(id:Role,ref:T.Mesh,armed=true){
 const actor=society(id,ref)(),mesh=actor.mesh
 const source=mesh.geometry,pt=new T.Vector3()
 function sample(time:number,draw=0,cast=0,settle=0,bank=0,dive=0){
  actor.pose(time,0,0,0,1,true,undefined,0,draw,cast,settle,bank,dive)
  mesh.updateMatrixWorld(true)
  const a=source.getAttribute('position'),p=new Float32Array(a.count*3)
  for(let i=0;i<a.count;i++){
   pt.fromBufferAttribute(a,i);mesh.applyBoneTransform(i,pt);pt.toArray(p,i*3)
  }
  return new T.BufferAttribute(p,3)
 }
 // Isolate a signed roll response from the neutral and dive poses.
 // All three poses share foot contacts. Their deltas are interpolated on
 // the GPU using per-rider bank and pitch rather than toggling an idle pose.
 const ready=sample(1.78),glide=sample(.73,0,0,0,0,.91)
 const veer=sample(1.78,0,0,0,.89),other=sample(1.78,0,0,0,-.89)
 for(let i=0;i<veer.array.length;i++)veer.array[i]=(veer.array[i]-other.array[i])*.5
 function normals(p:T.BufferAttribute){
  const g=new T.BufferGeometry()
  g.setIndex(source.index);g.setAttribute('position',p)
  g.computeVertexNormals()
  return g.getAttribute('normal')
 }
 const attributes={position:ready,glide,veer,normal:normals(ready),uv:source.getAttribute('uv')}
 if(armed){
  const draw=sample(1.5,1),invoke=sample(2.06,0,1),recover=sample(2.37,0,0,1)
  Object.assign(attributes,{drawPose:draw,invoke,recover,drawNorm:normals(draw),castNorm:normals(invoke)})
 }
 mesh.material.dispose();mesh.skeleton.dispose()
 return attributes
}

export function animateFormation(shader){
 shader.vertexShader='attribute vec3 glide,drawPose,invoke,recover,drawNorm,castNorm,veer;attribute float rollWeight;attribute vec4 action;varying float dye;\n'+shader.vertexShader
 .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
   objectNormal=mix(mix(objectNormal,drawNorm,action.y),castNorm,action.z);`)
 .replace('#include <begin_vertex>',`
   vec3 bent=mix(position,glide,abs(action.x)-1.)+rollWeight*veer;
   vec3 transformed=mix(mix(mix(bent,drawPose,action.y),invoke,action.z),recover,action.w);
   dye=step(action.x,0.);
 `)
}

export {combatRig} from './martial.ts'
