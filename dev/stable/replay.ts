import {plan,span,coastHeight} from '../../src/geography.js'
import {newWorld,discover,visibleWorld} from '../../src/society.js'
import {audit} from './audit'
import {createView} from '../../src/view'
import {flight} from '../../src/flight'
import {halls,approachPoint,facing,stairFloor,local,approach,inside} from '../../src/rooms.js'
import {fresh} from '../../src/world.js'
import {tourSample} from '../../src/tour'
import {innerMove} from '../../src/innerground.js'
async function run(){
 const cvs=document.getElementById('ocean') as HTMLCanvasElement
 const view=await createView(cvs) as any;document.body.className='unframed';document.getElementById('loading').remove()
 const sim=flight(()=>{}),{p}=sim,s=fresh()
 sim.setSolids(view.solids);console.log('surfaces',view.solids.count);s.gate={};s.time=59;s.weather=0
 const probe=document.createElement('canvas'),q=probe.getContext('2d',{willReadFrequently:true})
 probe.width=192;probe.height=112
 let prev,script,cam,h,a,mode='fly'
 window.audit=()=>audit(view.solids)
 window.go=(nm,low)=>{
  view.quality(!!low);prev=null
  const [test,index='0']=nm.split('_');h=halls[Number(index)];mode='fly'
  sim.spawn(approachPoint(+index));p.zoom=6.38
  s.time=59;s.weather=0
  const inner=(x,z,yaw=0)=>sim.spawn({x,z,y:0,yaw,pitch:.08,walk:true,hidden:true,room:h.id})
  const door=(u,v,walking=true)=>sim.spawn({...facing(h,u,v),y:stairFloor(h,v)+(walking?0:1.24),yaw:h.angle,pitch:.104,walk:walking,hidden:walking,port:h.id})
  s.frontier=undefined
  if(test==='distant'||test==='coast'||test==='seam'){
   const n=[17,2**32,2**40][+index],q=plan(n,-n),w=newWorld()
   let x=q.x,z=q.z+87,y=q.base+64
   if(test==='coast'){
    x=n*span+314;z=-n*span+314
    for(let j=0;j<54&&coastHeight(x,z)>.02;j++)z+=15
    y=coastHeight(x,z)+3
   }
   if(test==='seam'){x=n*span+315;z=-n*span-315;y=270;s.weather=3}
   sim.spawn({x,y,z,yaw:test==='seam'?-.785:0,pitch:test==='distant'?-.43:-.16})
   discover(w,p);s.frontier=visibleWorld(w,p)
   if(test==='seam'){sim.steer('KeyW');sim.steer('ShiftLeft')}
  }
  if(test==='stair'||test==='still')door(0,h.run*.56)
  if(test==='side'||test==='plant')door(0,h.run+(test==='plant'?1.1:-1.5))
  if(test==='spin')door(0,1)
  if(test==='down')door(0,3,false)
  if(test==='indoor')inner(0,10)
  if(test==='orbit')inner(5.94,2,Math.PI)
  if(test==='look')inner(.1,-4.6)
  if(test==='turn')inner(0,15.3)
  if(test==='hall')inner(0,18)
  if(test==='back')inner(0,17)
  if(test==='spar')inner(.5,19.2)
  if(test==='wall')inner(7,0.5)
  if(test==='ascend')sim.spawn({x:0,y:31,z:-82,yaw:.12,pitch:-.52})
  if(test==='rise'||test==='rim')sim.spawn({x:209,y:75,z:-289,yaw:-.58,pitch:-.17})
  if(test==='ceiling')sim.spawn(approachPoint(31))
  if(test==='ultra')sim.spawn({x:43,y:1680,z:-175,yaw:.1,pitch:-.15})
  if(test==='steep')sim.spawn({x:309,y:149,z:-366,yaw:0,pitch:.91})
  if(test==='cloud')sim.spawn({x:35,y:47,z:71,yaw:-.23,pitch:.12})
  if(test==='canopy')sim.spawn({x:249,y:869,z:-331,yaw:.34,pitch:.48})
  if(test==='cloudrun')sim.spawn({x:233,y:124,z:-98,yaw:-.14,pitch:.07})
  if(test==='storm'){sim.spawn({x:105,y:210,z:-414,yaw:-.2,pitch:.18});s.weather=3;s.time=.8}
  if(test==='roof')sim.spawn({x:283,y:150,z:-340,yaw:-.01,pitch:.2})
  if(test==='swing')sim.spawn({x:309,y:151,z:-381,yaw:0,pitch:.05})
  if(test==='horiz')sim.spawn({x:204,y:144,z:-359,yaw:-1.55,pitch:.086})
  if(test==='stack')sim.spawn({x:333,y:158,z:-411,yaw:0,pitch:.022})
  if(test==='sky'){s.time=[81.4,46,205,7,36,73,6,21][+index];s.weather=[0,0,0,0,0,1,3,4][+index];Object.assign(p,tourSample(+index,0))}
  return script=(i,dt)=>{
   if(i<0)return
   if(test==='ascend'||test==='rim'||test==='cloud'||test==='canopy'){p.y+=dt*(test==='canopy'?84:test==='cloud'?10:28);return}
   if(test==='ceiling'){
    if(i===84){sim.clear();sim.steer('KeyS');sim.steer('ShiftLeft')}
    if(i===260){sim.clear();sim.steer('Space');sim.steer('ShiftLeft')}
   }
   if(test==='steep'){p.pitch=1.04*Math.sin(i*dt*2.4);p.yaw=dt*i*.49}
   if(['ceiling','ultra','rise'].includes(test)&&!i){sim.steer('Space');sim.steer('ShiftLeft')}
   if(['cloudrun','roof','stack','horiz'].includes(test)&&!i){sim.steer('KeyW');sim.steer('ShiftLeft')}
   if(test==='swing'&&!i)sim.steer('KeyD')
   if(test==='run'||test==='sprint'||test==='climb'){
    if(i===1)sim.dismount()
    if(i===13){sim.steer('KeyW');if(test!=='climb')sim.steer('ShiftLeft')}
   }
   if(test==='fly'||test==='boost'||test==='down'||test==='hall'){if(!i){sim.steer('KeyW');if(test==='boost')sim.steer('ShiftLeft')}}
   if(test==='side'||test==='plant'||test==='wall'||test==='spar'){if(!i)sim.steer('KeyD')}
   if(test==='spin'||test==='orbit'||test==='look'||test==='turn')p.yaw+=dt*1.3
   if(test==='back'&&!i)sim.steer('KeyS')
   if(test==='sky'){Object.assign(p,tourSample(+index,i*dt));return}
   sim.move(dt,s)
  },true
 }
 window.snap=(i,dt,pic)=>{
  script(i,dt);s.time+=dt
  view.draw(dt,p,s,mode,[],null)
  const {camera:c,pilot,renderer}=view
  q.drawImage(cvs,0,0,probe.width,probe.height)
  const d=q.getImageData(0,0,probe.width,probe.height).data
  let l=0,diff=0,strong=0,dark=0
  for(let k=0;k<d.length;k+=4){let v=d[k]+d[k+1]+d[k+2];l+=v;dark+=+(v<80);if(prev){let m=Math.abs(v-prev[k]-prev[k+1]-prev[k+2]);diff+=m;strong+=+(m>162)}}
  prev=d
  const denom=d.length/4
  const pos=c.position.clone()
  const dist=c.position.distanceTo(pilot.position)
  const cell=inside(p)?{x:pos.x,y:0,z:pos.z}:null
  if(cell)innerMove(cell,h)
  const eyeHit=cell?Math.hypot(pos.x-cell.x,pos.z-cell.z):0
  return {i,obstructed:!cell&&view.solids.fraction(pos.clone().set(p.x,p.y+1.59,p.z),pos)<.999,bump:!p.walk&&view.solids.hit(p.x,p.y,p.z,p.yaw,!p.hidden),xyz:[p.x,p.y,p.z],cam:pos.toArray(),visible:pilot.visible,near:dist,inside:p.room,eyeHit,l:l/(3*denom),dark:dark/denom,diff:diff/(denom*3),strong:strong/denom,v:local(h,p).v,walk:p.walk,pic:pic?cvs.toDataURL('image/jpeg',.89).split(',')[1]:null}
 }
}
run()
