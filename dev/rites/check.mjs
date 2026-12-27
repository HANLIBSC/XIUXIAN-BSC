import {solve} from './solve.mjs'
import assert from 'node:assert/strict'
import {persona,rite,trialBoard,playStep,prizes} from '../../src/rites.js'
const names=new Set(),titles=new Set(),games=new Set()
const life=uid=>({uid,name:'甲'+uid,qi:10,stone:2,herb:0})
const world=()=>({time:12,grass:9,growth:.33,sha:11,hp:6,orbs:[13,14,15,16,17,18]})
let sum=0,max=0
for(let id=0;id<48;id++){
 const r=persona(id)
 assert.equal(r.type,id%6)
 names.add(r.name);titles.add(r.npc);games.add(r.game)
 const s=world()
 for(const uid of [1,2,47,51,998,14383,2**28]){
  const p=life(uid),b=trialBoard(id,uid),moves=solve(id,uid)
  assert.ok(moves.length>0&&moves.length<256)
  max=Math.max(max,moves.length)
  for(const disabled of [{dead:'寿元已尽'},{race:{leg:1}}]){
   const blocked={...p,...disabled},before=JSON.stringify([s,blocked])
   assert.equal(rite(s,blocked,id,{id,uid,moves}).ok,false)
   assert.equal(before,JSON.stringify([s,blocked]))
  }
  for(const bad of [[],[null],[-1],[{}],[123456789],['0'],[false],new Array(257).fill(1),moves.slice(0,-1),[...moves,0],[...moves,-1]]){
   const before=JSON.stringify([s,p])
   assert.equal(rite(s,p,id,{uid,id,moves:bad}).ok,false,'malformed '+id)
   assert.equal(JSON.stringify([s,p]),before)
  }
  for(const j of moves)assert.equal(playStep(b,j),'')
  assert.ok(b.done)
  for(const x of [{id:id+1,uid,moves},{id,uid:uid+1,moves}])assert.equal(rite(s,p,id,x).ok,false)
  const response=rite(s,p,id,{uid,id,moves})
  assert.ok(response.ok&&response.change)
  const reward=prizes(b.type)
  assert.equal(p.qi,10+reward.qi);assert.equal(p.stone,2+reward.stone);assert.equal(p.herb,reward.herb)
  assert.ok(s.grass<=12&&s.sha>=0&&s.hp>=0)
  assert.equal(s.rites[id].first.uid,1)
  let save=JSON.parse(JSON.stringify({s,p}))
  assert.equal(rite(save.s,save.p,id,{uid,id,moves}).ok,false)
  assert.deepEqual(save,{s,p})
  sum++
 }
 assert.equal(s.rites[id].count,7)
}
assert.equal(names.size,48);assert.equal(titles.size,48);assert.equal(games.size,12)
for(const v of [-1,48,2.4,Infinity,null,'4','toString',{}])assert.equal(persona(v),null)
console.log('PASS unique halls and teachers',names.size,'games',games.size,'replays',sum,'max steps',max)
