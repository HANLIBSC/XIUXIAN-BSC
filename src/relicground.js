// World origin at the embedded point. All shrine coordinates are relative to it.
const {abs,min,max,sin,cos,hypot,exp,PI}=Math
export const swordRoot=[-118,104,-674],rake=12*PI/180
export const shrines=[
 [-174,86,87,18,'Tower'],[117,68,104,17,'Hall'],
 [-222,128,-37,15,'Bell'],[159,122,-44,16,'Tower'],
 [-105,103,-154,14,'Hall'],[47,78,-152,15,'Bell']
]
export function massif(x,z){
 const r=hypot(x*.86,z)
 if(r>230)return -111
 const right=exp(-((x-87)**2/1551+(z+37)**2/1281))
 const left=exp(-((x+85)**2/1043+(z+71)**2/721))
 const h=sin(x*.138)*sin(z*.086)*8+6*cos(z*.179-x*.068)+4*sin(.53*x-.078*z)+2*cos(.45*z+.34*x)
 const bench=51-r*.70+right*44+left*55+h*min(1,max(0,(r-24)/23))
 const wild=min(bench,19.6+min(1,max(0,(r-32)/20))*55)
 const stair=z>30?18.8-(z-37)*.34+max(0,abs(x)-9)*1.9:200
 return min(wild,stair)
}
export function relicGround(x,z,y,h){
 const a=x-swordRoot[0],b=z-swordRoot[2]
 if(abs(a)>266||abs(b)>235)return h
 let peak=massif(a,b)+104
 if(hypot(a,b)<37.4)peak=max(peak,127)
 if(abs(a)<36&&abs(b)<33){
  // Side bells, twin lamps, and the entry arch. Keep its centre passable.
  const r=hypot(abs(a)-23.6,b-4)
  if(r<7.32)peak=max(peak,127+min(12,(7.32-r)*5.1))
  const lamp=hypot(abs(a)-9.1,b-27)
  if(lamp<1.9)peak=max(peak,127+min(7.3,(1.9-lamp)*8))
  if(abs(a)<8.8&&abs(b-23)<2.74&&(abs(a)>2.42||y>132)){
   peak=max(peak,127+min(13.55,(2.74-abs(b-23))*8,(8.8-abs(a))*5.5))
  }
 }
 if(abs(a)<7&&b>30&&b<138)peak=max(peak,127-max(0,b-37)*.34)
 for(const [u,v,w,r,kind] of shrines){
  const d=hypot(a-u,b-w),level=104+v
  if(y>level-19&&d<r+.65)peak=max(peak,level+min(r*(kind==='Tower'?1.78:.74),max(0,.578*r-d)*6))
 }
 return max(h,peak)
}
// Vertical surfaces cannot be represented by a height field. Slide the rider out
// along the shortest horizontal direction, respecting the lean of the blade.
const co=cos(rake),si=sin(rake)
export function relicAvoid(p){
 // A sideways slide at a flared collar may enter the adjacent profile. Resolve
 // this in the same tick so the camera never sees the intermediate position.
 for(let i=0;i<3;i++){
  const before=p.x
  slide(p)
  if(Math.abs(before-p.x)<.00001)break
 }
}
function slide(p){
 const y=p.y-104,z=p.z+674
 if(y<0||y>404||abs(z)>22)return
 const x=p.x+118,along=y*co-x*si,across=x*co+y*si
 let width=along<275?min(24.8,8+along*.15):along<314?max(24,63-abs(along-293)*3.1):along<373?11:15
 const arm=abs(across)
 if(arm>21&&arm<76.5&&along>281+max(0,arm-40)*.269&&along<325)width=76
 if(along>373&&along<404)width=19.5
 const w=abs(across)/width
 if(w>1.16)return
 const depth=along<274?8.6-4.8*w:along<314?(w<.32?18:9):11
 const axial=depth+1.63-abs(z),edge=width+1.3-abs(across)
 if(edge<=0||axial<=0)return
 if(edge<axial)p.x+=(across<0?-1:1)*edge/co
 else p.z+=(z<0?-1:1)*axial
}

