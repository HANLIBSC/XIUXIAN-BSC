import * as T from 'three'
import {drapery} from './drape.ts'

const {sin,cos,sqrt,abs,min,max,exp,round}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const sat=(x:number)=>min(1,max(0,x))
function smooth(lo:number,hi:number,x:number){const t=sat((x-lo)/(hi-lo));return t*t*(3-2*t)}

// This Meshy sculpture is a closed garment, with UV splits. Weld coincident
// vertices for labelling only. A cut below the armpits separates flowing cuffs
// from the nearby belt and hair. A second cut identifies the boot shafts.
function sections(g:T.BufferGeometry){
 const attr=g.getAttribute('position'),n=attr.count,index=g.index.array,p=new Float32Array(n*3)
 // The runtime GLB uses an interleaved position/normal/UV stream; offline
 // transforms supply a packed buffer. Keep both layouts exactly equivalent.
 for(let i=0;i<n;i++){p[i*3]=attr.getX(i);p[i*3+1]=attr.getY(i);p[i*3+2]=attr.getZ(i)}
 const uf=new Int32Array(n),weld=new Int32Array(n),map=new Map<number,number>()
 const result=new Uint8Array(n)
 function root(i:number){
  while(i!==uf[i]){uf[i]=uf[uf[i]];i=uf[i]}
  return i
 }
 for(let i=0;i<n;i++){
  let k=3*i
  const key=(round(p[k]*40960)*131072+round(p[k+1]*40960))*65536+round(p[k+2]*40960)
  const id=map.get(key)
  if(id===undefined)map.set(key,i)
  weld[i]=id??i
 }
 for(const limit of [1.435,.488]){
  uf.set(weld)
  for(let q=0;q<index.length;q+=3){
   const a=index[q],b=index[q+1],c=index[q+2]
   if(p[3*a+1]>limit||p[3*b+1]>limit||p[3*c+1]>limit)continue
   const j=root(a)
   uf[root(b)]=j;uf[root(c)]=j
  }
  const side=new Uint8Array(n),lo=new Float32Array(n).fill(9),hi=new Float32Array(n).fill(-1),count=new Int32Array(n)
  for(let i=0;i<n;i++){
   let j=root(i),y=p[i*3+1]
   lo[j]=min(lo[j],y);hi[j]=max(hi[j],y);count[j]++;if(y<.09)side[j]=p[i*3]<0?3:4
  }
  for(let i=0;i<n;i++){
   if(p[i*3+1]>limit)continue
   let j=root(i)
   if(limit<1){
    if(lo[j]<.06)result[i]=side[j]
   }else if(count[j]>12&&hi[j]>1.33&&lo[j]>.5){
    result[i]=lo[j]<1.06?1:2
   }
  }
 }
 // Only a narrow band across the cut needs a smooth anatomical transition.
 // Relax the masks over mesh edges rather than across close layers of fabric.
 let sleeve=new Float32Array(n),hair=new Float32Array(n)
 const edges:number[]=[]
 for(let i=0;i<n;i++){
  const k=3*i,x=p[k],y=p[k+1],z=p[k+2],dx=abs(x-.042)
  if(y<1.404){
   sleeve[i]=result[i]===1?1:0;hair[i]=result[i]===2?1:0
  }else{
   const a=smooth(.11,.197,dx)*(1-smooth(1.496,1.697,y))
   const h=max(smooth(.108,.187,-z)*(1-smooth(.209,.32,dx)),smooth(.225,.285,-x)*smooth(.04,.111,-z))
   const w=smooth(1.411,1.439,y)
   sleeve[i]=(1-w)*(result[i]===1?1:0)+w*a*(1-h)
   hair[i]=(1-w)*(result[i]===2?1:0)+w*h
  }
 }
 for(let j=0;j<index.length;j+=3){
  for(let k=0;k<3;k++){
   const a=weld[index[j+k]],y=p[3*a+1]
   if(y>1.334&&y<1.686)edges.push(a,weld[index[j+(k+1)%3]],weld[index[j+(k+2)%3]])
  }
 }
 const acc=new Float32Array(n),deg=new Uint16Array(n)
 for(let j=0;j<edges.length;j+=3)deg[edges[j]]+=2
 for(const row of [sleeve,hair]){
  for(let step=0;step<17;step++){
   acc.fill(0)
   for(let j=0;j<edges.length;j+=3)acc[edges[j]]+=row[edges[j+1]]+row[edges[j+2]]
   for(let i=0;i<n;i++)if(deg[i])row[i]=.31*row[i]+.69*acc[i]/deg[i]
  }
  for(let i=0;i<n;i++)row[i]=row[weld[i]]
 }
 // Cloth has two distinct layers where trousers touch the robe. Diffuse
 // connectivity along each trouser independently through the hidden knee.
 const knee=new Float32Array(n),left=new Uint8Array(n)
 const legEdges:number[]=[]
 deg.fill(0)
 for(let i=0;i<n;i++)if(result[i]>=3){knee[i]=1;left[i]=result[i]===4?1:0}
 for(let j=0;j<index.length;j+=3){
  for(let k=0;k<3;k++){
   const i=weld[index[j+k]],y=p[3*i+1]
   if(y>.293&&y<.727){
    legEdges.push(i,weld[index[j+(k+1)%3]],weld[index[j+(k+2)%3]])
    deg[i]+=2
   }
  }
 }
 for(let step=0;step<44;step++){
  acc.fill(0)
  for(let j=0;j<legEdges.length;j+=3)acc[legEdges[j]]+=knee[legEdges[j+1]]+knee[legEdges[j+2]]
  for(let i=0;i<n;i++)if(deg[i])knee[i]=.22*knee[i]+.78*acc[i]/deg[i]
 }
 for(let i=0;i<n;i++)knee[i]=knee[weld[i]]
 return {sleeve,hair,result,knee,left}
}

// Only immutable mesh data is shared. Each remote player gets independent
// joints, contact points, momentum and animation clocks.
const prepared=new WeakMap<T.BufferGeometry,{geometry:T.BufferGeometry,soles:Float32Array[]}>()

export function bindRider(geometry:T.BufferGeometry,material:T.Material){
 const cache=prepared.get(geometry),g=cache?.geometry??geometry.clone(),mesh=new T.SkinnedMesh(g,material)
 mesh.name='Shen_Rider'
 mesh.frustumCulled=false
 const bones:T.Bone[]=[],bind:T.Vector3[]=[]
 function joint(name:string,parent:T.Bone|null,x:number,y:number,z:number){
  let b=new T.Bone(),base=V(x,y,z)
  b.name=name;b.position.copy(base)
  if(parent)b.position.sub(bind[parent.userData.j])
  ;(parent||mesh).add(b)
  b.userData.j=bones.length;bind.push(base);bones.push(b)
  return b
 }
 const hips=joint('Pelvis',null,.023,.995,-.045)
 const waist=joint('Spine',hips,.034,1.173,-.038)
 const ribs=joint('Ribs',waist,.039,1.276,-.039)
 const back=joint('Chest',ribs,.042,1.367,-.04)
 const neck=joint('Neck',back,.043,1.648,-.042)
 const head=joint('Head',neck,.043,1.732,-.033)
 const braid=joint('HairRoot',head,.034,1.729,-.14)
 const tips=joint('HairTails',braid,-.023,1.425,-.211)
 const locks=joint('LooseHair',tips,-.052,1.248,-.241)
 const legs=[-1,1].map(sign=>{
  const plus=sign>0,name=plus?'L':'R'
  const thigh=joint('Thigh_'+name,hips,plus?.114:-.061,1.016,plus?-.081:-.002)
  const shin=joint('Shin_'+name,thigh,plus?.153:-.128,.55,plus?-.012:.112)
  const ankle=joint('Boot_'+name,shin,plus?.143:-.185,.119,plus?-.135:.014)
  const collar=joint('Collar_'+name,back,plus?.088:-.016,1.554,-.037)
  const upper=joint('Shoulder_'+name,collar,plus?.207:-.132,1.573,plus?-.089:.005)
  const elbow=joint('Elbow_'+name,upper,plus?.273:-.204,1.285,plus?-.141:.007)
  const forearm=joint('Forearm_'+name,elbow,plus?.304:-.224,1.166,plus?-.093:.073)
  const wrist=joint('Hand_'+name,forearm,plus?.331:-.239,1.059,plus?-.052:.132)
  const cuff=joint('Sleeve_'+name,elbow,plus?.324:-.326,1.122,plus?-.109:-.034)
  const tail=joint('SleeveTip_'+name,cuff,plus?.369:-.445,plus?1.015:.866,plus?-.139:-.074)
  const front=joint('Lapels_'+name,hips,plus?.14:-.104,.993,.092)
  const edging=joint('FrontEdge_'+name,front,plus?.16:-.135,.514,.114)
  const skirt=joint('Train_'+name,hips,plus?.124:-.114,1.022,-.151)
  const hem=joint('Hem_'+name,skirt,plus?.23:-.22,.617,-.203)
  return {thigh,shin,ankle,collar,forearm,edging,
   target:V(),rot:new T.Quaternion(),lock:V(),stance:false,tilt:0,top:V(),upper,elbow,wrist,cuff,tail,front,skirt,hem,sign,
   a:shin.position.length(),b:ankle.position.length(),end:bind[ankle.userData.j],
   axis:shin.position.clone().normalize(),lower:ankle.position.clone().normalize()}
 })
 function skin(){
 const masks=sections(g),P=g.getAttribute('position'),N=P.count
 const joints=new Uint16Array(4*N),weight=new Float32Array(4*N),cloth=new Float32Array(4*N),lining=new Float32Array(N)
 let base=0
 function paint(b:T.Bone,w:number){
  if(w<.0001)return
  for(let j=base;j<base+4;j++){
   if(w>weight[j]){
    for(let k=base+3;k>j;k--){weight[k]=weight[k-1];joints[k]=joints[k-1]}
    weight[j]=w;joints[j]=b.userData.j
    return
   }
  }
 }
 for(let i=0;i<N;i++){
  const x=P.getX(i),y=P.getY(i),z=P.getZ(i),rel=x-.039,side=rel>0?1:0,L=legs[side]
  base=i*4
  const sleeve=masks.sleeve[i]
  const hair=masks.hair[i]*(1-smooth(1.592,1.834,y))
  const mid=max(0,1-sleeve-hair)
  cloth[base]=hair*smooth(1.62,1.42,y)
  cloth[base+1]=sleeve*smooth(1.447,1.297,y)
  cloth[base+2]=mid*(1-masks.knee[i])*smooth(1.09,.598,y)
  cloth[base+3]=2*smooth(-.172,.055,z+.043*(x-.06))-1
  if(sleeve>.0001){
   const nearHand=side?smooth(-.119,-.064,z):smooth(.031,.10,z)
   const hand=smooth(1.132,1.022,y)*nearHand
   const eff=side?max(smooth(.285,.421,x),smooth(1.207,.975,y)*smooth(.063,.156,-z))*(1-nearHand):max(smooth(.256,.413,-x)*(1-nearHand),smooth(.956,.833,y))
   const up=smooth(1.09,1.43,y),tip=smooth(side?1.14:1.08,side?.984:.77,y)
   const shoulder=smooth(1.449,1.619,y),twist=smooth(1.248,1.098,y)
   paint(L.collar,sleeve*up*shoulder)
   paint(L.upper,sleeve*up*(1-shoulder))
   const arm=sleeve*(1-up)*(1-eff)*(1-hand)
   paint(L.elbow,arm*(1-twist))
   paint(L.forearm,arm*twist)
   paint(L.wrist,sleeve*(1-up)*(1-eff)*hand)
   paint(L.cuff,sleeve*(1-up)*eff*(1-tip))
   paint(L.tail,sleeve*(1-up)*eff*tip)
  }
  if(hair>.0001){
   const q=smooth(1.534,1.281,y)
   const loose=smooth(1.334,1.144,y)
   paint(locks,hair*q*loose);paint(tips,hair*q*(1-loose));paint(braid,hair*(1-q))
  }
  if(y>=1.07){
   const top=smooth(1.651,1.793,y),n=smooth(1.548,1.691,y)
   const chest=smooth(1.253,1.474,y)
   const belt=smooth(1.112,1.253,y)
   paint(head,mid*top)
   paint(neck,mid*(1-top)*n)
   paint(back,mid*(1-top)*(1-n)*chest)
   const low=smooth(1.16,1.317,y)
   paint(ribs,mid*(1-chest)*belt*low)
   paint(waist,mid*(1-chest)*belt*(1-low))
   paint(hips,mid*(1-belt))
  }else{
   const robe=smooth(1.10,.66,y)
   const knee=masks.knee[i]
   const bend=smooth(.323,.561,y),boot=smooth(.29,.171,y)
   const bootSide=masks.result[i]>=3?masks.left[i]:(x<-.012?0:1)
   const leg=legs[bootSide]
   // Bind the inner trouser layer separately from the flowing overcoat.
   lining[i]=leg.sign*mid*knee*smooth(.208,.347,y)
   paint(leg.ankle,mid*knee*boot);paint(leg.shin,mid*knee*(1-boot)*(1-bend));paint(leg.thigh,mid*knee*bend)
   paint(hips,mid*(1-knee)*(1-robe))
   // At the sewn-in knee keep the thigh, shin and both panels within
   // the four skin weights. Blend the two loose ends over a wider seam.
   const loose=1-smooth(.003,.25,knee),w=smooth(.45,.29,y)
   const tail=smooth(.686,.316,y)*loose,left=smooth(-.11,.10,x)
   for(let k=0;k<2;k++){
    const bone=legs[k],f=smooth(-.295-.136*w,.139+.101*w,z+(k?.022:-.03))
    const f0=mid*(1-knee)*robe*(k?left:1-left)
    const edge=smooth(.615,.325,y)*loose
    paint(bone.front,f0*f*(1-edge))
    paint(bone.edging,f0*f*edge)
    paint(bone.skirt,f0*(1-f)*(1-tail))
    paint(bone.hem,f0*(1-f)*tail)
   }
  }
  const total=weight[base]+weight[base+1]+weight[base+2]+weight[base+3]
  if(total<.00001)throw new Error('Unbound rider vertex '+i)
  for(let j=base;j<base+4;j++)weight[j]/=total
 }
 g.setAttribute('lining',new T.BufferAttribute(lining,1))
 g.setAttribute('drapeMask',new T.BufferAttribute(cloth,4))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
 const soles=legs.map(L=>{
  const profile:number[]=[]
  for(let i=0;i<N;i++){
   if(P.getY(i)>.132||P.getX(i)*L.sign<0)continue
   profile.push(P.getY(i)-L.end.y,P.getZ(i)-L.end.z)
  }
  return new Float32Array(profile)
 })
 prepared.set(geometry,{geometry:g,soles})
 return soles
 }
 const soles=cache?.soles??skin()
 mesh.bind(new T.Skeleton(bones))
 const dynamics=drapery(mesh.skeleton)
 const dir=V(),pole=V(),lowerDir=V(),inv=new T.Quaternion()
 const q=new T.Quaternion(),angle=new T.Euler(),to=V()
 const mix=(a:number,b:number,t:number)=>a+(b-a)*t
 const limit=(x:number,m=1)=>max(-m,min(m,x))
 function aim(bone:T.Bone,f:number,x:number,y:number,z:number,order:T.EulerOrder='YXZ'){
  if(f>0)bone.quaternion.slerp(q.setFromEuler(angle.set(x,y,z,order)),f)
 }
 // Lower the common pelvis before solving either leg. The solver is rotation
 // only, even at full extension. Knees stay on their own side of the midline.
 function plant(){
  let sink=0
  for(const l of legs){
   l.top.copy(l.thigh.position).applyQuaternion(hips.quaternion).add(hips.position)
   dir.copy(l.top).sub(l.target)
   const reach=l.a+l.b-.002
   sink=max(sink,dir.y-sqrt(max(0,reach*reach-dir.x*dir.x-dir.z*dir.z)))
  }
  hips.position.y-=sink
  for(const l of legs){
   const {thigh,shin,ankle,a,b,sign}=l
   l.top.y-=sink
   dir.copy(l.target).sub(l.top)
   const d=max(.001,dir.length())
   dir.normalize()
   pole.set(sign*.205,0,1).addScaledVector(dir,-pole.dot(dir)).normalize()
   const run=min(a,(a*a-b*b+d*d)/(2*d))
   pole.multiplyScalar(sqrt(max(0,a*a-run*run))).addScaledVector(dir,run)
   lowerDir.copy(dir).multiplyScalar(d).sub(pole)
   thigh.quaternion.setFromUnitVectors(l.axis,pole.normalize()).premultiply(inv.copy(hips.quaternion).invert())
   // The knee lifts the front of the coat before the free edges respond.
   // Work in pelvis space so banking doesn't also raise the lapel.
   to.copy(pole).applyQuaternion(inv)
   const knee=-(.745+.105*(1-controls.blade))*Math.atan2(to.z,-to.y)-.10-.039*(1-controls.blade)
   l.front.rotation.x=min(l.front.rotation.x,max(-.99,knee))
   // The heel can pass behind the waist in one long frame of a run.
   const trail=Math.atan2(l.top.z-l.target.z+.043,.75)
   l.skirt.rotation.x=max(l.skirt.rotation.x,trail)
   inv.copy(hips.quaternion).multiply(thigh.quaternion).invert()
   shin.quaternion.setFromUnitVectors(l.lower,lowerDir.normalize()).premultiply(inv)
   ankle.quaternion.copy(shin.quaternion).invert().multiply(inv).multiply(l.rot)
  }
 }
 function support(k:number,tilt:number){
  const samples=soles[k],s=sin(tilt),c=cos(tilt)
  let h=0
  for(let j=0;j<samples.length;j+=2)h=max(h,s*samples[j+1]-c*samples[j])
  return h+.0008
 }
 // Exact critically damped response. The gaze can lead the ribcage, which
 // leads the sleeve, which in turn leads its free end, even at low FPS.
 let step=0,snap=true
 function spring(rate:number){
  let x=0,v=0
  return (goal:number)=>{
   if(snap){x=goal;v=0;return x}
   const d=x-goal,k=(v+rate*d)*step,e=exp(-rate*step)
   x=goal+(d+k)*e;v=(v-rate*k)*e
   return x
  }
 }
 const drive=spring(13),steer=spring(18),pitch=spring(15),look=spring(34),load=spring(11)
 const pull=spring(9),gust=spring(8),trail=spring(6),swing=spring(10),drag=spring(7)
 const wing=legs.map(()=>({arm:spring(11),end:spring(8),train:spring(12),tip:spring(8),front:spring(17)}))
 const controls={blade:1,ground:0,lift:.043}
 const pi=Math.PI
 let bladeT=1,landT=0,modeWas='',impact=1,phase=.11,motion=0,velocity=0,along=1,lateral=0
 function update(t:number,dt:number,speed:number,bank:number,climb:number,mode='sword',forward=0,strafe=0,
                 turnStep=0,floor?:(x:number,z:number)=>number,reset=false,secondary=true){
  // Resolve heel contact before a long frame can carry it past the train.
  // Keep the same travelled distance, yaw and clock as the game.
  if(mode==='walk'&&dt>.024&&dt<=.21&&!reset&&secondary){
   const n=Math.ceil(dt*60)
   for(let k=n-1;k>=0;k--)update(t-k*dt/n,dt/n,speed,bank,climb,mode,forward,strafe,turnStep/n,floor,false,true)
   return controls
  }
  step=max(0,dt);snap=!modeWas||step>.44||reset
  const groundMode=mode==='walk',bladeMode=mode==='sword'
  if(snap){
   landT=+groundMode;bladeT=+bladeMode;impact=1;motion=velocity=0;phase=.11
   for(const l of legs){l.stance=false;l.tilt=0}
  }else if(mode!==modeWas&&(groundMode||modeWas==='walk'))impact=0
  modeWas=mode
  const follow=(x:number,y:number,k:number)=>snap?y:mix(x,y,1-exp(-k*step))
  impact=min(1,impact+step/.56)
  const settle=groundMode?sin(pi*Math.pow(impact,.57))**2:0
  const jump=groundMode?0:sin(impact*pi)**2
  bladeT=sat(bladeT+step*(bladeMode?2.05:-2.42))
  landT=sat(landT+step*(groundMode?4.8:-3.1))
  const blade=smooth(.06,.94,bladeT),ground=smooth(0,1,landT),air=1-ground
  const free=(1-blade)*air,seal=sin(pi*bladeT)**2*air
  controls.blade=blade;controls.ground=ground
  controls.lift=.043*blade+.094*free
  const raw=groundMode?0:sat(speed),v=drive(raw),rush=smooth(.4,.98,v)
  const glance=look(limit(bank)),b=steer(limit(bank)),c=pitch(limit(climb))
  const brace=load(abs(b)),up=max(0,c),dive=max(0,-c)
  const impulse=limit(1.86*(raw-v)+.56*(climb-c)),thrust=max(0,impulse),brake=max(0,-impulse)
  const breath=sin(t*1.67+.18*sin(t*.65)),lift=sin(t*2.07+.42)
  const mps=groundMode?Math.hypot(forward,strafe):0
  motion=follow(motion,smooth(.025,.68,mps),mps>.1?15:12)
  velocity=follow(velocity,mps,16)
  if(mps>.01){
   along=follow(along,forward/mps,19)
   lateral=follow(lateral,-strafe/mps,19)
  }
  const run=smooth(2.15,5.95,velocity)
  const half=min(.39,.16+.102*velocity)*motion*(1-.189*abs(lateral))
  const duty=min(.61-.299*run,2*max(.18,half)*2.65/max(1,velocity))
  const rate=min(2.65,max(.52,mps*duty/max(.26,2*half)))
  if(motion>.001)phase=(phase+step*rate*min(1,motion*3))%1
  const cycle=phase*2*pi
  const weight=-sin(cycle+.04)*motion,reach=cos(cycle+.31)*motion
  const stride=reach*along,turn=limit(turnStep/max(step,.001)/2.25)
  // A staggered guard for travelling. Roll from the waist and counter-
  // rotate the shoulders. Tuck on a dive, spread the sleeves to decelerate.
  const forwardBend=.042+.134*v+.276*rush+.238*dive-.161*up+.16*thrust-.133*brake
  const bankBend=.31*b+.093*b*v
  const bend=mix(forwardBend*(1-.28*free)+.139*seal+.096*jump,
    .028+motion*along*(.077+.153*run)+settle*.255,ground)
  const yaw=mix(.109+.056*v+.174*b-.18*free-.254*seal,.132*stride+.23*lateral*motion+.087*turn,ground)
  const roll=mix(-bankBend,.057*weight-.124*lateral*motion-.052*turn,ground)
  const squat=.012+.03*v+.043*rush+.047*brace+.025*dive+.067*thrust+.057*brake-.005*lift
  const hit=.011+.004*breath+motion*(.032+.022*cos(cycle*2-.6)+.014*run)+.113*settle
  hips.position.copy(bind[0])
  hips.position.x+=mix(.063*b-.021+.01*breath,.046*weight+.014*breath*(1-motion),ground)
  hips.position.y+=mix(-squat+free*(.055+.02*lift)-.068*seal-.049*jump,-hit,ground)
  hips.position.z+=mix(-.047*v-.025*rush+.048*brake-.024*free,-.016*motion-.04*settle,ground)
  hips.rotation.set(.16*bend,yaw,.2*roll,'YXZ')
  waist.rotation.set(.32*bend,-.58*yaw+.143*b,.29*roll+.006*lift,'YXZ')
  ribs.rotation.set(.239*bend+.013*breath,-.46*yaw+.115*b,.245*roll,'YXZ')
  back.rotation.set(.281*bend,-.51*yaw-.116*v+.144*b+.018*lift-.23*ground*stride,.265*roll+.012*breath,'YXZ')
  const gaze=.38*glance+ground*(.34*turn-.12*lateral*motion)+.075*sin(.715*t)
  const chin=-.823*bend-.151*up+.162*dive+.045*brake+.227*seal
  neck.rotation.set(.43*chin,.37*gaze+.22*yaw,-.26*roll,'YXZ')
  head.rotation.set(.57*chin+.016*sin(t*1.57),.63*gaze+.33*yaw+.103*v+.22*ground*stride,-.353*roll+.016*lift,'YXZ')
  const wind=gust(v+.3*dive+.19*thrust+.56*motion*ground),wake=trail(wind)
  const side=swing(b+.5*ground*turn+.28*lateral*motion),slip=drag(side)
  const flow=pull(.144+.419*wind+.077*lift+.068*brake+.095*jump-.056*reach)
  braid.rotation.set(flow,-.15*side,-.217*side+.066*breath,'XYZ')
  tips.rotation.set(.041+.21*wake+.059*sin(3.51*t-.94),.063*lift,-.203*slip+.074*lift,'XYZ')
  locks.rotation.set(.081*wake+.12*sin(4.16*t-2.17),.095*breath,.248*(side-slip)+.134*sin(2.8*t-1.09))

  for(let i=0;i<2;i++){
   const l=legs[i],s=l.sign,h=wing[i],wave=sin(t*3.28+s*1.25)
   const {collar,upper,elbow,forearm,wrist,cuff,tail,front,edging,skirt,hem,target,rot}=l
   // Keep one hand forward in guard and the other on the windward side.
   // The open arm brakes in a turn, then folds back to the hip on exit.
   const open=.182+.122*v+.086*rush+.544*brace+.31*up+.416*brake-.282*s*b+.114*jump
   const guard=i?.24+.341*rush+.134*dive:-.126-.119*thrust+.276*rush
   const spread=min(1.13,open+(i?.073:-.044)+.029*lift)
   const sweep=guard-.115*up-.253*brake-.109*s*b+.027*wave
   collar.rotation.set(sweep*.16,s*.075*v,s*.137*spread)
   upper.rotation.set(sweep,s*(.129*v+.062*brace),s*spread*.863,'ZYX')
   elbow.rotation.set(i?-.161-.122*up:-.481-.223*v-.224*up+.251*rush,s*(i?.054:.26),-.091*s,'ZXY')
   forearm.rotation.set(-.03-.118*brace,s*(.163+.233*v-.143*brace),.021*s)
   wrist.rotation.set(-.132-.187*brake+.064*lift,-.131*s,.105*s)
   aim(upper,free,i?.394+.187*v:-.354+.24*v,s*.131,s*(.337+.66*spread),'ZYX')
   aim(elbow,free,i?-.354:-1.078+.35*v,s*(i?.068:.422),-.159*s)
   aim(wrist,free,-.214,.255*s,.071*wave)
   aim(upper,seal,i?.362:-.484,i?.244:-.226,i?.272:.073,'ZYX')
   aim(elbow,seal,i?-.22:-1.16,i?.12:.646,i?.016:.204,'ZYX')
   aim(forearm,seal,-.067,-s*.339,.032)
   const pump=-s*stride*(.417+.262*run)
   const wide=.046+run*.078+.059*abs(lateral)*motion+.443*settle
   aim(collar,ground,.146*pump,s*.057*motion,s*.113*wide)
   aim(upper,ground,.89*pump+.032*breath+.249*settle,s*.063*motion,s*wide+.095*lateral*motion,'ZYX')
   aim(elbow,ground,-.136-.457*run-.108*motion-.11*settle+.16*pump,s*(.12-.082*run),s*.013)
   aim(forearm,ground,-.069*run,s*(.058+.154*run),s*.03)
   aim(wrist,ground,-.09-.078*run+.082*pump,s*.027,.036*wave)
   const drift=h.arm(.068+.157*wind+.129*brake+.124*free-.56*pump*ground+.054*wave)
   const silk=h.end(drift+.167*wind)
   const hang=mix(spread+.242*free,wide,ground)
   cuff.rotation.set(drift,s*.075*wind,-s*.534*hang)
   tail.rotation.set(silk+.089*sin(t*4.63+s),-.14*s*wake,s*(-.281*hang+.054*wave))
   target.copy(l.end);rot.identity()
   if(free>0){
    to.set(.014+s*(.151+.023*v),.119+(i?.226:.163)+.037*wave+.059*v,(i?.137:-.151)-v*(i?.176:.255)+.028*breath)
    target.lerp(to,free)
    rot.slerp(q.setFromEuler(angle.set((i?.281:.701)+.163*v+.057*wave,-.184*s,.05*s,'YXZ')),free)
   }
   let zStep=0,xStep=0,liftStep=0
   if(ground>0){
    const f=(phase+.5*i)%1,planted=f<duty
    const contact=min(1,f/duty),swing=sat((f-duty)/(1-duty))
    // Heel strike, flat contact, trailing toe and swing. Preserve the flat
    // shoe's world location through acceleration and steering, then blend
    // out the lock before the passing pose, never stretching the shin.
    const path=planted?1-2*contact:2*smooth(0,1,swing)-1-2*(1-duty)/duty*swing*(1-swing)*(1-2*swing)
    const footPitch=motion*(along+.184*abs(lateral))*(planted?.316*smooth(.741,1,contact)-.136*(1-smooth(0,.167,contact)):
      .316+.155*sin(pi*swing)-.452*smooth(.174,.854,swing))
    const angleY=(i?-.376:.097)+.246*lateral*motion
    liftStep=sin(pi*swing)**2*(.117+.152*run)*motion
    zStep=along*half*path;xStep=lateral*half*path
    const width=.108+.046*(1-motion)+.047*abs(lateral)*motion
    to.set(.018+s*width+xStep,0,-.048-.064*s*(1-motion)+zStep-.144*s*motion*lateral)
    if(l.stance&&motion>.12){
     const co=cos(turnStep),si=sin(turnStep),x=l.lock.x,z=l.lock.z
     l.lock.x=x*co-z*si+strafe*step;l.lock.z=z*co+x*si-forward*step
     const grace=planted?1:1-smooth(0,.29,swing)
     to.x+=limit(l.lock.x-to.x,.11)*grace
     to.z+=limit(l.lock.z-to.z,.11)*grace
    }
    l.stance=(planted||swing<.29)&&motion>.12
    l.lock.copy(to)
    const pivot=(footPitch<0?-.046:.204)*(1-cos(footPitch))+.106*sin(footPitch)
    to.x+=pivot*sin(angleY);to.z+=pivot*cos(angleY)
    const offset=floor?floor(to.x,to.z):0
    l.tilt=follow(l.tilt,limit(offset,.136),32)
    to.y=support(i,footPitch)+liftStep+l.tilt
    target.lerp(to,ground)
    rot.slerp(q.setFromEuler(angle.set(footPitch,angleY,0,'YXZ')),ground)
   }else l.stance=false
   // Independently delayed front pleats and rear train, driven by leg
   // clearance as well as wind. Hands and cloth no longer share a chain.
   const fold=-.657*max(0,zStep)-.731*liftStep-.14*settle
   const knee=h.front(fold)
   front.rotation.set(-.047+ground*fold+.014*wave-free*(i?.282:.082),-.046*s*wind,s*(.036+.063*wind)+.286*xStep)
   edging.rotation.set(.38*knee+.067*wind+.041*wave,.048*wave,.091*side+.117*xStep)
   const train=h.train(.064+.306*wind+.091*free-.546*min(0,zStep)+.038*wave+.094*brake)
   const flutter=h.tip(train)
   skirt.rotation.set(train+ground*motion*.09,-.082*s*wind-.149*side,s*(.062+.091*wind+.037*wave)+.33*xStep+.098*side)
   hem.rotation.set(ground*motion*.14+.723*flutter+.077*sin(4.122*t+1.69*s-1.01),.067*wave,.166*slip+s*.062*cos(t*3.78+s))
  }
  plant()
  if(secondary)dynamics.update(step,snap,groundMode?.48*run+.22*motion:raw,turnStep&&groundMode?turn*.62:bank,climb,turnStep,groundMode,ground,blade,controls.lift,floor)
  return controls
 }
 function anchor(out:T.Vector3){
  out.set(0,.203,-.084)
  for(let j:T.Object3D=head;j&&j!==mesh;j=j.parent)out.applyQuaternion(j.quaternion).add(j.position)
  return out
 }
 return {mesh,update,anchor,dynamics}
}
