import * as T from 'three'
import {society} from './retinue.ts'
import type {Role} from './retinue.ts'
import {ramp,beat} from './choreography.ts'

type Vec=T.Vector3
type Point=[number,number,number]
type Move='chase'|'slash'|'seal'|'dodge'|'fall'|'cruise'
export type FighterPose={
 side:number,mode:Move,progress:number,hand:number,seed:number,time:number,
 bank:number,dive:number,speed:number,hit:number,fresh?:boolean,knot?:Vec,belt?:Vec
}
const {min,max,sin,cos,abs,round}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const sat=(x:number)=>min(1,max(0,x))
// The cuffs are longer on the two scholars. Use the centre of each closed
// fist for the weapon socket, not the bone at the mouth of the sleeve.
const fist:Record<Role,Point>={
 General:[.562,1.003,.143],Oracle:[.549,1.023,.087],
 Elder:[.61,1.035,.079],Dancer:[.491,1.028,.141]
}
const broad=(id:Role)=>id==='Elder'||id==='Oracle'

// Make a compact vertex-animation atlas from the live town rig. The mesh is
// skinned only during baking. Using the same vertex IDs at both distances
// means there is no animation transition to hide when a rider gets closer.
export function combatRig(id:Role,ref:T.Mesh){
 const actor=society(id,ref)(),mesh=actor.mesh,g=mesh.geometry
 const {position,uv}=g.attributes
 const n=position.count,rows=Math.ceil(n/1024)
 const lookup=(s:string)=>mesh.skeleton.getBoneByName(id+'_'+s)!
 const chest=lookup('Cuirass'),head=lookup('Head'),neck=lookup('Neck')
 const arms=[-1,1].map(sign=>{
  const name=sign>0?'L':'R',upper=lookup(name+'Upper'),elbow=lookup(name+'Elbow'),sleeve=lookup(name+'Sleeve')
  const p=elbow.position.clone(),q=sleeve.position.clone()
  const a=p.length(),b=q.length()
  return {sign,upper,elbow,sleeve,p:p.normalize(),q:q.normalize(),a,b}
 })
 const soles=position.array
 const trim=new Float32Array(n*4)
 const right:number[]=[],left:number[]=[]
 const [fx,fy,fz]=fist[id]
 let knotAt=0,beltAt=0,knotError=Infinity,beltError=Infinity
 for(let i=0;i<n;i++){
  const x=soles[i*3],y=soles[i*3+1],z=soles[i*3+2],ax=abs(x)
  const nearKnot=x*x+(y-fy-.795)**2+(z+.122)**2
  const nearBelt=x*x+(y-fy+.017)**2+(z+.135)**2
  if(nearKnot<knotError){knotError=nearKnot;knotAt=i}
  if(nearBelt<beltError){beltError=nearBelt;beltAt=i}
  if(Math.hypot(ax-fx,y-fy,z-fz)<.086)(x<0?right:left).push(i)
  const wing=ramp(.158,.345,ax)*ramp(1.42,.93,y)*ramp(broad(id)?.497:.792,broad(id)?.657:.945,y)
  const braid=ramp(.247,.15,ax)*ramp(-.065,-.163,z)*ramp(1.797,1.439,y)*ramp(1.072,1.36,y)
  const tail=ramp(.925,.16,y)*max(ramp(-.035,-.23,z),ramp(.169,.389,ax))
  const skirt=tail*ramp(.076,.18,y)*(1-wing)
  const loose=wing*ramp(.094,.212,Math.hypot(ax-fx,y-fy,z-fz))
  const k=4*i
  trim[k]=braid;trim[k+1]=skirt;trim[k+2]=loose;trim[k+3]=ramp(.28,1.47,y)
 }
 // Target positions are in shoulder space in metres. Solve the two segments
 // exactly, with the elbow pointing down and away from the torso. A separate
 // sleeve rotation holds the long hanging cuffs clear of the hand seals.
 function armPose(a:typeof arms[number],offset:Point,whip:number){
  const {upper,elbow,sleeve,sign:s,p,q,a:l,b:m}=a
  const goal=V(...offset),d=max(.115,min(l+m-.003,goal.length()))
  const axis=goal.normalize(),pole=V(s*.85,-1,-.4)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const along=(l*l-m*m+d*d)/(2*d)
  const joint=axis.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(max(0,l*l-along*along)))
  const lower=axis.multiplyScalar(d).sub(joint).normalize()
  upper.quaternion.setFromUnitVectors(p,joint.normalize())
  elbow.quaternion.setFromUnitVectors(q,lower).premultiply(upper.quaternion.clone().invert())
  const turn=upper.quaternion.clone().multiply(elbow.quaternion)
  sleeve.rotation.set(.082+.16*whip,.095*s*whip,s*.102)
  if(broad(id))sleeve.quaternion.premultiply(turn.invert())
 }
 const chunks:Float32Array[]=[]
 const worker=new T.BufferGeometry()
 worker.setIndex(g.index)
 function sample(bend:number,twist:number,roll:number,r:Point,l:Point,sword:Point,fall=0){
  actor.pose(1.72,0,0,0,1,true,undefined,0,0,0,0,0,0)
  chest.rotation.set(bend,twist,roll,'YXZ')
  neck.rotation.set(-bend*.38,-twist*.40,-roll*.35,'YXZ')
  head.rotation.set(-bend*.39+.26*fall,-twist*.43,.06*twist-.22*roll,'YXZ')
  lookup('Sash').rotation.set(.11+.16*bend,.17*twist,.28*roll)
  armPose(arms[0],r,twist)
  armPose(arms[1],l,-twist)
  // Detach the stance only on a confirmed takedown. Never move the feet of
  // an airborne swordsman relative to the blade during a cut or an evade.
  if(fall>0){
   for(const sign of [-1,1]){
    const name=sign>0?'L':'R'
    lookup(name+'Thigh').rotation.x+=fall*(sign>0?.29:-.35)
    lookup(name+'Shin').rotation.x+=fall*(sign>0?.12:.42)
    lookup(name+'Foot').rotation.x+=fall*.38
   }
  }
  mesh.updateMatrixWorld(true)
  const p=new T.BufferAttribute(new Float32Array(n*3),3),v=V()
  for(let i=0;i<n;i++){
   mesh.applyBoneTransform(i,v.fromBufferAttribute(position,i))
   p.setXYZ(i,v.x,v.y,v.z)
  }
  worker.setAttribute('position',p)
  worker.computeVertexNormals()
  const norm=worker.getAttribute('normal'),texels=new Float32Array(4096*rows)
  for(let i=0;i<n;i++){
   const k=4*i
   texels[k]=p.getX(i);texels[k+1]=p.getY(i);texels[k+2]=p.getZ(i)
   // Three unsigned bytes fit exactly into the mantissa of a float.
   texels[k+3]=round(127.5*(1+norm.getX(i)))+256*round(127.5*(1+norm.getY(i)))+65536*round(127.5*(1+norm.getZ(i)))
  }
  function centroid(ids:number[]){
   const c=V()
   for(const j of ids)c.add(v.fromBufferAttribute(p,j))
   return c.multiplyScalar(1/ids.length)
  }
  const grip=centroid(right),palm=centroid(left).lerp(grip,.5)
  const knot=V().fromBufferAttribute(p,knotAt),belt=V().fromBufferAttribute(p,beltAt)
  const layer=chunks.length*rows
  chunks.push(texels)
  return {layer,grip,palm,knot,belt,blade:V(...sword).normalize()}
 }
 // Key coordinates describe the right and left wrists, then blade direction.
 const guard=sample(.15,-.08,0,[-.205,-.428,.176],[.206,-.413,-.166],[-.57,-.27,.8])
 const chase=sample(.525,.119,-.075,[-.218,-.244,-.428],[.206,-.26,.407],[-.54,.2,-.87])
 const drive=sample(.411,-.197,.054,[-.147,-.25,.423],[.223,-.283,-.354],[-.114,-.04,.995])
 const evadeLeft=sample(.30,.58,-.421,[-.447,-.226,.128],[.096,-.202,-.416],[-.886,.37,.27])
 const evadeRight=sample(.33,-.52,.412,[-.06,-.332,.254],[.474,-.169,.085],[-.18,.914,.38])
 // Different forearm lengths must meet at the knuckles, not inside each other.
 const gx=broad(id)?.024:id==='General'?.066:.084
 const px=id==='Oracle'?.037:id==='General'?.074:.061
 const gather=sample(.038,.035,0,[gx,-.164,.318],[-gx,-.121,.34],[-.317,.86,.338])
 const push=sample(.321,.025,-.013,[px,-.044,.526],[-px,-.027,.526],[0,.23,.98])
 const open=sample(.161,.005,.036,[-.343,-.076,.334],[.374,-.052,.316],[-.75,.57,.4])
 // Horizontal parry, drawing back over the sword shoulder, strike and cut.
 const windup=sample(.126,-.618,.113,[-.322,.052,-.214],[.102,-.075,.368],[-.875,.257,-.424])
 const cross=sample(.12,-.221,.137,[-.489,.062,.116],[.19,-.101,.361],[-.949,.209,.26])
 const strike=sample(.312,.26,-.099,[.048,-.064,.53],[.354,-.302,-.182],[.052,.03,.995])
 const across=sample(.39,.555,-.173,[.35,-.117,.352],[.318,-.38,-.158],[.912,-.204,.36])
 const high=sample(-.121,-.258,.086,[-.186,.364,.176],[.266,-.272,.326],[-.318,.934,-.235])
 const split=sample(.043,-.094,.053,[-.119,.252,.426],[.332,-.165,.203],[-.18,.764,.677])
 const chop=sample(.406,.14,-.121,[.08,-.104,.508],[.255,-.315,-.27],[.048,-.074,.996])
 const low=sample(.46,.21,-.065,[-.137,-.324,.312],[.22,-.37,-.25],[-.204,-.485,.86])
 // Reserve riders have their own habitual guard even while travelling as
 // one formation. The selected stance is also where each recovery ends.
 const watch=sample(.086,.19,-.033,[-.227,-.189,.228],[.165,-.371,-.127],[-.36,.93,.07])
 const reverse=sample(.259,-.178,.073,[-.223,-.392,-.259],[.267,-.247,.211],[-.403,.041,-.938])
 // A low reverse guard starts behind the hip. Guide the elbow out in
 // front first, so the path back from a cross cut clears the ribcage.
 const recover=sample(.26,.074,-.076,[-.306,-.181,.326],[.226,-.331,-.191],[-.667,.077,.755])
 const shock=sample(-.324,.225,.062,[-.443,.115,.138],[.445,.097,.032],[-.72,.656,.22],.16)
 const dropL=sample(-.353,.39,-.495,[-.364,.26,-.152],[.369,.256,.1],[-.73,.68,.083],.72)
 const dropR=sample(-.332,-.38,.491,[-.242,.319,.107],[.42,.209,-.074],[-.69,.622,.37],.68)
 const lost=sample(.533,.224,-.116,[-.251,.272,-.306],[.304,.322,-.232],[-.78,.223,-.466],1)
 const clips={
  cruise:[[0,guard],[1,guard]],
  chase:[[0,guard],[.31,chase],[.65,drive],[1,guard]],
  pursue:[[0,guard],[.43,drive],[.754,chase],[1,guard]],
  dodgeL:[[0,guard],[.33,evadeLeft],[.66,evadeLeft],[1,guard]],
  dodgeR:[[0,guard],[.33,evadeRight],[.66,evadeRight],[1,guard]],
  slashL:[[0,guard],[.275,windup],[.412,cross],[.56,strike],[.725,across],[1,guard]],
  slashBack:[[0,guard],[.275,windup],[.412,cross],[.56,strike],[.725,across],[.857,recover],[1,guard]],
  slashR:[[0,guard],[.29,high],[.451,split],[.56,chop],[.717,low],[1,guard]],
  seal:[[0,guard],[.113,open],[.328,gather],[.43,gather],[.56,push],[.662,push],[.79,open],[1,guard]],
  fallL:[[0,guard],[.182,shock],[.55,dropL],[1,lost]],
  fallR:[[0,guard],[.182,shock],[.55,dropR],[1,lost]]
 } as const
 const buffer=new Float32Array(chunks.length*rows*4096)
 for(let k=0;k<chunks.length;k++)buffer.set(chunks[k],k*rows*4096)
 const atlas=new T.DataTexture(buffer,1024,chunks.length*rows,T.RGBAFormat,T.FloatType)
 atlas.name=id+' · 御剑身法';atlas.needsUpdate=true
 chunks.length=0
 worker.dispose();mesh.skeleton.dispose();mesh.material.dispose()
 const hems=new T.BufferAttribute(trim,4)
 let owners=0
 function attach(target:T.BufferGeometry,capacity:number){
  target.setAttribute('position',position)
  target.setAttribute('normal',g.attributes.normal)
  target.setAttribute('uv',uv)
  target.setAttribute('clothCut',hems)
  for(const name of ['motionRow','motionWind','motionSway','motionCarry']){
   target.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage))
  }
  owners++
  const dispose=()=>{target.removeEventListener('dispose',dispose);if(--owners===0)atlas.dispose()}
  target.addEventListener('dispose',dispose)
 }
 function compile(shader){
  shader.uniforms.kataAtlas={value:atlas}
  shader.vertexShader=header+shader.vertexShader.replace('#include <beginnormal_vertex>',normalPass)
   .replace('#include <begin_vertex>',pointPass)
 }
 // A timed volley or a hit can interrupt a stroke already in flight. Keep
 // the outgoing sample on the fighter, never on a near/far instance slot.
 type Key=typeof guard
 type Track={time:number,clip:unknown,u:number,a:Key,b:Key,t:number,at:number,from:Key,to:Key,mix:number}
 const tracks=new WeakMap<FighterPose,Track>()
 const vector=V(),old=V(),arc=new T.Quaternion(),step=new T.Quaternion()
 function aim(v:Vec,a:Vec,b:Vec,t:number){
  // Constant angular rate even if the rider reverses the blade.
  arc.setFromUnitVectors(a,b)
  return v.copy(a).applyQuaternion(step.identity().slerp(arc,t))
 }
 function write(target:T.BufferGeometry,index:number,s:FighterPose,grip:Vec,tip:Vec,palm:Vec){
  const {mode,seed,hand}=s
  const ready=seed<.315?guard:seed<.637?watch:reverse
  const clip=mode==='fall'?(hand<0?clips.fallL:clips.fallR):
   mode==='slash'?(hand>0?clips.slashR:ready===reverse?clips.slashBack:clips.slashL):
   mode==='dodge'?(hand<0?clips.dodgeL:clips.dodgeR):
   mode==='chase'?(seed<.5?clips.chase:clips.pursue):mode==='seal'?clips.seal:clips.cruise
  const u=sat(s.progress)
  let k=1
  while(k+1<clip.length&&u>clip[k][0])k++
  const [low,start]=clip[k-1],[high,end]=clip[k]
  const a=start===guard?ready:start
  const b=mode==='cruise'?guard:end===guard?ready:end
  const z=(u-low)/(high-low)
  // Carry velocity across the impact frame. Ease only at the extremes.
  const through=mode==='slash'&&(k===3||k===4||clip===clips.slashBack&&k>4)
  const t=mode==='cruise'?.13+.105*sin(s.time*(1.26+seed*.52)+seed*28):
   z+(z*z*(3-2*z)-z)*(through?.18:.87)
  let track=tracks.get(s)
  if(!track){
   track={time:s.time,clip,u,a,b,t,at:-Infinity,from:a,to:b,mix:t}
   tracks.set(s,track)
  }
  const dt=s.time-track.time
  if(s.fresh||dt<0||dt>.215){
   track.at=-Infinity
  }else if(dt>0&&(track.clip!==clip||u+.055<track.u&&mode!=='cruise')){
   track.at=track.time;track.from=track.a;track.to=track.b;track.mix=track.t
  }
  track.time=s.time;track.clip=clip;track.a=a;track.b=b;track.t=t;track.u=u
  const {from,to,mix}=track
  let carry=ramp(mode==='fall'?.114:.172,0,s.time-track.at)
  // A resumed action must still hit the authoritative contact frame.
  if(carry>0&&(mode==='slash'||mode==='seal'))carry*=1-beat(u,.32,.551,.567,.79)
  const phase=s.time*(3.15+seed*1.53)+seed*39.426
  const hit=sat(s.hit)*(1-carry),speed=sat(s.speed)
  const fall=mode==='fall'?ramp(0,.52,u):0
  const dodge=mode==='dodge'?beat(u,.06,.41,.62,.961)*hand:0
  const snap=mode==='slash'?(beat(u,.053,.31,.414,.567)-beat(u,.524,.669,.78,1))*hand:0
  const palmWind=mode==='seal'?beat(u,.46,.61,.7,.933):0
  const sway=sin(phase)*.039+.074*s.bank+.042*dodge-.061*hit
  const lean=cos(phase*.74)*.033+.086*s.dive+.066*speed-.17*hit
  const drift=.052*sin(phase-.84)+.088*s.bank-.116*dodge+.108*snap
  const wind=.20+.48*speed+.21*abs(s.dive)+.271*palmWind+.19*hit
  const attrs=target.attributes
  attrs.motionRow.setXYZW(index,a.layer,b.layer,t,s.side)
  attrs.motionWind.setXYZW(index,phase,drift,wind,fall)
  attrs.motionSway.setXYZW(index,sway,lean,hit,snap)
  attrs.motionCarry.setXYZW(index,from.layer,to.layer,mix,carry)
  const socket=(out:Vec,key:'grip'|'palm'|'knot'|'belt',y:number)=>{
   out.lerpVectors(a[key],b[key],t)
   if(carry>0)out.lerp(old.lerpVectors(from[key],to[key],mix),carry)
   const h=ramp(.28,1.47,y)
   out.x+=sway*h;out.z+=lean*h
  }
  socket(grip,'grip',fy)
  socket(palm,'palm',fy)
  if(s.knot)socket(s.knot,'knot',position.getY(knotAt))
  if(s.belt)socket(s.belt,'belt',position.getY(beltAt))
  aim(vector,a.blade,b.blade,t)
  if(carry>0){
   aim(old,from.blade,to.blade,mix)
   aim(vector,vector,old,carry)
  }
  tip.copy(grip).addScaledVector(vector,1.705)
 }
 function flush(target:T.BufferGeometry){
  target.attributes.motionRow.needsUpdate=target.attributes.motionWind.needsUpdate=target.attributes.motionSway.needsUpdate=target.attributes.motionCarry.needsUpdate=true
 }
 return {attach,compile,write,flush}
}

const header=`
 uniform highp sampler2D kataAtlas;
 attribute vec4 clothCut,motionRow,motionWind,motionSway,motionCarry;
 varying float dye;
 vec4 poseTexel(float layer){
  return texelFetch(kataAtlas,ivec2(gl_VertexID&1023,(gl_VertexID>>10)+int(layer)),0);
 }
 vec3 unpackPoseNormal(float f){
  float z=floor(f/65536.);
  f-=z*65536.;
  float y=floor(f/256.);
  return vec3(f-y*256.,y,z)/127.5-1.;
 }
`
const normalPass=`
 vec4 strikeA=poseTexel(motionRow.x);
 vec4 strikeB=poseTexel(motionRow.y);
 vec3 objectNormal=mix(unpackPoseNormal(strikeA.w),unpackPoseNormal(strikeB.w),motionRow.z);
 vec3 riderPosition=mix(strikeA.xyz,strikeB.xyz,motionRow.z);
 if(motionCarry.w>0.){
  vec4 prevA=poseTexel(motionCarry.x),prevB=poseTexel(motionCarry.y);
  riderPosition=mix(riderPosition,mix(prevA.xyz,prevB.xyz,motionCarry.z),motionCarry.w);
  vec3 priorNormal=mix(unpackPoseNormal(prevA.w),unpackPoseNormal(prevB.w),motionCarry.z);
  objectNormal=mix(objectNormal,priorNormal,motionCarry.w);
 }
 dye=motionRow.w;
`
const pointPass=`
 vec3 transformed=riderPosition;
 transformed.xz+=motionSway.xy*clothCut.w;
 float braid=clothCut.x,hem=clothCut.y,cuff=clothCut.z;
 float lag=motionWind.x-3.8*(1.-position.y);
 float wind=motionWind.z,drift=motionWind.y,drop=motionWind.w;
 float whisper=sin(lag+2.4*position.x-.45);
 float edge=cos(lag*1.28-position.x*7.);
 // Hair streams backwards on a dive. The lower layers respond a fraction
 // later, with progressively greater lift on a hit or a free fall.
 transformed.x+=drift*(braid*.91+hem*.65+cuff*.43)
    +whisper*(.031*braid+.023*hem+.019*cuff);
 transformed.z-=wind*(.194*braid+.218*hem+.083*cuff)
    +edge*(.022*braid+.031*hem+.019*cuff);
 transformed.y+=hem*(.074*wind+.034*whisper+.092*drop)
    +braid*(.116*wind+.073*edge+.177*drop)
    +cuff*(.028*wind+.034*edge+.115*drop+.055*sign(position.x)*motionSway.w)
    +motionSway.z*(.054*hem+.096*braid+.069*cuff);
`

