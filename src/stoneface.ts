import * as T from 'three'

// One periodic relief shared by every mountain. RG encodes lateral slopes,
// B the exposed mineral/cavity value and A the local degree of oxidation.
// No terrain vertices, random state or collision samples are involved.
let cached:T.DataTexture
export function stoneRelief(){
 if(cached)return cached
 let seed=925937
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const size=512,stride=size-1
 const randomField=Float32Array.from({length:size*size},random)
 const height=new Float32Array(size*size),data=new Uint8Array(size*size*4)
 const {floor,min,max,sqrt}=Math
 function noise(x,y,k){
  x*=k;y*=k
  const i=floor(x),j=floor(y),s=x-i,t=y-j
  const id=k-1,a=i&id,b=(i+1)&id,c=(j&id)*size,d=((j+1)&id)*size
  return (randomField[c+a]*(1-s)+randomField[c+b]*s)*(1-t)+
         (randomField[d+a]*(1-s)+randomField[d+b]*s)*t-.5
 }
 // Unequal joint spacing and local weathering prevent a regular tile grid.
 function seam(x,y,w,h){
  const i=floor(x*w),j=floor(y*h)
  let first=9,second=9,id=0
  for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
   const key=(u&(w-1))+size*(v&(h-1))
   const a=x*w-u-.06-.88*randomField[key+86]
   const b=y*h-v-.06-.88*randomField[key+150]
   const r=a*a+b*b
   if(r<first){second=first;first=r;id=key}
   else if(r<second)second=r
  }
  const edge=(sqrt(second)-sqrt(first))*(.68+randomField[id+225]*.77)
  return min(1,edge*14)*.42+min(1,edge*4)*.36+.22*randomField[id+353]
 }
 function byte(f){return min(255,max(0,255*f+.5))}
 for(let j=0,p=0;j<size;j++)for(let i=0;i<size;i++,p++){
  const x=i/size,y=j/size
  const rain=noise(x,y,8),strata=noise(y,-x,16),split=noise(x,y,32)
  const chip=noise(y,x,64),pit=noise(x,y,128),dust=noise(-y,x,256)
  const grit=randomField[p]-.5
  const u=x+.056*rain+.025*strata+.011*chip+.005*pit+.002*dust
  const v=y+.041*noise(y,-x,4)+.019*split+.008*noise(x,-y,64)+.0038*dust+.001*grit
  const fault=min(1,max(0,.52+1.76*noise(y,x,4)+1.97*rain+.7*chip))
  const joint=.78+(seam(u,v,8,16)-.78)*fault
  const layer=seam(v,u,16,32)
  const cracks=min(joint,.42+layer*.79+split*.65)
  const talc=.28*rain+.18*split+.18*chip+.16*pit+.14*dust+.084*grit
  height[p]=1.46*joint+.87*layer+.9*cracks+1.63*talc+.56*strata+.41*split
  data[p*4+2]=byte(.01+.54*cracks+.23*layer+.12*joint+1.06*talc)
  data[p*4+3]=byte(.5+.47*rain+.38*split+.28*strata+.17*chip+.21*dust+.18*grit)
 }
 for(let j=0,p=0;j<size;j++)for(let i=0;i<size;i++,p++){
  const x=height[j*size+((i-1)&stride)]-height[j*size+((i+1)&stride)]
  const y=height[((j-1)&stride)*size+i]-height[((j+1)&stride)*size+i]
  const inv=.5/sqrt(.66+x*x+y*y)
  data[p*4]=byte(.5+x*inv);data[p*4+1]=byte(.5+y*inv)
 }
 const tex=new T.DataTexture(data,size,size)
 tex.name='花岗岩 · 节理与风化'
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.anisotropy=4;tex.generateMipmaps=true;tex.needsUpdate=true
 return cached=tex
}

// Project from three directions in stable, local coordinates. Take explicit
// gradients before the distance branch to keep filtering valid at its edge.
export const stoneSurface=`
 uniform sampler2D jointRelief;
 vec2 graniteLayer(vec3 p,vec3 dx,vec3 dy,vec3 weights,out vec3 slopes){
   vec4 x=textureGrad(jointRelief,p.zy,dx.zy,dy.zy);
   vec4 y=textureGrad(jointRelief,p.xz,dx.xz,dy.xz);
   vec4 z=textureGrad(jointRelief,p.xy,dx.xy,dy.xy);
   slopes=weights.x*vec3(0.,x.g-.5,x.r-.5)
         +weights.y*vec3(y.r-.5,0.,y.g-.5)
         +weights.z*vec3(z.r-.5,z.g-.5,0.);
   return x.ba*weights.x+y.ba*weights.y+z.ba*weights.z;
 }
 float exposedStone(vec3 pos,vec3 axis,float dist,float soil,float snow,inout vec3 albedo,out vec3 relief){
   // All X/Z coefficients are integer cycles per 640-unit province.
   // Adjacent patches meet even when flying far beyond the origin.
   vec3 t=pos/640.;
   vec3 p=vec3(33.*t.x+6.*t.z-3.*t.y,38.*t.y-12.*t.x+6.*t.z,25.*t.z-7.*t.y-6.*t.x);
   vec3 q=vec3(204.*t.x+35.*t.z-21.*t.y,204.*t.y-67.*t.x+33.*t.z,204.*t.z-57.*t.y-45.*t.x);
   vec2 field=vec2(13.*t.x+6.*t.z-2.5*t.y,11.*t.y-6.*t.x+10.*t.z);
   vec3 dx=dFdx(p),dy=dFdy(p),dq=dFdx(q),dr=dFdy(q);
   vec2 du=dFdx(field),dv=dFdy(field);
   relief=vec3(0.);
   float nearFace=(1.-smoothstep(13.,73.,dist))*(1.-.88*snow)
     *(1.-.89*smoothstep(.57,.95,axis.y)*soil);
   if(nearFace>0.){
     vec3 w=axis*axis;
     w*=w;w*=w;w/=max(dot(w,vec3(1.)),.001);
     vec3 a,b;
     // Stretch individual joint families along the rock bed, warp by a
     // slow independent field to break up repeat at the outcrop scale.
     vec2 shift=textureGrad(jointRelief,field,du,dv).ba;
     vec2 block=graniteLayer(p+.008*shift.yxy,dx,dy,w,a);
     vec2 grit=graniteLayer(q+vec3(.65,.37,.23),dq,dr,w,b);
     float wet=clamp(soil+.25*axis.y,0.,1.);
     float moss=wet*smoothstep(.53,.79,block.y*.46+grit.y*.32+shift.y*.59+.42*(.59-block.x));
     float vein=smoothstep(.64,.87,grit.y+.43*(block.y-.5));
     float value=clamp(.96+1.18*(block.x-.72)+.93*(grit.x-.72),.21,1.62);
     vec3 body=albedo*mix(vec3(.89,.96,1.03),vec3(1.17,1.04,.85),block.y);
     float flint=smoothstep(.52,.87,block.x+.23*(.5-shift.x))*(1.-moss);
     body+=vec3(.165,.143,.125)*vein*(1.-wet)+vec3(.084,.086,.083)*flint;
     body=mix(body,vec3(.101,.149,.057)*(.49+grit.y),moss*.78);
     albedo=mix(albedo,body*value,nearFace);
     relief=(a*1.7+b*1.28)*nearFace*(1.-.35*wet);
     relief-=axis*dot(axis,relief);
   }
   return nearFace;
 }
`

// Standard and Lambert rock assets already have a base normal/colour pass.
// Keep their own livery and snow masks; add the same near-field relief on top.
export function finishStone(shader,pos:string,soil:string,snow:string){
 shader.uniforms.jointRelief={value:stoneRelief()}
 shader.fragmentShader=stoneSurface+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec3 rockGradient;
    vec3 stoneAxis=normal*mat3(viewMatrix);
    exposedStone(${pos},stoneAxis,length(vViewPosition),${soil},${snow},diffuseColor.rgb,rockGradient);
    normal=normalize(normal+mat3(viewMatrix)*rockGradient*.74);`)
}
