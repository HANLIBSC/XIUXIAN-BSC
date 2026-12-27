import {createView} from '../../src/view'
import {flight} from '../../src/flight'
import {fresh} from '../../src/world.js'
import {newWorld,evolve,visibleWorld,actWorld} from '../../src/society.js'
import {theatre,duration} from '../../src/battle.js'
async function boot(){
 const view=await createView(document.querySelector('canvas')),f=flight(()=>{}),s=fresh()
 const w=newWorld()
 document.getElementById('loading').remove();document.body.className='unframed'
 let b
 window.sample=(name:string,frames=40)=>{
  if(name==='siege'||name==='vein'){
   do{
    evolve(w,120-w.carry)
    b=Object.values(w.dynasty.wars).find(a=>a.teams.every(x=>x.size>=120)&&(name==='siege'?a.siege&&w.cells[a.site].city>=2&&w.cells[a.site].i===2:!a.siege))
   }while(!b&&w.tick<1800)
   evolve(w,13.6)
  }
  let pt=theatre(b),wx=0,time=26
  if(name==='inside')pt={...pt,x:b.x+5,y:b.y+39,z:b.z+28,yaw:1.01,pitch:-.14}
  if(name==='distant')pt={...pt,x:b.x-23,y:b.y+70,z:b.z+160,yaw:-.14,pitch:-.21}
  if(name==='night'){wx=2;time=199}
  if(name==='high')pt={...pt,x:b.x,y:b.y+106,z:b.z+45,yaw:0,pitch:-.83}
  if(name==='ward'||name==='cast'){
   const p={...pt,uid:123,rank:2}
   const send=(move)=>actWorld(w,p,'battle',{id:b.id,side:0,move})
   send('join');send(name==='ward'?'ward':'sword')
   evolve(w,.47)
  }
  f.spawn(pt);s.time=time;s.weather=wx
  s.frontier=visibleWorld(w,pt)
  if(name==='empty')delete s.frontier.battle
  const z=1/30
  const t0=performance.now()
  for(let i=0;i<7;i++)view.draw(z,f.p,s,'fly')
  return [b.town,b.teams[0].left,b.teams[1].left,Math.round(performance.now()-t0)]
 }
}
boot()
