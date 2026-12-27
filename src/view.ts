import {cargoScene} from './cargoView'
import {skyWards} from './skywards'
import {createPlanes} from './planes'
import {planeHit} from './planeGround.js'
import {sanctums} from './vista'
import {nearby} from './wonders.js'
import {contactPass} from './contact'
import {rockGarden} from './vestibule'
import {sunRig,exposure,finishSculptures} from './daylight'
import {skirmish} from "./skirmish"
import {highBlock,outlying,smooth,coastHeight,roofAt,skyStep} from './geography.js'
import {wilderness} from './wilderness'
import {skySolids} from './solid'
import {sanctuaries} from './indoors'
import {inside,approach,stairRamp} from './rooms.js'
import {weather} from './weather'
import {heaven} from './heaven'
import {relic} from './relic'
import {throne,weatherSurfaces} from './throne'
import {driftClouds} from './cumulus'
import {retinue} from "./retinue"
import {palace} from './palace'
import {coverSkin} from './silkContact'
import {streamers} from './streamers'
import {bindRider} from './rider'
import {viaduct} from './viaduct'
import {oceanOfClouds} from './clouds'
import {reaches} from './reaches'
import {spray} from './vapour'
import {air} from './air'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {sites,hoops,originalLights,course,height,clamp,lerp,delta} from './land.js'
import {terrain} from './mountains'
import {makeSky} from './sky'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{sin,cos,PI,sqrt}=Math
async function load(id){
 const el=document.getElementById(id),s=atob(el.textContent.trim()),bytes=new Uint8Array(s.length)
 for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i)
 el.remove()
 return (await new GLTFLoader().parseAsync(gunzipSync(bytes).buffer,'')).scene
}
function dotTexture(){
 let c=document.createElement('canvas');c.width=c.height=128;let ctx=c.getContext('2d'),b=ctx.createRadialGradient(64,64,0,64,64,64)
 ;[1,.49,.18,.048,0].forEach((p,i)=>b.addColorStop([0,.09,.27,.55,1][i],`rgba(255,255,255,${p})`))
 ctx.fillStyle=b;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
function silk(mat,j){
 const m=mat.clone()
 m.side=T.DoubleSide;m.metalness=.22;m.roughness=1.32;m.map.anisotropy=8;m.normalScale?.setScalar(1.12)
 m.userData.aged={value:0}
 m.onBeforeCompile=shader=>{
  shader.uniforms.aged=m.userData.aged
  shader.uniforms.dye={value:[V(1,1,1),V(.44,.181,.035),V(.038,.24,.222),V(.49,.059,.043)][j]}
  shader.vertexShader='varying vec3 localPt;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   localPt=position;
  `)
  shader.fragmentShader='uniform float aged; uniform vec3 dye; varying vec3 localPt;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float mask=smoothstep(.103,.265,localPt.y)*(1.-smoothstep(1.56,1.699,localPt.y));
  mask*=1.-smoothstep(.209,.262,abs(localPt.x))*smoothstep(.778,.867,localPt.y)*(1.-smoothstep(1.03,1.099,localPt.y));
  float face=smoothstep(1.56,1.72,localPt.y);
  float hair=max(face,smoothstep(.83,1.37,localPt.y)*(1.-smoothstep(-.107,-.034,localPt.z)))*(1.-smoothstep(.022,.109,diffuseColor.g));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.312,.36)+diffuseColor.rgb*.78,hair*aged);
  float skin=smoothstep(.009,.075,diffuseColor.r-diffuseColor.g)*smoothstep(.72,.87,localPt.y)*(1.-smoothstep(1.02,1.16,localPt.y))*smoothstep(.129,.229,abs(localPt.x));
  diffuseColor.rgb*=mix(vec3(1.),dye,mask*(1.-skin));
  `).replace('#include <opaque_fragment>',`
   vec3 inertial=normal*mat3(viewMatrix);
   float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   float edge=.19+.81*smoothstep(-.36,.74,dot(inertial,normalize(vec3(-.83,.82,.27))));
   vec3 sheen=mix(vec3(.21,.37,.57),vec3(1.,.77,.43),edge);
   outgoingLight+=sheen*rim*(.051+.14*mask+.18*hair)*(.55+.6*smoothstep(.04,.43,diffuseColor.r));
   #include <opaque_fragment>`)
 }
 return m
}
export async function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(47,1,.118,3000),sky=makeSky(scene),cloudLayer=oceanOfClouds(scene),billows=driftClouds(scene)
 let low=false
 function size(){renderer.setPixelRatio(Math.min(devicePixelRatio,low?.74:1.42));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
 size();addEventListener('resize',size)
 const el=document.getElementById('relief')
 const [architecture,human,stone]=await Promise.all([load('file'),load('human'),new T.TextureLoader().loadAsync('data:image/png;base64,'+el.textContent.trim())])
 el.remove()
 stone.flipY=false;stone.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.needsUpdate=true
 const ensemble=new Map()
 const sourceFiles=Array.from(document.querySelectorAll('[data-jade]'))
 await Promise.all(sourceFiles.map(async el=>{
  const id=el.getAttribute('data-jade')
  const group=await load(el.id)
  if(id.startsWith('Cloud_')){
   const mesh=group.getObjectByProperty('isMesh',true)
   if(!mesh)throw Error('模型没有网格 '+id)
   mesh.name=id;ensemble.set(id,mesh);return
  }
  for(let name of [id,id+'Low'])ensemble.set(name,group.getObjectByName(name))
 }))
 const detail=human.getObjectByName('Shen'),far=human.getObjectByName('Far')
 const pieces={},regions=new Map()
 const room=new T.Scene();room.background=new T.Color(0x5d808a)
 function softbox(x,y,z,w,h,strength,r=1,g=1,b=1){
  let light=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(r*strength,g*strength,b*strength),side:T.DoubleSide}))
  light.position.set(x,y,z);light.lookAt(0,0,0);room.add(light)
 }
 softbox(-1.3,2.5,1,4,1.1,3.91,1,.87,.63)
 softbox(1.24,2,-.8,2.6,4.6,2.28,.76,.9,1)
 softbox(-1.8,.6,-2.3,2.5,3,.24,.9,1,1.15)
 softbox(0,-1,0,6,6,.107,.6,.96,.91)
 softbox(1,.4,1.7,.94,5,3.22,1,.9,.74)
 const pm=new T.PMREMGenerator(renderer),env=pm.fromScene(room,.025,.1,12)
 pm.dispose();room.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})
 const shared=new Set()
 architecture.traverse(o=>{
  if(!o.isMesh)return
  if(o.name.includes('__')){
   const [name,layer]=o.name.split('__')
   if(!regions.has(name))regions.set(name,[])
   regions.get(name).push(o)
   if(!shared.has(o.material)){
    shared.add(o.material)
    const m=o.material
    m.side=T.DoubleSide;m.vertexColors=true
    if(m.map)m.map.anisotropy=4
    m.envMap=env.texture;m.envMapIntensity=({Silver:1.34,Steel:1.21,Gilt:1.11,Lacquer:1,Patina:.91,Bronze:.71,Jade:1.05})[layer]||.19
    if(['Jade','Fire','Glass','Paper'].includes(layer)){
     m.emissive.set(0x000000)
     m.onBeforeCompile=shader=>{
       shader.uniforms.coldFire={value:{Jade:.29,Fire:1.83,Glass:1.11,Paper:.39}[layer]}
       shader.fragmentShader='uniform float coldFire;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance=diffuseColor.rgb*coldFire;')
     }
    }
    if(layer==='Silk'){
     m.userData.wind={value:0}
     m.onBeforeCompile=shader=>{
      shader.uniforms.silkT=m.userData.wind
      shader.vertexShader='uniform float silkT;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       float f=smoothstep(1.876,2.296,position.z);
       transformed.x+=.083*f*sin(silkT*4.8-f*2.);
       transformed.y+=.12*f+.053*f*sin(silkT*4.1-f*3.);
      `)
     }
    }
   }
   return
  }
  pieces[o.name]=o
  o.material=o.name.endsWith('_L')?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 })
 function section(name){
  let g=new T.Group();g.name=name
  if(regions.has(name))for(let source of regions.get(name))g.add(source.clone())
  else {
   g.add(pieces[name].clone())
   if(pieces[name+'_L'])g.add(pieces[name+'_L'].clone())
  }
  return g
 }
 function part(name){
  if(!regions.has(name+'Far'))return section(name)
  const lod=new T.LOD()
  lod.addLevel(section(name),0)
  lod.addLevel(section(name+'Far'),name==='Pagoda'?53:name==='Sanctum'?52:39,.12)
  return lod
 }
 const map=dotTexture()
 // Sunlight scatters near the river. Normalised coordinates also apply in the reflection pass.
 const rays='varying vec3 hazeRay;\n'
 T.ShaderChunk.fog_pars_vertex=rays+T.ShaderChunk.fog_pars_vertex
 T.ShaderChunk.fog_pars_fragment=rays+T.ShaderChunk.fog_pars_fragment
 T.ShaderChunk.fog_vertex=`hazeRay=mvPosition.xyz*mat3(viewMatrix);\n`+T.ShaderChunk.fog_vertex
 T.ShaderChunk.fog_fragment=`
 #ifdef USE_FOG
  float upper=smoothstep(49.,149.,cameraPosition.y);
  float depth=max(0.,vFogDepth-mix(13.,29.,upper));
  float loss=mix(.255,.19,upper)+.62*smoothstep(64.,414.,depth);
  float fogFactor=1.-exp(-fogDensity*depth*loss);
  // Match the hand-built valley at the border. Cut atmospheric scattering
  // close to the camera, with a long falloff across the outer wilderness.
  float outside=smoothstep(0.,140.,max(max(-568.-cameraPosition.x,cameraPosition.x-850.),max(-1410.-cameraPosition.z,cameraPosition.z-530.)));
  float range=max(0.,vFogDepth-47.);
  float reach=1.-exp(-fogDensity*range*(.165+.94*smoothstep(230.,1030.,range)));
  float waterMist=.043*smoothstep(34.,115.,vFogDepth)*(1.-outside);
  vec3 haze=mix(fogColor,vec3(.546,.659,.735)*(.54+.46*fogColor.r),smoothstep(71.,611.,vFogDepth)*.40);

  float sunlight=max(0.,dot(normalize(hazeRay),normalize(vec3(-.93,.94,.53))));
  float day=smoothstep(.31,.66,fogColor.r);
  float glow=upper*day*(.67*pow(sunlight,6.)+.33*pow(sunlight,26.));
  haze=mix(haze,vec3(1.,.806,.607),glow*.93);
  haze=mix(haze,fogColor,outside*.93);
  float veil=mix(fogFactor*(.92+.12*upper),reach,outside);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,clamp(veil+waterMist*.47,0.,.96));
  gl_FragColor.rgb+=vec3(.079,.063,.048)*glow*min(1.,vFogDepth*.006)*(1.-outside*.88);
 #endif`

 function glow(p,k,col,opacity,parent=scene){
  const light=new T.Sprite(new T.SpriteMaterial({map,color:col,opacity,fog:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  parent.add(light);light.position.copy(p);light.scale.set(k,k,1);return light
 }
 const rig=sunRig(renderer,scene)
 exposure(renderer)
 scene.fog=new T.FogExp2(0xF7D49D,.0067)
 let land=terrain(scene,part,glow,stone),effect=air(scene,glow,part)
 function add(name,x,y,z,scale=1,ang=0){const o=part(name);scene.add(o);o.position.set(x,y,z);o.rotation.y=ang;o.scale.setScalar(scale);return o}
 const dial=add('Scope',57,.36,-82,.81),hub=add('Harbor',4,0,-4),medal=add('Beacon',4,13.6,-4,.82),light=glow(V(4,13.6,-3),39,0xff9f11,.24)
 const flags=hub.children.filter(o=>o.name==='Harbor__Tianshu'||o.name==='Harbor__Standard')
 for(const flag of flags){
  const m=flag.material
  m.emissiveMap=m.map;m.emissive.setRGB(.51,.51,.51);m.envMapIntensity=.085
 }
 const lamps=[]
 for(let j=0;j<4;j++){
  let angle=j*PI/2,l=new T.Mesh(new T.OctahedronGeometry(1.09),new T.MeshBasicMaterial({color:0xffd452}))
  l.position.set(4+cos(angle)*8.55,13.6+sin(angle)*8.55,-3.78);scene.add(l);lamps.push(l)
 }
 const mats=[0,1,2,3].map(j=>silk(detail.material,j))
 for(const m of mats){m.envMap=env.texture;m.envMapIntensity=.17}
 const rider=bindRider(detail.geometry,mats[0])
 coverSkin(rider.mesh,rider.dynamics)
 // Do not bake the world translation into the GPU's 32-bit bone texture.
 // Joint transforms are local to the rider. Only the model-view matrix
 // places the finished skin on the sword, even far beyond the first sea.
 const pelvis=rider.mesh.skeleton.bones[0]
 pelvis.removeFromParent()
 rider.mesh.bindMode=T.DetachedBindMode
 let bank=0,climb=0,priorY=0,priorX=0,priorZ=0,stepY=0,wasOnFoot=false
 function character(j,main=false){
  const rig=main?rider:bindRider(far.geometry,j?mats[j]:silk(detail.material,0))
  if(!main&&!j){
   const coat=rig.mesh.material as T.MeshStandardMaterial
   coat.envMap=env.texture;coat.envMapIntensity=.17
   coverSkin(rig.mesh,rig.dynamics)
  }
  const root=new T.Group(),figure=new T.Group(),mesh=rig.mesh
  figure.add(mesh);root.add(figure);scene.add(root)
  if(!main){
   mesh.skeleton.bones[0].removeFromParent()
   mesh.bindMode=T.DetachedBindMode
   mesh.boundingSphere=new T.Sphere(V(0,1,0),1.61)
   mesh.frustumCulled=true
  }
  const keel=new T.Group();root.add(keel)
  if(j)figure.add(part(['','Compass','Ranger','Messenger'][j]))
  else {
   const sword=part('Keel');keel.add(sword)
   figure.rotation.y=PI;figure.position.y=.043
   glow(V(0,.217,.694),.626,0x87ffed,.38,keel)
   glow(V(0,-.04,-1.08),1.45,0x69fff0,.21,keel)
  }
  const portrait=j?bindRider(detail.geometry,silk(detail.material,j)):null
  if(portrait){
   const coat=portrait.mesh.material as T.MeshStandardMaterial
   coat.envMap=env.texture;coat.envMapIntensity=.17
   coat.userData.aged=mats[j].userData.aged
   coverSkin(portrait.mesh,portrait.dynamics)
   portrait.mesh.skeleton.bones[0].removeFromParent()
   portrait.mesh.bindMode=T.DetachedBindMode
   portrait.mesh.visible=false;figure.add(portrait.mesh)
  }
  return {root,mesh,figure,keel,rig,portrait,active:false}
 }
 const npcTick=retinue(scene,ensemble,part,glow)
 const skyCourt=palace(scene,ensemble,part,glow,stone,env.texture)
 const garden=await rockGarden()
 const transport=cargoScene(scene,ensemble,part,stone)
 const beyond=wilderness(scene,ensemble,stone,garden,env.texture,renderer)
 const skirmishTick=skirmish(scene,ensemble,map)
 const warLens=skirmishTick.lens,seat=V(),heading=new T.Quaternion()
 const gateTick=heaven(scene,ensemble,part,glow,stone,env.texture)
 const relicTick=relic(scene,ensemble,part,glow,stone,env.texture)
 const worlds=createPlanes(ensemble,stone,env.texture)
 const wonders=sanctums(scene,ensemble,stone,env.texture)
 const godTick=throne(scene,ensemble,part,glow,stone,env.texture)
 const bridgeTick=viaduct(scene,part,glow,stone)
 const sprayTick=spray(scene),expanse=reaches(scene,part,glow)
 const hero=character(0,true),pilot=hero.root,locals=[1,2,3].map((j,i)=>{
  let npc=character(j);npc.root.position.set(1.87+2.13*i,1.643,-.48);npc.root.rotation.y=.23*(1-i);return npc
 })
 const ribbons=streamers(hero.figure,rider.mesh.skeleton)
 const peers=new Map()
 const rings=course.map((st,i)=>{
  let g=part('Hoop');g.scale.setScalar(4.84);g.position.set(st.x,st.y,st.z)
  const prev=course[i-1]||sites[8]
  g.rotation.y=Math.atan2(prev.x-st.x,prev.z-st.z)
  let edge=new T.Mesh(new T.TorusGeometry(1,.028,7,80),new T.MeshBasicMaterial({color:0xffd53b}))
  g.add(edge)
  for(let j=0;j<8;j++){
   let a=j*.785398
   glow(V(Math.cos(a),Math.sin(a)),1.09,0xffb325,.81,g).scale.set(.69,.69,1)
  }
  scene.add(g);return g
 })
 const guard=new T.Group();pilot.add(guard)
 for(let i=0;i<4;i++){
  let b=new T.Group(),a=i*Math.PI*.5
  b.position.set(Math.cos(a)*.9,Math.sin(a)*.26,Math.sin(a)*.85)
  const shard=new T.Mesh(new T.OctahedronGeometry(.097),new T.MeshBasicMaterial({color:0xffde76}))
  shard.scale.z=5.5;b.add(shard);glow(V(0,0,.18),.68,0xffc73f,.78,b)
  guard.add(b)
 }
 const drops=hoops.map(([x,y,z],i)=>{
  let obj=new T.Group()
  const outer=i>=originalLights
  const core=new T.Mesh(new T.OctahedronGeometry(.33),new T.MeshBasicMaterial({color:outer?0xb9ffed:0xffebb1}))
  core.scale.y=1.75;obj.add(core);glow(V(),outer?5.8:3.4,outer?0x5ce9dc:0xffbd47,.88,obj)
  const ring=new T.Mesh(new T.TorusGeometry(.604,.021,5,32),new T.MeshBasicMaterial({color:0xffd368}))
  obj.add(ring);scene.add(obj);obj.position.set(x,y,z);return obj
 })
 const sprout=[]
 for(let i=0;i<12;i++){
  const stem=new T.Group(),a=i*2.4,r=2.61+.14*i
  for(let k=0;k<6;k++){
   const petal=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshLambertMaterial({color:k%2?0x2cd093:0x8beb8f}))
   petal.scale.set(.12,.56,.085);petal.rotation.set(0,k*PI/3,(k%2?.64:.91),'YXZ')
   petal.position.set(-cos(k*PI/3)*.36,.49,sin(k*PI/3)*.36)
   stem.add(petal)
  }
  glow(V(0,.86,0),2.62,0x99ffad,.95,stem);stem.position.set(-12+cos(a)*r,.19,6+sin(a)*r)
  scene.add(stem);sprout.push(stem)
 }
 const beast=new T.Group();scene.add(beast);beast.position.set(0,6,-140)
 const cores=[]
 const eye=glow(V(0,0,0),10,0xff471e,.89,beast)
 for(let i=0;i<27;i++){
  let m=new T.Mesh(new T.IcosahedronGeometry(i===0?1.26:.81-i*.026,1),new T.MeshStandardMaterial({color:0x281b25,emissive:i%3===0?0x541310:0x180918,flatShading:true}))
  if(!i)for(let j of [-1,1]){
   const horn=new T.Mesh(new T.ConeGeometry(.29,2,7),new T.MeshLambertMaterial({color:0xe9b366}));horn.position.set(j*.86,1.08,-.37);horn.rotation.z=-j*.48;m.add(horn)
   glow(V(j*.53,.13,1.19),1.66,0xff3907,1,m)
  }
  beast.add(m);cores.push(m)
 }
 for(let j=0;j<84;j++){
  let a=2.4*j,r=34+71*(.5+.5*sin(j*.17)),k=45+24*cos(j)
  let g=glow(V(cos(a)*r,1.7+2*sin(j*13),sin(a)*r),k,0xffedc7,.16)
  g.scale.y=k*.184;g.material.blending=T.NormalBlending
 }
 const motes=new T.BufferGeometry(),field=new Float32Array(1200)
 for(let i=0;i<field.length;i+=3){field[i]=Math.random()*42-21;field[i+1]=Math.random()*18-6;field[i+2]=Math.random()*38-26}
 motes.setAttribute('position',new T.BufferAttribute(field,3))
 const dust=new T.Points(motes,new T.PointsMaterial({color:0xffcf77,map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,size:.142}));scene.add(dust)
 const pulse=glow(V(),7,0xffd855,0)
 const flare=glow(V(),3,0x87fff0,0)
 let lastPulse=-40,lastShot=-40,time=0,frame=0
 const swirls=[]
 for(let j of [-1,1]){
  const geo=new T.PlaneGeometry(1,1,1,27)
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xb8fffc,side:T.DoubleSide,transparent:true,opacity:.53,depthWrite:false,blending:T.AdditiveBlending}))
  m.material.onBeforeCompile=s=>{
   s.vertexShader='varying vec2 lightUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlightUV=uv;')
   s.fragmentShader='varying vec2 lightUV;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=pow(lightUV.y,2.3)*(1.-smoothstep(.01,.5,abs(lightUV.x-.5)));')
  }
  m.frustumCulled=false;scene.add(m)
  const trail=Array.from({length:28},()=>V())
  swirls.push((speed,dt)=>{
   const pos=geo.attributes.position,q=pilot.localToWorld(V(j*.15,0,.66))
   if(trail[0].distanceTo(q)>Math.max(4,dt*138))for(let x of trail)x.copy(q)
   trail[0].copy(q);m.position.copy(q)
   for(let i=27;i>=0;i--){
    if(i)trail[i].lerp(trail[i-1],1-Math.exp(-dt*42))
    const w=(.063+.094*i/28),p=trail[i]
    pos.setXYZ(i*2,p.x-q.x-w,p.y-q.y-w,p.z-q.z);pos.setXYZ(i*2+1,p.x-q.x+w,p.y-q.y+w,p.z-q.z)
   }
   m.material.opacity=Math.min(.63,speed*.64)
   pos.needsUpdate=true
  })
 }

 const p0=V(),goal=V(),focus=V(),project=new T.Vector3()
 let ready=false,yaw=0,fov=44,atHarbor=false,watch=-1,focusCam=V(),focusPoint=V()
 const fog=[0xe0d8cb,0xbaa59e,0x385478].map(c=>new T.Color(c))
 const atmosphere=weather(scene),coat=weatherSurfaces(scene)
 const wingsTick=skyWards(scene,ensemble,env.texture,stone)
 const detailLight=finishSculptures(ensemble,env.texture)
 const hazeSky=new T.Color(),mistColor=new T.Color(0xa7c3dc)
 const cold=new T.Color(0x567497),snowTint=new T.Color(0xc3d2e1),red=new T.Color(0xeeb592)
 const footShade=new T.Mesh(new T.PlaneGeometry(3.72,2.53),new T.MeshBasicMaterial({map,color:0x190e0b,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 footShade.rotation.x=-Math.PI/2;footShade.position.y=.073;footShade.renderOrder=2;pilot.add(footShade)
 const solids=skySolids(scene)
 const present=contactPass(renderer)
 const hallsView=await sanctuaries(scene,renderer,camera,env.texture,stone,pilot,ensemble,garden,present)
 const base=V(),lastBase=V(),anchor=V(),offset=V(),left=V(),right=V()
 const bladeDir=V()
 let prevRoom=null,closeCam=false,lastMode='',exposed=1,lastWalk=false,landingOffset=0
 function shorten(eye,porch,atlas){
  if(outlying(anchor.x,anchor.z)>0){
   const steps=Math.ceil(eye.distanceTo(anchor)/.3)
   for(let k=1;k<=steps;k++){
    offset.lerpVectors(anchor,eye,k/steps)
    if(highBlock(offset.x,offset.y,offset.z,atlas,.33,.22)||offset.y<Math.max(coastHeight(offset.x,offset.z),roofAt(offset.x,offset.z,atlas))+.36){
     eye.lerp(anchor,1-(k-1)/steps);break
    }
   }
   return
  }
  let f=solids.fraction(anchor,eye)
  if(anchor.y>29&&anchor.y<700){
   // Include both shoulders of the near plane at grazing angles.
   offset.subVectors(eye,anchor)
   offset.set(offset.z,0,-offset.x).setLength(.205)
   for(const sign of [-1,1]){
    left.copy(anchor).addScaledVector(offset,sign)
    right.copy(eye).addScaledVector(offset,sign)
    f=Math.min(f,solids.fraction(left,right))
   }
  }
  if(porch){
   const {h,v}=porch
   const depth=(eye.x-anchor.x)*h.S+(eye.z-anchor.z)*h.C
   if(depth<0&&v+depth<.67)f=Math.min(f,Math.max(0,(v-.67)/-depth))
  }
  if(f<1)eye.lerp(anchor,1-f)
 }
 function draw(dt,p,st,mode,persons=[],me=null){
  time+=dt;frame++
  for(let m of shared)if(m.userData.wind)m.userData.wind.value=time
  const t=time,title=mode==='title',first=mode==='first',orbit=mode==='portrait',speed=title?.28:p.walk?0:clamp(Math.abs(p.v||0)/26,0,1)
  let a=title?1.893+.036*sin(t*.44):p.yaw
  const within=inside(p)&&!title
  const changed=(p.room??null)!==prevRoom
  if(changed){ready=false;prevRoom=p.room??null}
  // Floating render origin at high altitude keeps feet, ribbons and the
  // chase camera in the same precision range as the character.
  const altitude=p.y>8192?8192+128*Math.log(p.y/8192):p.y
  base.set(p.x,altitude,p.z)
  p0.copy(base)
  if(!p.walk)p0.y+=.065*sin(t*2.42)
  pilot.visible=!first&&mode!=='harbor'
  footShade.visible=!!p.walk
  const beforeYaw=yaw
  if(!ready||Math.hypot(p.x-priorX,p.z-priorZ)>18)yaw=a
  yaw+=delta(yaw,a)*(1-Math.exp(-dt*7))
  // Fast vertical flight is continuous. Reserve a simulation reset for
  // a cut, a zone change or displacement beyond attainable velocity.
  const jump=!ready||dt>.21||Math.hypot(p.x-priorX,p.z-priorZ)>12||
   Math.abs(priorY-p.y)>Math.max(4,dt*(73+Math.max(0,p.y-250)*.9))
  // Smooth only the visual impulse from mounting and dismounting. The
  // collision body and game state are at their true coordinates throughout.
  if(jump||within||title)stepY=0
  else if(!!p.walk!==wasOnFoot)stepY=clamp(stepY+priorY-p.y,-2.36,2.36)
  wasOnFoot=!!p.walk
  stepY*=Math.exp(-dt*13)
  if(p.walk)stepY=Math.max(0,stepY)
  pilot.position.copy(p0);pilot.position.y+=stepY
  const inertia=1-Math.exp(-dt*8.1)
  climb=jump||p.walk?0:lerp(climb,clamp((p.y-priorY)/Math.max(dt*14,.0001),-1,1),inertia)
  bank=jump||p.walk?0:lerp(bank,clamp(delta(yaw,a)*4.1,-1,1),inertia)
  const dx=(p.x-priorX)/Math.max(.001,dt),dz=(p.z-priorZ)/Math.max(.001,dt)
  let along=0,across=0
  if(!jump&&p.walk){
   along=clamp(-sin(yaw)*dx-cos(yaw)*dz,-6.45,6.45)
   across=clamp(cos(yaw)*dx-sin(yaw)*dz,-6.45,6.45)
  }
  priorY=p.y;priorX=p.x;priorZ=p.z
  if(title){bank=0;climb=0}
  // Match the simulation's floor query. Ignore drops at platform edges.
  function supportOffset(u:number,v:number){
   const x=p.x-u*cos(yaw)-v*sin(yaw),z=p.z+u*sin(yaw)-v*cos(yaw)
   const porch=approach({x,y:p.y,z})
   const h=porch?stairRamp(porch.h,porch.v):skyStep(x,p.y,z,st.frontier)||height(x,z,p.y+.2)
   return Math.abs(h-p.y)>.29?0:h-p.y
  }
  const pose=rider.update(t,dt,speed,bank,climb,title?'sword':p.walk?'walk':p.hidden?'hover':'sword',
   along,across,jump?0:delta(beforeYaw,yaw),p.walk&&!within&&p.zone==null?supportOffset:undefined,jump)
  pelvis.updateMatrixWorld(true)
  const w=1-pose.ground
  hero.figure.position.y=pose.lift
  hero.keel.visible=pose.blade>.015;hero.keel.scale.setScalar(Math.max(.001,pose.blade))
  pilot.rotation.set(w*(.17*climb-.027*speed),yaw,w*bank*(.119+.094*speed),'YXZ')
  if(!title&&hero.keel.visible&&!within&&p.zone==null){
   bladeDir.set(0,0,1).applyQuaternion(pilot.quaternion)
   let reach=solids.reach(p0.x,p0.y,p0.z,bladeDir.x,bladeDir.y,bladeDir.z)
   if(outlying(p0.x,p0.z)>0&&p0.y<380){
    for(let k=1;k<=9;k++)for(const end of [-1,1]){
     const offset=k*end*.26,x=p0.x+bladeDir.x*offset,z=p0.z+bladeDir.z*offset
     if(Math.max(roofAt(x,z,st.frontier),coastHeight(x,z))>p0.y+bladeDir.y*offset-.15)reach=Math.min(reach,(k-1)/9)
    }
   }
   exposed=Math.min(reach,jump?1:exposed+dt*3.6)
   hero.keel.scale.z*=Math.max(.001,exposed)
   hero.keel.visible=exposed>.01
  }else exposed=1
  rider.dynamics.sword.y=exposed
  const completed=st.seals===4
  guard.visible=completed&&pose.blade>.95&&!title&&speed>.2;guard.rotation.y=t*2;guard.position.y=.06
  guard.scale.setScalar(.77+speed*.36)
  mats[0].userData.aged.value=me?clamp((me.days/12-28)/36,0,1):0
  mats[1].userData.aged.value=.38
  rings.forEach((o,i)=>{o.visible=!!me?.race&&i>=me.race.leg&&i<=me.race.leg+1;o.rotation.z=t*(i%2?.48:-.48)})
  const wind=p.walk?Math.min(.52,Math.hypot(along,across)*.086):speed
  const drift=p.walk&&!jump?clamp(delta(beforeYaw,yaw)/Math.max(dt,.001)*.27+across*.064,-.7,.7):bank
  ribbons(t,dt,wind,drift,climb,pose.ground,jump)
  for(let [id,o] of peers)if(!persons.some(v=>v.uid===id)){o.root.removeFromParent();o.mesh.skeleton.dispose();o.mesh.material.dispose();o.mesh.customDepthMaterial?.dispose();peers.delete(id)}
  for(let v of persons){
   const pos=V(v.x,(v.y>8192?8192+128*Math.log(v.y/8192):v.y)+(v.walk?0:.07*sin(t*2)),v.z)
   if(!peers.has(v.uid)){const c=character(0);peers.set(v.uid,c);c.root.position.copy(pos)}
   const o=peers.get(v.uid)
   o.root.visible=mode!=='harbor'&&pos.distanceTo(p0)>.84
   const r=o.root.position,prev=o.root.rotation.y,gap=pos.distanceTo(r)
   const cut=!o.active||jump||gap>14
   const k=cut?1:1-Math.exp(-dt*9),rate=cut?0:k/Math.max(dt,.001)
   const vx=(pos.x-r.x)*rate,vz=(pos.z-r.z)*rate,vy=(pos.y-r.y)*rate
   r.lerp(pos,k)
   const bearing=prev+delta(prev,v.yaw)*k
   const lead=clamp(delta(bearing,v.yaw)*4,-1,1),rise=clamp(vy/14,-1,1)
   const pace=v.walk?0:Math.min(1,Math.hypot(vx,vz)/26)
   const state=o.rig.update(t,dt,pace,v.walk?0:lead,v.walk?0:rise,v.walk?'walk':v.hidden?'hover':'sword',
    clamp(-sin(bearing)*vx-cos(bearing)*vz,-6.45,6.45),clamp(cos(bearing)*vx-sin(bearing)*vz,-6.45,6.45),cut?0:bearing-prev,undefined,cut)
   o.mesh.skeleton.bones[0].updateMatrixWorld(true)
   o.active=true
   o.keel.visible=state.blade>.015;o.keel.scale.setScalar(Math.max(.001,state.blade))
   o.figure.position.y=state.lift
   o.root.rotation.set((1-state.ground)*(.17*rise-.027*pace),bearing,(1-state.ground)*lead*(.119+.094*pace),'YXZ')
  }
  if(p.zone!=null&&!title){
   const i=p.zone,d=first?0:p.walk?4.7:p.zoom||7,spin=yaw+(orbit?p.orbit:0)
   const tilt=p.pitch||0,r=d*Math.cos(tilt),c=Math.cos(spin),sn=Math.sin(spin)
   worlds.update(i,t,p,camera,low)
   if(pilot.parent!==worlds.scene)worlds.scene.add(pilot)
   for(const o of peers.values())if(o.root.parent!==worlds.scene)worlds.scene.add(o.root)
   camera.far=3000;camera.near=.1;camera.fov=first?70:53;camera.updateProjectionMatrix()
   anchor.copy(base);anchor.y+=1.57
   goal.copy(base).add(V(sn*r,first?1.64:2.51-d*sin(tilt),c*r))
   for(let j=1;j<=32;j++){
    offset.lerpVectors(anchor,goal,j/32)
    if(planeHit(i,offset.x,offset.y,offset.z)){goal.lerp(anchor,1-(j-1)/32);break}
   }
   if(goal.distanceTo(anchor)<1.38)pilot.visible=false
   camera.position.copy(goal)
   focus.copy(base).add(V(-sn*4*cos(tilt),1.39+4*sin(tilt),-c*4*cos(tilt)))
   camera.lookAt(focus);camera.updateMatrixWorld()
   present(worlds.scene,camera,low);ready=false;return
  }
  if(pilot.parent===worlds.scene)scene.add(pilot)
  if(hallsView.draw(dt,t,p,st,mode,persons,me,peers,low)){ready=true;return}
  for(let o of peers.values())if(o.root.parent!==scene)scene.add(o.root)
  npcTick(t,st,base,low)
  const cyc=title?0:1-cos((st.time||0)/69)
  const front=atmosphere(dt,t,title?0:st.time,title?0:(st.weather??-1),camera,low)
  const wx={...front,flash:front.exposure}
  coat(wx)
  const coast=smooth(0,140,outlying(base.x,base.z))
  beyond(t,base,st.frontier,low,wx,cyc)
  transport(t,base,title?null:st.frontier,low)
  wonders(t,base,low)
  skyCourt(t,st,base,low)
  gateTick(t,st,base,low,wx)
  relicTick(t,st,base,low,wx)
  godTick(t,st,base,low,wx)
  wingsTick(t,base,low,wx)
  bridgeTick(t,st,base)
  expanse(t,st,base)
  sprayTick(p0,t,title?0:speed*pose.blade,yaw)
  pilot.updateMatrixWorld();for(let sw of swirls)sw(pilot.visible&&!title?speed*pose.blade:0,dt)
  for(let i=0;i<locals.length;i++){
   const o=locals[i],d=o.root.position.distanceTo(p0),near=mode==='harbor'||d<8
   o.mesh.visible=!near;o.portrait.mesh.visible=near
   const pose=near?o.portrait:o.rig
   pose.update(t+2.21*i,dt,0,0,0,'walk',0,0,0,undefined,near!==o.active,near)
   o.active=near
   pose.mesh.skeleton.bones[0].updateMatrixWorld(true)
  }
  
  scene.fog.color.copy(fog[0]).lerp(fog[1],Math.min(cyc,1)).lerp(fog[2],Math.max(0,cyc-1))
  scene.fog.density= .0066+st.sha*.000036
  const skyAmount=clamp((p.y-54)*.0143,0,1)
  scene.fog.density*=(1-.761*skyAmount)*(1-.345*clamp((p.y-155)/134,0,1))*wx.haze
  scene.fog.density=lerp(scene.fog.density,.00137*(1+.32*wx.rain+.21*wx.storm+.41*wx.snow+1.35*wx.fog),coast)
  const q=nearby(base.x,base.z,1250)
  if(q)scene.fog.density*=.49+.51*smooth(740,1250,Math.hypot(q.x-base.x,q.z-base.z))
  scene.fog.density*=1.+wx.fog*.84+wx.storm*.13+wx.snow*.18
  scene.fog.color.lerp(mistColor,.64*skyAmount*(1-cyc*.47))
  scene.fog.color.lerp(cold,.61*wx.rain).lerp(red,.81*wx.dusk).lerp(snowTint,.72*wx.snow)
  if(wx.horizon){
   hazeSky.setRGB(...wx.horizon,T.SRGBColorSpace)
   scene.fog.color.lerp(hazeSky,Math.min(.85,.19*skyAmount+.26*wx.rain+.25*wx.storm+.7*wx.fog+.34*wx.snow))
   scene.fog.color.lerp(hazeSky,coast*.82)
  }
  detailLight(wx,cyc)
  // On exiting a hall keep the forced update for the actual player camera.
  const refreshShadow=rig.light(p,wx,cyc,low,dt)||renderer.shadowMap.needsUpdate
  renderer.shadowMap.needsUpdate=false
  land(t,st);effect.tick(dt,t,p0,speed);dial.rotation.y=t*.38;dial.visible=!!st.gate
  medal.position.y=lerp(medal.position.y,(me?.race?19.68:12.98)+.47*sin(t*.61),1-Math.exp(-dt*4.8));medal.rotation.y=.17*sin(t*.52)
  light.material.opacity=.27+.13*sin(t*1.1)+.076*st.seals
  lamps.forEach((m,i)=>{m.visible=i<st.seals;m.position.y=medal.position.y+sin(i*PI/2)*8.55;m.rotation.y=t*1.8})
  for(let f of flags){
   let pos=f.geometry.attributes.position
   for(let i=0;i<pos.count;i++)pos.setZ(i,2.443+.166*sin(t*2.73+pos.getY(i)*.93+.54*pos.getX(i)))
   pos.needsUpdate=true
  }
  sprout.forEach((o,i)=>o.visible=st.grass>i)
  drops.forEach((o,i)=>{o.position.y=hoops[i][1]+.34*sin(2.4*t+i);o.rotation.y=t*1.36+i;o.rotation.z=sin(t+i)*.4;o.visible=mode!=='harbor'&&!title&&st.orbs[i]<=st.time&&(hoops[i][0]-p0.x)**2+(hoops[i][2]-p0.z)**2<27300})
  beast.visible=st.hp>0
  for(let i=0;i<cores.length;i++){
   let m=cores[i],l=i/26
   m.position.set(4.1*sin(t*1.2-l*5.2),1.41*cos(2*t-l*7)+5*l,1-11*l)
   m.rotation.y=.39*cos(1.2*t-l*4.3)
  }
  eye.position.copy(cores[0].position)
  pulse.position.copy(p0);pulse.position.y+=.95;pulse.material.opacity=clamp(1-(t-lastPulse)*1.65,0,1)
  flare.position.copy(pulse.position).lerp(eye.getWorldPosition(goal),clamp((t-lastShot)*4,0,1));flare.material.opacity=clamp(2-(t-lastShot)*5,0,1)
  dust.position.copy(p0);dust.position.y+=sin(t*.6);dust.rotation.y=.08*t
  const s=sin(p.yaw),c=cos(p.yaw),pitch=p.pitch||0,dist=(p.zoom||5.95)+speed*.22
  const porch=title||first||mode==='harbor'?null:approach(p,2.2)
  if(mode==='harbor'){
   const sel=watch,dist=sel===-1?7.65:3.02
   const off=dist*.49*(Math.min(454,innerWidth*.84)+.04*innerWidth)/innerHeight
   const x=sel===-1?4:1.87+sel*2.13
   goal.set(x+off+.35,sel<0?3.47:3.01,dist-.48)
   focus.set(x+off,sel<0?2.76:2.74,-.48)
   if(!atHarbor){focusCam.copy(goal);focusPoint.copy(focus)}
   focusCam.lerp(goal,1-Math.exp(-dt*6.4));focusPoint.lerp(focus,1-Math.exp(-dt*6.4))
   goal.copy(focusCam);focus.copy(focusPoint)
  }else if(title){
   goal.set(-9.52+.084*sin(.188*t),2.36+.05*cos(.25*t),183.8)
   focus.copy(goal).add(V(.121,-.061,-1))
  }else if(orbit){
   let spin=(p.orbit||0)+p.yaw
   goal.copy(base).add(V(3.27*sin(spin),1.41,3.27*cos(spin)));focus.copy(base).add(V(0,1.25,0))
  }else if(first){
   goal.copy(base).add(V(-.15*s,1.67,-.15*c));focus.copy(goal).add(V(-s,pitch-.083,-c))
  }else if(p.walk){
   const r=clamp(dist*.709,3.76,7.38)
   goal.copy(base).add(V(r*s*cos(pitch)+.65*c,2.14-r*sin(pitch),r*c*cos(pitch)-.65*s))
   const at=approach(goal,1.54)
   if(at||p.y<48){
    const deck=at?stairRamp(at.h,at.v):height(goal.x,goal.z,goal.y)
    goal.y=Math.max(goal.y,Math.min(deck+1.16,p.y+2.1))
   }
   focus.copy(base).add(V(-3.45*s+.41*c,1.4+pitch*3.45,-3.45*c-.41*s))
  }else{
   // When looking up beside a platform, rotate the boom along the
   // top of the landing, instead of dropping below its outer edge.
   const lift=2.43+speed*.32
   const top=porch?stairRamp(porch.h,porch.v)+1.47:0
   const tilt=porch?Math.min(pitch,Math.asin(clamp((altitude+lift-top)/dist,.1,1))):pitch
   goal.copy(base).add(V(dist*s*cos(tilt),lift-dist*sin(tilt),dist*c*cos(tilt)))
   if(p.y<48){
    let ground=height(goal.x,goal.z,goal.y)
    if(ground>p.y+4){
     for(let f=.85;f>.2;f-=.12){goal.x=p.x+dist*s*f;goal.z=p.z+dist*c*f;ground=height(goal.x,goal.z,goal.y);if(ground<=p.y+4)break}
    }
    goal.y=Math.max(goal.y,Math.min(ground+1.37,p.y+5.6))
   }
   focus.copy(base).add(V(-4.28*s,1.28+tilt*4.28+.2*speed,-4.28*c))
  }
  atHarbor=mode==='harbor';if(!atHarbor)watch=-1
  const chase=!atHarbor&&!first&&!title
  if(porch&&chase){
   // The first few degrees of a turn near a gate can otherwise remove
   // most of the boom at once. Start drawing it in before the tangent.
   const {h,v}=porch
   anchor.copy(base);anchor.y+=1.59
   const dx=goal.x-base.x,dz=goal.z-base.z
   const length=Math.hypot(dx,dz)
   const normal=-(dx*h.S+dz*h.C)/Math.max(.001,length)
   const gap=Math.max(0,v-.71)
   if(gap<length){
    const angle=Math.asin(clamp(normal,-1,1))
    const tangent=Math.asin(Math.min(1,Math.sqrt(gap/8)))
    const free=angle<tangent?Math.sqrt(gap*8)+8*(tangent-angle):gap/Math.max(.001,normal)
    if(free<length)goal.lerp(anchor,1-free/length)
   }
  }
  // Dampen changes of framing in rider space. A fast ascent must never
  // accumulate a lag that snaps the camera back every few frames.
  const reset=!ready||!chase||orbit||mode!==lastMode||dt>.24||
   Math.hypot(base.x-lastBase.x,base.z-lastBase.z)>14||altitude<700&&Math.abs(base.y-lastBase.y)>12
  const next=title?42:orbit?46:first?70:50+speed*6
  fov=reset?next:lerp(fov,next,1-Math.exp(-8*dt))
  camera.near=chase?.118+.21*clamp((altitude-38)/39,0,1):.118
  camera.fov=fov;camera.updateProjectionMatrix()
  if(reset){camera.position.copy(goal);closeCam=false}
  else {
   // Keep a landing or take-off impulse out of the eye path.
   const previousOffset=landingOffset
   if(p.walk!==lastWalk)landingOffset+=lastBase.y-base.y
   landingOffset*=Math.exp(-dt*10)
   camera.position.add(base).sub(lastBase)
   camera.position.y+=landingOffset-previousOffset
   goal.y+=landingOffset;focus.y+=landingOffset
   camera.position.lerp(goal,1-Math.exp(-dt*15))
  }
  lastMode=mode;lastBase.copy(base);lastWalk=p.walk
  if(reset)landingOffset=0
  if(chase){
   anchor.copy(base);anchor.y+=1.59
   // Clip the final, smoothed eye. Release the arm gradually after clearing a wall.
   shorten(camera.position,porch,st.frontier)
   // Leave enough room for the walking character's shoulders and sleeves.
   const clearance=p.walk?1.92:1.29
   closeCam=camera.position.distanceTo(anchor)<clearance+(closeCam?.45:0)
   if(closeCam)pilot.visible=false
  }
  ready=true;camera.lookAt(focus);camera.updateMatrixWorld()
  if(warLens.active){seat.copy(camera.position);heading.copy(camera.quaternion)}
  skirmishTick(title?null:st.frontier?.battle,st.frontier?.time,dt,camera,low,!title&&p.room==null?st.frontier:null,p)
  if(warLens.active)pilot.visible=false
  cloudLayer.composite.visible=false
  sky.sea.visible=camera.position.y<107||coast>0&&camera.position.y<1050
  sky.update(renderer,camera,t,p0,yaw,speed*26,st.sha/100,cyc,low,camera.position.y>72||low&&frame%2===0,wx,coast)
  billows(camera,t,cyc,low,wx,st.frontier)
  cloudLayer.update(renderer,camera,t,cyc,low,wx)
  hallsView.street(dt,t,p,wx,low)
  hallsView.sky(camera,p,t)
  renderer.shadowMap.needsUpdate=refreshShadow
  present(scene,camera,low)
  // Preserve the listener's rendered world axes through sound.frame.
  if(warLens.active){camera.position.copy(seat);camera.quaternion.copy(heading)}
 }
 function projectAt(p,dy=0){
  project.set(p.x,p.y+dy,p.z).project(camera)
  if(project.z>1||project.z<0)return null
  return {x:(project.x+1)*.5*innerWidth,y:(1-project.y)*.5*innerHeight}
 }
 return {draw,projectAt,solids,warLens,get listenerAxes(){return camera.matrixWorld.elements},get seconds(){return time},cast:effect.cast,observe:i=>{watch=i},flash:(shot=false)=>{if(shot)lastShot=time;else lastPulse=time},quality:v=>{low=v;size()}}
}
