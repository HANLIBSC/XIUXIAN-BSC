import * as T from 'three'
import {cohort,formation} from './battle.js'
import {randomAt,roofAt,coastHeight} from './geography.js'

const {min,max,exp,sin,cos,abs,floor,hypot}=Math
export const sat=(u:number)=>Math.max(0,Math.min(1,u))
export function ease(a:number,b:number,t:number){
 const u=sat((t-a)/(b-a))
 return u*u*(3-2*u)
}
const V=()=>new T.Vector3()
export const fallTime=1.72

// Only visual memory lives here. Slots never pick their own casualties.
// Every authoritative wound and every target refers to a squad + member.
export class Fighter extends T.Vector3{
 side:number;index:number;seed:number;role:number;size:number
 visible=false;drawn=false;fresh=true;time=-1;pace=0;speed=0;hit=0
 yaw=0;bank=0;dive=0;hand=1;progress=0;mode='cruise';mark=-1;volley=false
 grip=V();tip=V();palm=V();knot=V();belt=V();velocity=V();before=V()
 rotation=new T.Quaternion()
 tilt=new T.Euler(0,0,0,'YXZ')
 previousMode='';previousProgress=0
 impact=-1;start=V();impulse=V();spin=0;touch=0;impactPose=V()
 launchAt=-100;launch=V();slashAt=-100;slashPoint=V()
 constructor(side:number,j:number,seed:number){
  super()
  this.side=side;this.index=j;this.seed=randomAt(seed,j,side+6327)
  this.role=(j+side*2+floor(j/8))%4
  this.size=(j%cohort===0?1.135:1)*(.94+.127*this.seed)
 }
 get dt(){return this.pace}
 begin(t:number){
  this.before.copy(this)
  this.previousMode=this.mode;this.previousProgress=this.progress
  this.fresh=!this.visible||this.time<0||t<this.time||t-this.time>.21
  this.pace=t-this.time;this.time=t
  this.drawn=false;this.hit=0;this.mark=-1;this.volley=false;this.mode='cruise';this.progress=0
 }
 orient(){
  const dt=this.pace
  if(this.fresh){
   this.velocity.set(0,0,0);this.speed=.4;this.slashAt=-100
  }else if(dt>.00001){
   this.velocity.subVectors(this,this.before).multiplyScalar(1/dt).clampLength(0,57)
   this.speed+=(sat(this.velocity.length()/23)-this.speed)*(1-exp(-dt*12))
  }
  const breath=this.time*(1.41+this.seed*1.21)+this.seed*18
  this.tilt.set(this.dive+.039+.035*cos(breath),this.yaw,this.bank+.027*sin(breath),'YXZ')
  this.rotation.setFromEuler(this.tilt)
  this.visible=true
 }
}

type Casualty={at:number,opponent:number,source?:any}
const temp=V(),away=V()
function struck(a:Fighter,b,c:Casualty,t:number,atlas){
 const age=t-c.at,k=a.seed
 if(a.impact!==c.at){
  // Evaluate at contact, even on the first frame after a network update.
  formation(b,a.side,a.index,c.at,a)
  a.start.copy(a);a.impact=c.at;a.impactPose.set(a.yaw,a.bank,a.dive)
  formation(b,a.side,a.index,max(0,c.at-.054),temp)
  a.impulse.subVectors(a,temp).multiplyScalar(1/.054).clampLength(0,19).multiplyScalar(.27)
  if(c.source)temp.copy(c.source)
  else if(c.opponent>=0)formation(b,1-a.side,c.opponent,c.at,temp)
  else temp.set(b.x+(a.side?-1:1)*34,b.y+32,b.z)
  away.subVectors(a,temp);away.y=0
  if(away.lengthSq()<.01)away.set(a.side?1:-1,0,0)
  away.normalize()
  a.impulse.addScaledVector(away,5.3+k*3)
  a.impulse.y=2.7+k*2.1
  a.hand=k<.5?-1:1
  a.spin=Math.atan2(-away.x,-away.z)
  // Test the curved path for roofs instead of clamping to the ground
  // every frame (a high eave must never throw someone back upwards).
  a.touch=fallTime
  for(let i=1;i<=24;i++){
   const h=i*fallTime/24
   temp.copy(a.start).addScaledVector(a.impulse,(1-exp(-h*1.68))/1.68)
   temp.y-=7.75*h*h
   if(temp.y<max(coastHeight(temp.x,temp.z),roofAt(temp.x,temp.z,atlas))+2){
    a.touch=max(.22,(i-1)*fallTime/24);break
   }
  }
 }
 a.hand=k<.5?-1:1
 const u=sat(age/a.touch)
 a.mode='fall';a.progress=u;a.mark=c.opponent
 a.copy(a.start).addScaledVector(a.impulse,(1-exp(-age*1.68))/1.68)
 a.y-=7.75*age*age
 const blend=ease(0,.29,u)
 const yaw=a.spin+a.hand*.12-a.impactPose.x
 a.yaw=a.impactPose.x+blend*Math.atan2(sin(yaw),cos(yaw))+a.hand*u*(.5+k*.84)
 a.hit=(1-ease(.043,.39,age))
 a.bank=(1-blend)*a.impactPose.y+a.hand*(.29*ease(0,.23,u)+u*u*(1.58+k*.87))
 a.dive=(1-blend)*a.impactPose.z-.61*ease(0,.17,u)+.95*ease(.17,.82,u)
}

export function battleMotion(){
 const fighters:Fighter[][]=[[],[]],losses:Map<number,Casualty>[]=[new Map(),new Map()]
 let lastId='',lastT=-1
 function frame(b,t,atlas){
  // A packet can arrive slightly ahead of the interpolated local clock.
  // Keep the rider visible up to contact, just as for a player cast.
  const cut=lastId!==b.id||t<lastT-.001||abs(t-lastT)>.35
  lastId=b.id;lastT=t
  for(const m of losses)m.clear()
  for(const [s,j,at,opponent=-1] of b.falls||[]){
   if(t-at<fallTime)losses[s].set(j,{at,opponent})
  }
  for(const cast of b.casts||[])if(cast.move==='sword'&&t-cast.t<.71+fallTime){
   for(let n=0;n<cast.hit;n++)losses[1-cast.side].set(cast.to-n,{at:cast.t+.71,opponent:-1,source:cast})
  }
  for(let s=0;s<2;s++){
   const team=b.teams[s],row=fighters[s]
   if(cut)row.length=0
   for(let j=0;j<team.size;j++){
    const a=row[j]??(row[j]=new Fighter(s,j,b.seed))
    const down=team.line[floor(j/cohort)]<=j%cohort,c=down&&losses[s].get(j)
    if(down&&!c){a.visible=false;a.drawn=false;continue}
    a.begin(t)
    if(c&&t>=c.at){
     struck(a,b,c,t,atlas)
     if(a.progress>=1){a.visible=false;continue}
    }else{
     formation(b,s,j,t,a)
    }
    a.orient()
   }
   row.length=team.size
  }
  return fighters
 }
 return {frame,fighters}
}
