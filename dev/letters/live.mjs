// Start only a throwaway local realm. No writes to an existing shared game.
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {create} from '../../src/session.js'
import assert from 'node:assert/strict'
const dir=mkdtempSync(join(tmpdir(),'wenshan-post-')),save=join(dir,'store.json')
const service=process.env.BUNDLE||'server.mjs',port=5927
const data=process.env.COPY?JSON.parse(readFileSync(process.env.COPY)):create()
const before=structuredClone(data.players)
data.updated=Date.now()
writeFileSync(save,JSON.stringify(data))
let child,n=0
async function boot(){
 child=spawn(process.execPath,[service],{env:{...process.env,PORT:port,WORLD:save},stdio:['ignore','pipe','inherit']})
 await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('服务没有启动')})])
}
async function down(){
 if(!child||child.exitCode!=null)return
 const stopped=once(child,'exit')
 child.kill('SIGTERM');await stopped
}
async function post(number,act,v,options={}){
 const mail=options.mail||{request:1}
 const body={key:(''+number).repeat(32),nonce:'n'+(++n),present:true,active:false,mail,act,v,...options}
 const resp=await fetch('http://127.0.0.1:'+port+'/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 assert.equal(resp.status,200)
 return resp.json()
}
try{
 await boot()
 const [one,two]=await Promise.all([post(3,'enter','云生'),post(4,'enter','云生')])
 const id=one.mail.profile.id
 const result=await Promise.all([post(3,'mail',{move:'accept',id:one.mail.mail.id}),post(4,'mail',{move:'invite',id})])
 assert.equal(result.filter(x=>x.result.ok).length,1)
 const whose=result[0].result.ok?3:4,other=whose===3?4:3
 const pupil=await post(whose,'mail',{move:'teach',id,art:'blade'},{nonce:'same'})
 assert(pupil.result.ok&&pupil.mail.mail.words.includes('听风剑法'))
 const letter=pupil.mail.mail
 const otherRead=await post(other,null,null,{mail:{request:14,tab:'pupils',id}})
 assert(!otherRead.mail.profile)
 assert(!JSON.stringify(otherRead).includes(letter.words))
 await down()
 await boot()
 const retry=await post(whose,'mail',{move:'teach',id,art:'blade'},{nonce:'same'})
 assert.equal(retry.p.stone,0)
 assert.deepEqual(retry.mail.mail,letter)
 const check=await post(whose,null,null,{book:{request:5,tab:'lives',id}})
 assert.equal(check.book.person.master,'云生')
 assert.equal(check.book.person.art,'听风剑法')
 assert.equal(check.p.stone,0)
 await post(whose,'rest',null,{position:{x:-8,y:2,z:96,yaw:0}})
 const again=await post(whose,'next','向晚')
 assert.equal(again.p.life,2)
 assert(again.mail.mail.words.includes('云生')&&again.mail.mail.type==='recognize')
 const met=await post(whose,'mail',{move:'recognize',id:again.mail.mail.id})
 assert(met.result.ok)
 await down()
 await boot()
 const returned=await post(whose,'mail',{move:'inherit',id})
 assert(returned.result.ok&&returned.p.qi===8)
 assert(!(await post(whose,'mail',{move:'inherit',id})).result.ok)
 const past=await post(whose,null,null,{mail:{request:7,id:letter.id}})
 assert.deepEqual(past.mail.mail,letter)
 const invalid=await post(whose,'waitYears')
 assert(!invalid.result?.ok)
 await down()
 const now=JSON.parse(readFileSync(save))
 for(const [key,p] of Object.entries(before))assert.deepEqual(now.players[key],p)
 console.log('PASS actual HTTP, two identical names, one pupil, two server restarts, persistent letter and one inheritance, original players preserved',Object.keys(before).length)
}finally{
 await down()
 rmSync(dir,{recursive:true,force:true})
}

