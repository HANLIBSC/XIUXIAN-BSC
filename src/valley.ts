import {litterMap} from './understory'
import {stoneRelief,stoneSurface} from './stoneface'
import * as T from 'three'
import {hills} from './land.js'
import {spurs,spines,noise} from './spine.js'
const {sin,cos,abs,floor,pow}=Math,TAU=2*Math.PI
export function seeded(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
// The port, valley and all procedurally extended provinces share the
// original directional granite, moss, weathering and time-of-day material.
export function watershed(drape,night,outer=false){
 return new T.ShaderMaterial({
  defines:outer?{OUTER_WATERSHED:1}:{},
  lights:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),rock:{value:drape},jointRelief:{value:stoneRelief()},litter:{value:outer?litterMap():null},hour:night},
  vertexShader:`
  #include <shadowmap_pars_vertex>
  varying vec3 p,n;varying float tone; attribute float tint;
  #ifdef OUTER_WATERSHED
   attribute vec3 terrainCover;
   attribute vec3 provinceTint;
   varying vec3 cover,provinceColor,eye;
  #endif
  void main(){
   p=position;n=normal;tone=tint;
   #ifdef OUTER_WATERSHED
    #ifdef USE_INSTANCING
     p=(instanceMatrix*vec4(position,1.)).xyz;
     mat3 basis=mat3(instanceMatrix);
     n=normalize(basis*(normal/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]))));
    #endif
    vec4 mvPosition=modelViewMatrix*vec4(p,1.);
    eye=-mvPosition.xyz*mat3(viewMatrix);
    cover=terrainCover;
    provinceColor=provinceTint;
    #ifdef USE_INSTANCING
     provinceColor=instanceColor;
     cover=vec3(0.,0.,step(.032,instanceColor.b-instanceColor.r)*smoothstep(44.,130.,p.y));
    #endif
   #else
   vec4 mvPosition=viewMatrix*vec4(p,1.);
   #endif
   #if defined(USE_SHADOWMAP) && NUM_SUN_LIGHT_SHADOWS > 0
   vSunShadowWorldPosition=vec4((modelMatrix*vec4(p,1.)).xyz,-mvPosition.z);
   vSunShadowWorldNormal=n;
   #endif
   gl_Position=projectionMatrix*mvPosition;}`,
  fragmentShader:`
  #include <common>
  #include <packing>
  #include <shadowmap_pars_fragment>
  ${stoneSurface}
  uniform sampler2D litter;
  varying vec3 p,n;varying float tone;uniform sampler2D rock; uniform float hour;
  #ifdef OUTER_WATERSHED
   varying vec3 cover,provinceColor,eye;
  #endif
  void main(){
   vec3 N=normalize(n);
   if(!gl_FrontFacing)N=-N;
   #ifdef OUTER_WATERSHED
   vec3 dir=-normalize(eye);
   float distanceToEye=length(eye);
   #else
   vec3 dir=normalize(p-cameraPosition);
   float distanceToEye=length(p-cameraPosition);
   #endif
   float floorMask=0.;
   vec3 q=vec3(p.x+.147*p.y,p.y-.063*p.z+.1*p.x,p.z+.07*p.y);
   #ifdef OUTER_WATERSHED
    // Warp the larger province-scale projections before the fine lichen
    // pass, so mountain faces do not resolve into parallel texture bands.
    vec2 wander=p.xz/640.;
    vec3 fold=texture2D(rock,vec2(wander.x*3.+wander.y*2.,-wander.x+4.*wander.y)+p.y*.005).bar;
    vec3 bend=texture2D(rock,vec2(wander.x*7.-wander.y*4.,wander.y*6.+wander.x*5.)+.38*fold.xy+p.y*.006).arb;
    #ifndef USE_INSTANCING
     // Only the gentle, grass-bearing province ground. Do not change
     // vertical faces, imported mountain ribs, water or the snow line.
     floorMask=smoothstep(.76,.95,N.y)
       *smoothstep(2.,6.,p.y)*(1.-cover.z)*(1.-smoothstep(92.,146.,p.y));
    #endif
    q=q*.46+((fold-.5)*4.7+(bend-.5)*2.13)*(1.-floorMask);
   #endif
   vec3 w=pow(abs(N),vec3(4.));w/=dot(w,vec3(1.));
   vec4 a=texture2D(rock,q.zy*.145);
   vec4 b=texture2D(rock,q.xz*.145);
   vec4 c=texture2D(rock,q.xy*.145);
   vec4 f=a*w.x+b*w.y+c*w.z;
   vec2 v=vec2(q.x+.5*q.z,q.y+.19*q.z);
   // Avoid a grazing projection through a nearly constant height field.
   // UVs stay anchored as the camera comes closer; fade only the detail.
   v=mix(v,vec2(.87*q.x+.49*q.z,.87*q.z-.49*q.x),floorMask);
   floorMask*=1.-smoothstep(19.,68.,distanceToEye);
   vec4 mass=texture2D(rock,v*.047);
   vec4 grain=texture2D(rock,v*.32);
   vec3 sheer=texture2D(rock,vec2(.057*(q.x+q.z*.79),.011*p.y+.003*q.z)).rgb;
   #ifdef OUTER_WATERSHED
    vec3 riftStone=texture2D(rock,vec2(q.x*.028-q.z*.017,q.y*.061+q.x*.019)+.56*fold.rb).rgb;
    sheer=mix(sheer,riftStone,.58);
   #endif
   vec3 noise=w.x*vec3(0.,a.g-.5,a.r-.5)+w.y*vec3(b.r-.5,0.,b.g-.5)+w.z*vec3(c.r-.5,c.g-.5,0.);
   float alt=smoothstep(8.,52.,p.y);
   float farRock=smoothstep(30.,260.,distanceToEye);
   vec3 side=normalize(N+noise*mix(1.08,.65,farRock)+(mass.rgg-.5)*.69+vec3(sheer.r-.5,0.,sheer.g-.5)*alt*1.2);
   vec3 light=normalize(vec3(-.93,.94,.53));

   float inSun=1.;
   #if defined(USE_SHADOWMAP) && NUM_SUN_LIGHT_SHADOWS > 0
    inSun=getSunShadow(sunShadowMap[0],sunLightShadows[0],0);
   #endif

   float waterline=1.-smoothstep(.06,.71,p.y+.29*(grain.a-.5));
   float lichen=smoothstep(.38,1.02,N.y+.27*(f.a-.53)+.5*(mass.a-.5)-.09*waterline);
   float caves=mix(.27,1.31,smoothstep(.08,.877,f.b))*(.65+.69*mass.b)*(.68+.56*grain.b);
   float mica=smoothstep(.63,.9,f.b*.65+.35*grain.b)*.25;
   vec3 stone=mix(vec3(.156,.181,.193),vec3(.328,.342,.335),mass.a)*tone;
   float granite=smoothstep(60.,144.,p.y);
   stone*=.81+mix(.46,1.06,alt)*(sheer.b-.28);
   stone=mix(stone,vec3(.298,.385,.481)*tone*(.46+.98*sheer.b),granite);
   stone+=vec3(mica);
   float cut=abs(mass.b-.28);stone*=.59+.61*grain.b+.24*smoothstep(.02,.18,cut);
   vec3 moss=mix(vec3(.093,.192,.141),vec3(.266,.294,.106),mass.a)*(.5+.95*grain.a);
   float pedestal=1.-smoothstep(.82,1.26,length((p.xz-vec2(309.,-382.))/vec2(46.,33.)));
   float temple=(1.-smoothstep(19.,26.,length(p.xz-vec2(94.,-141.))))*smoothstep(42.,69.,p.y);
   float frost=smoothstep(104.,176.,p.y+sheer.b*27.)*(1.-pedestal);
   #ifdef OUTER_WATERSHED
    pedestal=0.;temple=0.;
    frost=max(cover.z,.4*smoothstep(145.,215.,p.y));
    float upland=smoothstep(50.,174.,p.y);
    float ledge=smoothstep(.12,.74,N.y+.56*(mass.a-.42));
    lichen=max(lichen,.72*ledge*(1.-upland));
    stone=mix(stone,provinceColor*(.74+.72*sheer.b),.3);
    moss=mix(moss,provinceColor*(.65+.63*grain.b),.34);
   #endif
   float flake=smoothstep(.48,.91,N.y+.33*(mass.a-.45)+.41*(sheer.b-.5)+.16*grain.b);
   float distant=smoothstep(534.,672.,max(abs(p.x),abs(p.z)));
   flake=clamp(flake+.63*distant*smoothstep(.33,.78,N.y+(sheer.b-.5)*.72),0.,1.);
   vec3 dry=mix(stone,moss,lichen*(1.-frost));
   dry=mix(dry,vec3(.736,.774,.829),frost*flake*.77);
   vec3 relief;
   float face=exposedStone(p,N,distanceToEye,lichen,frost*flake,dry,relief);
   side=normalize(mix(side,N,.52*face)+relief);
   #ifdef OUTER_WATERSHED
    #ifndef USE_INSTANCING
     vec2 turfUV=p.xz/640.;
     vec2 turfSample=vec2(109.*turfUV.x+27.*turfUV.y,109.*turfUV.y-27.*turfUV.x);
     vec2 du=dFdx(turfSample),dv=dFdy(turfSample);
     if(floorMask>0.){
      vec4 bits=textureGrad(litter,turfSample,du,dv);
      float damp=.63*fold.b+.37*bend.g;
      float bare=smoothstep(.49,.76,.44*mass.a+.32*b.b+.36*damp);
      vec3 turf=mix(vec3(.078,.157,.081),vec3(.195,.249,.086),smoothstep(.26,.71,.42*mass.a+.58*b.a));
      turf=mix(turf,provinceColor*.88,.28);
      turf=mix(turf,vec3(.181,.136,.086)*(.61+grain.b),bare*.83);
      turf=mix(turf,vec3(.36,.321,.245),bits.b*(.44+.54*bare));
      turf=mix(turf,mix(vec3(.266,.104,.034),vec3(.636,.431,.12),bits.a),bits.a*(.36+.75*damp));
      turf*=.56+.91*bits.r;
      dry=mix(dry,turf,.96*floorMask);
      side=normalize(mix(side,N+.34*vec3(bits.r-.5,0.,bits.b-.12),.76*floorMask));
      caves=mix(caves,.68+.52*grain.b+.29*(b.b-.5),floorMask);
     }
    #endif
   #endif
   float sky=clamp(.54+.5*side.y,.1,1.);
   float d=clamp(dot(side,light),0.,1.)*inSun;
   float spec=pow(max(0.,dot(reflect(dir,side),light)),12.);
   float rim=pow(1.-max(.0,dot(-dir,side)),4.);
   vec3 paint=dry*((.29+.41*sky)*vec3(.72,.9,1.)+vec3(1.,.85,.611)*d*.93);
   paint*=mix(mix(caves,.44+.8*sheer.b,alt*.68),.94,.56*face)*(1.-waterline*.42);
   paint+=vec3(.089,.116,.139)*granite*sky;
   paint*=(.67+.42*sky)*(.82+.18*inSun);
   paint+=vec3(.502,.68,.757)*(.12+waterline*.33)*(spec+rim*.49)*(1.-lichen)*smoothstep(.18,.64,f.b);
   paint+=vec3(.023,.042,.058);
   #ifdef OUTER_WATERSHED
   // The outer mountain passes are several times longer. Keep the valley
   // colour and lighting but move the atmospheric falloff behind the rider.
   paint*=1.03-.37*cover.x-.066*cover.y;
   paint=mix(paint,vec3(.84,.88,.93)*(.72+.52*d)*(.52+.81*sheer.b),cover.z*.48);
   float farBand=smoothstep(210.,1108.,distanceToEye);
   vec3 mist=mix(vec3(.47,.609,.71),vec3(.71,.807,.90),smoothstep(35.,235.,cameraPosition.y));
   paint=mix(paint,mist,.086*smoothstep(38.,223.,distanceToEye)+.66*farBand);
   #else
   float top=smoothstep(48.,108.,cameraPosition.y);
   float haze=1.-exp(-max(0.,distanceToEye-17.)*.0052*mix(1.,.41,top)*(.38+.75*smoothstep(87.,342.,distanceToEye)));
   float foot=smoothstep(55.,147.,p.y);
   float cold=smoothstep(130.,247.,p.y+.11*distanceToEye);
   float amber=pow(max(0.,dot(dir,normalize(vec3(.117,.214,-1.)))),5.);
   vec3 mist=mix(vec3(.477,.598,.684),vec3(.855,.815,.746),amber);
   haze+=.034*(1.-smoothstep(0.,5.,p.y))*smoothstep(5.,58.,distanceToEye);
   float back=pow(max(0.,dot(dir,normalize(vec3(-.406,.29,-1.)))),9.);
   vec3 skyFog=mix(vec3(.668,.805,.939),vec3(1.,.932,.817),back);
   mist=mix(mist,skyFog,top);
   float envelope=1.-cold*.82;
   haze+=top*(.13*(1.-foot)+.053*envelope)*(1.-temple*.78);
   paint=mix(paint,mist,clamp(haze,0.,.935));
   float fade=top*(1.-smoothstep(67.,139.,p.y+.014*distanceToEye))*(1.-pedestal*.72-temple*.87);
   float sunlit=max(dot(N,normalize(vec3(-.93,.94,.53))),.0);
   paint+=.131*granite*sunlit*vec3(1.,.897,.73);
   paint=mix(paint,paint*vec3(.54,.68,.71),pedestal*granite);
   paint=mix(paint,skyFog,distant*.154);
   paint=mix(paint,skyFog,smoothstep(428.,690.,distanceToEye)*.54*top);
   paint=mix(paint,skyFog,fade*.85);
   #endif
   paint*=mix(vec3(1.),vec3(.277,.435,.604),smoothstep(.1,1.94,hour));
   gl_FragColor=vec4(paint,1.);
  }`,
  side:T.DoubleSide
 })
}
export function cliffs(scene:T.Scene,drape:T.Texture,capture=null){
 const rnd=seeded(33828),r=(a,b)=>a+rnd()*(b-a)
 const night={value:0}
 const material=watershed(drape,night)
 let buffers=new Map(),cell:any
 const trees:number[][]=[]
 const flank=(f:number)=>.72+.23*f+.042*sin(f*12)
 const scatter:number[][]=[]
 const bank:number[][]=[]
 const grassSeed=seeded(172044)
 let floating=false
 const seedling=seeded(4191)
 function choose(x,z){
  const id=(floating?'air/':'')+floor(x/86)+'/'+floor(z/86)
  if(!buffers.has(id))buffers.set(id,{pos:[],idx:[],color:[],floating})
  cell=buffers.get(id)
 }
 function ridge(x,z,rx,rz,h,y0,steps,layers,spike,grade=1){
  const k=cell.pos.length/3,seed=r(0,TAU),phase=r(-1,1),lean=r(-.12,.12),osc=r(.07,.122)
  const crag=h>10&&y0<1,high=y0>85&&y0<111,low=y0<1
  const straight=crag || high
  const sheer=crag&&h>15
  const slope=straight?(.738+.157*sin(seed)):.325
  for(let j=0;j<=layers;j++){
   const f=j/layers
   const u=high?Math.pow(1-f,.846+.191*sin(seed))*flank(f):pow(Math.max(0,1-pow(f,sheer?1.3:2.08)),slope)
   const drift=(.031*sin(f*16+seed)+.041*cos(f*6+phase))*sin(f*3.14)
   const fracture=(.046*sin(f*12+seed)+.034*cos(f*9+phase)+.064*abs(sin(13*f+seed)))*sin(f*3.14)
   for(let i=0;i<steps;i++){
    const t=i/steps*TAU
    const a=t+drift*.62
    const flute=.52*sin(5*t+seed+f*.56)+.32*cos(11*t+phase-f*.57)+.29*sin(19*t+seed+f)+.18*sin(t*27+f*4)
    const crack=.061*abs(sin(8*t+phase+f*.8))+.036*abs(cos(t*13+f*2.))-.062
    const facet=.106*abs(sin(3*t+.61*seed+f))+.087*abs(sin(9*t+seed+f*.77))-.125
    const width=straight?.904+osc*flute*1.58+.068*sin(3*t+seed)+crack*1.37+drift+facet+fracture+r(-.029,.029):1+osc*flute+.063*sin(3*t+seed)+crack+drift+r(-.019,.019)
    const power=straight?.867:.916
    const xx=Math.sign(cos(a))*pow(abs(cos(a)),power)*u*width+lean*f*(high?.41:crag?2.27:1)+(.116*sin(seed)*sin(f*3.141)+.039*cos(f*13+seed)*sin(f*3.141))*(high?1:0)
    const zz=Math.sign(sin(a))*pow(abs(sin(a)),power)*u*width+.047*phase*f*(high?.68:crag?3:1)+.083*cos(seed)*sin(f*3.141)*(high?1:0)
    const level=f+(.029*sin(a*3+seed)+.011*sin(a*8+f*3.5))*sin(f*3.14)*(straight?1.74:1)
    const y=j===0?(low?-.54:-2.5):h*level
    cell.pos.push(x+rx*xx,y+y0,z+rz*zz)
    cell.color.push((.875+(straight?.21:.083)*flute+.184*f+.047*phase+r(-.063,.061))*grade)
    if(!floating&&y+y0>.08&&y+y0<7&&abs(x)<122&&abs(z)<195&&f>.41&&grassSeed()<.062){
      bank.push([x+rx*xx,y+y0,z+rz*zz,rx<.92?.51:1])
    }
    if(!high&&y0<1&&y>1&&f<.98&&seedling()<Math.min(.245,(rx+rz)*h/(layers*steps)*.118)){
      scatter.push([x+rx*xx,y+y0,z+rz*zz,rx<1.6?.33:.56+.73*seedling()])
    }
    if(j<layers){
     const m=k+j*steps+i,b=k+j*steps+(i+1)%steps
     cell.idx.push(m,m+steps,b,b,m+steps,b+steps)
    }
   }
  }
 }
 function rock(x,z,rx,rz,h,y=0,high=false){
  choose(x,z);ridge(x,z,rx,rz,h,y,high?26:13,high?11:6,false,r(.72,1.1))
 }
 function mountain(x,z,w,d,h,base=0,distant=false){
  choose(x,z)
  const central=abs(x)<170&&abs(z)<220
  const hero=w>7&&!distant&&central
  ridge(x,z,w,d,h,base,hero?60:distant?21:36,hero?26:distant?11:16,h>45)
  if(h>13&&base<1){
   // Split the profile with an asymmetric stack of tilted vertical fins.
   const axis=r(0,TAU)
   for(let j=-4;j<=4;j++){
    const a=axis+.17*sin(j*2+axis),u=j*.149
    const X=x+w*u*cos(a),Z=z+d*u*sin(a)
    const h1=h*(1-.596*abs(u))*r(.89,1.033)
    ridge(X,Z,w*r(.158,.29),d*r(.119,.348),h1,-.1,hero?23:14,hero?14:9,true,r(.846,1.17))
    if(!distant)trees.push([cell.pos.at(-3),h1-.5,cell.pos.at(-1),r(2.21,6.3),0,0])
   }
  }
  const times=distant?3:hero?24:13
  for(let j=0;j<times;j++){
   const a=TAU*j/times+r(-.22,.22),sx=cos(a),sz=sin(a),t=r(.55,.95)
   let e=w*r(.135,.367),b=base>0?-2:-.14
   let ht=h*pow(Math.max(.08,1.-t*t),.61)*r(.57,1.06)
   if(h<8)ht*=.67
   const X=x+w*t*sx,Z=z+d*t*sz
   if(base>40&&Z>-136&&Z<-113&&abs(X-94.6)<7)ht*=.41
   ridge(X,Z,e,e*r(.74,1.26),ht,base+b,hero?24:12,hero?12:6,false,r(.7,.96))
   if(!distant&&j%3===1&&h>8&&rnd()<.86)trees.push([cell.pos.at(-3),base+b+ht-.36,cell.pos.at(-1),r(2.7,5.9),rnd()<.07?1:0,0])
   if(!distant&&base<1){
    const q=r(.3,1.8),g=r(1.01,1.25)
    const nx=x+w*g*sx,nz=z+d*g*sz
    if(nz>117&&nz<200&&abs(nx+5)<6.9)continue
    ridge(nx,nz,q*1.3,q,q*r(.39,1.54),-.24,hero?18:10,hero?7:5,false,r(.7,.99))
   }
  }
  if(h>18&&!distant){
   for(let j=0;j<5;j++){
    const a=TAU*j*.618,sz=r(2,5)
    scatter.push([x+w*.082*cos(a),h*.63+base-.51,z+d*.083*sin(a),sz*.25])
   }
  }
 }
 // Keep the exact contours and random sequence of the original valley.
 // At authoring time, extract complete peaks including their subsidiary ribs.
 for(const p of hills){
  if(!capture){mountain(...p);continue}
  choose(p[0],p[1])
  const start=cell.color.length,face=cell.idx.length,firstTree=trees.length
  mountain(...p)
  capture(p,cell.pos.slice(3*start),cell.color.slice(start),cell.idx.slice(face).map(i=>i-start),trees.slice(firstTree))
 }
 if(capture)return
 mountain(94,-141,19,18,4.38,76)
 floating=true
 mountain(309,-382,46,32,6,136)
 for(const [x,z,w,d,base] of [[94,-141,19,18,76],[309,-382,46,32,136]]){
  // The lower flying temple and its supports are visible below cloud level.
  floating=base>100
  for(let j=0;j<22;j++){
   const a=j*2.4,f=r(.21,.84),h=r(.1,.389)*base
   const X=x+w*f*cos(a),Z=z+d*f*sin(a)
   choose(X,Z)
   ridge(X,Z,w*.286,d*.294,h,base-h+.81,22,12,true,.7)
   const last=cell.pos.length-22*13*3
   for(let u=last;u<cell.pos.length;u+=3){
    const q=Math.max(.027,(cell.pos[u+1]-base+h+1)/(h+1)),k=Math.min(1,q**.587*1.69)
    cell.pos[u]=X+(cell.pos[u]-X)*k;cell.pos[u+2]=Z+(cell.pos[u+2]-Z)*k
   }
  }
 }
 // Close the underside of suspended peaks. Their roots taper into shards
 // instead of ending on a horizontal plane when seen from the river.
 function root(x,z,w,d,level,depth){
   const base=cell.pos.length/3
   const phase=r(0,TAU),count=18,lines=7
   for(let j=0;j<=lines;j++)for(let i=0;i<count;i++){
    const t=i*TAU/count,u=j/lines
    const rib=sin(t*6.2+phase+u*.82)*.07+sin(t*13.02+phase)*.054+.13*cos(t*3+.16*phase)
    const scale=(1+rib+r(-.046,.046))*pow(1-u,.691)
    cell.pos.push(x+w*(cos(t)*scale+.154*sin(phase)*u),level-depth*u,z+d*(sin(t)*scale+.107*cos(phase)*u))
    cell.color.push(.71+rib+.17*(1-u))
    if(j<lines){
     const m=base+j*count+i,b=base+j*count+(i+1)%count
     cell.idx.push(m,b,m+count,b,b+count,m+count)
    }
   }
 }
 floating=true
 for(const [x,z,w,d,h] of spurs){
  choose(x,z)
  root(x,z,.74*w,.74*d,103,r(22,42))
  ridge(x,z,w*.936,d*.936,h-96,96,54,38,true,.96)
  for(let i=0;i<23;i++){
   const a=i*2.399,q=r(.224,.763)
   const X=x+q*w*cos(a),Z=z+q*d*sin(a)
   const top=(h-98)*pow(1-q,.715)*r(.76,1.01)
   root(X,Z,w*.24,d*.24,101,r(12,29))
   ridge(X,Z,w*(1-q)*r(.16,.414),d*(1-q)*r(.201,.418),top+3,95,18,17,true,r(.73,1.06))
  }
 }
 floating=false
 // Fractured exposed foot of the upper city. The north face is deeper
 // than the thin south lip carrying the elevated path.
 const mineral=seeded(14829)
 for(let i=0;i<69;i++){
  const a=i*2.399,side=cos(a),lip=sin(a),q=.71+.186*mineral()
  const x=309+45*side*q,z=-382+32*lip*q
  if(Math.abs(x-309)<5.5&&z>-367)continue
  const w=2.14+mineral()*3.39,d=1.99+mineral()*3.41
  floating=true
  choose(x,z)
  const lower=124+mineral()*5,depth=lower-94-mineral()*19
  root(x,z,w,d,lower+2,depth)
  ridge(x,z,w,d,141-lower,lower,17,11,true,.73+mineral()*.15)
 }
 floating=false
 // Far ridges use a warped height field sampled around the perimeter. Every
 // ridge slopes away on both sides, so side views also have eroded relief.
 const periphery=1536,across=69
 const crest=(x,z)=>{
  let u=(x+.24*z)*.0068,v=(z-.14*x)*.0062
  const p=u+.53*noise(u*.74,v*1.46),q=v+.47*noise(u*.59,v*1.16)
  let height=0,gain=.711,scale=1
  for(let k=0;k<6;k++){
   const n=1-abs(noise(p*scale,q*scale)*2-1)
   height+=n*n*gain
   scale*=2.047;gain*=.526
  }
  return height
 }
 for(let seg=0;seg<32;seg++){
  cell={pos:[],idx:[],color:[],floating:false,backdrop:true}
  buffers.set('horizon/'+seg,cell)
  const n0=cell.pos.length/3
  for(let i=0;i<=periphery/32;i++){
   const a=(seg*periphery/32+i)*TAU/periphery
   const ux=cos(a),uz=sin(a),edge=1/Math.max(abs(ux)/(ux>0?913:602),abs(uz)/(uz>0?551:1450))
   for(let j=0;j<=across;j++){
    const u=j/across
    const rad=edge+j*5.35
    const x=rad*ux,z=rad*uz
    const macro=noise(x*.0026,z*.0019)
    const steep=crest(x,z)
    const h=(.133+.62*macro+.587*steep)*(147+112*u)
    const y=h*Math.min(1,1.22*Math.sin(u*Math.PI))-(j===0?12:4)
    cell.pos.push(x,y,z)
    cell.color.push(.641+.53*macro+.26*steep)
    const n=n0+i*(across+1)+j
    if(i<periphery/32&&j<across){
     cell.idx.push(n,n+across+1,n+1,n+across+1,n+across+2,n+1)
    }
   }
  }
 }
 for(const [x,z,w,h]of [[-14.6,173,3,1.8],[-17,169,3.4,2.25],[-13.5,168,2.6,1.63],[-12.1,173.3,1.04,.51],[-12.7,171.5,.86,.83],[-1.9,169.5,1.82,.91],[.8,167.9,2.07,1.6],[1.4,165.7,3.2,1.18],[2.3,174,3.4,2.03],[-.34,173.1,1.21,.64],[-.98,170.1,.51,.42],[1.53,151.1,1.41,.98],[-14.32,149.2,1.24,.64]]){
  rock(x,z,w,w*.86,h,-.06,true)
 }
 for(const [x,z,r,h]of [[-10.6,60.8,4.51,1.6],[-16.3,4.7,3,1.84],[15,31,3,2.56],[-11,110,4.5,3.86],[-16.75,151.4,3,1.06],[-13.42,168.18,1.23,1.08]])rock(x,z,r,r*.7,h,-.04,true)
 for(let j=0;j<82;j++){
  const t=r(141,187),x=(j%2?-1:1)*r(7.3,12)-5.7,y=r(.065,.53)
  rock(x,t,y*1.55,y,y,-.04)
 }
 const upper=material.clone()
 upper.uniforms=material.uniforms
 upper.fragmentShader=upper.fragmentShader.replace('vec3 N=normalize(n);',`
   float eyeLevel=max(cameraPosition.y,0.);
   float reveal=smoothstep(48.,89.,eyeLevel+.028*(620.-distance(cameraPosition,p)));
   float radius=1.-smoothstep(294.,449.,distance(cameraPosition,p));
   float cutout=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   if(cutout>=reveal*radius)discard;
   vec3 N=normalize(n);`)
 // Preserve the original background from the harbour. As real coastlines
 // stream in, fade the old painted perimeter out well before the crossing.
 const rim=material.clone()
 rim.uniforms=material.uniforms
 rim.transparent=true;rim.depthWrite=false;rim.forceSinglePass=true
 rim.fragmentShader=rim.fragmentShader.replace('gl_FragColor=vec4(paint,1.);',`
   float edge=max(max(cameraPosition.x-850.,-568.-cameraPosition.x),max(-1410.-cameraPosition.z,cameraPosition.z-530.));
   gl_FragColor=vec4(paint,1.-smoothstep(-202.,-39.,edge));`)
 function emit({pos,idx,color,floating=false,backdrop=false}){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('tint',new T.Float32BufferAttribute(color,1))
  g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,backdrop?rim:floating?upper:material)
  if(backdrop){m.renderOrder=-97;m.name='远岫'}
  else {m.castShadow=true;m.receiveShadow=true;m.name=floating?'Imperial needles':'Watershed'}
  scene.add(m)
 }
 for(const b of buffers.values())emit(b)
 spines(emit)
 buffers.clear()
 return {trees:Object.assign(trees,{scatter,bank}),tick(c){night.value=c}}
}
