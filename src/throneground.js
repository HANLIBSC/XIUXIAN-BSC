// Original placement in metres. Plinth, buildings and the bell share these dimensions.
export const sanctum=[309,169,-1120,486]
export const bell=[662,240,-860,144]
export const monasteries=[
 [101,187,-997,98,.435],[517,187,-997,98,-.435],
 [78,202,-1189,82,.671],[540,202,-1189,82,-.671],
 [205,211,-1299,79,Math.PI-.18],[413,211,-1299,79,-Math.PI+.18],
 [594,164,-789,48,.12],[731,164,-789,48,-.12],
 [662,167,-941,71,0]
]
const {abs,hypot,sin,cos,min,max}=Math
export function throneGround(x,z,y,h){
 if(z> -729||y<100)return h
 const d=hypot(x-309,z+1120)
 if(d<198)h=max(h,min(169,166+max(0,185-d)*.5))
 if(abs(x-309)<21&&z> -933&&z< -784)h=max(h,166+23*(z+933)/149)
 if(hypot(x-662,z+860)<116){
  h=max(h,164.44)
  const a=abs(x-662),v=abs(z+860)
  if(y>=408&&v<16&&a<111)h=max(h,422)
  if(y>=420&&v<51&&a<54)h=max(h,422+min(83,4*(54-a),5*(52-v)))
  if(abs(z+780)<6&&a<22&&y>185)h=max(h,195)
  if(y>=389&&abs(a-79)<14&&v<14)h=max(h,464)
 }
 if(abs(abs(x-309)-38)<13&&z> -927&&z< -792){
  for(let i=0;i<4;i++){
   const r=hypot(abs(x-309)-38,z+808+i*32)
   if(r<13)h=max(h,176+min(40,(13-r)*6))
  }
 }
 for(const [a,b,c,w,r]of monasteries){
  const u=abs((x-a)*cos(r)-(z-c)*sin(r)),v=abs((x-a)*sin(r)+(z-c)*cos(r))
  if(u<w*.614&&v<w*.62){
   const roof=min(w*.492-u,w*.424-v)
   h=max(h,b+max(0,min(.76*w,roof*3.87)))
  }
 }
 return h
}
// A polar clearance table fits individual stone folds at four-metre intervals.
// A horizontal slide allows flight under the raised hand and over the crown.
const nx=116,ny=123,surface=new Float32Array(nx*ny)
const bin=(x,z)=>Math.round(Math.atan2(x,z)*nx/(Math.PI*2)+nx)%nx
export function outline(positions,center,scale){
 for(let i=0;i<positions.count;i++){
  const x=(positions.getX(i)-center.x)*scale,z=(positions.getZ(i)-center.z)*scale
  const j=Math.round((positions.getY(i)-center.y)*scale*(ny-1)/486),k=bin(x,z),d=hypot(x,z)
  for(let a=max(0,j-1);a<=min(ny-1,j+1);a++)for(let b=-1;b<=1;b++){
   const n=a*nx+(k+nx+b)%nx
   surface[n]=max(surface[n],d+1.7)
  }
 }
}
export function throneAvoid(p){
 if(p.z> -746||p.y<105)return
 function avoid(a,c,r){
  const x=p.x-a,z=p.z-c,d=hypot(x,z)
  if(d>=r)return
  if(d<.01){p.z=c+r;return}
  p.x=a+x*r/d;p.z=c+z*r/d
 }
 if(p.y>=169&&p.y<656){
  const j=Math.round((p.y-169)/486*(ny-1))
  const k=bin(p.x-309,p.z+1120)
  avoid(309,-1120,surface[j*nx+k])
 }
 if(p.y>=238&&p.y<388)avoid(662,-860,max(19,55-(p.y-240)*.17))
 if(p.y>=154&&p.y<415){
  for(const s of [-1,1]){
   avoid(662+s*79,-860,p.y>375?19:12.8)
   avoid(662+s*79,-846,4.1)
   if(p.y<181)for(let j=0;j<4;j++)avoid(662+s*24,-768-j*19,3.49)
  }
 }
 if(abs(p.x-662)<111&&abs(p.z+860)<20&&p.y>=399&&p.y<409)p.y=398.8
 if(abs(p.x-662)<22&&abs(p.z+780)<6&&p.y>=179&&p.y<185)p.y=178.8
}
