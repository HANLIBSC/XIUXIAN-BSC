import {flight} from '../../src/flight'
import {tourSample} from '../../src/tour'
import {halls,approachPoint,local,inside,stairRamp} from '../../src/rooms.js'
import {fresh} from '../../src/world.js'
export function audit(solids){
 const sim=flight(()=>{}),p=sim.p,s=fresh()
 sim.setSolids(solids);s.gate={}
 const paths=[],doors=[],up=[],flightHits=[],rounds=[],fail=[],snap=[],turn=[]
 const valid=()=>!p.walk&&solids.hit(p.x,p.y,p.z,p.yaw,!p.hidden,false,solids.reach(p.x,p.y,p.z,Math.sin(p.yaw),0,Math.cos(p.yaw)))
 for(let j=0;j<8;j++){
  let hits=0,first=-1,end=-1
  for(let i=0;i<3500;i++){
   const q=tourSample(j,i/100)
   if(solids.hit(q.x,q.y,q.z,q.yaw)){
    if(!hits)first=i/100
    end=i/100;hits++
   }
   if(q.end)break
  }
  paths.push([j,hits,first,end])
 }
 for(const h of halls){
  const init=()=>sim.spawn(approachPoint(h.id))
  init()
  if(valid())doors.push(h.id)
  sim.steer('Space');sim.steer('ShiftLeft')
  for(let i=0;i<125;i++)sim.move(1/30,s)
  if(p.y<h.y+110){
   const ceiling=Math.round(p.y-h.y)
   sim.clear();sim.steer('KeyS');sim.steer('ShiftLeft')
   for(let i=0;i<176;i++)sim.move(1/30,s)
   sim.clear();sim.steer('Space');sim.steer('ShiftLeft')
   for(let i=0;i<200;i++)sim.move(1/30,s)
   up.push([h.id,ceiling,Math.round(p.y-h.y)])
  }
  for(const fps of [12,30,60]){
   init()
   sim.steer('KeyW');sim.steer('ShiftLeft')
   let jump=0,hits=0
   for(let i=0;i<fps*1.5;i++){
    const before=p.y
    sim.move(1/fps,s)
    jump=Math.max(jump,Math.abs(p.y-before)*fps)
    if(valid())hits++
   }
   if(jump>28.1)snap.push([h.id,fps,jump])
   if(hits)flightHits.push([h.id,fps,hits])
   let v=local(h,p).v
   if(v<2.98||v>h.dist-.3)rounds.push([h.id,fps,+v.toFixed(2)])
   sim.clear();sim.steer('KeyQ')
   for(let i=0;i<fps*2&&!p.walk;i++)sim.move(1/fps,s)
   if(!p.walk){const {v}=local(h,p);fail.push([h.id,fps,...[v,p.y-h.y,stairRamp(h,v)-h.y,stairRamp(h,v-2.34)-h.y].map(k=>+k.toFixed(3)),valid()]);continue}
   sim.clear();sim.steer('KeyW');sim.steer('ShiftLeft')
   for(let i=0;i<fps*5&&!inside(p);i++)sim.move(1/fps,s)
   if(h.id!==p.room)fail.push([h.id,fps,p.walk,Math.round(local(h,p).v*10)/10])
  }
 }
 for(let [x,y,z,yaw] of [[283,150,-340,-.01],[233,124,-98,-.14],[204,144,-359,-1.55],[309,151,-381,0],[333,158,-411,0]]){
  sim.spawn({x,y,z,yaw});sim.steer('KeyW');sim.steer('ShiftLeft')
  let hitting=0,turnHits=0,body=0
  for(let i=0;i<90;i++){sim.move(1/30,s);if(valid())hitting++}
  sim.clear();sim.steer('KeyD')
  for(let i=0;i<110;i++){sim.move(1/30,s);if(valid())turnHits++;if(solids.hit(p.x,p.y,p.z,p.yaw,false))body++}
  turn.push([x,hitting,turnHits,body])
 }
 return {paths,doors,up,rounds,flightHits,fail,snap,turn}
}
