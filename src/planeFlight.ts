import {planeHit,planeFloor,planeCeiling} from './planeGround.js'
const {min,max,cos,sin,hypot,abs,exp,ceil}=Math
export function swim(p,dt,keys,vertical,announce){
 const r=k=>Number(keys.has(k)),boost=r('ShiftLeft')||r('ShiftRight')
 const i=p.zone
 p.yaw+=dt*(p.walk?2*(r('ArrowLeft')-r('ArrowRight')):1.5*(r('KeyA')-r('KeyD')))
 const c=cos(p.yaw),s=sin(p.yaw)
 const f=r('KeyW')-r('KeyS')*(p.walk?1:.66),l=p.walk?r('KeyD')-r('KeyA'):0
 const v=p.walk?(boost?6.45:2.92)/max(1,hypot(f,l)):boost?28:8.5
 p.forward+=(v*f-p.forward)*(1-exp(-dt*(p.walk?17:7)))
 p.strafe+=(v*l-p.strafe)*(1-exp(-dt*17))
 p.v=p.walk?hypot(p.forward,p.strafe):p.forward
 const target=p.walk?0:(r('Space')-r('KeyQ'))*(boost?32:10)
 vertical+=(target-vertical)*(1-exp(-dt*8))
 const n=ceil(max(1,abs(vertical)*dt*2.5,abs(p.v)*dt*2.5))
 for(let j=0;j<n;j++){
  const x=p.x+(p.strafe*c-p.forward*s)*dt/n,z=p.z-(p.forward*c+p.strafe*s)*dt/n
  const floor=planeFloor(i,x,z),roof=planeCeiling(i,x,z)-2.84
  const next=p.walk?floor:min(roof,max(floor+.92,p.y+vertical*dt/n))
  const blocked=(x,y,z)=>planeHit(i,x,y,z)||(!p.hidden&&(planeHit(i,x+2.18*s,y+.4,z+2.18*c)||planeHit(i,x-2.18*s,y+.4,z-2.18*c)))
  if(!blocked(x,next,z)&&(!p.walk||abs(next-p.y)<.68)){
   p.x=x;p.y=next;p.z=z
   if(!p.walk&&target<0&&next<=floor+.93){p.y=floor;p.walk=p.hidden=true;p.forward=p.v=0;announce('已落地 · P 唤剑');return 0}
  }else if(!p.walk){
   if(!blocked(x,p.y,z)){p.x=x;p.z=z}
   else if(!blocked(p.x,next,p.z)&&abs(next-p.y)<1.8)p.y=next
   else vertical=0
  }
 }
 return p.walk?0:vertical
}
