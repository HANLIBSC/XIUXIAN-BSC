import {cloudAxis,skyState,skyUniforms,atmosphereGLSL} from './weather'
import * as T from 'three'
const skies=[['1A405A','638EA3','F4E5CC','FFCB84','D69663','28485B'],['101E39','38547A','E59775','F6DB9B','9494A1','21475A'],['061229','20426B','789DAC','FFAC5F','544584','193850']]
// Each octave samples a 256-period texture after a rotation and dilation.
// Reduce each octave independently, so crossing a render origin does not
// move the waves. Split the origin before multiplication at huge distances.
function phase(x,k){
 const lo=x%65536
 return (lo*k+((x-lo)/65536)*(k*65536%256))%256
}
function seaPhases(offsets,x,z){
 let i=0
 for(const [sx,sz] of [[.55,4.2],[.55*2.8,4.2*2.8],[.036,.22]]){
  let a=sx,b=0,c=0,d=sz
  for(let j=0;j<5;j++){
   offsets[i++].set((phase(x,a)+phase(z,b))%256,(phase(x,c)+phase(z,d))%256)
   ;[a,b,c,d]=[1.76*a-1.03*c,1.76*b-1.03*d,1.03*a+1.76*c,1.03*b+1.76*d]
  }
 }
 for(const f of [2.51,3.411])offsets[i++].set(phase(x,f),phase(z,f))
}
export function makeSky(scene){
 const a=new Uint8Array(256*256)
 let seed=56
 for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed>>>24}
 const map=new T.DataTexture(a,256,256,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
 const u:any={...skyUniforms(),cloudPos:{value:new T.Vector2()},uMap:{value:map},clock:{value:0},skySeed:{value:0},starCount:{value:1}}
 const raw=(s)=>new T.Color('#'+s).convertLinearToSRGB()
 let target=skies[0].map(raw)
 target.forEach((v,i)=>u['c'+i]={value:v.clone()})
 const vertexShader=`varying vec3 wp;
 void main(){wp=mat3(modelMatrix)*position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
 const lib=atmosphereGLSL+`
 varying vec3 wp;
 uniform sampler2D uMap;
 uniform float clock,skySeed,starCount;
 uniform vec3 c0,c1,c2,c3,c4,c5;
 float noise(vec2 p){return texture2D(uMap,(p+.5)/256.).r;}
 float fb(vec2 p){float s=.0;float a=.52;for(int j=0;j<5;j++){s+=noise(p)*a;p=mat2(1.76,1.03,-1.03,1.76)*p+1.331;a*=.49;}return s;}
 float field(vec2 p){vec2 f=fract(p)-.5;vec2 i=floor(p);float s=noise(i);return (1.-smoothstep(.0,.035+.055*s,length(f)))*smoothstep(.957-.032*starCount,1.,s);}
 `

 const sky=new T.Mesh(new T.SphereGeometry(1,56,32),new T.ShaderMaterial({side:T.BackSide,uniforms:u,depthWrite:false,vertexShader,fragmentShader:lib+`
 uniform vec2 cloudPos;uniform float phase;
 void main(){
  vec3 d=normalize(wp);
  float y=max(0.,d.y),high=smoothstep(59.,399.,cameraPosition.y);
  float night=smoothstep(.74,1.84,phase)*(1.-.8*front.y);
  float dusk=front.y,rain=front.z,storm=front.w,ice=airMass.x,fog=airMass.y;
  float beam=max(0.,dot(d,sunAxis)),g=length(d-sunAxis);
  float bolts=pow(max(0.,dot(d,boltAxis)),19.);
  float clear=(1.-.88*rain)*(1.-.64*ice)*(1.-.87*fog);
  float back=pow(beam,8.)*clear;
  vec3 zen=mix(vec3(.117,.358,.608),vec3(.046,.189,.389),high);
  zen=mix(zen,vec3(.179,.154,.347),dusk);
  zen=mix(zen,vec3(.098,.172,.277),rain);
  zen=mix(zen,vec3(.028,.043,.119),storm);
  zen=mix(zen,vec3(.352,.489,.631),ice);
  zen=mix(zen,vec3(.348,.492,.593),fog);
  zen*=mix(vec3(1.),vec3(.241,.326,.54),night);
  vec3 air=mix(horizon,zen,1.-exp(-pow(y*(3.41+high),1.27)));
  vec2 uv=vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
  vec3 glow=mix(vec3(1.,.827,.611),vec3(1.,.51,.219),dusk);
  air+=glow*(.131+.2*dusk)*back*(1.-night);
  if(d.y<.003){
   // Grazing rays meet a distant, textured extension of the lower cloud sea.
   vec2 shelf=d.xz/(.118+abs(d.y))+.00019*cloudPos;
   float folds=fb(shelf*vec2(9.16,6.57)-windage*.024+1.18*fb(shelf*2.4));
   float shade=smoothstep(.211,.792,folds);
   vec3 floorCloud=cloudLight(vec3(.397,.531,.733)+vec3(.604,.48,.264)*shade,shade,.31*shade,phase,0.);
   air=mix(air,floorCloud,smoothstep(.002,.221,-d.y)*(.81-.28*rain));
  }
  if(d.y>-.083){
   vec2 s=uv+skySeed;
   float a=field(s*84.)+.35*field(s*148.);
   air+=vec3(.97,1.,.94)*a*smoothstep(.05,.25,y)*night*clear;
   float moon=length(uv-vec2(.361,.339));
   air=mix(air,vec3(.931,.966,1.),(.84*night)*(1.-smoothstep(.032,.034,moon)));
   air+=vec3(.239,.392,.647)*.57*exp(-moon*8.)*night;
   // Project a deforming ceiling above the entire playable altitude range.
   vec2 p=(cloudPos*.00077+d.xz*(.943-.000417*max(cameraPosition.y,0.))/(y+.143));
   vec2 flow=vec2(-windage*.021,-windage*.0043);
   vec2 q=p*vec2(1.57,2.36)+flow+vec2(-3.11,7.73);
   float curl=fb(q*.75+vec2(.51,.3)+flow*.16);
   float streak=fb(p*vec2(2.6,8.7)+curl*1.81+flow*1.58);
   float top=fb(q+.77*curl+.15*streak);
   float lip=fb(q+.77*curl+.15*streak+vec2(.04,.081));
   float alt=fb(q*2.8+vec2(1.,-.34*windage*.026)+streak*1.64);
   float film=smoothstep(.5,.78,streak)*smoothstep(.04,.3,y);
   float density=top*.692+alt*.184+curl*.124+(.073*rain)*streak;
   float coverage=smoothstep(.552-.319*front.x,.746-.213*front.x,density);
   float veil=smoothstep(.0,.107,y);
   float diffuse=clamp(.321+.711*curl+2.62*(lip-top)+.274*alt-.814*(density-.389),0.,1.);
   float rim=clamp(.47*beam*beam+3.14*(lip-top),0.,1.)*(1.-.624*coverage);
   vec3 vapour=cloudLight(vec3(.346,.456,.634)+vec3(.554,.511,.399)*diffuse+.142*rim,diffuse,rim,phase,bolts);
   vec3 cirrus=cloudLight(vec3(.961,.963,.956),.863,.68,phase,bolts);
   air=mix(air,cirrus,film*.374);
   air=mix(air,vapour,coverage*veil);
   float lit=(1.-.923*coverage)*clear*(1.-night)*smoothstep(-.083,.082,d.y);
   float corona=exp(-g*4.71)*.431+exp(-g*13.24)*.398;
   air+=glow*corona*lit;
   air=mix(air,vec3(1.154,1.065,.912),lit*(1.-smoothstep(.024,.026,g)));
   // Narrow moving shafts pass through gaps in the high cloud.
   float fan=(d.x-sunAxis.x)/max(.046,.38-d.y);
   float crepuscular=fb(vec2(fan*7.3+flow.x,2.71+flow.y));
   air+=glow*smoothstep(.53,.79,crepuscular)*(.084+.116*dusk)*lit*back*(1.-smoothstep(.0,.26,y));
  }
  air+=vec3(.326,.428,.667)*airMass.w*bolts*(.83+.713*exp(-9.*abs(y-.17)));
  gl_FragColor=vec4(air,1.);
 }`}))
 u.phase={value:0}
 sky.renderOrder=10;scene.add(sky)
 const mirror=new T.WebGLRenderTarget(860,528,{depthBuffer:true,minFilter:T.LinearFilter})
 const reflect=new T.PerspectiveCamera()
 const mirrorView=new T.Matrix4()
 let baseX=0,baseZ=0
 const wet={...u,localEye:{value:new T.Vector2()},phases:{value:Array.from({length:17},()=>new T.Vector2())},horizonMix:{value:0},reflection:{value:mirror.texture},mat:{value:new T.Matrix4()},turbid:{value:0},rider:{value:new T.Vector3()},wake:{value:new T.Vector3()}}
 const sea=new T.Mesh(new T.PlaneGeometry(5800,5800),new T.ShaderMaterial({uniforms:wet,vertexShader,transparent:true,depthWrite:true,side:T.FrontSide,fragmentShader:lib+`
 uniform vec2 localEye,phases[17];
 float waves(vec2 p,int layer){
  float s=.0,a=.52;
  for(int j=0;j<5;j++){s+=noise(p+phases[layer+j])*a;p=mat2(1.76,1.03,-1.03,1.76)*p+1.331;a*=.49;}
  return s;
 }
 uniform sampler2D reflection;
 uniform mat4 mat;
 uniform vec3 rider,wake;
 uniform float turbid,horizonMix,phase;
 // Two staggered rain fields swell and vanish independently. The resulting
 // normal displaces the planar reflection and catches storm illumination.
 vec3 drops(vec2 p,float phase){
  vec2 tile=floor(p);
  float id=noise(tile+phase);
  vec2 q=fract(p)-.5+.28*(vec2(noise(tile+31.35),noise(tile+62.4))-.5);
  float life=fract(clock*1.73+id*14.531+phase);
  float r=length(q),gap=r-.342*life;
  float pulse=exp(-abs(gap)*39.)*cos(122.*gap)*(1.-life);
  pulse+=.349*exp(-abs(gap+.086)*42.)*smoothstep(.19,.49,life)*(1.-life);
  return vec3(q/max(.02,r)*pulse,abs(pulse))*smoothstep(.131,.34,id);
 }

 void main(){
  vec3 delta=wp-vec3(0.,cameraPosition.y,0.);
  vec3 d=normalize(delta);
  vec4 clip=mat*vec4(wp,1.);
  vec2 p=wp.xz+localEye,uv=clip.xy/clip.w*.5+.5;
  vec2 q=p*vec2(.55,4.2);
  vec2 f=vec2(waves(q+vec2(clock*.81,clock*1.44),0),waves(q*2.8+vec2(-clock*.78,clock*1.82),5))-.48;
  vec2 rel=wp.xz-rider.xz;
  float ring=length(rel);
  float t=dot(rel,wake.xy);
  float across=abs(dot(rel,vec2(wake.y,-wake.x)));
  float tail=exp(-abs(t)*.159)*smoothstep(0.,1.,t)*wake.z;
  float chop=fb(vec2(t*.83-clock*1.11,across*3.61));
  float arc=across-.231*t-.19+(chop-.51)*.28;
  float cut=exp(-abs(arc)*(5.6-2.6*smoothstep(.1,3.,t)))*tail;
  float ripple=sin(14.*ring-clock*5.)*exp(-ring*.8)*exp(-rider.y*.33);
  vec2 shift=vec2(f.y*.012+f.x*.017,f.x*.083+f.y*.109+cut*.158+ripple*.021);
  vec3 ripples=vec3(0.);
  float nearby=1.-smoothstep(8.,31.,length(delta));
  if(front.z>.002&&nearby>.001){
   ripples=(drops(p*2.51+phases[15],1.33)+drops(p*3.411+phases[16]+7.81,.218))*front.z*nearby;
   shift+=ripples.xy*vec2(.038,.082);
  }
  shift*=1.+front.z*.616;
  vec2 rv=clamp(uv+shift*.43*smoothstep(0.,.082,-d.y),.002,.998);
  vec3 ref=texture2D(reflection,rv).rgb*.4;
  for(int j=1;j<=3;j++){vec2 offset=vec2(.00038,.00079)*float(j);ref+=.1*(texture2D(reflection,rv+offset).rgb+texture2D(reflection,rv-offset).rgb);}
  ref=pow(max(ref,vec3(.001)),vec3(.596));
  vec3 depth=mix(c5*.8,vec3(.21,.244,.199),turbid);
  float fresnel=.342+.473*pow(1.-max(.0,-d.y),1.7);
  vec3 base=mix(depth*(.87+f.y*.64),ref,fresnel*(1.-smoothstep(47.,71.,cameraPosition.y)));
  float light=length(normalize(d.xz)-normalize(sunAxis.xz));
  float sun=pow(max(0.,1.15-abs(d.y+.14)),2.)*exp(-light*11.);
  float gloss=smoothstep(.087,.38,f.x+.53*f.y);
  base+=vec3(1.,.82,.5)*(1.-front.z)*sun*(.32*gloss+.43*pow(gloss,3.)+.037)*c2.r;
  base=mix(base,horizon,.54*(1.-smoothstep(.001,.038,-d.y)));
  float wave=cos(arc*21.+chop*5.)*.5+.5;
  float foam=clamp(((cut*(.51+wave*1.12)*smoothstep(.23,.69,chop))+exp(-across*1.9)*tail*.79)*1.61,0.,1.);
  base=mix(base,vec3(.86,.96,1.),foam);
  base+=vec3(.21,.625,.696)*(exp(-across*5.)*tail*.64+max(0.,ripple)*.174+cut*.21);
  base+=vec3(.078,.176,.183)*exp(-ring*.82)*exp(-rider.y*.6);
  base*=.97-.099*exp(-ring*.31);
  base*=1.-front.z*vec3(.287,.146,.058)-front.w*.194;
  base=mix(base,vec3(.536,.672,.761),.23*airMass.x);
  base=mix(base,horizon,.54*airMass.y*smoothstep(7.,49.,length(wp.xz)));
  vec3 offshore=vec3(.067,.312,.351)*(.94+.22*f.y)*(1.-.32*phase-.21*front.z);
  float haze=1.-exp(-.00138*length(rel));
  base=mix(base,mix(offshore,horizon,haze*.74),horizonMix*.84*smoothstep(43.,102.,cameraPosition.y));
  // The old mirror is skipped at altitude. The outer sea still needs
  // reflected sky and wind streaks at night, especially underneath rain.
  float nightWater=smoothstep(.72,1.8,phase);
  float rippled=waves(p*vec2(.036,.22)+vec2(.31,.47)*clock,10);
  float glitter=smoothstep(.44,.89,rippled+.21*f.y);
  vec3 sheen=mix(vec3(.18,.46,.52),vec3(.096,.237,.315),nightWater);
  sheen=mix(sheen,horizon,.27+.26*haze)*(.81+.47*rippled+.36*glitter);
  base=mix(base,sheen,horizonMix*(.28+.38*nightWater)*smoothstep(27.,90.,cameraPosition.y));
  base+=front.y*vec3(.184,.031,.012)*pow(1.-abs(d.y),1.4);
  base+=vec3(.593,.751,.842)*ripples.z*.49+airMass.w*vec3(.104,.171,.261);
  gl_FragColor=vec4(base,1.-mix(smoothstep(52.,107.,cameraPosition.y),smoothstep(290.,1050.,cameraPosition.y),horizonMix));
 }`}))
 sea.renderOrder=-120;sea.rotation.x=-Math.PI/2;scene.add(sea)
 const look=new T.Vector3(),up=new T.Vector3(),clipper=[new T.Plane(new T.Vector3(0,1,0),.03)]
 return {sky,sea,update(renderer,camera,t,hero,yaw,speed,pollution,cycle,low,skip,wx=null,coast=0){
  wet.horizonMix.value=coast
  sea.position.x=camera.position.x;sea.position.z=camera.position.z
  const {x,z}=camera.position
  u.cloudPos.value.set(cloudAxis(x),cloudAxis(z))
  const bx=Math.round(x/2048)*2048,bz=Math.round(z/2048)*2048
  if(bx!==baseX||bz!==baseZ){
   baseX=bx;baseZ=bz;seaPhases(wet.phases.value,bx,bz)
  }
  wet.localEye.value.set(x-bx,z-bz)
  u.phase.value=cycle
  skyState(u,wx,cycle,t)
  sky.scale.setScalar(Math.min(2620,camera.far*.926))
  if(!sky.userData.pal)sky.userData.pal=skies.map(a=>a.map(raw))
  let sets=sky.userData.pal
  for(let j=0;j<6;j++)u['c'+j].value.copy(sets[0][j]).lerp(sets[1][j],Math.min(1,cycle)).lerp(sets[2][j],Math.max(0,cycle-1))
  wet.rider.value.set(hero.x-x,hero.y,hero.z-z);wet.wake.value.set(Math.sin(yaw),Math.cos(yaw),Math.min(1,speed*.09)*Math.exp(-Math.max(0,hero.y-.8)*.71))
  wet.turbid.value=pollution;u.clock.value=t
  if(skip){sky.position.copy(camera.position);return}
  const w=low?600:1248
  if(w!==mirror.width||mirror.height!==Math.floor(w/camera.aspect))mirror.setSize(w,Math.floor(w/camera.aspect))
  reflect.copy(camera);reflect.position.y*=-1
  camera.getWorldDirection(look);look.y*=-1
  up.set(0,1,0).applyQuaternion(camera.quaternion);up.y*=-1
  reflect.up.copy(up);reflect.lookAt(look.add(reflect.position));reflect.updateMatrixWorld(true)
  // Sea vertices are centred horizontally on the eye, including in the mirror.
  mirrorView.copy(reflect.matrixWorldInverse)
  const e=mirrorView.elements,y=-reflect.position.y
  mirrorView.setPosition(e[4]*y,e[5]*y,e[6]*y)
  wet.mat.value.multiplyMatrices(reflect.projectionMatrix,mirrorView)
  sea.visible=false;sky.position.copy(reflect.position);renderer.clippingPlanes=clipper
  renderer.setRenderTarget(mirror);renderer.render(scene,reflect)
  renderer.setRenderTarget(null);renderer.clippingPlanes=[]
  sea.visible=true;sky.position.copy(camera.position)
 }}
}
