import {sunAxis} from './solar'
import * as T from 'three'
import {climate,fields,illumination} from './climate.js'

// Shared display-space colours for painted terrain, water, sky and volume passes.
export function skyUniforms(){
 return {front:{value:new T.Vector4()},airMass:{value:new T.Vector4()},horizon:{value:new T.Vector3()},windage:{value:0},sunAxis:{value:new T.Vector3()},boltAxis:{value:new T.Vector3()}}
}
export function skyState(u,w,cycle,t){
 w=w||climate(0,0)
 const {dusk,rain,storm,snow,fog,wind,cloud}=w
 const flash=w.exposure??w.flash
 const night=Math.max(0,Math.min(1,cycle-.74))*(1-.8*dusk)
 u.front.value.set(cloud,dusk,rain,storm)
 u.airMass.value.set(snow,fog,wind,flash)
 u.windage.value=w.windage??t*.46
 const horizon=u.horizon.value
 horizon.set(.684,.817,.926)
 const tint=(a,b,c,x)=>{horizon.x+=(a-horizon.x)*x;horizon.y+=(b-horizon.y)*x;horizon.z+=(c-horizon.z)*x}
 tint(.984,.578,.372,dusk)
 tint(.38,.511,.583,rain)
 tint(.212,.28,.386,storm)
 tint(.799,.851,.877,snow)
 tint(.714,.784,.777,fog)
 tint(horizon.x*.19,horizon.y*.286,horizon.z*.432,night)
 tint(.796,.873,1.,.72*flash)
 sunAxis(u.sunAxis.value,dusk)
 if(w.boltAxis)u.boltAxis.value.copy(w.boltAxis)
}
export const atmosphereGLSL=`
 uniform vec4 front,airMass;
 uniform float windage;
 uniform vec3 horizon,sunAxis,boltAxis;
 vec3 cloudLight(vec3 col,float light,float rim,float night,float beam){
  float noon=1.-smoothstep(.74,1.84,night)*(1.-.8*front.y);
  col=mix(col,vec3(.275,.201,.329)+vec3(.704,.339,.137)*light+vec3(.367,.357,.247)*rim,front.y);
  col=mix(col,vec3(.182,.258,.336)+light*vec3(.327,.364,.373)+.113*rim,front.z);
  col=mix(col,vec3(.086,.102,.173)+vec3(.231,.293,.358)*light+vec3(.26,.343,.424)*rim,front.w);
  col=mix(col,vec3(.438,.539,.655)+vec3(.465,.404,.32)*light+.072*rim,airMass.x);
  col=mix(col,horizon*.79+.162*light,airMass.y*.78);
  col*=mix(vec3(.274,.363,.551),vec3(1.),noon);
  return col+vec3(.434,.563,.761)*airMass.w*(.36+.62*light+.78*beam);
 }
`

// Material hooks keep snow on upward ledges and darken the wet rock before
// aerial perspective. The same material is reused by every chunk.
function surfaces(scene,u){
 const seen=new Set()
 scene.traverse(o=>{
  const m=o.material
  if(!m||seen.has(m))return
  if(o.name==='Watershed'||o.name==='Imperial needles'){
   seen.add(m)
   Object.assign(m.uniforms,u)
   m.fragmentShader=atmosphereGLSL+m.fragmentShader.replace('normalize(vec3(-.93,.94,.53))','sunAxis').replace('float spec=pow',`
    float catchment=smoothstep(.13,.74,side.y+(grain.a-.49)*.62+(mass.b-.5)*.48);
    dry=mix(dry,vec3(.621,.713,.809)*(.84+grain.g*.28),airMass.x*catchment*.91);
    dry*=mix(vec3(1.),vec3(.54,.657,.746),front.z);
    float spec=pow`).replace('gl_FragColor=vec4(paint,1.);',`
    float shadow=texture2D(rock,p.xz*.0029+vec2(-windage*.004,.139)).a;
    paint*=1.-.131*smoothstep(.42,.71,shadow)*(1.-front.z);
    paint*=mix(vec3(1.),vec3(1.12,.751,.64),front.y);
    paint*=1.-front.z*vec3(.491,.371,.273)-front.w*vec3(.123,.153,.144);
    paint+=front.z*spec*vec3(.176,.228,.253)+airMass.w*vec3(.215,.269,.337)*sky;
    float vapour=airMass.y*.84+front.z*.24+airMass.x*.28+front.y*.18;
    paint=mix(paint,horizon,vapour*(1.-exp(-distanceToEye*mix(.017,.0039,top))));
    gl_FragColor=vec4(paint,1.);`)
   m.needsUpdate=true
  } else if(o.isInstancedMesh&&m.isShaderMaterial&&m.uniforms.smoke&&m.uniforms.night){
   // River mist and waterfall spray pick up the colour of the approaching front.
   seen.add(m)
   Object.assign(m.uniforms,u)
   m.fragmentShader=atmosphereGLSL+m.fragmentShader.replace('gl_FragColor=vec4(c,d*alpha',`
    d*=.39+.39*airMass.y+.17*front.z+.08*airMass.x;
    c=mix(c,horizon*(.76+.29*l),clamp(.51*front.y+.86*front.z+.42*airMass.x+.53*airMass.y,0.,1.));
    gl_FragColor=vec4(c,d*alpha`)
   m.needsUpdate=true
  } else if(o.isInstancedMesh&&(m.isMeshBasicMaterial||m.isMeshLambertMaterial)&&(o.name==='Wildflowers'||m.alphaTest>.02&&m.map)){
   seen.add(m)
   const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-weather'
   m.onBeforeCompile=function(s,renderer){
    compile.call(this,s,renderer)
    Object.assign(s.uniforms,u)
    s.vertexShader='uniform vec4 airMass;uniform float windage;\n'+s.vertexShader.replace('#include <project_vertex>',`
      float gust=sin(.217*instanceMatrix[3].x+.117*instanceMatrix[3].z+windage*2.97);
      transformed.x+=airMass.z*(.054*gust+.062)*pow(max(0.,position.y),2.);
      #include <project_vertex>`)
    s.fragmentShader=atmosphereGLSL+s.fragmentShader.replace('#include <opaque_fragment>',`
     float pollen=smoothstep(.049,.39,outgoingLight.g+.29*outgoingLight.r);
     outgoingLight+=airMass.x*(.072+.42*pollen)*vec3(.769,.894,1.);
     outgoingLight*=mix(vec3(1.),vec3(1.31,.716,.459),front.y);
     outgoingLight*=1.-.25*front.z;
     outgoingLight+=airMass.w*vec3(.091,.146,.236);
     #include <opaque_fragment>`)
   }
   m.needsUpdate=true
  }
 })
}

// Keep the physical return strokes in w.flash. Integrate a separate
// exposure for the eye so the whole world does not flash with each stroke.
export function adaptExposure(w,previous,dt){
 const raw=w.flash
 w.exposure=previous+(Math.min(.34,raw*.52)-previous)*(1-Math.exp(-dt*6.7))
 w.light+=1.23*(w.exposure-raw)
 w.ambient+=.44*(w.exposure-raw)
 return w
}
// Sky and cloud volumes share a bounded, continuous drift coordinate.
// Beyond the central range it folds back without revisiting the palace
// cutout or losing sub-metre movement in the GPU's float coordinates.
export function cloudAxis(x){
 const span=32768,r=Math.abs(x)
 if(r<=span)return x
 return Math.sign(x)*(span-Math.abs((r-span)%(2*span)-span)+span)
}
export function weather(scene){
 let current:any,drift=0
 const u=skyUniforms()
 const precip=precipitation(scene,u)
 const arc=lightning(scene,u)
 return (dt,t,world,override=-1,camera,low=false)=>{
  const w=climate(world,override)
  if(!current){
   surfaces(scene,u)
   current={...w,exposure:0}
  }
  const a=1-Math.exp(-dt*1.41)
  for(const key of fields)current[key]+=(w[key]-current[key])*a
  current.id=w.id;current.name=w.name
  drift+=dt*(.223+1.51*current.wind)
  current.windage=drift
  illumination(current,world)
  adaptExposure(current,current.exposure,dt)
  current.boltAxis=arc(current,camera)
  skyState(u,current,1-Math.cos(world/69),t)
  current.horizon=u.horizon.value.toArray(current.horizon||[])
  precip(current,t,low)
  return current
 }
}

// Drops move through a wrapping volume fixed in world space. A boundary fade
// keeps the wrap hidden during fast turns, dives and lateral flight.
function precipitation(scene,u){
 const count=21200,seed=new Float32Array(count*4)
 let r=345762
 for(let i=0;i<seed.length;i++){r=(Math.imul(1664525,r)+1013904223)>>>0;seed[i]=r/4294967296}
 const geo=new T.InstancedBufferGeometry()
 const quad=new T.PlaneGeometry(1,1)
 geo.index=quad.index;geo.setAttribute('position',quad.getAttribute('position'))
 geo.setAttribute('seed',new T.InstancedBufferAttribute(seed,4))
 const clock={value:0},h={value:900},dropEye={value:new T.Vector4()}
 const cloud=new T.Mesh(geo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{...u,clock,h,dropEye},
  vertexShader:atmosphereGLSL+`
   uniform float clock,h;uniform vec4 dropEye;
   attribute vec4 seed;
   varying vec2 v;
   varying vec3 shape;
   void main(){
    float ice=step(.61,seed.w);
    vec3 size=mix(vec3(37.,25.,37.),vec3(30.,26.,30.),ice);
    float gust=seed.x*6.283+clock*1.52;
    vec3 flow=vec3(1.,0.,.34)*windage*mix(3.17,1.38,ice);
    flow.y=-clock*mix(14.1+seed.y*7.4,.52+seed.y*1.64,ice);
    flow.xz+=ice*vec2(.487*sin(gust+seed.z*5.),.37*cos(gust*.733));
    vec3 centreEye=vec3(0.,cameraPosition.y,0.);
    centreEye.xz=mix(dropEye.xy,dropEye.zw,ice);
    vec3 rel=mod(seed.xyz*size+flow-centreEye,size)-.5*size;
    vec3 world=rel+cameraPosition;
    // A vaulted passage shelters travellers even while it rains outside.
    float arch=1.-smoothstep(36.,46.,abs(world.x-309.));
    arch*=1.-smoothstep(39.,48.,abs(world.z+735.));
    arch*=smoothstep(169.,189.,world.y)*(1.-smoothstep(282.,304.,world.y));
    vec3 centre=mat3(viewMatrix)*rel;
    float dist=length(centre);
    float depth=smoothstep(.66,2.13,dist)*(1.-smoothstep(.29,.49,dist/size.x));
    float alpha=mix(front.z*(.24+seed.w*.51),airMass.x*(.53+seed.y*.46),ice);
    vec3 vel=vec3(1.+airMass.z*5.21,-17.-seed.y*4.,1.37);
    vec2 along=(mat3(viewMatrix)*vel).xy;
    along=normalize(along+vec2(.00001,.00002));
    float width=max(.006+seed.y*.007,1.35*dist/h);
    vec2 extent=mix(vec2(width,.188+seed.x*.33+.13*front.w),vec2(.018+.067*seed.z*seed.x),ice);
    vec2 uv=position.xy*extent;
    centre.xy+=along*uv.y+vec2(along.y,-along.x)*uv.x;
    shape=vec3(alpha*depth*(1.-arch),ice,seed.x+sin(gust)*.137);
    v=position.xy*2.;
    gl_Position=projectionMatrix*vec4(centre,1.);
   }`,
  fragmentShader:atmosphereGLSL+`
   varying vec2 v;
   varying vec3 shape;
   void main(){
    float density=(1.-smoothstep(.14,1.,abs(v.x)))*(1.-smoothstep(.12,1.,abs(v.y)));
    vec3 tint=mix(vec3(.576,.763,.886),vec3(.936,.985,1.),shape.z);
    if(shape.y>.5){
     vec2 p=v*vec2(.786,1.);
     float r=dot(p,p);
     density=(1.-smoothstep(.061,.763,r))*(.83+.17*cos(p.x*7.+shape.z*9.));
     tint=vec3(.954,.995,1.);
    }
    gl_FragColor=vec4(tint+airMass.w*.34,shape.x*density);
   }`
 }))
 cloud.onBeforeRender=(_r,_s,camera)=>{
  const {x,z}=camera.position
  dropEye.value.set(x%37,z%37,x%30,z%30)
 }
 cloud.name='雨丝与雪片';cloud.renderOrder=9;cloud.frustumCulled=false;scene.add(cloud)
 return (wx,t,low)=>{
  clock.value=t;h.value=innerHeight
  cloud.visible=wx.rain+wx.snow>.005
  geo.instanceCount=low?13200:count
 }
}

// A stepped leader subdivides recursively. The forks, light core and halo
// share an origin, so both return strokes retrace the same channel.
function lightning(scene,u){
 const axis=new T.Vector3()
 const pos=[],edge=[],idx=[]
 let rand=46
 const rnd=()=>{rand=(Math.imul(1664525,rand)+1013904223)>>>0;return rand/4294967296}
 function channel(x,y,X,Y,power,n,fork){
  if(n>0){
   const dx=X-x,dy=Y-y
   const mid=.36+.26*rnd(),scatter=(rnd()-.5)*.64
   const q=x+mid*dx+scatter*dy,w=y+mid*dy-scatter*dx
   channel(x,y,q,w,power,n-1,fork)
   if(fork>0&&n>2&&n<7&&rnd()<.39){
    const s=Math.hypot(dx,dy)*(.73+rnd())
    channel(q,w,q+(rnd()<.5?-1:1)*s*.35,w-s*(.37+rnd()*.39),power*.51,n-1,fork-1)
   }
   channel(q,w,X,Y,power*.989,n-1,fork)
   return
  }
  const k=pos.length/3
  for(const [a,b] of [[x,y],[X,Y]])for(const side of [-1,1]){
   pos.push(a+side*power*6.2,b,0);edge.push(side,power)
  }
  idx.push(k,k+1,k+2,k+1,k+2,k+3)
 }
 channel(4,182,19,-76,1,8,2)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('edge',new T.Float32BufferAttribute(edge,2));geo.setIndex(idx)
 const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  blending:T.AdditiveBlending,
  vertexShader:`attribute vec2 edge;varying vec3 v;void main(){
   v=vec3(edge,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:atmosphereGLSL+`varying vec3 v;void main(){
   float r=abs(v.x);
   float pulse=smoothstep(.055,.51,airMass.w);
   float core=1.-smoothstep(.016,.084,r);
   float halo=.43*exp(-r*5.6);
   float power=pulse*v.y*smoothstep(-76.,-46.,v.z)*(1.-smoothstep(72.,175.,v.z));
   gl_FragColor=vec4((vec3(.898,.933,1.)*core+vec3(.421,.664,1.)*halo)*power,1.);
  }`
 }))
 m.name='霹雳';scene.add(m)
 let event=-1
 return (wx,camera)=>{
  m.visible=wx.flash>.055&&!!camera
  if(m.visible&&(event!==wx.strike||m.position.distanceTo(camera.position)>340)){
   event=wx.strike
   camera.getWorldDirection(axis)
   axis.y=0
   if(axis.lengthSq()<.001)axis.set(0,0,-1)
   axis.normalize().applyAxisAngle(new T.Vector3(0,1,0),(event%2===1?-1:1)*(.191+.223*rnd()))
   const stretch=.72+.51*rnd()
   m.position.copy(camera.position).addScaledVector(axis,217*stretch)
   m.rotation.y=Math.atan2(-axis.x,-axis.z)
   m.scale.set(stretch*(rnd()<.5?-1:1),stretch,1)
   axis.y=.111;axis.normalize()
  }
  return axis
 }
}
