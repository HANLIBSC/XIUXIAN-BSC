import {finishStone} from './stoneface'
import * as T from 'three'
import {placements} from './titanSites.js'

// The large-scale surface is Tripo PBR. Use locally projected grain to bridge
// the distance from the main relief to the scale of a person on the stone.
function mineral(m,rock,env,id){
 const wood=id==='fusang',cliff=id==='cliff'
 m.envMap=env;m.envMapIntensity=wood?.21:.31
 m.normalScale.setScalar(wood?1.32:1.1)
 m.roughness=wood?1.24:1.09;m.metalness=wood?.04:cliff?.11:.63
 m.color.setHex(wood?0xc1aa97:cliff?0xb8bbc1:0xfff1d9)
 m.customProgramCacheKey=()=>'relief-'+id
 m.onBeforeCompile=s=>{
  s.uniforms.seamNoise={value:rock}
  s.uniforms.timber={value:wood?1:0}
  s.vertexShader='varying vec3 tideRelief;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   tideRelief=position*500.;
  `)
  s.fragmentShader='varying vec3 tideRelief;uniform sampler2D seamNoise;uniform float timber;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   vec3 fp=tideRelief;
   vec2 uvRock=vec2(fp.x+.523*fp.z,fp.y+.317*fp.z);
   vec3 blot=texture2D(seamNoise,uvRock*vec2(.012,.008)).rgb;
   vec2 strands=vec2(.72*fp.x-.68*fp.z+.1*fp.y,fp.y-.14*fp.x+.2*fp.z);
   vec2 streak=uvRock*vec2(.086,.036)+.24*blot.rb;
   vec3 seams=texture2D(seamNoise,mix(streak,strands*vec2(.1,.018)+.24*blot.rb,timber)).rgb;
   vec3 grit=texture2D(seamNoise,strands*vec2(.69,.63-.51*timber)+.12*seams.rb).rgb;
   float joint=clamp(1.+.38*(seams.b-.42)+.28*(grit.r-.39)+.39*(blot.g-.48),.54,1.31);
   diffuseColor.rgb*=joint*(.54+.46*smoothstep(1.,77.,fp.y));
   float damp=(1.-smoothstep(1.,145.,fp.y))*smoothstep(.42,.82,blot.r+.42*seams.b);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052,.069,.029)*joint,(.31+.28*timber)*damp);
  `)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec3 gritSlope=(vec3(grit.b,seams.b,grit.r)-vec3(.41,.4,.34))*(.17+.12*timber);
   normal=normalize(normal+mat3(viewMatrix)*gritSlope);
  `)
  if(cliff){
   s.vertexShader='varying vec3 cliffPosition;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    cliffPosition=mat3(modelMatrix)*position;`)
   s.fragmentShader='varying vec3 cliffPosition;\n'+s.fragmentShader
   finishStone(s,'cliffPosition','damp','0.')
  }
 }
 return m
}
export function geology(root,ensemble,stone,env,k){
 const materials=new Map()
 let hero
 for(const [id,x,y,z,w,h,d,yaw] of placements[k]){
  const source=ensemble.get('Cloud_'+id)
  if(!source.geometry.userData.normalised){
   const g=source.geometry;g.computeBoundingBox()
   const a=g.boundingBox.getCenter(new T.Vector3()),length=g.boundingBox.getSize(new T.Vector3())
   const f=1/Math.max(length.x,length.y,length.z)
   g.translate(-a.x,-g.boundingBox.min.y,-a.z);g.scale(f,f,f)
   g.userData.normalised=true
  }
  if(!materials.has(id))materials.set(id,mineral(source.material.clone(),stone,env,id))
  const o=new T.Mesh(source.geometry,materials.get(id))
  o.name=id==='buddha'?'太古佛国 · 摩崖坐像':id==='fusang'?'扶桑 · 连理古木':'断岩 · 花岗岩'
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=yaw
  o.updateMatrix();o.matrixAutoUpdate=false
  root.add(o)
  if(id!=='cliff')hero=o
 }
 return hero
}
