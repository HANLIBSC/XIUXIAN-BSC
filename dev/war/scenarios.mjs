import {newWorld,evolve,actWorld} from '../../src/society.js'
import {theatre,formation} from '../../src/battle.js'
import {roofAt,coastHeight} from '../../src/geography.js'
function inspect(w,b,side,move){
 const copy=structuredClone(w),fight=copy.dynasty.wars[b.site]
 const p={...theatre(b),uid:51,rank:0}
 const doAct=(move)=>actWorld(copy,p,'battle',{id:b.id,move,side})
 evolve(copy,10.6)
 if(side>=0)doAct('join')
 for(let i=0;i<110;i++){
  if(side>=0)doAct(move)
  evolve(copy,1)
 }
 return [fight.points,copy.dynasty.results[b.site]?.winner===0?'attack':'defend',fight.teams.map(t=>t.left)]
}
const w=newWorld(),stats={wars:0,hot:0,max:0,n:0,c:0,blocked:0}
let q=0
for(let i=0;i<340;i++){
 evolve(w,120)
 const active=Object.values(w.dynasty.wars)
 stats.wars+=active.length
 if(active.length)stats.hot++
 for(const b of active){
  stats.max=Math.max(stats.max,b.teams[0].size+b.teams[1].size)
  if(b.teams.every(x=>x.size>=150)&&(!b.siege||w.cells[b.site].city>=2)&& (i<20||b.siege&&q++<5)){
   console.log(i,b.town,b.kind,b.teams.map(a=>a.size),'A',JSON.stringify(inspect(w,b,0,'sword')),'N',JSON.stringify(inspect(w,b,-1,'')),'D',JSON.stringify(inspect(w,b,1,'sword')))
  }
  if(i%17===0)for(let side=0;side<2;side++)for(let j=0;j<b.teams[side].size;j++)for(let t=2;t<120;t+=13){
   let p={};formation(b,side,j,t,p)
   stats.n++
   if(p.y<coastHeight(p.x,p.z)+1)stats.c++
   if(p.y<roofAt(p.x,p.z,w)+1)stats.blocked++
  }
 }
}
console.log(stats)

