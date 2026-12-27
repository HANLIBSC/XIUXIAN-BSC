import {province,randomAt} from './geography.js'
import {isRoyal} from './monuments.js'
import {skyState,skyUniforms,atmosphereGLSL} from './weather'
import * as T from 'three'
import {seeded} from './valley'
import {wings,districts,outerCourts} from './citadel.js'

// Small sunlit cumulus banks around the terraces. The atlas stores ambient,
// direct and rim illumination separately. Distant cloud sea is ray marched.
export function driftClouds(scene){
 const el=document.getElementById('billows')
 const atlas=new T.TextureLoader().load('data:image/png;base64,'+el.textContent.trim())
 el.remove()
 atlas.flipY=false
 const env=skyUniforms(),moon={value:0},group=new T.Group(),rand=seeded(878217),winds=[]
 group.name='浮云抱阙';scene.add(group)
 const plane=new T.PlaneGeometry(1,1)
 const mat=new T.ShaderMaterial({uniforms:{...env,atlas:{value:atlas},moon},transparent:true,depthWrite:false,
 vertexShader:`
 varying vec2 p;
 varying vec3 ray;varying float broad,key;
 void main(){
  float radius=length(modelMatrix[0].xyz);
  broad=step(218.,radius);
  key=radius*.173;
  p=vec2(uv.x,1.-uv.y);ray=modelViewMatrix[3].xyz*mat3(viewMatrix);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:atmosphereGLSL+`
 uniform sampler2D atlas;uniform float moon;
 varying vec2 p;varying vec3 ray;varying float broad,key;
 void main(){
  vec2 tile=vec2(3.,2.);
  vec2 frame=floor(p*tile),local=fract(p*tile);
  if(broad>.5){
   // Shear and soften the anvil with altitude, preserving atlas gutters.
   if(sin(key)<0.)local.x=1.-local.x;
   vec2 domain=local*(1.-local);
   vec2 stretch=.081*sin(local.yx*16.72+key+windage*.048)+.137*cos(local*5.1-key);
   local+=domain*stretch+.012*sin(local*43.+key)*domain;
  }
  vec4 t=texture2D(atlas,(frame+local)/tile);
  t.a*=smoothstep(.011,.066,min(min(local.x,local.y),min(1.-local.x,1.-local.y)));
  float d=length(ray);
  float a=smoothstep(14.,39.,d)*(1.-smoothstep(385.,687.,d))*t.a;
  a*=smoothstep(31.,65.,cameraPosition.y);
  if(broad>.5)a=smoothstep(237.,577.,d)*(1.-smoothstep(1800.,2780.,d))*t.a;
  // A wide cloud may be centred well to one side but extend into the
  // camera at an entrance. Attenuate by the actual fragment depth.
  a*=smoothstep(22.,61.,1./gl_FragCoord.w);
  if(a<.012)discard;
  float rays=pow(max(dot(normalize(ray),sunAxis),0.),6.);
  vec3 c=vec3(.366,.431,.574)+vec3(.306,.309,.279)*t.r+vec3(.39,.34,.314)*t.g+vec3(.163,.128,.097)*t.b;
  c+=rays*vec3(.148,.054,-.012)*(.47+t.g);

  float lit=clamp(.146+.29*t.r+.61*t.g,0.,1.);
  float bolt=pow(max(dot(normalize(ray),boltAxis),0.),11.);
  c=cloudLight(c,lit,t.b*.67+.21*t.g,moon,bolt);
  c*=1.-broad*.16*smoothstep(.35,.93,local.y)*(1.-t.b*.69);
  c=mix(c,horizon,1.-exp(-mix(.00136,.000383,broad)*d));
  gl_FragColor=vec4(c,a*(.881+.11*front.x));
 }`})
 const geos=Array.from({length:6},(_,i)=>{
  const g=plane.clone(),uv=g.attributes.uv
  for(let k=0;k<uv.count;k++)uv.setXY(k,(i%3+.018+uv.getX(k)*.964)/3,1-(Math.floor(i/3)+.02+(1-uv.getY(k))*.96)/2)
  return g
 })
 function puff(x,y,z,w,h){
  const m=new T.Mesh(geos[Math.floor(rand()*6)],mat)
  m.scale.set(w,h,1);m.position.set(x,y,z);m.renderOrder=-3
  group.add(m);winds.push({x,y,z,m,phase:rand()*6.28,roll:rand()*.36-.18})
 }
 function rim(x,y,z,w,d,n=5){
  for(let j=0;j<n;j++){
   const a=6.283*(j+rand()*.55)/n
   const r=rand()*.45+.85
   puff(x+Math.sin(a)*w*.57,y-13+rand()*6,z+Math.cos(a)*d*.58,w*1.62*r,(27+d*.23)*r)
  }
 }
 for(const sign of [-1,1]){
  for(const [x,y,z,w,d] of outerCourts){
   if((x-309)*sign>0)rim(x,y,z,w,d,z> -210?3:5)
  }
  rim(309+sign*29,173,-487,62,50)
  for(let j=0;j<8;j++){
   let h=j<3?117:122+2.1*j
   puff(309+sign*(57+rand()*17),h,-174-j*36,62+rand()*33,29+rand()*18)
   puff(309+sign*(175+rand()*62),143+rand()*20,-197-j*39,126+rand()*66,54+rand()*51)
  }
  // The processional way rises from 174 to 189. Keep the central cloud
  // below the causeway and the upright plumes beyond the outer rails.
  for(let j=0;j<10;j++){
   const dx=j*39+rand()*21
   const y=(dx<79?126:dx<138?144:163)+rand()*(dx<79?7:24)
   puff(309+sign*dx,y,-580-rand()*44,dx<79?93:144,dx<79?39:63)
  }
  puff(309+sign*27,126,-350,47,30)
  puff(309+sign*22,129,-312,33,21)
 }
 for(const [x,y,z,w,d] of wings)rim(x,y-4,z,w,d,3)
 for(const {x,y,z,w,d} of districts)rim(x,y,z,w,d,6)
 rim(94,76,-141,65,49,6)

 // Tall anvils above the plateau and dense banks surrounding the sea, with
 // the centre of the northward flight path left clear for the colossal gates.
 for(let i=0;i<26;i++){
  const a=(i+rand()*.34)*Math.PI/13
  const distance=1120+rand()*612
  const x=309+Math.sin(a)*distance,z=-607+Math.cos(a)*(distance+180)
  const y=151+rand()*158,breadth=446+rand()*594
  const top=170+rand()*328
  puff(x,y,z,breadth,top)
  puff(x+77,y+top*.217,z-26,breadth*.73,top*.87)
  if(i%3!==2)puff(x-48,y+top*.46,z+78,breadth*.57,top*.62)
  if(i%2===1){
   puff(x-71,y+491,z-31,breadth*.93,top*.77)
   puff(x+88,y+414,z+6,breadth*.67,top*.52)
  }
 }
 for(const side of [-1,1]){
  for(let i=0;i<8;i++){
   const y=168+i*17
   puff(309+side*(289+rand()*327),y,-478-i*103,272+rand()*237,114+rand()*88)
   puff(309+side*(158+rand()*118),y-7,-478-i*103,147+rand()*39,43+rand()*64)
  }
 }
 const mist=rainBands(scene,env)
 const outer=[]
 for(let i=0;i<52;i++){
  const cloud=new T.Mesh(geos[i%6],mat)
  cloud.renderOrder=-3;group.add(cloud);outer.push(cloud)
 }
 return (camera,t,cycle,low,wx=null,politics=null)=>{
  const m=province(camera.position.x,camera.position.z)
  const estate=m&&isRoyal(m,politics?.cells[m.id])
  for(let i=0;i<outer.length;i++){
   const cloud=outer[i]
   cloud.visible=!!estate&&camera.position.y>95&&(!low||i<29)
   if(!cloud.visible)continue
   const angle=i*2.39992,seed=randomAt(m.i,m.j,i+34)
   const w=146+seed*69,rad=84+138*randomAt(m.i,m.j,i+994)
   const h=61+36*seed
   const dy=m.base+172+17*Math.sin(i*23)+16*seed
   cloud.position.set(m.x+rad*Math.sin(angle)+Math.sin(t*.18+angle)*8,dy,m.z-71+rad*Math.cos(angle))
   cloud.scale.set(w,h,1)
   cloud.quaternion.copy(camera.quaternion);cloud.rotateZ(.1*Math.sin(i+t*.13))
  }

  skyState(env,wx,cycle,t)
  moon.value=cycle
  mist(camera,t,wx,low)
  for(const {x,y,z,m,phase,roll} of winds){
   const big=m.scale.x>218
   const reach=big?2790:694
   m.visible=(big||camera.position.y>31)&&m.position.distanceToSquared(camera.position)<reach*reach
   if(!m.visible)continue
   const breeze=env.windage.value
   const offset=big?39:6
   m.position.set(x+offset*Math.cos(breeze*(big?.032:.11)+phase),y+(big?13:1.52)*Math.sin(t*.132+phase),z)
   m.quaternion.copy(camera.quaternion);m.rotateZ(roll+.047*Math.sin(t*.13+phase))
  }
 }
}

function rainBands(scene,env){
 const r=seeded(737610)
 const tex=new T.DataTexture(Uint8Array.from({length:128*128},()=>r()*256),128,128,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
 const g=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(1,1)
 g.index=quad.index;g.setAttribute('position',quad.getAttribute('position'))
 const n=93
 g.setAttribute('cluster',new T.InstancedBufferAttribute(Float32Array.from({length:n*4},()=>r()),4))
 const mat=new T.ShaderMaterial({uniforms:{...env,bankEye:{value:new T.Vector4()},noiseMap:{value:tex},clock:{value:0},night:{value:0}},transparent:true,depthWrite:false,
  vertexShader:atmosphereGLSL+`
   uniform vec4 bankEye;attribute vec4 cluster;
   varying vec2 p;
   varying vec3 mist;
   void main(){
    float veil=step(.48,cluster.w);
    float span=mix(710.,462.,veil);
    vec3 seed=cluster.xyz*span+vec3(1.,0.,.27)*windage*mix(2.79,.743,veil);
    vec3 centreEye=vec3(0.,cameraPosition.y,0.);
    centreEye.xz=mix(bankEye.xy,bankEye.zw,veil);
    vec3 rel=mod(seed-centreEye,span)-.5*span;
    rel.y*=mix(.61,.144,veil);
    vec3 v=mat3(viewMatrix)*rel;
    float d=length(rel);
    float strength=smoothstep(19.,.193*span,d)*(1.-smoothstep(.32*span,.53*span,d));
    float height=mix(232.,17.+cluster.w*12.,veil);
    v.xy+=position.xy*vec2(53.+93.*cluster.z,height);
    v.x-=position.y*height*.164*(1.-veil);
    mist=vec3(veil,strength,cluster.x*53.);
    p=position.xy+.5;
    gl_Position=projectionMatrix*vec4(v,1.);
   }`,
  fragmentShader:atmosphereGLSL+`
   varying vec2 p;varying vec3 mist;
   uniform sampler2D noiseMap;uniform float clock,night;
   float f(vec2 p){return texture2D(noiseMap,p/128.).r;}
   void main(){
    float edge=smoothstep(0.,.21,p.x*(1.-p.x))*smoothstep(0.,.18,p.y*(1.-p.y));
    if(mist.y*edge<.018)discard;
    vec2 uv=p*mix(vec2(18.,.91),vec2(6.77,2.3),mist.x)+mist.z+vec2(-windage*.19,clock*(1.-mist.x)*1.28);
    float turbulence=.52*f(uv)+.29*f(2.03*uv+mist.z)+.19*f(4.31*uv);
    float mask=smoothstep(.23,.75,turbulence);
    float alpha=mix(front.z*.45,airMass.y*.79+front.z*.126+airMass.x*.156,mist.x);
    vec3 tint=mix(horizon*.82,horizon+.071*mask,mist.x);
    gl_FragColor=vec4(tint,alpha*mask*mist.y*edge);
   }`
 })
 const banks=new T.Mesh(g,mat)
 banks.onBeforeRender=(_r,_s,camera)=>{
  const {x,z}=camera.position
  mat.uniforms.bankEye.value.set(x%710,z%710,x%462,z%462)
 }
 banks.name='山岚与雨幡';banks.frustumCulled=false;banks.renderOrder=0;scene.add(banks)
 return (camera,t,w,low)=>{
  const strength=(w?.rain||0)+(w?.fog||0)+(w?.snow||0)
  banks.visible=strength>.04
  g.instanceCount=low?62:n
  mat.uniforms.clock.value=t
 }
}
