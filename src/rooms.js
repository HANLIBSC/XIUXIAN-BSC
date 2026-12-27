import {districts,wings,outerCourts} from './citadel.js'
import {monasteries} from './throneground.js'
import {shrines,swordRoot} from './relicground.js'
import {persona} from './rites.js'
const {min,max,abs,cos,sin,ceil,hypot}=Math
export const halls=[]
// The exterior and interior have separate coordinates. At the threshold the
// position, walking speed, heading and active key state cross together.
function add(x,y,z,width,angle,depth=1,vscale=1,tall=false){
 const id=halls.length,S=sin(angle),C=cos(angle)
 const size=min(1.56,max(.52,width/44)),end=width*depth*(tall?.32:.239)
 const climb=width*vscale*(tall?.115:.067),run=width*depth*(tall?.202:.16)
 const half=size*3.14,dist=run+max(4.9,6.75*size)
 halls.push({...persona(id),id,x,y,z,width,angle,S,C,tall,size,end,run,half,climb,dist,
  originX:x+S*end,originZ:z+C*end,steps:max(4,ceil(climb/.194)),
  sector:id<3?'中庭':id<13?'天衢':id<23?'东西坊':id<33?'太初道场':'封剑台'})
}
add(309,147.91,-404.5,78,0,.817,.93)
for(const [x,y,z] of wings.slice(2,4))add(x,y+.04,z-4.88,32,x>309?-.24:.24)
for(const [x,y,z,,,w,,dz,kind] of outerCourts){
 if(kind!=='Hall')continue
 let s=x>309?1:-1
 add(x,y,z+dz,w,-s*(w===38?.17:.27),w===38?.918:w===27?.91:.884,w===27?1.16:1)
}
for(const district of districts)for(const [kind,x,y,z,w,a] of district.houses)if(kind==='Hall')add(x,y,z,w,a)
for(const [x,y,z,w,a] of monasteries)add(x,y,z,w,a,1,1,true)
add(662,422,-860,108,0,1,1,true)
for(const [x,y,z,r,kind] of shrines)if(kind==='Hall'){
 const a=Math.atan2(-x-60,-z)
 add(swordRoot[0]+x-1.4*sin(a),swordRoot[1]+y,swordRoot[2]+z-1.4*cos(a),1.17*r,a)
}
export const inside=p=>Number.isInteger(p?.room)&&!!halls[p.room]
export function local(h,p){
 const x=p.x-h.originX,z=p.z-h.originZ
 return {u:x*h.C-z*h.S,v:x*h.S+z*h.C}
}
export function facing(h,u,v){
 return {x:h.originX+u*h.C+v*h.S,z:h.originZ-u*h.S+v*h.C}
}
export function stairFloor(h,v){
 return h.y+h.climb*min(1,max(0,ceil((1-v/h.run)*h.steps)/h.steps))+.035
}
export function approachPoint(i,walk=false){
 const h=halls[i],v=h.dist
 return {...facing(h,0,v),y:stairRamp(h,v)+(walk?0:1.18),yaw:h.angle,pitch:i===0?.255:h.tall?.185:.122,port:i,walk,hidden:walk,room:null,overlook:true}
}
export function approach(p,expand=0){
 if(inside(p)||p.y<109||p.z> -136)return null
 let best=null,cost=Infinity
 for(const h of halls){
  if(p.y<h.y-2.36-expand||p.y>h.y+h.climb+9+expand)continue
  let {u,v}=local(h,p)
  if(abs(u)>h.half+2.24+expand||v< -2.04-expand||v>h.dist+2.55+expand)continue
  let rate=abs(u)+abs(v-h.run)*.21+abs(p.y-stairFloor(h,v))*.45
  if(rate<cost){best={h,u,v};cost=rate}
 }
 return best
}
// A continuous ramp follows the tops of the treads. The individual
// risers remain visible but never drive the chase camera.
export function stairRamp(h,v){
 const rise=h.climb/h.steps
 return h.y+.076+min(h.climb,max(0,(1-v/h.run)*h.climb+rise*.53))
}
export function porchBlock(h,u,v,y){
 const x=abs(u),foot=y-h.y,gap=.45
 if(foot>h.climb+7.8*h.size+.62)return false
 if(v<gap+.25)return true
 if(v<1.9&&x>h.half-.5)return true
 if(v<h.run+.5&&x>h.half+.48-gap&&foot<stairRamp(h,v)-h.y+1.7)return true
 if(h.width>24&&x>h.half+ .56-gap&&abs(v-h.run-.64)<1.57+gap&&foot<2.3)return true
 return false
}
export function correctStep(p,near){
 if(!near)return
 const {h,u,v}=near
 let X=u,Z=v
 const width=v<1.9?h.half*.795:v<h.run+2.68?h.half-.074:h.half+2.13
 if(abs(u)>width)X=Math.sign(u)*width
 if(v<1&&abs(u)>h.half*.815)Z=1.01
 if(X!==u||Z!==v)Object.assign(p,facing(h,X,Z))
}
export const talking=p=>inside(p)&&hypot(p.x,p.z+9)<4.56
export function exitPoint(h,u=0,instant=false){
 u=min(h.half*.74,max(-h.half*.74,u))
 const v=instant?Math.min(h.dist,Math.max(5.7,h.run*.64)):1.58
 return {...facing(h,u,v),y:stairRamp(h,v),yaw:h.angle+Math.PI,pitch:-.113,v:0,walk:true,hidden:true,room:null,forward:0,strafe:0}
}
export function inBounds(h,p){
 const {u,v}=local(h,p)
 return abs(u)<h.half+2&&v> -2&&v<h.dist+8&&abs(p.y-stairFloor(h,v))<8
}
