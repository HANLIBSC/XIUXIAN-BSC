// Centrelines, aisle spacing and furniture are shared by the visible meshes
// and the colliders. The front door is deliberately open through the veranda.
export const aisleX=7.6
export const bays=[-17.8,-11.2,-4.6,2,8.6,15.2]
export const sideDesks=[-8.1,5.4,12.05]
export const sideLights=[-8.1,-1.45,5.4,12.05]
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export function innerMove(p,room){
 const type=room?.type??0
 p.y=0
 const solid=(x,z,r)=>{
  const a=p.x-x,b=p.z-z,d=Math.hypot(a,b)
  if(d>=r)return
  if(d<.0001){p.z=z+r;return}
  p.x=x+r*a/d;p.z=z+r*b/d
 }
 const wall=(x,z,w,d)=>{
  const a=p.x-x,b=p.z-z,dx=w*.5+.335-Math.abs(a),dz=d*.5+.335-Math.abs(b)
  if(dx<=0||dz<=0)return
  if(dx<dz)p.x=x+(a<0?-1:1)*(w*.5+.335)
  else p.z=z+(b<0?-1:1)*(d*.5+.335)
 }
 for(let pass=0;pass<2;pass++){
  p.x=clamp(p.x,-15.42,15.42)
  // The dais and side shrines form a continuous wall. Correct old or
  // transferred positions behind it before testing individual round bases.
  p.z=Math.max(p.z,Math.abs(p.x)<8.16?-10.775:-11.069)
  for(const sign of [-1,1]){
   wall(sign*9.5,18,13,.72)
   wall(sign*3.72,18.98,1.74,2.34)
   solid(sign*4.56,23.4,.894)
   for(const z of bays){solid(sign*aisleX,z,1.048);solid(sign*12.513,z,.633)}
   for(const z of sideLights)solid(sign*4.59,z,.762)
   for(const z of sideDesks)wall(sign*11.72,z+.117,3.46,2.079)
   wall(sign*14.95,-1,1.86,37)
   wall(sign*10.67,-16.67,5.88,10.47)
   wall(sign*4.44,-9.67,3.48,1.09)
   solid(sign*5.09,-10.73,.65)
   solid(sign*6,-5,.658)
   if(type===5)solid(sign*11.29,-1.95,1.327)
   if(type===3||type===0)solid(sign*11.36,-2.08,1.06)
  }
  solid(0,-9,1.76)
  wall(0,-16.98,15.66,11.74)
 }
 return p
}
