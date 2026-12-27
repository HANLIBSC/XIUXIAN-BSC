import {createView} from '../../src/view'
import {flight} from '../../src/flight'
import {fresh} from '../../src/world.js'
import {plan,overlook,coastHeight} from '../../src/geography.js'
import {discover,visibleWorld,evolve,newWorld} from '../../src/society.js'
async function boot(){
 const view=await createView(document.querySelector('canvas')),f=flight(()=>{}),s=fresh()
 let w=newWorld()
 document.getElementById('loading').remove();document.body.className='unframed'
 window.sample=(name:string,frames=40)=>{
  const town=plan(2,0)
  let pt=overlook(town)
  let wx=0,time=26
  if(name==='night'||name==='cloud'||name==='day'){
   pt={...pt,x:295,z:-2334,y:81,yaw:-1.27,pitch:-.104}
   wx=name==='night'?2:name==='cloud'?5:0;time=name==='night'?199:26
  }else if(name==='storm'){
   pt={...pt,x:262,z:-2475,y:81,yaw:-1.57,pitch:-.128};wx=3;time=210
  }else if(name==='capital')pt={...pt,x:309,y:184,z:-225,yaw:0,pitch:-.093}
  else if(name==='city'||name==='near'){
   evolve(w,28800)
   const r=Object.values(w.cells).filter(r=>r.owner).sort((a,b)=>b.city-a.city)[0]
   if(r){let c=plan(r.i,r.j);pt=overlook(c);pt.z=c.z+6;pt.y=c.base+37;pt.pitch=-.21
    if(name==='near'){pt.x=c.x-34;pt.y=c.base+6;pt.pitch=-.03;pt.z=c.z+1;pt.yaw=-1.04}
   }
  }
  f.spawn(pt);s.time=time;s.weather=wx
  discover(w,{...pt,name:'白鹤'});s.frontier=visibleWorld(w,pt)
  const z=1/30
  for(let i=0;i<frames;i++)view.draw(z,f.p,s,'fly')
  return [pt.x,pt.y,pt.z,coastHeight(pt.x,pt.z),wx,time]
 }
}
boot()
