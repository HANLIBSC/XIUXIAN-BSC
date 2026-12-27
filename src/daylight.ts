import * as T from 'three'
import { SunLight } from 'three/addons/lights/SunLight.js'
import { sunAxis } from './solar'

const {min,max,abs}=Math
const sat=(t:number)=>max(0,min(t,1))
const C=(hex:number)=>new T.Color(hex)

// A single source lights the world, sky and its reflection. Static geometry
// bakes only diffuse accessibility. Direct shadows must follow the camera.
export function sunRig(renderer,scene){
 const sun=new SunLight(0xffe2b9,3.8),sky=new T.HemisphereLight(0xd2e4ff,0xb49882,1)
 const bounce=new T.DirectionalLight(0xabcfff,.54)
 sun.name='西照';sun.castShadow=true
 bounce.position.set(5,2,-7)
 scene.add(sun,sky,bounce)
 const shadow=sun.shadow
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 // Reflections and portals use the last complete atlas. Only the player's
 // camera is allowed to re-fit the two cascades.
 renderer.shadowMap.autoUpdate=false
 shadow.camera.layers.enable(7)
 shadow.camera.far=464
 shadow.mapSize.set(2048,2048)
 const prepared=new WeakSet(), groves=new WeakMap()
 function configure(o){
  if(!o.isMesh||prepared.has(o))return
  prepared.add(o)
  const m=o.material
  if(!m||m.transparent||!m.depthWrite)return
  const leaves=m.alphaTest>.08&&m.map&&o.isInstancedMesh
  if(leaves&&o.geometry.getAttribute('slot')){
   if(!groves.has(m)){
    const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:.39,side:T.DoubleSide})
    d.onBeforeCompile=s=>{
     s.vertexShader='attribute vec2 slot;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vMapUv=(vMapUv+slot)*.5;')
    }
    groves.set(m,d)
   }
   o.customDepthMaterial=groves.get(m)
  }
  if(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial||leaves){
   if(!o.userData.managedShadow)o.castShadow=!m.userData.noShadow
   o.receiveShadow=true
   if(m.side===T.DoubleSide&&!leaves&&!o.isSkinnedMesh&&m.map&&m.metalnessMap)m.shadowSide=T.BackSide
  }
 }
 const clear=C(0xffedcf),ember=C(0xffaa5c),cloud=C(0xd4e3ff),lunar=C(0x91bfff)
 const upper=C(0xc6e1ff),base=C(0xe0be9b),even=C(0xe6d3eb),night=C(0x92b0ef),deep=C(0x617597)
 const rim=C(0xc0dcff),blush=C(0xffc590)
 let frame=0,oldY=NaN,prevLow=false
 function light(p,wx,cycle,low,dt){
  const y=p.y,air=sat((y-42)/98)
  const dark=sat((cycle-.62)*.73)*(1-.78*wx.dusk)
  const cover=sat(.84*wx.rain+.16*wx.storm+.62*wx.snow+.69*wx.fog)
  sunAxis(sun.position,wx.dusk)
  sun.color.copy(clear).lerp(ember,wx.dusk).lerp(cloud,cover).lerp(lunar,dark)
  sun.intensity=(3.77+.46*air)*(1-.732*dark)*(.98-.77*cover+.16*wx.dusk)+wx.flash*1.45
  sky.color.copy(upper).lerp(even,wx.dusk).lerp(night,dark)
  sky.groundColor.copy(base).lerp(deep,.25*air+.66*dark)
  sky.intensity=(1.015-.09*air)*(1+.33*cover-.46*dark-.07*wx.dusk)+wx.flash*.29
  bounce.color.copy(rim).lerp(blush,.54*wx.dusk).lerp(lunar,dark)
  bounce.intensity=.57-.097*air-.14*dark+.24*cover+.41*wx.flash
  shadow.intensity=.92-.37*cover
  // Stay tight in the valleys and around the old capital. The imperial
  // precinct above the cloud deck needs coverage beyond 400 world units.
  const rise=sat((y-92)/176)
  const span=129+361*rise*rise*(3.-2.*rise)
  shadow.camera.far=span
  const resolution=low?1024:2048
  if(shadow.mapSize.x!==resolution)shadow.mapSize.set(resolution,resolution)
  // Keep the bias proportional to the footprint of a cascade texel.
  shadow.normalBias=span/resolution*.52
  shadow.bias=low?-.00027:-.000136
  shadow.radius=low?1.05:1.41
  scene.traverseVisible(configure)
  frame++
  const update=!low||frame%2===1||!shadow.map||prevLow!==low||abs(oldY-y)>1.3||dt>.16
  prevLow=low;oldY=y
  return update
 }
 return {sun,light}
}

// Painted and physical materials share exposure. Compress only the bright
// shoulder to retain detail on white silk, snow and hot metal speculars.
export function exposure(renderer){
 T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`
 vec3 CustomToneMapping(vec3 c){
  c=max(c,vec3(0.));
  float y=dot(c,vec3(.2126,.7152,.0722));
  c*=.855+.196*smoothstep(.009,.172,y);
  vec3 v=max(c-.475,vec3(0.));
  return min(c,vec3(.475))+.525*v/(v+.525);
 }`)
 renderer.toneMapping=T.CustomToneMapping
}

export function finishSculptures(ensemble,env){
 const ready=new Set()
 const fresh={value:0},snow={value:0},lantern={value:0}
 for(const [id,o] of ensemble){
  const m=o?.material
  if(!m||ready.has(m)||!m.metalnessMap)continue
  ready.add(m)
  const key=id.replace(/Low$/,'')
  const gold=/TitanArch|Atlas|Pillar|Bell|Lion/.test(key)
  const wettable=/Hall|Gate|Tower|Vault|Monastery|Belfry|TitanArch|Spire|Pillar|Sovereign|Atlas|Cloud_(?:hall|chime|astrolabe|guardian)/.test(key)
  m.envMap=env
  m.envMapIntensity=gold?.81:.29
  m.normalScale?.setScalar(gold?1.13:1.28)
  m.metalness=gold?.91:.87
  m.roughness=key==='Atlas'?1.41:key==='TitanArch'?1.18:1.06
  for(const tex of [m.map,m.normalMap,m.metalnessMap]){
   if(!tex)continue
   tex.anisotropy=tex===m.map?8:4
   tex.needsUpdate=true
  }
  const compile=m.onBeforeCompile,variant=m.customProgramCacheKey()
  // Courtyard pieces do not pass through the old capital's weather hook.
  const weather=wettable&&!variant.includes('patina')
  m.customProgramCacheKey=()=>variant+'-relief-'+Number(weather)
  m.onBeforeCompile=function(sh,r){
   compile.call(this,sh,r)
   Object.assign(sh.uniforms,{wetStone:fresh,snowCaps:snow,duskGold:lantern})
   sh.fragmentShader='uniform float wetStone,snowCaps,duskGold;\n'+sh.fragmentShader.replace('#include <lights_physical_fragment>',`
    float leafGold=smoothstep(.06,.26,diffuseColor.r-diffuseColor.b)*smoothstep(.028,.22,diffuseColor.g);
    metalnessFactor=clamp(max(metalnessFactor,.54*leafGold),.0,.93);
    roughnessFactor=clamp(roughnessFactor-.07*leafGold,.231,.87);
    ${weather?`
     vec3 wn=normal*mat3(viewMatrix);
     float wet=smoothstep(-.32,.84,wn.y)*wetStone;
     float cap=smoothstep(.54,.96,wn.y)*snowCaps;
     roughnessFactor=mix(max(.186,roughnessFactor-.237*wet),.93,cap);
     diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.31*wet),vec3(.76,.87,1.),.85*cap);
     metalnessFactor*=1.-cap;`:''}
    #include <lights_physical_fragment>`)
    sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
     // A cool sky edge on gilded relief, modulated by the real surface normal.
     float horizonEdge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     outgoingLight+=vec3(.11,.16,.21)*horizonEdge*(.37+.53*metalnessFactor)*duskGold;
     #include <opaque_fragment>`)
  }
 }
 return (wx,cycle)=>{
  fresh.value=wx.rain;snow.value=wx.snow;lantern.value=1-.31*cycle
 }
}
