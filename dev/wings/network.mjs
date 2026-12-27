import {spawn} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {sites} from '../../src/land.js'
import {fresh} from '../../src/world.js'
const WORLD='dev/wings/isolated.json',PORT=5849
const state=fresh();state.orbs=state.orbs.slice(0,19);state.orbs[0]=4.3;delete state.beacons
fs.writeFileSync(WORLD,JSON.stringify({s:state,players:{},acks:{}}))
let seq=0,task
async function start(){
 task=spawn(process.execPath,['dev/wings/release/server.mjs'],{env:{...process.env,WORLD,PORT}})
 task.stderr.pipe(process.stderr)
 await new Promise((r,b)=>{task.stdout.once('data',r);task.once('exit',()=>b(Error('Port conflict')))})
}
async function stop(){await new Promise(r=>{task.once('exit',r);task.kill('SIGTERM')})}
async function send(key,act,v=null,i=-1){
 const body={key:key.repeat(32),present:true,act,v,nonce:String(++seq)}
 if(i>=0)body.position={...sites[i],yaw:0}
 const res=await fetch('http://127.0.0.1:'+PORT+'/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 assert.ok(res.ok);return res.json()
}
await start()
try{
 let r=await send('a','enter','甲')
 assert.equal(r.s.orbs.length,58);assert.equal(r.s.orbs[0],4.3)
 assert.equal((await send('b','enter','乙')).others.length,1)
 const pair=await Promise.all(['a','b'].map(key=>send(key,'lightWay',null,9)))
 assert.equal(pair.filter(t=>t.result.ok).length,1)
 assert.ok((await send('b','lightWay',null,10)).result.ok)
 assert.equal((await send('a','way',10)).p.x,sites[10].x)
 assert.equal((await send('b','way',9)).p.x,sites[9].x)
 assert.ok((await send('a','repair',null,1)).result.ok)
 assert.ok((await send('b','lightWay',null,13)).result.ok)
 const edicts=await Promise.all(['a','b'].map((key,j)=>send(key,'edict',3+j,13)))
 assert.equal(edicts.filter(t=>t.result.ok).length,1)
 assert.equal(edicts[0].s.weather,edicts[1].s.weather)
 assert.equal(edicts[0].s.weatherUntil,60)
 const seen=await send('a','beyond',1,13)
 assert.equal(seen.result.ok,true)
 assert.equal(seen.p.y,446)
 assert.equal(seen.s.weather,edicts[0].s.weather)
 console.log('PASS weather lock and transfer')
 console.log('PASS 2 clients, old save, concurrent lighting, both directions and sky realm')
}finally{await stop()}
await start()
try{
 let r=await send('a','enter')
 assert.equal(Object.keys(r.s.beacons).length,3);assert.equal(r.p.name,'甲')
 assert.equal(r.s.beacons[13].name,'乙')
 console.log('PASS persistent 3 beacons after restart')
}finally{await stop()}

