import * as T from 'three'
import {reception,ramp,beat} from './choreography.ts'
import {society} from './retinue.ts'
import type {Role} from './retinue.ts'
import {composed} from './walker.ts'
import {outerPose} from './procession.ts'

const {abs,hypot,sin,cos,atan2}=Math
const court=new Set(['General','Elder','Dancer','Oracle'])
const hosts=new Set(['Regent','Scribe','Herbalist','Vanguard','Seer','Tide'])

// Every visible person retains a live skeleton. At long range the same
// garment is drawn with a reduced index stream and the original skin weights.
export function fieldCast(ensemble){
 const fits=new Map()
 function make(id:string){
  let create=fits.get(id)
  if(!create){
   const near=ensemble.get(id),far=ensemble.get(id+'Low')
   create=court.has(id)?society(id as Role,near||far,far):composed(id,near||far,far)
   fits.set(id,create)
  }
  return create()
 }
 function bind(pivot:T.Group,id:string,height:number){
  if(!court.has(id)&&!hosts.has(id))return
  const slot=pivot.userData,standIn=slot.mesh
  let actor,lens,last=-1,away=false
  const cue=reception()
  slot.scale=height*.5
  slot.disposeActor=()=>{
   if(!actor)return
   actor.mesh.removeFromParent()
   actor.mesh.skeleton.dispose()
   actor.mesh.material.dispose()
   actor=null;lens=null;standIn.visible=true;cue.reset()
  }
  slot.animate=(p,t,phase,low,air)=>{
   const x=p.x-pivot.position.x,y=p.y-pivot.position.y,z=p.z-pivot.position.z
   const d=hypot(x,y-height*.5,z)
   const reach=(air?398:338)*(low?.74:1)
   // Do not show the rigid rest pose on approach or when the camera
   // moves vertically away from an otherwise loaded town.
   if(d>=reach||pivot.parent?.visible===false){
    if(pivot.visible){pivot.visible=false;away=true}
    if(d>=reach+15||pivot.parent?.visible===false)slot.disposeActor()
    return
   }
   if(away){pivot.visible=true;away=false}
   if(!pivot.visible){slot.disposeActor();return}
   if(!actor){
    actor=make(id);lens=outerPose(actor.mesh,25,87)
    actor.mesh.scale.setScalar(slot.scale/pivot.scale.y)
    if(id==='Tide')actor.mesh.position.y=-height*.034/pivot.scale.y
    pivot.add(actor.mesh);standIn.visible=false
   }
   const angle=atan2(x,z)-pivot.rotation.y
   const yaw=atan2(sin(angle),cos(angle))
   const near=ramp(10,3,d)*ramp(2.37,.85,abs(yaw))*(air?0:1)
   if(t-last>.5)cue.reset()
   const state=cue.update(t-last,near,yaw)
   last=t
   // Between visits the gatekeepers scan the avenue, then bow and
   // lift what they are holding. Yield smoothly to the arrival cue.
   const formal=!air&&slot.travel===undefined&&!court.has(id)
   const free=formal?1-Math.max(state.focus,state.clasp):0
   const cycle=(t+phase*2.03)%11
   const watch=free*(.58*sin(t*1.21+phase)+.23*cos(t*.47-phase))
   const ritual=free*beat(cycle,1.72,4.53,5.27,7.71)
   const bank=air?Math.min(1,pivot.rotation.z*2.9):0
   const dive=air?.39+.74*pivot.rotation.x:0
   actor.pose(t,phase,state.clasp+.8*ritual,state.turn+watch,air?1:0,
    lens.detail(d,low),slot.travel,state.bow+.71*ritual,bank,dive)
   lens.finish(d,reach)
  }
 }
 return bind
}
