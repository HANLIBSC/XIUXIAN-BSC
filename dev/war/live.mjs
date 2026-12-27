import {create} from '../../src/session.js'
import {evolve} from '../../src/society.js'
import {writeFileSync,mkdtempSync,readFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const port=5894,tmp=mkdtempSync(join(tmpdir(),'wenshan-field-')),world=join(tmp,'copy.json')
const db=create(),w=db.frontier
let battle
for(let n=0;n<300&&!battle;n++){
 evolve(w,120)
 battle=Object.values(w.dynasty.wars).find(b=>b.site==='2,0'&&b.siege&&b.teams.every(a=>a.size>=150))
}
assert(battle)
db.updated=Date.now();db.s.time=24;db.s.weather=0
writeFileSync(world,JSON.stringify(db))
const server=spawn(process.execPath,[process.env.BUNDLE||'server.mjs'],{env:{...process.env,WORLD:world,PORT:String(port)},stdio:['ignore','pipe','inherit']})
const page='http://127.0.0.1:'+port+'/'
const post=async (n,act,v)=>await (await fetch(page+'state',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:String(n).repeat(32),act,v,nonce:crypto.randomUUID(),active:false,present:false})})).json()
try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('startup')})])
 console.log('start',battle.id,battle.teams.map(a=>a.name))
 for(const n of [1,2]){
  await post(n,'enter')
  assert((await post(n,'sail',battle.site)).result.ok)
  const joined=await post(n,'battle',{move:'join',side:n-1,id:battle.id})
  assert.equal(joined.s.frontier.battle.me.side,n-1)
  assert((await post(n,'battle',{move:'sword',id:battle.id})).result.ok)
 }
 const a=await post(1),b=await post(2)
 assert.deepEqual(a.s.frontier.battle.teams,b.s.frontier.battle.teams)
 console.log('two clients',a.s.frontier.battle.teams.map(a=>a.left))
 const child=spawn(process.execPath,['dev/look.cjs','war/play'],{env:{...process.env,URL:page,W:'1280',H:'768',NAME:'war/titles'},stdio:'inherit'})
 const [ok]=await once(child,'exit')
 assert.equal(ok,0)
 if(!process.env.FAST){
  console.log('clients away')
  await new Promise(res=>setTimeout(res,Math.max(0,db.updated+123500-Date.now())))
  const saved=JSON.parse(readFileSync(world)).frontier
  const result=saved.dynasty.results[battle.site]
  assert.equal(result.id,battle.id)
  assert.equal(saved.cells[battle.site].owner,battle.teams[result.winner].id)
  console.log('PASS real time, no clients at resolution',result.line,result.points)
 }
}finally{server.kill('SIGTERM');await once(server,'exit')}
