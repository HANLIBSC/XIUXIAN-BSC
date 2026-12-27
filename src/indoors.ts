import * as T from 'three'
import {halls,inside,talking} from './rooms.js'
import {inner} from './inner'
import {residents} from './walker'
import {vestibules} from './vestibule'
import {innerMove} from './innerground.js'
import {adaptExposure} from './weather'
import {climate} from './climate.js'
import {clamp} from './land.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export async function sanctuaries(scene,renderer,camera,environment,stone,pilot,ensemble,garden,present){
 let chamber,household,lastRoom=-1,old=false
 const eye=V(),target=V(),shoulder=V(),pivot=V(),probe=V()
 const sample={x:0,y:0,z:0}
 let tight=false,previousMode='',exposure=0
 // Test the entire interpolated camera arm against the same columns, props
 // and walls that constrain the player, including while rotating in place.
 function limit(eye,p,h){
  const dx=eye.x-p.x,dz=eye.z-p.z
  const steps=Math.ceil(Math.hypot(dx,dz)/.115)
  for(let i=1;i<=steps;i++){
   const x=p.x+dx*i/steps,z=p.z+dz*i/steps
   sample.x=x;sample.z=z
   innerMove(sample,h)
   if(Math.hypot(sample.x-x,sample.z-z)>.00001||z>26.14){
    eye.lerp(pivot.set(p.x,1.65,p.z),1-(i-1)/steps)
    break
   }
  }
 }
 // Sample a small fan around the desired arm. Near a tangent the first
 // hit otherwise jumps from the far wall to the front edge of a column.
 function anticipate(eye,p,h){
  const dx=eye.x-p.x,dz=eye.z-p.z
  const length=Math.hypot(dx,dz)
  let d=length
  for(let j=-5;j<=5;j++){
   const a=j*.087,c=Math.cos(a),s=Math.sin(a)
   probe.set(p.x+dx*c-dz*s,eye.y,p.z+dx*s+dz*c)
   limit(probe,p,h)
   d=Math.min(d,Math.hypot(probe.x-p.x,probe.z-p.z)+7.32*Math.abs(a))
  }
  if(d<length)eye.lerp(pivot.set(p.x,1.65,p.z),1-d/length)
 }
 function prepare(dt,t,h,p,wx){
  if(!chamber){
   chamber=inner(ensemble,stone,environment)
   household=residents(ensemble,environment)
   chamber.scene.add(household.root)
  }
  chamber.tick(dt,t,h,p,wx);household.tick(dt,t,h,p)
  return chamber.scene
 }
 const street=vestibules(scene,renderer,environment,garden,prepare)
 function draw(dt,t,p,st,mode,persons,me,peers,low){
  if(mode!=='audience'&&camera.view?.enabled)camera.clearViewOffset()
  if(!inside(p)){
   if(old){scene.add(pilot);old=false;lastRoom=-1;camera.far=3000;camera.near=.118;renderer.shadowMap.needsUpdate=true}
   return false
  }
  const h=halls[p.room],wx=climate(st.time,st.weather)
  adaptExposure(wx,h.id===lastRoom?exposure:0,dt)
  wx.flash=exposure=wx.exposure
  const dest=prepare(dt,t,h,p,wx),first=mode==='first',close=mode==='audience'
  if(pilot.parent!==dest){dest.add(pilot);renderer.shadowMap.needsUpdate=true}
  for(const o of peers.values())if(o.root.parent!==dest)dest.add(o.root)
  old=true
  const S=Math.sin(p.yaw),C=Math.cos(p.yaw),pitch=p.pitch||0
  shoulder.set(C,0,-S)
  let d=clamp((p.zoom||6.38)*.704,3.36,7.7)
  // Shift to a two-shot while approaching the host. Blend out when turning away.
  const nearness=clamp((10-Math.hypot(p.x,p.z+9))/6,0,1)
  const framing=nearness*nearness*(3-2*nearness)*clamp((C-.32)*2,0,1)
  const arm=.165+.606*framing
  pilot.visible=!first&&!close
  const desiredFov=first?68:close?38:56
  if(close){
   eye.set(.37,1.43,-5.12);target.set(0,1.16,-9)
   // Reserve real screen space for the live character, left of the trial scroll.
   if(innerWidth>=1200){
    const width=Math.min(940,.70*innerWidth)
    camera.setViewOffset(innerWidth,innerHeight,(width+.034*innerWidth)/2,0,innerWidth,innerHeight)
   }else if(camera.view?.enabled)camera.clearViewOffset()
  }else if(first){
   eye.set(p.x-.075*S,1.65,p.z-.075*C);target.copy(eye).add(V(-S,Math.tan(pitch-.039),-C))
  }else{
   eye.set(p.x+S*d*Math.cos(pitch),Math.max(.46,2.06-d*Math.sin(pitch)),p.z+C*d*Math.cos(pitch)).addScaledVector(shoulder,d*arm)
   anticipate(eye,p,h)
   const n=3-1.85*framing
   target.set(p.x-S*n,1.29+pitch*3.41,p.z-C*n).addScaledVector(shoulder,.47-.61*framing)
  }
  const jump=close||h.id!==lastRoom||mode!==previousMode||first||dt>.28
  camera.position.lerp(eye,jump?1:1-Math.exp(-dt*(tight?10:18)));camera.fov=jump?desiredFov:camera.fov+(desiredFov-camera.fov)*(1-Math.exp(-dt*10))
  if(jump)tight=false
  if(!first&&!close){
   limit(camera.position,p,h)
   tight=Math.hypot(camera.position.x-p.x,camera.position.z-p.z)<(tight?2.08:1.74)
   if(tight)pilot.visible=false
  }
  previousMode=mode
  lastRoom=h.id;camera.near=.062;camera.far=360;camera.updateProjectionMatrix()
  camera.lookAt(target);camera.updateMatrixWorld()
  present(dest,camera,low)
  return true
 }
 return {draw,street,sky:highAir(scene,garden)}
}
// Above the troposphere the horizon turns blue-black and the stars emerge.
// Apparent height is read directly from the simulation and never gates travel.
function highAir(scene,garden){
 const cloud=garden.get('VA')
 const mat=new T.ShaderMaterial({uniforms:{h:{value:0},t:{value:0},skies:{value:cloud||null}},transparent:true,depthWrite:false,side:T.BackSide,
  vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform float h,t;uniform sampler2D skies;varying vec3 ray;
   float hash(vec2 v){return fract(sin(dot(v,vec2(41.74,28.312)))*43758.541);}
   void main(){
    vec3 r=normalize(ray);
    vec2 a=vec2(atan(r.z,r.x)/6.2831853+.5,asin(r.y)/3.14159265+.5);
    vec2 u=vec2(a.x*4.,a.y*2.);
    vec3 base=texture2D(skies,vec2(1.-abs(fract(u.x*.5)*2.-1.),clamp(u.y-.5,.002,.998))).rgb;
    vec3 gradient=mix(vec3(.027,.08,.163),vec3(.006,.013,.051),smoothstep(.02,.81,r.y));
    vec2 k=(a+vec2(t*.00027,0.))*vec2(1150.,644.);
    float q=hash(floor(k));
    float light=step(.972,q)*(1.-smoothstep(.012,.185,length(fract(k)-.5)))*(.6+.4*sin(3.*t+q*521.));
    float mist=pow(max(0.,1.-abs(r.y+.19)),4.);
    vec3 outCol=gradient+vec3(.59,.81,1.)*light+vec3(.12,.34,.53)*mist;
    outCol+=base*(.3+mist)*smoothstep(.06,.55,-r.y);
    gl_FragColor=vec4(outCol,h);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
 const o=new T.Mesh(new T.SphereGeometry(2060,44,24),mat);o.renderOrder=-98;o.frustumCulled=false;scene.add(o)
 return (camera,p,t)=>{
  o.visible=p.y>1050&&!!cloud
  if(!o.visible)return
  mat.uniforms.h.value=clamp(1-Math.exp(-(p.y-1050)*.00083),0,.997)
  mat.uniforms.t.value=t;o.position.copy(camera.position)
 }
}
