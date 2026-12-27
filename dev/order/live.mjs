// Run a private copy on another port. Never submit a command to the live realm.
import {create} from '../../src/session.js'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const tmp=mkdtempSync(join(tmpdir(),'orders-'))
const world=join(tmp,'copy.json'),port=5896
const data=process.env.COPY?JSON.parse(readFileSync(process.env.COPY)):create()
data.updated=Date.now()
writeFileSync(world,JSON.stringify(data))
let child
async function boot(){
 child=spawn(process.execPath,[process.env.BUNDLE||'server.mjs'],{env:{...process.env,WORLD:world,PORT:String(port)},stdio:['ignore','pipe','inherit']})
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('启动失败')})])
}
const send=async (i,move='',opts={},position=null,nonce=crypto.randomUUID())=>{
 const packet={key:String(i).repeat(32),active:false,present:true,nonce,school:-1,position}
 if(move)Object.assign(packet,{act:move==='enter'?'enter':'school',v:move==='enter'?'试剑'+i:{...opts,move}})
 const res=await fetch('http://127.0.0.1:'+port+'/state',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(packet)})
 assert.equal(res.status,200)
 const out=await res.json()
 if(out.result)assert.equal(out.result.ok,true,out.result.msg)
 return out
}
const stop=async()=>{const exit=once(child,'exit');child.kill('SIGTERM');await exit}
try{
 await boot()
 const a=await send(1,'enter'),b=await send(2,'enter')
 const from=a.school.open[0].id
 const leader=await send(1,'found',{name:'天问玄宗',style:4,site:from})
 const g=leader.school.g
 const other=await send(2,'join',{id:g.id})
 assert.equal(other.p.school.level,0)
 assert.equal(g.chief,leader.p.uid)
 const nonce=crypto.randomUUID()
 const first=await send(1,'hire',{from,craft:2},null,nonce)
 const second=await send(1,'hire',{from,craft:2},null,nonce)
 assert.deepEqual(first.result,second.result)
 assert.equal(first.school.camps[0].guard,second.school.camps[0].guard)
 for(let n=0;n<4;n++)await send(1,'hire',{from,craft:n%3})
 const ready=await send(1)
 const target=ready.school.fronts.find(t=>t.num&&!t.held&&t.kind==='夺脉')
 assert(target)
 const sent=await send(1,'depart',{from,site:target.id,n:24,kind:target.kind})
 const {x,y,z,yaw}=sent.result.warp
 const spectator=await send(2,'',{},{x,y,z:z+8,yaw})
 assert.equal(spectator.s.frontier.escort.n,24)
 await stop()
 await boot()
 const restart=await send(1)
 const army=restart.s.frontier.march
 assert.equal(army.n,24)
 const here={x:army.x,y:army.y,z:army.z+72,yaw:0}
 const fight=await send(1,'engage',{id:army.id},here)
 const fightB=await send(2,'',{},here)
 assert.deepEqual(fightB.s.frontier.battle.teams,fight.s.frontier.battle.teams)
 assert.equal(fightB.s.frontier.battle.me,null)
 await stop()
 const disk=JSON.parse(readFileSync(world))
 disk.updated-=124000
 writeFileSync(world,JSON.stringify(disk))
 await boot()
 const ended=await send(1)
 assert(ended.s.frontier.diary.some(e=>e.battle===fight.s.frontier.battle.id))
 assert.equal(ended.p.school.id,g.id)
 assert(!ended.s.frontier.battle)
 assert.equal(ended.p.days,0)
 assert.equal((await send(2)).p.school.level,0)
 console.log('PASS two clients, persistence, observer flight, 240 troops, reboot during march and combat, lifetime unchanged.',ended.s.frontier.diary[0].text)
}finally{
 if(child?.exitCode===null)await stop()
 rmSync(tmp,{recursive:true,force:true})
}
