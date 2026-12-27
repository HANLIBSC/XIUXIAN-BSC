import * as T from 'three'
import type {drapery} from './drape.ts'

// Resolve contacts on the final skinned surface too. Collision of the coarse
// links alone cannot protect the folds between the hanging points. Keep the
// identical shader chunk on the colour and shadow passes. One draw per skin.
export const clothContact=`
uniform vec3 limb[16];
uniform vec4 groundPlane;
uniform vec3 bladeSize;
attribute vec4 drapeMask;
attribute float lining;

vec3 repelCloth(vec3 p,vec3 a,vec3 b,float ra,float rb,float core){
 vec3 axis=b-a;
 float t=clamp(dot(p-a,axis)/max(1.e-6,dot(axis,axis)),0.,1.);
 vec3 diff=p-(a+t*axis);
 float d=sqrt(max(1.e-9,dot(diff,diff))),r=mix(ra,rb,t);
 // A short cushion rounds off the discontinuity at first contact.
 float gap=r-d;
 float pad=clamp(.5+gap*35.,0.,1.);
 return p+diff*((max(0.,gap)+.0142857*min(pad,1.-pad)*min(pad,1.-pad))/max(core,d));
}

// Move an entire fold along its outward direction. A nearest-point push
// flips when a knee crosses the middle of a pleat. Each sphere on the
// tapered leg has a smooth outer bound h = r - 3.7 * lateralDistance^2.
// Take its maximum along the segment, including both caps.
float kneeFold(vec3 p, vec3 a, vec3 b, float ra, float rb, vec3 dir){
 vec3 v=a-p,axis=b-a;
 float h=dot(v,dir),dh=dot(axis,dir);
 vec3 u=v-h*dir,w=axis-dh*dir;
 float slope=dh+rb-ra-7.4*dot(u,w);
 float t=clamp(slope/max(.00001,7.4*dot(w,w)),0.,1.);
 vec3 gap=u+t*w;
 return h+t*dh+mix(ra,rb,t)-3.7*dot(gap,gap);
}

float bladeTop(vec3 p){
 float k=bladeSize.x;
 vec2 uv=vec2(abs(p.x),-p.z)/max(vec2(.005),vec2(k,k*bladeSize.y));
 float guard=smoothstep(.035,.345,uv.y)*(1.-smoothstep(.87,1.04,uv.y));
 float boss=smoothstep(.35,.49,uv.y)*(1.-smoothstep(.88,1.07,uv.y));
 float halfWidth=.30+.38*smoothstep(.028,.19,uv.y)-.46*smoothstep(.855,1.05,uv.y);
 float part=1.-smoothstep(halfWidth,halfWidth+.059,uv.x);
 return (mix(.07,.198,guard)+boss*.046)*part*k;
}
vec3 guardSilk(vec3 p,float restX,float restY){
 // Tuck the inner layer under the robe. Keep the leather boot and sole
 // intact. Follow the real bend of the shin, including on a steep landing.
 if(abs(lining)>.0001){
  int id=lining>0.?14:11;
  vec3 axis=limb[id+1]-limb[id];
  float u=clamp(dot(p-limb[id],axis)/dot(axis,axis),0.,1.);
  vec3 diff=p-(limb[id]+axis*u);
  float d=max(.001,length(diff));
  p-=diff*(max(0.,d-mix(.068,.064,u))/d)*abs(lining);
 }
 if(drapeMask.x>.0001){
  vec3 free=repelCloth(p,limb[1],limb[2],.145,.164,0.);
  free=repelCloth(free,limb[2],limb[3],.164,.108,0.);
  free=repelCloth(free,limb[4],limb[5],.094,.086,0.);
  free=repelCloth(free,limb[7],limb[8],.094,.086,0.);
  p=mix(p,free,smoothstep(.05,.96,drapeMask.x));
 }
 if(drapeMask.y>.0001){
  vec3 free=repelCloth(p,limb[0],limb[1],.19,.148,0.);
  free=repelCloth(free,limb[1],limb[2],.148,.177,0.);
  free=repelCloth(free,limb[2],limb[3],.177,.11,0.);
  free=repelCloth(free,limb[10],limb[11],.14,.117,0.);
  free=repelCloth(free,limb[13],limb[14],.14,.117,0.);
  p=mix(p,free,smoothstep(.08,.975,drapeMask.y));
 }
 if(drapeMask.z>.0001){
  // Keep the side pleats outside the boot shafts before resolving the
  // front and back. The flare is attached to the cut, not the camera.
  float side=(1.-smoothstep(.36,.69,restY))*(1.-smoothstep(.55,1.,abs(drapeMask.w)));
  p.x+=clamp(restX,-.21,.21)*.425*side*drapeMask.z;
  vec3 radial=vec3(0.,0.,sign(drapeMask.w));
  float gap=kneeFold(p,limb[10],limb[11],.121,.119,radial);
  gap=max(gap,kneeFold(p,limb[11],limb[12],.123,.093,radial));
  gap=max(gap,kneeFold(p,limb[13],limb[14],.121,.119,radial));
  gap=max(gap,kneeFold(p,limb[14],limb[15],.123,.093,radial));
  p+=radial*clamp(gap,0.,.078+.057*(1.-groundPlane.z)*(1.-bladeSize.x))*abs(drapeMask.w)*drapeMask.z*smoothstep(.05,.35,p.y);
  // Let the back edge clear the recovering heel throughout a running
  // stride. Using foot velocity directly would pump it at every step.
  float train=bladeSize.z*(1.-smoothstep(-.45,.98,drapeMask.w))*(1.-smoothstep(.15,.71,p.y))*drapeMask.z;
  train*=1.-smoothstep(.215,.48,abs(restX));
  p.y+=train*.307;
  p.z-=train*.147;
  float core=mix(.069,.076,smoothstep(.38,.57,p.y));
  vec3 free=repelCloth(p,limb[10],limb[11],.121,.119,core);
  free=repelCloth(free,limb[11],limb[12],.123,.093,core);
  free=repelCloth(free,limb[13],limb[14],.121,.119,core);
  free=repelCloth(free,limb[14],limb[15],.123,.093,core);
  float plane=(dot(groundPlane.xy,free.xz)+.015)*groundPlane.z;
  float surface=max(plane,bladeTop(free))-groundPlane.w;
  // Roll back the edge as material gathers against a solid floor.
  float compression=max(0.,surface+.032-free.y);
  free.z+=compression*drapeMask.w*.32;
  surface=max((dot(groundPlane.xy,free.xz)+.015)*groundPlane.z,bladeTop(free))-groundPlane.w;
  free.y=max(free.y,surface)+.15*max(0.,.022-abs(free.y-surface));
  p=mix(p,free,smoothstep(.11,.91,drapeMask.z));
 }
 return p;
}
`
export function coverSkin(mesh:T.SkinnedMesh,dynamics:ReturnType<typeof drapery>){
 const surface=mesh.material as T.MeshStandardMaterial
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 mesh.customDepthMaterial=depth
 function inject(mat:T.Material,pass:string){
  const before=mat.onBeforeCompile
  const signature=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>signature+'-wenshan-silk-'+pass
  mat.onBeforeCompile=(shader,renderer)=>{
   before.call(mat,shader,renderer)
   shader.uniforms.limb={value:dynamics.bodies}
   shader.uniforms.groundPlane={value:dynamics.landing}
   shader.uniforms.bladeSize={value:dynamics.sword}
   shader.vertexShader=clothContact+shader.vertexShader.replace('#include <skinning_vertex>',
     '#include <skinning_vertex>\n transformed=guardSilk(transformed,position.x,position.y);')
  }
 }
 inject(surface,'color');inject(depth,'depth')
}
