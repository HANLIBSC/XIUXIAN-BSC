import * as T from 'three'
import {outerPose} from './procession.ts'
import {beat,cycleLength,leg,reception} from './choreography.ts'
import {bridgeLevel,wings} from './citadel.js'

const {sin,cos,PI,abs,min,max,round,floor}=Math
const V=(a=0,b=0,c=0)=>new T.Vector3(a,b,c)
const sat=x=>max(0,min(1,x))
function ease(lo,hi,x){const a=sat((x-lo)/(hi-lo));return a*a*(3-2*a)}
// In the fitted coordinate system, the floor is zero and each crown is at 2 m.
// Shoulder, elbow, wrist and belt measurements belong to these four meshes.
const tailor={
 General:{root:0,neck:1.545,y:1.47,x:.21,ex:.362,ey:1.247,wx:.531,wy:1.066,waist:.981,dress:.081,h:2.27},
 Oracle:{root:0,neck:1.599,y:1.538,x:.157,ex:.343,ey:1.304,wx:.523,wy:1.097,waist:1.083,dress:.073,h:2.02},
 Elder:{root:0,neck:1.587,y:1.51,x:.188,ex:.367,ey:1.315,wx:.554,wy:1.133,waist:.989,dress:.079,h:2.13},
 Dancer:{root:0,neck:1.614,y:1.554,x:.161,ex:.319,ey:1.292,wx:.475,wy:1.061,waist:1.07,dress:.094,h:2.09}
}
const jobs=['General','Oracle','Elder','Dancer'] as const
export type Role=typeof jobs[number]

// Keep welded sleeve edges together, including UV splits in Meshy exports.
// Read each source through BufferAttribute so packed and interleaved layouts agree.
function costume(g:T.BufferGeometry,def,bones){
 const broad=def===tailor.Oracle||def===tailor.Elder
 const lowCut=broad?.49:def.wy-.248
 const raw=g.getAttribute('position'),n=raw.count
 let minY=9,maxY=-9
 for(let i=0;i<n;i++){let h=raw.getY(i);minY=min(h,minY);maxY=max(h,maxY)}
 const f=2/(maxY-minY),p=new Float32Array(n*3)
 const idx=g.index.array,represent=new Int32Array(n),welded=new Map()
 const arm=new Float32Array(n),avg=new Float32Array(n),deg=new Uint16Array(n),edges=[]
 for(let i=0;i<n;i++){
  const x=raw.getX(i)*f-def.root,y=(raw.getY(i)-minY)*f,z=raw.getZ(i)*f
  p[3*i]=x;p[3*i+1]=y;p[3*i+2]=z
  const key=(round(x*28000)*65536+round(y*28000))*65536+round(z*28000)
  if(!welded.has(key))welded.set(key,i)
  represent[i]=welded.get(key)
  const slide=ease(def.y,def.ey,y),w=def.x*.67+slide*def.dress
  const under=ease(lowCut,broad?.713:def.wy-.118,y)
  const cape=def===tailor.General?ease(-.065,-.023,z)+ease(1.283,1.484,y)*(1-ease(-.065,-.023,z)):1
  const wide=broad?ease(1.338,.924,y):0
  const threshold=w+wide*.085
  arm[i]=ease(threshold-.058-wide*.052,threshold+.061+wide*.045,abs(x))*ease(def.y+.117,def.y-.062,y)*under*cape
 }
 for(let j=0;j<idx.length;j+=3){
  for(let k=0;k<3;k++){
   const a=represent[idx[j+k]],y=p[3*a+1]
   if(y<lowCut||y>def.y+.119)continue
   if(arm[a]===0&&abs(p[3*a])<.045)continue
   edges.push(a,represent[idx[j+(k+1)%3]],represent[idx[j+(k+2)%3]])
   deg[a]+=2
  }
 }
 for(let j=0;j<10;j++){
  avg.fill(0)
  for(let k=0;k<edges.length;k+=3)avg[edges[k]]+=arm[edges[k+1]]+arm[edges[k+2]]
  for(let a=0;a<n;a++)if(deg[a])arm[a]=.36*arm[a]+.64*avg[a]/deg[a]
 }
 const joints=new Uint16Array(4*n),weights=new Float32Array(4*n)
 let k=0
 function add(b,w){
  if(w<.00001)return
  for(let i=k;i<k+4;i++)if(w>weights[i]){
   for(let j=k+3;j>i;j--){weights[j]=weights[j-1];joints[j]=joints[j-1]}
   weights[i]=w;joints[i]=bones.get(b);return
  }
 }
 for(let i=0;i<n;i++){
  const x=p[3*i],y=p[3*i+1],z=p[3*i+2],side=x>0?'L':'R'
  k=4*i
  const a=arm[represent[i]],trunk=1-a
  const joint=ease(def.ey-.114,def.ey+.105,y+.43*max(0,def.ex-abs(x)))
  const sleeve=broad?ease(def.wy+.123,def.wy-.213,y+.49*(abs(x)-def.wx))*ease(def.wx+.054,def.wx-.064,abs(x)):ease(def.wy+.114,def.wy-.167,y)*ease(.188,.308,abs(x))
  const shoulder=ease(def.y-.12,def.y+.04,y)*ease(def.x+.1,def.x-.01,abs(x))
  add(side+'Upper',a*joint*(1-shoulder))
  add(side+'Clavicle',a*joint*shoulder)
  add(side+'Elbow',a*(1-joint)*(1-sleeve))
  add(side+'Sleeve',a*(1-joint)*sleeve)
  const hood=ease(def.neck-.022,def.neck+.145,y)
  const ribs=ease(def.waist-.013,def.waist+.307,y)
  const drape=ease(def.waist-.08,.383,y)*ease(.095,.38,y)*ease(.079,.297,max(abs(x),-z*1.26))
  const neck=ease(def.neck+.034,def.neck+.145,y)
  add('Head',trunk*hood*neck)
  add('Neck',trunk*hood*(1-neck))
  add('Cuirass',trunk*ribs*(1-hood))
  const belt=ease(.67,.947,y),legShare=trunk*(1-ribs)*(1-belt)
  add('Pelvis',trunk*(1-ribs)*belt)
  // The oracle wears a continuous skirt. Blend the centre seam across
  // both legs. On the captain, isolate the outer mantle from the boots.
  const mantle=def===tailor.General
  const back=max(ease(-.025,-.204,z),ease(.17,.426,abs(x)))
  const skirt=def===tailor.Oracle?1:mantle?back*ease(.076,.114,y):ease(.098,.358,y)
  const draping=skirt*(1-ease(.349,.785,y))
  const train=min(.76,drape*(mantle?back:.42))
  add('Sash',legShare*(1-draping)*train)
  add('Skirt',legShare*draping)
  const foot=ease(.29,.115,y),thigh=ease(.358,.622,y)
  const left=ease(-.076,.076,x)
  for(const leg of ['L','R']){
   const w=legShare*(1-draping)*(1-train)*(leg==='L'?left:1-left)
   add(leg+'Thigh',w*thigh)
   add(leg+'Shin',w*(1-thigh-foot))
   add(leg+'Foot',w*foot)
  }
  const total=weights[k]+weights[k+1]+weights[k+2]+weights[k+3]
  for(let j=k;j<k+4;j++)weights[j]/=total
 }
 const fitted=new T.BufferGeometry()
 fitted.setAttribute('position',new T.BufferAttribute(p,3));fitted.setIndex(g.index)
 for(const name of ['normal','uv','tangent','color'])if(g.hasAttribute(name))fitted.setAttribute(name,g.getAttribute(name))
 fitted.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 fitted.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 fitted.computeBoundingSphere()
 fitted.boundingSphere.radius*=1.44
 return fitted
}

// Build the two levels of detail once. Each actor owns a skeleton and individual timing.
export function society(id:Role,base:T.Mesh,low?:T.Mesh){
 const def=tailor[id],broad=id==='Elder'||id==='Oracle'
 const bones=new Map<string,number>(),rest=[],parents=[],names=[]
 function add(name,parent,x,y,z){
  const index=names.length
  bones.set(name,index);rest.push(V(x,y,z));names.push(name);parents.push(parent)
  return index
 }
 const origin=add('Root',-1,0,0,0)
 const pelvis=add('Pelvis',origin,0,.923,0)
 const torso=add('Cuirass',pelvis,0,def.waist,-.014)
 const neck=add('Neck',torso,0,def.neck-.045,.018)
 const head=add('Head',neck,0,def.neck+.046,.029)
 const lower=add('Sash',pelvis,0,def.waist-.091,-.092)
 const skirt=add('Skirt',origin,0,0,0)
 const pairs=[-1,1].map(sign=>{
  const name=sign>0?'L':'R'
  const thigh=add(name+'Thigh',origin,sign*.152,.923,0)
  const shin=add(name+'Shin',thigh,sign*.152,.506,0)
  const foot=add(name+'Foot',shin,sign*.152,.089,0)
  const clavicle=add(name+'Clavicle',torso,sign*.047,def.y-.04,0)
  const upper=add(name+'Upper',clavicle,sign*def.x,def.y,0)
  const elbow=add(name+'Elbow',upper,sign*def.ex,def.ey,.016)
  const sleeve=add(name+'Sleeve',elbow,sign*def.wx,def.wy,.028)
  const p=rest[elbow].clone().sub(rest[upper]).normalize()
  const r=rest[sleeve].clone().sub(rest[elbow]).normalize()
  return {upper,elbow,sleeve,p,r,sign,thigh,shin,foot,clavicle}
 })
 const far=costume((low||base).geometry,def,bones)
 let fine=low?null:far
 return function cast(tint=0xffffff){
  const coat=(base.material as T.MeshStandardMaterial).clone()
  coat.color.multiply(new T.Color(tint));coat.roughness=.815;coat.metalness=id==='General'?.29:.076
  if(coat.map)coat.map.anisotropy=4
  const mesh=new T.SkinnedMesh(far,coat);mesh.name=id
  const rig:T.Bone[]=[]
  for(let i=0;i<names.length;i++){
   const b=new T.Bone();rig.push(b);b.name=id+'_'+names[i]
   let k=parents[i]
   if(k>=0){b.position.subVectors(rest[i],rest[k]);rig[k].add(b)}
   else{b.position.copy(rest[i]);mesh.add(b)}
  }
  mesh.bind(new T.Skeleton(rig));mesh.boundingSphere=far.boundingSphere.clone()
  const axis=V(),target=V(),q=new T.Quaternion()
  const scholar=id==='Elder',dancer=id==='Dancer',oracle=id==='Oracle'
  const pace=scholar?.82:dancer?1.11:oracle?.94:1
  function pose(time,phase,attend,look,flight,detail=true,travel?:number,bow=attend,draw=0,cast=0,settle=0,bank=0,dive=0){
   mesh.geometry=detail?(fine??=costume(base.geometry,def,bones)):far
   const t=time*pace+phase,breath=sin(t*1.69+.19*sin(t*.78)),shift=sin(.76*t+.37*sin(t*.41))
   const air=flight,ground=1-air,walk=travel===undefined?0:1
   const stride=(travel??0)*2*PI/cycleLength,step=walk*cos(stride),press=walk*sin(stride)
   const greeting=attend*ground*(1-.62*walk)
   const salute=greeting*(broad?.59:id==='General'?.82:1)
   // Riders look into turns and move the windward sleeve away from
   // the torso. Their feet use the original support points in every pose.
   const lean=bank*air,plunge=dive*air
   const turn=look*ground,sideShift=.017*shift+.037*press-.034*lean
   const wind=sin(t*2.63-.53*breath)
   const sink=.014*bow*ground+walk*(.039+.017*cos(2*stride))+air*(.045+.014*wind+.049*draw+.021*settle+.047*plunge)
   const hipZ=-.025*bow*ground+.01*air-.018*draw+.035*cast-.046*plunge
   rig[pelvis].position.set(sideShift,.923-sink,hipZ)
   rig[pelvis].rotation.set(.026*air,-.064*step+.046*turn-.11*draw+.093*cast,.028*press+.016*shift+.043*lean,'YXZ')
   const bend=.018+.015*breath+bow*ground*(scholar?.247:.164)+walk*.059+air*(.213+.038*wind)-.196*draw+.092*cast-.088*settle+.181*plunge
   const twist=.038*shift+.179*turn+.152*step-.231*draw+.224*cast-.087*lean
   rig[torso].rotation.set(bend,twist,-.03*shift-.056*press+.051*air*wind+.081*draw-.12*cast+.116*lean,'YXZ')
   const gaze=.069*sin(t*.83)+.61*turn-.079*step+.281*draw-.24*cast-.151*lean
   const nod=-bend*(air?.79:.38)+.078*bow*ground+.025*sin(t*1.23)
   rig[neck].rotation.set(nod*.44,gaze*.41,.016*shift,'YXZ')
   rig[head].rotation.set(nod*.56,gaze*.59,-.013*breath+.032*press-.021*air*wind-.057*lean,'YXZ')
   rig[lower].rotation.set(.02*shift+.145*air+.08*cast+.131*plunge,.048*breath+.059*step,.027*sin(t*2.3-.71)+.032*press-.142*lean)
   // A full-length hem spans both legs. Drive it from the passing knee
   // instead of stretching the connected centre panel between two ankles.
   const pass=walk*(1-cos(2*stride-.59))*.5
   rig[skirt].position.set(.021*press,oracle?0:.016*pass,(id==='General'?-.051:.048)*pass)
   rig[skirt].rotation.set(0,-.184*step+.038*press,0)
   if(oracle)rig[skirt].scale.z=1+.133*abs(step)
   const moment=(t+81)%8.1
   const explain=beat(moment,.43,1.89,2.47,4.36)*(1-greeting)*ground*(1-walk)
   for(const {upper,elbow,sleeve,p,r,sign:s,thigh,shin,foot,clavicle}of pairs){
    leg(rig[thigh],rig[shin],rig[foot],s,sideShift,sink,hipZ,travel)
    const lead=(oracle||dancer?s===1:s===-1)
    const reply=explain*(lead?(dancer?.94:oracle?.56:scholar?.35:.12):dancer?.28:.05)
    const release=lead?cast:0,brace=lead?0:cast
    const open=.33*s*lean-.148*plunge+(broad?.465:.17)+.044*sin(t*1.43+s)+air*(.41+.103*wind+s*.15)
    const sweep=s*.38*(step*.85+press*.58)-.34*plunge-.187*s*lean
    rig[clavicle].rotation.set(-.032*breath,-s*(.058*salute+.092*release+.032*sweep),s*(.037*breath+.064*reply+.108*release))
    const u=rig[upper],v=rig[elbow],w=rig[sleeve]
    axis.set(s*(open+.221*reply+.17*salute-.38*release+.19*draw),-1+.787*release,
     .021+.61*salute+.405*reply-.413*air+sweep+1.5*release-.44*brace+.57*draw).normalize()
    u.quaternion.setFromUnitVectors(p,axis)
    // Solve forearm in shoulder space, then remove the upper-arm rotation.
    target.set(s*((broad?.31:.096)+.038*shift+air*.37-(broad?1.36:.91)*salute+.29*reply-.62*release-.85*draw),
      -.91+salute*1.28+reply*(dancer?1.52:1.14)+.92*draw+1.24*release+.24*brace,
      .284+.48*salute+.511*reply-.57*air+sweep+1.34*release+1.09*draw).normalize()
    v.quaternion.setFromUnitVectors(r,target).premultiply(q.copy(u.quaternion).invert())
    w.rotation.set(.054*breath+.113*air-.097*sweep+.119*settle,.059*sin(t*1.19+s),s*.057*cos(t*1.427-.63)-.194*lean)
    if(broad){
     w.rotation.x+=.092*salute+.1*reply+.156*air+.203*release
     w.rotation.z+=s*(.196+.52*salute-.33*reply-.24*air)
     w.quaternion.premultiply(q.copy(u.quaternion).multiply(v.quaternion).invert())
    }
   }
  }
  return {mesh,pose,height:def.h}
 }
}

export function retinue(scene,ensemble,part,glow){
 const table=new Map()
 for(const id of jobs){
  const original=ensemble.get(id)
  if(original?.geometry)table.set(id,society(id,original,ensemble.get(id+'Low')))
 }
 const crew=[]
 let serial=0
 const shade=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
 varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.043,.057,.076,.433*pow(max(0.,1.-dot(v,v)),2.));}`})
 const disc=new T.PlaneGeometry(1.31,.93).rotateX(-PI*.5)
 function officer(id:Role,x,y,z,yaw,tint=0xffffff,route=0){
  if(!table.has(id))return
  const actor=table.get(id)(tint),root=new T.Group()
  root.name='Court_'+id;root.add(actor.mesh)
  root.position.set(x,y,z);root.rotation.y=yaw
  actor.mesh.scale.setScalar(actor.height*.5)
  scene.add(root)
  if(route){
   // Keel points along local -Z, whereas the Meshy riders face +Z.
   const sword=part('Keel')
   sword.rotation.y=PI;sword.scale.setScalar(.789)
   sword.position.y=-.029;root.add(sword)
  }else{
   const sh=new T.Mesh(disc,shade)
   sh.position.y=.011;root.add(sh)
  }
  crew.push({actor,root,route,lens:outerPose(actor.mesh,35,96),response:reception(),last:-1,phase:(++serial)*2.39996,x,y,z,yaw})
 }
 // Place the soles on individual stair treads, not on the sloped collision ramp.
 function bridge(role:Role,side,z,yaw,tint=0xffffff){
  const stride=156/144,step=floor((-z-198)/stride)
  z=-198-(step+.5)*stride
  officer(role,309+side*3.88,bridgeLevel(z)+.006,z,-side*yaw,tint)
 }
 for(const side of [-1,1]){
  bridge('General',side,-254,.69,side>0?0xfff1df:0xfffaf2)
  bridge(side>0?'Oracle':'Elder',side,-304+side*.86,.82)
  bridge(side>0?'Dancer':'General',side,-329,.56,side>0?0xffded9:0xe5f9ff)
  officer('General',309+side*2.94,142.006,-356.4,-side*.48)
 }
 const pairs=['Oracle','General','Elder','Dancer','Dancer','Oracle'] as const
 for(const [i,[x,y,z,w,d]] of wings.entries()){
  const side=x<309?-1:1
  officer(pairs[i],x+side*w*.162,y+.018,z+d*.5-3.012,-side*.59)
 }
 // Ellipses have opposite winding on the two flanks. The lower courier stays
 // above river traffic, outside the approach line of the player's sword.
 officer('Dancer',276,169,-292,0,0xffdad1,1)
 officer('Oracle',344,172,-292,0,0xc6fbff,2)
 officer('Dancer',4,34,21,0,0xccdcff,3)
 officer('General',309,201,-329,0,0xfde2bb,4)
 const c=V()
 return (t,s,p,low)=>{
  for(const a of crew){
   const {root,route,phase,actor}=a
   if(route){
    let h=t*(route===3?.26:route===4?.156:.317)+phase
    const side=route===1?-1:1
    const rx=route===3?24:route===4?94:18,rz=route===3?19:route===4?32:45
    root.position.set(a.x+side*rx*cos(h),a.y+sin(h*2+phase)*2.1,a.z+rz*sin(h))
    root.rotation.set(-.048*cos(h*2+phase),Math.atan2(-side*rx*sin(h),rz*cos(h)),-.128*side,'YXZ')
   }
   c.set(p.x,p.y,p.z).sub(root.position)
   const range=c.length()
   const reach=(route?367:301)*(low?.74:1)
   root.visible=range<reach
   if(!root.visible)continue
   const here=ease(13,4,range)*(1-ease(3,7,abs(c.y)))
   const yaw=Math.atan2(c.x,c.z)-a.yaw
   const angle=Math.atan2(sin(yaw),cos(yaw))
   const greet=here*ease(2.42,1.05,abs(angle))
   if(t-a.last>.5)a.response.reset()
   const cue=a.response.update(t-a.last,greet,angle)
   a.last=t
   const bank=route?root.rotation.z*3.4+.22*sin(t*1.1+phase):0
   const dive=route?.27-.21*cos(t*1.3+phase):0
   actor.pose(t,phase,cue.clasp,cue.turn,route?1:0,a.lens.detail(range,low),undefined,cue.bow,0,0,0,bank,dive)
   a.lens.finish(range,reach)
  }
 }
}

