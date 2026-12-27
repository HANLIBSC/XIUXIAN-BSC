// Shared by the physical bell towers, the flock animation and the mixer.
// Positive X is screen right for a traveller facing north.
import {province,coastHeight,outlying,randomAt,smooth} from './geography.js'
import {spineHeight} from './spine.js'
import {climate} from './climate.js'

const {min,max,hypot,abs,sin,cos,floor}=Math
export const towers=[{x:236,y:160,z:-259},{x:382,y:160,z:-259}]
export const groves=[[-24,164],[13,155],[-31,121],[-78,32],[-67,-58],[375,83]]
export const flocks=[[309,159,-211,52,18],[309,177,-343,64,30],[308,212,-542,76,39],[661,203,-840,100,56]]
export function craneFlight(index,t,wing=0){
 const [x,y,z,r,d]=flocks[index],a=t*.203+index*2.49-1.85-wing*.071
 const radius=r+wing*2.52
 return {x:x+radius*sin(a),y:y+sin(a*1.76)*6+sin(t*.78+wing)*.5+wing*1.15,z:z+d*cos(a)+wing*2,
  yaw:Math.atan2(radius*cos(a),-d*sin(a)),bank:-.29*sin(a)}
}
export const range=(a,b)=>hypot(b.x-a.x,b.y-a.y,b.z-a.z)
export function acousticPoint(p,point,axes,reach=285,near=52){
 const x=point.x-p.x,y=point.y-p.y,z=point.z-p.z
 const distance=hypot(x,y,z),d=max(2,distance)
 const a=p.yaw||0
 // Columns zero and two of the rendered camera, including orbit and pitch.
 const right=axes?axes[0]*x+axes[1]*y+axes[2]*z:x*cos(a)-z*sin(a)
 const behind=max(0,(axes?axes[8]*x+axes[9]*y+axes[10]*z:x*sin(a)+z*cos(a))/d)
 const spread=1/(1+(distance/near)**1.55)
 const gain=(.055+.945*spread)*(1-.28*behind)*smooth(reach,reach*.67,distance)
 return {distance,gain,pan:.94*right/d,hz:720+17100*spread*(1-.71*behind)}
}
export function movingPoint(s,t,age){
 if(s.bird!=null)return craneFlight(s.bird,t)
 if(!s.to)return s
 const u=min(1,max(0,age/s.span))
 return {x:s.x+(s.to.x-s.x)*u,y:s.y+(s.to.y-s.y)*u+sin(Math.PI*u)*(s.arc||0),z:s.z+(s.to.z-s.z)*u}
}
const closest=(p,points)=>points.reduce((a,b)=>range(p,a)<range(p,b)?a:b)
export function soundHabitat(p,world={},court=false){
 const time=world.time||0,w=climate(time,world.weather)
 if(p.room!=null)return {beds:{},day:0}
 const beds={rainbed:w.rain*(court?.63:1)*smooth(855,340,p.y)}
 if(court||p.y>440)return {beds,day:0}
 const {x,y,z}=p
 const wild=outlying(x,z)>0,land=wild?province(x,z):null
 const floorY=wild?coastHeight(x,z):spineHeight(x,z)
 const near=smooth(69,6,y-floorY)
 const grove=max(...groves.map(([u,v])=>smooth(66,8,hypot(x-u,z-v))))
 const valley=smooth(187,82,hypot(x,(z-71)*.7))
 const green=wild?(land?[1,.28,.09,.92,.01,.89][land.kind]*smooth(0,6,floorY):0):max(valley,grove,smooth(1,14,floorY))
 const woods=near*green,day=smooth(-.65,.24,cos(time/69))
 const dry=1-w.rain*.82-w.snow*.66
 beds.canopy=woods*day*dry
 beds.night=woods*(1-day)*dry
 beds.bamboo=(wild?(land?.kind===0?green:0):grove)*near*(.72+.56*w.wind)*(.88+.12*sin(time*.72))
 const river=wild?(land&&land.kind!==4&&floorY<=13?smooth(14,0,floorY):0):
  max(smooth(41,3,hypot(x+8-6*sin(z*.052),max(-24-z,0,z-176))),
   smooth(32,2,hypot(x+62,z+70)),smooth(41,0,hypot(x-382,z-89)))
 beds.brook=river*smooth(42,3,y)
 const source={x:-58,y:10,z:-427}
 beds.waterfall=smooth(110,14,range(p,source))
 return {beds,day:beds.canopy*(1-w.storm),source}
}
export function environment(){
 let birdAt=0,craneAt=0,wingAt=0,serial=0
 return function sample(clock,p,world,court,arrival,ring,t,reading,cue,battle=false){
  const {beds,day,source}=soundHabitat(p,world,court)
  if(reading)return {beds,source}
  if(court){
   if(arrival||ring){
    craneAt=max(craneAt,clock+2.14)
    const tower=closest(p,towers)
    // In other capitals and chambers the chime belongs to the local shrine.
    if(p.room!=null||range(p,tower)>192)cue('temple',.81)
    else cue('temple',1.28,0,1,{...tower,reach:256,near:125})
   }
   if(p.room==null){
    let best=Infinity,bird=0
    for(let i=0;i<flocks.length;i++){
     const d=range(p,craneFlight(i,t))
     if(d<best){best=d;bird=i}
    }
    if(best<109&&clock>craneAt){
     cue('crane',.69,0,.9+.18*randomAt(serial++,bird,2),{bird,reach:156,near:63})
     craneAt=clock+12+8*randomAt(serial,bird,3)
    }
    if(best<33&&clock>wingAt){
     cue('wings',1.1,0,.94,{bird,reach:55,near:23});wingAt=clock+6
    }
   }
  }else if(!battle&&day>.21&&clock>birdAt){
   const a=randomAt(floor(p.x/24),serial++,37)*6.28
   cue('thrush',.55*day,0,.86+.31*randomAt(serial,3,12),{x:p.x+cos(a)*17,y:p.y+5,z:p.z+sin(a)*17,near:30,reach:75})
   birdAt=clock+6+6*randomAt(serial,1,11)
  }
  return {beds,source}
 }
}
