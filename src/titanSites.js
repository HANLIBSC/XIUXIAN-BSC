// Placement is shared by the renderer and swept flight checks. Columns are
// asset, centre (base), glTF unit extents, then yaw. Positive Z is south.
export const monuments={
 1:['buddha',0,-7,-112,467,534,449,-.035],
 6:['fusang',11,-12,-63,509,549,511,-.21]
}
// Individual strata run into the ridges. Keep the saddle and approach open.
export const outcrops={
 1:[[-221,-42,-166,143,431,168,-.81],[209,-54,-191,156,393,173,.85],
    [-263,-32,-68,89,278,112,.47],[260,-37,-80,115,319,99,2.52],
    [-247,-21,45,67,146,95,-1.84],[237,-26,59,55,149,77,1.04]],
 6:[[-209,-52,-161,129,296,155,1.05],[200,-26,-134,152,205,141,-.79],
    [240,-29,-38,104,156,113,.36],[-191,-28,4,126,179,95,-1.41],
    [139,-19,-12,116,103,89,.68],[-133,-26,-64,96,157,104,-2.14]],
 0:[[-211,-63,-143,144,458,143,-.88],[227,-32,-157,113,344,150,1.03]],
 5:[[-213,-42,-62,148,310,153,.75],[197,-42,-146,149,380,151,-1.05]]
}
export const placements=Array.from({length:8},(_,k)=>[
 ...(monuments[k]?[monuments[k]]:[]),
 ...(outcrops[k]||[]).map(place=>['cliff',...place])
])
import {hitTitan} from './hitTitan.js'
const shapes=placements.map(list=>list.map(([id,x,y,z,w,h,d,yaw])=>({
 id,x,y,z,w,h,d,c:Math.cos(yaw),s:Math.sin(yaw),r:Math.max(w,d)*.71,unit:Math.min(w,h,d)
})))
export function hitsRelief(k,a,b,c,pad){
 for(const o of shapes[k]){
  const x=a-o.x,y=b-o.y,z=c-o.z
  if(y< -pad||y>o.h+pad||Math.abs(x)>o.r+pad||Math.abs(z)>o.r+pad)continue
  if(hitTitan(o.id,(o.c*x-o.s*z)/o.w,y/o.h,(o.s*x+o.c*z)/o.d,pad/o.unit))return true
 }
 return false
}
