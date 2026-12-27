import {finishStone} from './stoneface'
import {profiles} from './valleyProfiles.js'
import * as T from 'three'
import {crags,span} from './geography.js'

// There are two different rock formations, one wide and bedded and one
// columnar. Centre and ground each independently, just as in the hull bake.
export function mountStrata(ensemble,env,earth,nursery){
 const assets=[]
 for(const id of ['bedrock','escarp']){
  const src=ensemble.get('Cloud_'+id)
  const g=src.geometry.clone()
  g.computeBoundingBox()
  const m=g.boundingBox.getCenter(new T.Vector3()),l=g.boundingBox.getSize(new T.Vector3())
  const f=1/Math.max(l.x,l.y,l.z)
  g.translate(-m.x,-g.boundingBox.min.y,-m.z);g.scale(f,f,f)
  const mat=(id==='bedrock'?ensemble.get('Cloud_cliff'):src).material.clone()
  mat.metalness=.095;mat.roughness=1.21;mat.envMap=env;mat.envMapIntensity=.18
  mat.normalScale.setScalar(1.38)
  mat.onBeforeCompile=s=>{
   s.uniforms.stone=earth.uniforms.rock
   const link='varying vec3 rVary;varying vec3 rNorm;\n'
   s.vertexShader=link+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    rVary=(instanceMatrix*vec4(position,1.)).xyz;
    rNorm=normalize(mat3(instanceMatrix)*normal);
   `)
   s.fragmentShader='uniform sampler2D stone;'+link+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=vec2(rVary.x*.083+rVary.z*.063,rVary.y*.091+.027*rVary.z);
    vec4 det=texture2D(stone,p);
    float lip=smoothstep(.48,.81,rNorm.y+.48*det.b-.23);
    float snow=step(.05,vColor.b-vColor.r)*smoothstep(64.,159.,rVary.y);
    vec3 col=mix(vec3(.071,.10,.045),vec3(.69,.79,.91),snow);
    diffuseColor.rgb=mix(diffuseColor.rgb,col,(.44+.48*snow)*lip);
    diffuseColor.rgb*=.69+.55*det.b+.19*det.a;
   `)
   finishStone(s,'rVary','lip','snow*lip')
  }
  assets.push({id,g,mat})
 }
 for(const [key] of Object.entries(profiles)){
  const id='valley_'+key,src=ensemble.get('Cloud_'+id)
  const g=src.geometry
  g.setAttribute('tint',g.attributes._tint)
  g.computeVertexNormals()
  assets.push({id,g,mat:earth,legacy:key})
 }
 const palette=[0x98a295,0x98acc5,0x998179,0xb9ac95,0xc8a780,0xb5a595]
 return (group,p)=>{
  const list=crags(p)
  const parts=[]
  const canopy=[]
  for(const {id,g,mat,legacy} of assets){
   const visible=list.filter(o=>o.id===id)
   if(!visible.length)continue
   const rocks=new T.InstancedMesh(g,mat,visible.length)
   const o=new T.Object3D()
   visible.forEach((r,i)=>{
    o.position.set(r.x-p.i*span,r.y,r.z-p.j*span)
    o.scale.set(r.w,r.h,r.d);o.rotation.y=r.angle;o.updateMatrix()
    rocks.setMatrixAt(i,o.matrix)
    if(legacy){
     rocks.setColorAt(i,new T.Color(palette[p.kind]).multiplyScalar(.68*r.tint))
     for(const [x,y,z,size] of profiles[legacy].trees){
      const top=new T.Vector3(x,y,z).applyMatrix4(o.matrix)
      if(top.y<14)continue
      const height=Math.max(4.1,Math.min(12.4,size*r.w))
      canopy.push([top.x,top.y-.12,top.z,height*.88,height,top.x*.174,0,new T.Color(0x3a6042)])
     }
    }else rocks.setColorAt(i,new T.Color(palette[p.kind]).multiplyScalar(r.tint*(id==='bedrock'?1.51:1.31)))
   })
   rocks.castShadow=rocks.receiveShadow=true;rocks.computeBoundingSphere();rocks.name='山脊 · '+id
   group.add(rocks);parts.push(rocks)
  }
  if(canopy.length&&nursery)parts.push(nursery.plant(group,canopy.length,i=>canopy[i]))
  return parts
 }
}
