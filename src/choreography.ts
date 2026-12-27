// Distances are measured on the 2 m fitting mannequin. Advance the gait by
// distance, so animation rate follows the path even when the scene skips frames.
const {sin,cos,PI,min,max,floor,atan2,hypot}=Math
export const cycleLength=1.065
export function ramp(a:number,b:number,x:number){
 const t=max(0,min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
export function beat(t:number,a:number,b:number,c:number,d:number){
 return ramp(a,b,t)*ramp(d,c,t)
}
// Look up, then turn the shoulders, bow, and release the hands last. The
// traveller can leave halfway through. The chest and wrists ease back separately.
export function reception(){
 let focus=0,elapsed=0,seen=false,turn=0,clasp=0,bow=0
 const state={focus,turn,bow,clasp}
 function reset(){
  focus=elapsed=turn=clasp=bow=0;seen=false
 }
 function update(dt:number,near:number,angle:number){
  const h=max(0,min(.1,dt))
  if(!seen&&near>.32){elapsed=0;seen=true}
  else if(near<.05)seen=false
  elapsed+=h
  focus+=(near-focus)*(1-Math.exp(-h*6))
  const yaw=max(-1,min(1,angle))*focus
  turn+=max(-3*h,min(3*h,(yaw-turn)*(1-Math.exp(-h*8))))
  const nod=seen?beat(elapsed,.23,.77,.94,1.66):0
  const salute=seen?beat(elapsed,.08,.61,1.15,2.12):0
  bow+=(nod-bow)*(1-Math.exp(-h*9))
  clasp+=(salute-clasp)*(1-Math.exp(-h*7))
  state.focus=focus;state.turn=turn;state.bow=bow;state.clasp=clasp
  return state
 }
 return {reset,update}
}

// A continuous racetrack keeps each walker a fixed distance from the next
// without an abrupt 180-degree pivot at the end of the street.
export function street(pivot,t:number,index:number,scale:number){
 const r=1.72,end=36,bend=PI*r,half=end*2+bend
 const d=1.34*t+18.07*index,u=d%half,s=floor(d/half)%2?-1:1
 const a=max(0,(u-2*end)/r)
 pivot.position.set(s*(min(u-end,end)+r*sin(a)),.087,-s*r*cos(a))
 pivot.rotation.y=atan2(s*cos(a),s*sin(a))
 pivot.userData.travel=d/scale
}

// Planar two-link solve with exact ankle closure. At maximum extension leave
// the knee slightly soft and distribute any extra reach between thigh and shin.
export function leg(thigh,shin,foot,side:number,hipX:number,sink:number,z:number,travel?:number){
 const walk=travel!==undefined
 const u=walk?travel/cycleLength+(side>0?.5:0):0
 const phase=u-floor(u),swing=max(0,(phase-.57)/.43)
 const rise=sin(PI*swing)**2
 const y=.089+.102*rise
 const step=walk?cycleLength*(.285-phase+ramp(0,1,swing)):0
 const h=.923-sink-y,vertical=hypot(h,hipX),reach=hypot(vertical,step-z)
 const bend=Math.acos(min(.9999,reach/.834))
 const a=atan2(z-step,vertical)-bend,roll=atan2(-hipX,h)
 thigh.position.set(side*.152+hipX,.923-sink,z)
 thigh.rotation.set(a,0,roll,'ZXY')
 shin.position.y=foot.position.y=-.5*reach/cos(bend)
 shin.rotation.x=2*bend
 foot.rotation.set(-a-2*bend+rise*(.13+.24*cos(swing*PI)),0,-roll)
}
