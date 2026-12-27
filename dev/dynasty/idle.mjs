import {spawn} from 'node:child_process'
import {readFileSync,existsSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'

const port=5889,world=join(mkdtempSync(join(tmpdir(),'wenshan-')),'db.json')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const load=()=>JSON.parse(readFileSync(world,'utf8'))
let child
async function start(){
 child=spawn(process.execPath,[process.env.BUNDLE||'server.mjs'],{env:{...process.env,WORLD:world,PORT:String(port)},stdio:['ignore','pipe','inherit']})
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('service failed during boot')})])
}
async function stop(){
 const closed=once(child,'exit')
 child.kill('SIGTERM');await closed;child=null
}
const post=async (key,body)=>await (await fetch('http://127.0.0.1:'+port+'/state',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key,...body})})).json()
try{
 await start()
 for(const key of ['a'.repeat(32),'b'.repeat(32)]){
  await post(key,{act:'enter',nonce:'arrival',present:true,active:true})
  let reply=await post(key,{act:'sail',v:'2,0',nonce:'departure',present:false,active:false})
  assert(reply.result.ok)
 }
 await wait(2500)
 const before=load(),players=before.players
 console.log('last player gone',world,before.frontier.tick,before.s.time,Date.now())
 // No more HTTP requests. Check the actual disk file while the service runs.
 await wait(123500)
 const after=load()
 assert(after.frontier.tick>=3&&after.frontier.order.length>=5)
 assert.deepEqual(players,after.players)
 assert(after.frontier.dynasty.tally.recruited>before.frontier.dynasty.tally.recruited)
 console.log('Recruits with no players',before.frontier.dynasty.tally.recruited,after.frontier.dynasty.tally.recruited)
 console.log('PASS no open clients',after.frontier.tick,after.frontier.order.length,after.frontier.news[0],Date.now())
 await stop()
 const saved=load()
 await wait(2600)
 await start()
 await stop()
 const resumed=load()
 assert(resumed.s.time-saved.s.time>=2.5)
 assert.deepEqual(resumed.players,players)
 assert(resumed.frontier.carry>saved.frontier.carry||resumed.frontier.tick>saved.frontier.tick)
 console.log('PASS disk restart advanced',resumed.s.time-saved.s.time,'seconds, both players unchanged')
}finally{if(child)await stop()}

