import {trialBoard,playStep,trot} from '../../src/rites.js'
import assert from 'node:assert/strict'
function bfs(b,key,moves){
 const q=[[b,[]]],seen=new Set([key(b)])
 for(let i=0;i<q.length;i++){
  const [board,path]=q[i]
  for(const j of moves(board)){
   const next=structuredClone(board)
   if(playStep(next,j))continue
   const k=key(next),trail=path.concat(j)
   if(next.done)return trail
   if(seen.has(k))continue
   seen.add(k);q.push([next,trail])
  }
 }
 throw Error('unreachable '+b.id)
}
const R=n=>Array.from({length:n},(_,i)=>i)
const channels=[[0,1,5,4,8,9,10,6,2,3,7,11],[0,4,8,9,5,1,2,6,10,11],[0,4,5,1,2,3,7,6,10,11],[0,1,2,6,5,4,8,9,10,11]]
export function solve(id,uid){
 let b=trialBoard(id,uid),v=[]
 const take=i=>{assert.equal(playStep(b,i),'');v.push(i)}
 switch(b.game){
  case 0:{
   const xor=b.lamps.map(v=>1-v)
   for(let mask=1;mask<512;mask++){
    const lamps=xor.slice()
    for(let i=0;i<9;i++)if(mask>>i&1)for(const j of [i,(i%3>0?i-1:-1),(i%3<2?i+1:9),i-3,i+3])if(j>=0&&j<9)lamps[j]^=1
    if(lamps.every(v=>!v))return R(9).filter(j=>mask>>j&1)
   }break
  }
  case 1:{
   for(let mask=1;mask<(1<<b.weights.length);mask++){
    const a=R(b.weights.length).filter(j=>mask>>j&1)
    if(a.length===b.k&&a.reduce((sum,j)=>sum+b.weights[j],0)===b.goal)return a
   }break
  }
  case 2:for(let i=0;i<b.chars.length&&!b.done;i++)if(b.chars[i]!==b.poem[i]){take(i);take(b.chars.indexOf(b.poem[i]))}break
  case 3:for(const c of new Set(b.cards)){take(b.cards.indexOf(c));take(b.cards.lastIndexOf(c))}break
  case 4:
   for(let x=0;x<=b.count;x++)for(let y=0;y<=b.count-x;y++){
    const dose=[x,y,b.count-x-y]
    if(b.target.every((v,j)=>dose.reduce((n,z,i)=>n+z*b.powers[i][j],0)===v))return dose.flatMap((n,i)=>R(n).map(()=>i))
   }break
  case 5:return b.heat.map(h=>Math.round(Math.acos(1-h.center/50)*h.period/(2*Math.PI)))
  case 6:return b.cuts.map(i=>i+400)
  case 7:return bfs(b,s=>s.at+':'+s.stage,s=>trot(s.at))
  case 8:for(let i=0;i<3;i++)while(!b.done&&b.rings[i]!==0)take(i);break
  case 9:return bfs(b,s=>s.at+':'+s.used.slice().sort().join(','),s=>R(6))
  case 10:{
   const path=channels[b.tier]
   const dir=d=>1<<[-4,1,4,-1].indexOf(d)
   for(let j=0;j<path.length&&!b.done;j++){
    const i=path[j]
    const move=(j?dir(path[j-1]-i):8)|(j===path.length-1?2:dir(path[j+1]-i))
    for(let n=0;n<4&&!b.done&&b.tiles[i]!==move;n++)take(i)
   }
   break
  }
  case 11:return bfs(b,s=>s.water.join(','),()=>R(6))
 }
 assert.ok(b.done,'failed '+id)
 return v
}
