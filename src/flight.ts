import {swim} from './planeFlight'
import {planeFloor} from './planeGround.js'
import {obstruction,regionAt,nearby,updraft} from './wonders.js'
import {approach as atPorch,halls,inside,exitPoint,correctStep,stairRamp,porchBlock,local} from './rooms.js'
import {innerMove} from './innerground.js'
import {heavenAvoid} from './heavenground.js'
import {relicAvoid} from './relicground.js'
import {throneAvoid} from './throneground.js'
import {bridgeDeck,skyStep,highBlock,hitsCrag,province,outlying,coastHeight,roofAt} from './geography.js'
import {skySite,height,delta,bearing,distance,sites,clamp,lerp} from './land.js'
import {origin} from './world.js'
export function flight(announce){
 const p={...origin(),zone:null,v:0,pitch:0,zoom:6.38,orbit:Math.PI,walk:false,hidden:false,room:null,port:null,forward:0,strafe:0},keys=new Set<string>()
 let leading=false,approaching=false
 // Retain sub-ULP steps between frames in very distant provinces. Never
 // accumulate travel against a building or reuse it after a warp.
 let carryX=0,carryZ=0
 function stepX(dx){
  const n=dx+carryX,x=p.x+n
  carryX=Math.abs(p.x)>1e7?n-(x-p.x):0
  return x
 }
 function stepZ(dz){
  const n=dz+carryZ,z=p.z+n
  carryZ=Math.abs(p.z)>1e7?n-(z-p.z):0
  return z
 }
 let region=null
 let solids=null
 const crossings:{i:number,x:number,y:number,z:number}[]=[]
 let beacon=null,stalled=0
 let guide=-1,vertical=0,turn=-1,approach=0
 function steer(key){beacon=null;leading=false;if(key==="Space"&&p.walk&&!inside(p))dismount();keys.add(key);crossings.length=0;guide=-1;turn=-1}
 function clear(){beacon=null;carryX=carryZ=0;leading=false;keys.clear();crossings.length=0;p.v=p.forward=p.strafe=0;vertical=0;guide=-1;turn=-1;approach=0}
 function spawn(o){
  clear()
  if(o.site>=9&&!o.overlook)turn=o.site
  Object.assign(p,{zone:o.zone??null,x:o.x,y:o.y,z:o.z,yaw:o.yaw,pitch:o.pitch||0,walk:!!o.walk||inside(o),room:inside(o)?o.room:null,hidden:!!o.hidden||!!o.walk||inside(o),port:o.port??null})
 }
 function fly(i){
  if(inside(p))leave();clear();guide=i;p.pitch=0;p.walk=false;p.hidden=false;p.port=null
  if(i===13&&Math.hypot(p.x-309,p.z+354)>188)approach=1
  // On the return journey line up with the vault from the far side, or
  // skirt its eaves. The waypoint at the exit prevents cutting a corner.
  const pass=(x,y,z)=>crossings.push({i:13,x,y,z})
  if(p.z< -672&&p.y>75){
   const ax=Math.abs(p.x-309)
   if(p.z< -1100&&ax<190){
    const out=p.x<309?38:561
    pass(out,451,p.z);pass(out,382,-588)
   }else if(ax<152&&(p.z< -791||ax<38&&p.y<294)){
    if(p.z< -791)pass(309,242,-829)
    pass(309,239,-627)
   }else if(ax>80){
    let x=p.x<309?Math.min(99,p.x):Math.max(522,Math.min(551,p.x))
    if(p.z< -797&&p.x>735)x=803
    if(p.z< -803)pass(x,Math.max(269,Math.min(p.y,456)),-815)
    pass(x,274,-596)
   }else pass(309,427,-597)
  }
 }
 function dismount(){beacon=null;leading=false;
  if(inside(p)){announce('殿内已收剑 · 从门口步出即可御剑');return}
  guide=-1;turn=-1;crossings.length=0
  const q=p.zone==null&&atPorch(p),step=p.zone==null&&skyStep(p.x,p.y,p.z,region),floor=p.zone!=null?planeFloor(p.zone,p.x,p.z):q?stairRamp(q.h,q.v):step||height(p.x,p.z,p.y)
  if(p.walk){p.walk=false;p.hidden=false;p.y=Math.max(p.y,floor)+(step?2.36:1.08);vertical=0;p.forward=p.strafe=0;p.v=0;announce('御剑 · 空格升高　Q 下降');return}
  if(!p.hidden&&p.y-floor<3.66&&p.y-floor>-.38){
   p.walk=true;p.hidden=true;p.y=floor;vertical=0;p.v=p.forward=p.strafe=0
   p.pitch=clamp(p.pitch,-.16,.18);announce('已落地 · W 前行　A D 横移　拖动转向')
   return
  }
  p.hidden=!p.hidden
  announce(p.hidden?'收剑凌空 · Q 降至地面步行':'唤剑 · 御剑而行')
 }
 function leave(){
  if(!inside(p))return
  const h=halls[p.room]
  Object.assign(p,exitPoint(h,p.x*.62,true));clear();p.port=h.id
  announce('已出'+h.name+' · P 唤剑')
 }
 function foot(dt,s){
  const r=k=>+keys.has(k),fast=r('ShiftLeft')||r('ShiftRight')
  const fb=r('KeyW')-r('KeyS'),lr=r('KeyD')-r('KeyA'),speed=(fast?6.45:2.92)/Math.max(1,Math.hypot(fb,lr))
  const k=1-Math.exp(-dt*17)
  p.forward=lerp(p.forward,fb*speed,k);p.strafe=lerp(p.strafe,lr*speed,k)
  p.v=Math.hypot(p.forward,p.strafe)
  p.yaw+=(r('ArrowLeft')-r('ArrowRight'))*dt*2.12
  let wasX=p.x,wasZ=p.z
  const S=Math.sin(p.yaw),C=Math.cos(p.yaw)
  p.x=stepX((-S*p.forward+C*p.strafe)*dt);p.z=stepZ((-C*p.forward-S*p.strafe)*dt)
  if(inside(p)){
   innerMove(p,halls[p.room])
   if(p.z>23.5){
    const yaw=p.yaw,forward=p.forward,strafe=p.strafe
    const h=halls[p.room]
    Object.assign(p,exitPoint(h,p.x*.62),{yaw:h.angle+yaw,forward,strafe,port:h.id})
    announce('已出'+h.name+' · P 唤剑')
   }
   return
  }
  if(obstruction(regionAt(p.x,p.z),p.x,p.y,p.z)||hitsCrag(province(p.x,p.z),p.x,p.y,p.z)){p.x=wasX;p.z=wasZ;return}
  const stair=skyStep(wasX,p.y,wasZ,s.frontier)
  if(stair&&Math.abs(p.y-stair)<1.6){
   const next=skyStep(p.x,p.y,p.z,s.frontier)
   if(next)p.y=next
   else{p.x=wasX;p.z=wasZ;p.v=p.forward=p.strafe=0}
   return
  }
  const near=atPorch(p)
  if(near){
   const {h,u,v}=near
   correctStep(p,near)
   if(v<=.19&&Math.abs(u)<=h.half*.815){
    Object.assign(p,{room:h.id,x:clamp(u/h.half*2.25,-2.14,2.14),y:0,z:19.62,yaw:delta(h.angle,p.yaw),pitch:.081,port:h.id})
    announce(h.name+' · 近前拜访'+h.npc);return
   }
   p.y=stairRamp(h,local(h,p).v)
   return
  }
  // A wall or a new house may have been built at a saved position.
  // Move a pedestrian to the closest free ground, never through a wall.
  if(roofAt(wasX,wasZ,s.frontier)){
   for(let radius=.65;radius<31;radius+=.65)for(let j=0;j<24;j++){
    const angle=j*Math.PI/12,x=wasX+radius*Math.cos(angle),z=wasZ+radius*Math.sin(angle)
    if(roofAt(x,z,s.frontier)||coastHeight(x,z)<.5)continue
    p.x=x;p.z=z;p.y=coastHeight(x,z);p.v=p.forward=p.strafe=0
    announce('城中有新建之处，已移步近旁');return
   }
  }
  let surf=height(p.x,p.z,p.y+.2)
  if(roofAt(p.x,p.z,s.frontier)>0||surf>p.y+.94||solids?.hit(p.x,surf,p.z,p.yaw,false,true)&&!solids.hit(wasX,p.y,wasZ,p.yaw,false,true)){p.x=wasX;p.z=wasZ;return}
  if(p.y-surf>1.35){
   p.walk=false;p.v=p.forward=p.strafe=0;vertical=-2.8
   announce('踏空 · P 唤剑　Q 落地');return
  }
  p.y=Math.max(.01,surf)
  if(p.z< -510&&p.y>80){relicAvoid(p);heavenAvoid(p);throneAvoid(p)}
 }
 function floorAt(x,z,y){
  const q=atPorch({x,y,z})
  return q?stairRamp(q.h,q.v):height(x,z,y)
 }
 function move(dt,s){
  region=s.frontier
  if(p.zone!=null){vertical=swim(p,dt,keys,vertical,announce);return}
  if(p.walk||inside(p)){foot(dt,s);return}
  const slow=1-Math.exp(-4.35*dt),r=(k:string)=>keys.has(k)?1:0
  let speed=1+.08*s.seals,floor=floorAt(p.x,p.z,p.y)+.85
  if(s.gate&&p.y>66&&Math.hypot(p.x-94,p.z+141)<19)floor=Math.max(floor,81)
  let forward=(r('KeyW')-.66*r('KeyS'))*((r('ShiftLeft')||r('ShiftRight'))?28:8.5)*speed
  const open=p.y>117
  const boost=open&&(r('ShiftLeft')||r('ShiftRight'))
  if(boost)forward*=1+.35*clamp((p.y-117)/55,0,1)
  let up=(r('Space')-r('KeyQ'))*((r("ShiftLeft")||r("ShiftRight"))?34+18*clamp((p.y-184)/260,0,1)+Math.min(31000,Math.max(0,p.y-600)*.43):open?13:9)
  if(!leading&&guide<0&&p.y<120)up+=updraft(p.x,p.y,p.z)
  const army=s.frontier?.march
  if(!army)leading=false
  if(leading){
   const stand={x:army.x,z:army.z+125}
   const remain=Math.hypot(p.x-stand.x,p.z-stand.z)
   const travel=outlying(p.x,p.z)<240||nearby(p.x,p.z,764)?750:526
   if(remain<6)approaching=true
   const drop=approaching&&p.y>Math.max(army.y+57,coastHeight(p.x,p.z)+23)
   const mark=approaching?army:stand
   const d=Math.hypot(p.x-mark.x,p.z-mark.z)
   const diff=delta(p.yaw,bearing(p,mark))
   p.yaw+=diff*(1-Math.exp(-dt*3.56))
   const aim=approaching?army.y+24:travel
   up=clamp((aim-p.y)*2.34,-Math.max(110,(p.y-660)*.96),132)
   p.pitch=lerp(p.pitch,approaching?-.24:-.158,slow)
   forward=drop||!approaching&&p.y<travel-42?0:clamp((d-(approaching?78:0))*1.25,0,78)*Math.max(0,Math.cos(diff))
   if(approaching&&d<=84&&Math.abs(p.y-army.y)<39){
    clear();announce('已抵近'+army.name+' · G 下令'+army.kind);return
   }
  }
  if(turn>=0){
   const pitch=turn===9?.213:turn===13?.16:turn===11?.126:turn===12?.16:.011
   p.pitch=lerp(p.pitch,pitch,slow)
   p.yaw+=delta(p.yaw,0)*slow
   if(Math.abs(delta(p.yaw,0))<.003&&Math.abs(p.pitch-pitch)<.005)turn=-1
  }
  if(guide>=0){
   const site=crossings.length?crossings[0]:approach===1?{i:13,x:309,y:160,z:-148}:approach===2?{i:13,x:309,y:147,z:-215}:sites[guide],d=Math.hypot(p.x-site.x,p.z-site.z),a=bearing(p,site),diff=delta(p.yaw,a)
   if(skySite(guide)&&!s.gate){clear();return}
   if(d>1.1)p.yaw+=diff*(1-Math.exp(-dt*4.85))
   forward=d>1.12?Math.min((14+34*clamp((d-74)/125,0,1))*speed,(d-1)*2.16)*Math.max(0,Math.cos(diff)*1.18-.18):0
   // Approach from the southern court and align to the causeway before descending.
   if(crossings.length){
    const gap=site.y-p.y
    p.pitch=lerp(p.pitch,clamp(.58*gap/Math.max(d,60),-.54,.5),slow)
    if(Math.abs(p.z+735)<105&&Math.abs(p.x-309)<48&&p.y<297)forward=Math.min(28,forward)
    if(d<6&&Math.abs(gap)<12){crossings.shift();return}
   }else if(guide===13){
    let gaze=approach===1?-.086:approach===2?-.145:d>54?-.079:.087
    p.pitch=lerp(p.pitch,gaze,1-Math.exp(-dt*2.31))
    if(approach===2||!approach&&p.z>-350)forward=Math.min(approach?17:14,forward)
    if(approach&&d<(approach===1?12:6)&&p.y>136){approach=approach===1?2:0;return}
   }
   const nearWater=p.z>83&&p.z<176&&site.i===8&&Math.abs(p.x)<13
   if(nearWater)forward=Math.min(18,forward)
   const targetAltitude=crossings.length?site.y:nearWater?1.16:guide===13&&!approach?143+Math.min(5,d*.06):site.y+(skySite(site.i)?1:2.75)*Math.min(1,d*.083)
   // Clear the village and ridges during the return leg from open sea.
   const sanctuary=outlying(p.x,p.z)>0&&nearby(p.x,p.z,792)
   const travelHeight=sanctuary?Math.max(sanctuary.k===0?744:sanctuary.k===1||sanctuary.k===6?686:571,targetAltitude):outlying(p.x,p.z)>0?Math.max(151,targetAltitude):targetAltitude
   if(sanctuary&&p.y<travelHeight-23)forward=0
   up=clamp((travelHeight-p.y)*2.57,p.y>202?-48-Math.min(65000,Math.max(0,p.y-600)*.9):-24,p.y>130?37:19)
   if(!crossings.length&&d<=2.35&&Math.abs(p.y-site.y)<1.7){
    let i=guide;clear();if(i>=9)turn=i;announce('已至'+sites[i].name+' · 按 E 查看')
    return
   }
  }else if(beacon){
   const dx=p.x-beacon.x,dz=p.z-beacon.z,d=Math.hypot(dx,dz)
   if(d<10.8&&Math.abs(p.y-beacon.y)<6.5){
    clear();announce('已到石台 · 按 E 点亮');return
   }
   const a=delta(p.yaw,Math.atan2(dx,dz))
   if(d>7.8)p.yaw+=a*(1-Math.exp(-dt*4.6))
   // Use the same swept solver as manual flight. Never snap through
   // a mountain, or continue pushing against a wall with no input.
   const altitude=beacon.y+1.6+Math.min(162,Math.max(0,d-10)*.52)
   up=clamp((altitude-p.y)*2.6,-29,35)
   forward=d<7.4?0:Math.min(32,(d-7)*1.7)*clamp(Math.cos(a),0,1)
   if(p.y<altitude-20)forward*=.22
   p.pitch=lerp(p.pitch,clamp(Math.atan2(beacon.y-p.y,d)*.65,-.5,.1),slow)
   stalled=Math.abs(p.v)<.18&&Math.abs(vertical)<.22?stalled+dt:0
   if(stalled>1.4){clear();announce('前面有遮挡，请手动绕行');return}
  }else if(!leading)p.yaw+=(r('KeyA')-r('KeyD'))*dt*1.51
  p.v=lerp(p.v,forward,Math.abs(forward)<Math.abs(p.v)?1-Math.exp(-7.6*dt):slow)
  vertical=lerp(vertical,up,1-Math.exp(-dt*6.9))
  // Manual flight uses short swept steps. The old global height field
  // remains the route planner for hands-off navigation.
  if(outlying(p.x,p.z)>0){
   voyage(dt,s.frontier,guide<0&&r('KeyQ'))
   return
  }
  if(guide<0&&p.y>30){
   cruise(dt,r('KeyQ'))
   return
  }
  p.x=p.x-Math.sin(p.yaw)*p.v*dt
  p.z=p.z-Math.cos(p.yaw)*p.v*dt
  // The rider is at the origin of a 4.67 m sword. Check its overhang approaching or backing over eaves.
  const sx=Math.sin(p.yaw),sz=Math.cos(p.yaw)
  floor=Math.max(floor,floorAt(p.x,p.z,p.y)+.85)
  if(!atPorch(p)&&!p.hidden)for(const d of [-2.335,-1.18,1.18,2.34]){
   const h=height(p.x+sx*d,p.z+sz*d,p.y,true)
   if(h>0)floor=Math.max(floor,h+(d>0?.56:.31))
  }
  const wantsLand=guide<0&&r('KeyQ')&&p.y+vertical*dt<=floor+.095
  p.y=Math.max(p.y+vertical*dt,floor)
  if(wantsLand&&floor>.94){
   p.hidden=p.walk=true;p.y=floor-.85;p.v=p.forward=p.strafe=vertical=0
   announce("踏地 · P 唤剑　W 前行")
  }
  if(p.z< -510&&p.y>80){relicAvoid(p);heavenAvoid(p);throneAvoid(p)}
 }
 // Outside the old court, follow the triangles of the actual islands.
 // Look a short distance ahead for ridges. Test both ends of the blade,
 // with a separate sweep for buildings so that a boost cannot skip a wall.
 function voyage(dt,atlas,landing){
  const sx=-Math.sin(p.yaw),sz=-Math.cos(p.yaw),blade=p.hidden?0:2.35
  const speed=p.v,steps=Math.max(1,Math.ceil(Math.max(Math.abs(dt*speed),Math.min(12,Math.abs(dt*vertical)))/.78)),h=dt/steps
  for(let k=0;k<steps;k++){
   const d=h*p.v,x=stepX(d*sx),z=stepZ(d*sz)
   const target=p.y+vertical*h,limit=Math.max(target,p.y+58*h)
   const terrace=skyStep(x,p.y,z,atlas)
   if(landing&&terrace&&p.y>=terrace-.08&&target<=terrace+2.32){
    p.x=x;p.z=z;p.y=terrace;p.walk=p.hidden=true
    p.v=p.forward=p.strafe=vertical=0;p.pitch=.15
    announce(bridgeDeck(x,z,atlas)?'踏上天桥 · P 再度御剑':'踏上天阶 · E 宗门议事　P 再度御剑');return
   }
   const roof=(a,b)=>Math.max(roofAt(a,b,atlas),roofAt(a+sx*blade,b+sz*blade,atlas),roofAt(a-sx*blade,b-sz*blade,atlas))
   const hit=(a,b,c)=>highBlock(a,b,c,atlas)||blade&&(highBlock(a+sx*blade,b,c+sz*blade,atlas,.18,.37)||highBlock(a-sx*blade,b,c-sz*blade,atlas,.18,.37))
   if(hit(x,target,z)&&!hit(p.x,p.y,p.z)){
    if(!hit(p.x,target,p.z))p.y=target
    else vertical=0
    if(!hit(x,p.y,z)){p.x=x;p.z=z}
    else p.v=0
    continue
   }
   const obstruction=roof(x,z)
   const ground=coastHeight(x,z)
   const support=Math.max(ground+.85,coastHeight(x+sx*blade,z+sz*blade)+.44,coastHeight(x-sx*blade,z-sz*blade)+.55)
   let needed=support
   if(!landing&&Math.abs(speed)>13){
    const lead=.155*speed
    needed=Math.max(needed,coastHeight(x+sx*lead,z+sz*lead)+.4)
   }
   const center=roofAt(x,z,atlas)
   const turning=obstruction>0&&roof(p.x,p.z)>p.y&&center===0
   if(obstruction&&obstruction+.84>limit&&!turning){
    p.v=0
    p.y=Math.max(target,coastHeight(p.x,p.z)+.85,roofAt(p.x,p.z,atlas)+.85)
    continue
   }
   const y=Math.max(target,(turning?0:obstruction)+.85,Math.min(limit,needed))
   if(support<=y+.001){p.x=x;p.z=z}
   p.y=Math.max(y,coastHeight(p.x,p.z)+.85)
   if(landing&&!obstruction&&ground>.1&&p.y<=support+.12&&support<=ground+2.15){
    p.hidden=p.walk=true;p.y=coastHeight(p.x,p.z);p.v=p.forward=p.strafe=vertical=0
    announce('踏地 · P 唤剑　N 山海志');return
   }
  }
 }
 function cruise(dt,landing){
  const sx=Math.sin(p.yaw),sz=Math.cos(p.yaw),blade=!p.hidden
  // Ease out of a boost before an opaque facade fills the screen.
  // The swept test below remains authoritative even on a missed frame.
  if(solids?.ahead&&Math.abs(p.v)>8.5&&p.y<690){
   const sign=Math.sign(p.v),range=Math.abs(p.v)*.245+3
   const clear=solids.ahead(p.x,p.y,p.z,-sx*sign,-sz*sign,range)
   // The landing can rise into the ray even with an open path up the stairs.
   const pace=atPorch(p)?17:8.5
   p.v=sign*Math.min(Math.abs(p.v),Math.max(pace,(clear-(blade?2.35:.4))*4.35))
  }
  const dx=-sx*p.v*dt,dz=-sz*p.v*dt,dy=vertical*dt
  // No collision surfaces at orbital altitudes. Avoid an unbounded
  // substep count on a fast descent from a very high position.
  if(Math.min(p.y,p.y+dy)>705){
   p.x=p.x+dx;p.z=p.z+dz;p.y+=dy
   return
  }
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz,dy)/.31))
  const vx=dx/n,vz=dz/n,vy=dy/n
  let touch=false,stopped=false,cover=0
  const extension=blade&&solids?.reach?solids.reach(p.x,p.y,p.z,sx,0,sz):1
  const canStand=(x,y,z)=>{
   const q=atPorch({x,y,z})
   if(q){
    const {u,v,h}=q
    if(porchBlock(h,u,v,y))return false
    if(blade){
     const across=extension*2.34*Math.sin(p.yaw-h.angle),along=extension*2.34*Math.cos(p.yaw-h.angle)
     for(const k of [-1,1])if(porchBlock(h,u+k*across,v+k*along,y))return false
    }
   }
   return !solids?.hit(x,y,z,p.yaw,blade,false,extension)
  }
  for(let i=0;i<n;i++){
   const x=p.x,z=p.z,y=p.y
   const tx=x+vx,tz=z+vz
   const old=floorAt(x,z,y)+.85
   const target=y+vy
   // Ignore far overhead decks when flying underneath. The mesh
   // test still blocks each real beam, pillar and underside.
   const under=old>y+1.04&&old>65&&!!solids
   // One step-up budget, also shared with any sliding retries.
   const limit=Math.max(target,y+Math.min(.31,dt*28/n))
   const safeY=under?target:Math.max(target,Math.min(old,limit))
   if(canStand(x,safeY,z)||!canStand(x,y,z)&&!solids?.hit(x,safeY,z,p.yaw,false))p.y=safeY
   else vertical=0
   const advance=(a,b)=>{
    const ground=floorAt(a,b,p.y)+.85
    const skip=solids&&ground>65&&ground>p.y+1.06&&(under||ground>p.y+4.5)
    let desired=skip?p.y:Math.max(p.y,ground)
    const q=atPorch({x:a,y:p.y,z:b})
    if(q&&blade){
     const ahead=Math.abs(2.34*Math.cos(p.yaw-q.h.angle))
     desired=Math.max(desired,stairRamp(q.h,q.v-ahead)+.39)
    }
    const lift=Math.max(0,desired-p.y)
    const bound=Math.max(0,limit-p.y)
    if(lift>bound+.001){
     const alt=p.y+bound
     if(!landing&&canStand(x,alt,z))p.y=alt
     return false
    }
    if(!canStand(a,desired,b)){
     if(!canStand(x,y,z)&&!solids?.hit(a,desired,b,p.yaw,blade,false,extension)){
      // A turn can put a sword tip against a wall. Allow a retreat,
      // never traverse a doorway while the rider is still airborne.
      if(q&&porchBlock(q.h,q.u,q.v,desired))return false
     }else return false
    }
    p.x=a;p.z=b;p.y=desired
    return true
   }
   if(!advance(tx,tz)){
    let slid=false
    if(Math.abs(vx)>.001&&Math.abs(vz)>.001){
     slid=Math.abs(vx)>Math.abs(vz)?advance(tx,z)||advance(x,tz):advance(x,tz)||advance(tx,z)
    }
    if(!slid)stopped=true
   }
   const near=atPorch(p)
   if(!landing)continue
   const support=near?stairRamp(near.h,near.v):floorAt(p.x,p.z,p.y)
   // On a steep stair the tip reaches the next tread before the feet do.
   // Sheathe there, but land on the tread directly beneath the rider.
   let stop=support+1.06
   if(near&&blade){
    const ahead=Math.abs(2.34*Math.cos(p.yaw-near.h.angle))
    stop=Math.max(stop,stairRamp(near.h,near.v-ahead)+.44+Math.max(0,-vy))
   }
   if(support>.09&&p.y<=stop&&p.y>=support-.07){
    if(!near&&solids?.hit(p.x,support,p.z,p.yaw,false,true))continue
    touch=true;cover=support;break
   }
  }
  if(stopped)p.v=0
  if(touch){
   p.hidden=p.walk=true;p.y=cover;p.v=p.forward=p.strafe=vertical=0
   announce('踏地 · P 唤剑　W 前行')
  }
 }
 function lead(){
  if(leading){clear();return}
  clear();p.walk=false;p.hidden=false;p.port=null;approaching=false;leading=true
 }
 function seek(goal){
  clear();p.walk=false;p.hidden=false;stalled=0;beacon=goal
 }
 return {seek,get seeking(){return !!beacon},lead,get leading(){return leading},setSolids:value=>{solids=value},p,keys,steer,dismount,leave,clear,spawn,fly,move,manualView:()=>{turn=-1},get guiding(){return guide}}
}
