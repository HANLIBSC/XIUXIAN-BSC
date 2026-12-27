// Temporary realm only. Use the bundled runtime and never a player's save.
import {spawn} from 'node:child_process'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {sign65,checkReceipt} from '../../src/seal65.js'
const dir=mkdtempSync(join(tmpdir(),'wenshan-check-')),key=crypto.randomUUID(),port=process.env.PROBE_PORT||'5918'
const origin='http://127.0.0.1:'+port
let server
const send=async(path,body)=>{
 const r=await fetch(origin+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify({key,...body})})
 const a=await r.json()
 if(!r.ok)throw Error(a.error||String(r.status))
 return a
}
async function boot(){
 server=spawn(process.execPath,['runtime-server.mjs'],{env:{...process.env,PORT:port,WORLD:join(dir,'blank.json')},stdio:['ignore','pipe','inherit']})
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Server stopped')})])
}
async function stop(){
 if(server?.exitCode===null){const end=once(server,'exit');server.kill('SIGTERM');await end}
}
try{
 await boot()
 const {p}=await send('/state',{act:'enter',v:'行者',nonce:crypto.randomUUID(),present:true})
 const ask=o=>send('/seal65',o)
 const proof=await sign65(crypto.getRandomValues(new Uint8Array(32)),56,ask,p,'shared')
 assert(await checkReceipt(proof))
 await stop();await boot()
 const r=await ask({step:'read'})
 assert.deepEqual(r.proof,proof)
 console.log('PASS receipt validated in the shared server and restored from disk',r.proof.check)
}finally{await stop();rmSync(dir,{recursive:true,force:true})}
