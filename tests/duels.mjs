// Directly sample the production flight paths, including between simulation
// updates. All tests use a disposable autonomous battle or a fixed stress case.
import assert from 'node:assert/strict'
import {advanceBattle,formation,cohort,beat,releaseAt} from '../src/battle.js'
import {plan,coastHeight,roofAt,randomAt} from '../src/geography.js'
const span=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const n=20,units=cohort*n
function trial(siege){
 const map=plan(...(siege?[0,3]:[0,-3]))
 const teams=[0,1].map(i=>({size:units,left:units,line:Array(n).fill(cohort),style:i?4:5,
  intent:'列阵',ward:0,previous:'列阵',schools:Array.from({length:n},(_,k)=>k%3)}))
 const {x,z,base:y,id:site}=map
 return {id:'test',seed:siege?752:112,start:0,x,y,z,site,siege,round:0,teams,points:[0,0],
  power:[12,9],falls:[],casts:[],salvos:teams.flatMap((a,s)=>a.line.map((_,i)=>[s,cohort*i+2,cohort*i+9]))}
}
const modes=['slash','dodge','seal','chase','cruise']
for(const siege of [true,false]){
 const b=trial(siege)
 const settlement={cells:{[b.site]:{city:3,houses:12,owner:1,people:100}}}
 const batch=()=>Array.from({length:units*2},()=>({}))
 let now=batch(),then=batch(),peak=0,yaw=0,contacts=0,cuts=0,loss=0,checks=0,minimum=Infinity,shots=0
 const visited=new Uint8Array(units*2)
 // Hold all poses in the same instant. Then compare nonsequential sampling,
 // command timing and an independent replay from serialised state.
 for(let f=0;f<60*15;f++){
  const t=f/60
  if(f%(beat*60)===0){
   for(const [s,k,v] of b.salvos){
    const at=t+releaseAt(randomAt(k,s,213))
    const launch=formation(b,s,k,at,{})
    assert.equal(launch.mode,'seal')
    assert.equal(launch.volley,true)
    assert.equal(launch.mark,v)
    assert.ok(Math.abs(launch.progress-.56)<1e-11)
    if(f===0){
     const dodge=formation(b,1-s,v,at+1.06,{})
     assert.equal(dodge.mode,'dodge')
     assert.equal(dodge.mark,k)
     assert.equal(dodge.evading,true)
     assert.ok(Math.abs(dodge.progress-.56)<1e-11)
    }
    shots++
   }
  }
  const clocked=new Set()
  for(let i=0;i<units*2;i++){
   const s=+(i>=units),k=i%units
   const p=formation(b,s,k,t,now[i])
   assert.equal(now[i],p)
   assert.ok(p.progress>=0&&p.progress<=1&&Number.isFinite(p.dive+p.bank+p.yaw+p.x+p.y+p.z))
   const m=modes.indexOf(p.mode)
   assert.ok(m>=0&&Math.abs(p.hand)===1)
   if(f){
    peak=Math.max(peak,span(p,then[i]))
    yaw=Math.max(yaw,Math.abs(p.yaw-then[i].yaw))
   }
   if(f%83===0){
    assert.ok(p.y>coastHeight(p.x,p.z)+1&&p.y>roofAt(p.x,p.z,settlement)+1)
    checks++
   }
   if(f%233===0&&i%67===3)assert.deepEqual(formation(JSON.parse(JSON.stringify(b)),s,k,t,{}),p)
   if(b.teams[s].line[Math.floor(k/cohort)]<=k%cohort)continue
   visited[i]|=1<<m
   if(f%60===0)clocked.add(m*2000+Math.round(p.progress*1000))
   if(p.mode==='slash'&&Math.abs(p.progress-.56)<.011){
    const other=formation(b,1-s,p.mark,t,{})
    const d=span(p,other)
    if(d<3)contacts++
    cuts++
   }
  }
  if(f%60===0)minimum=Math.min(minimum,clocked.size)
  ;[now,then]=[then,now]
  if((f+1)%(beat*60)===0){
   const prior=b.salvos
   advanceBattle(b,(f+1)/60)
   for(const [s,k,at,by] of b.falls){
    assert.ok(prior.some(([team,actor,v])=>team===1-s&&actor===by&&Math.floor(v/cohort)===Math.floor(k/cohort)))
    assert.equal(at,b.round*beat)
    loss++
   }
  }
 }
 const reached=modes.map((_,m)=>visited.filter(v=>v&1<<m).length)
 const outcome={peak,yaw,minimum,shots,contacts,cuts,loss,reached,checks}
 console.log(siege?'siege':'vein',JSON.stringify(outcome))
 assert.ok(peak<1.8&&yaw<.18,'discontinuous movement')
 assert.ok(minimum>270&&shots>130&&contacts>70&&contacts>cuts*.24)
 assert.ok(loss>0&&reached.every(n=>n>100))
}
console.log('PASS 400 independent riders, duels at blade reach, airborne dodges, casting, losses and deterministic replay')
