import {plan} from './geography.js'
import {simulate} from './cargo.js'
import {signDesk} from './signDesk'
import {evolve,found} from './society.js'
import {clock,create,exchange} from './session.js'
export const trial=['#trade','#sect','#palace','#annals','#letters'].includes(location.hash)
export const multi=!trial&&document.documentElement.hasAttribute('data-shared')
export const storage={
 get(k){try{return localStorage.getItem('wenshan3.'+k)}catch{return null}},
 set(k,v){try{localStorage.setItem('wenshan3.'+k,v);return true}catch{return false}}
}
export async function connect(read,receive,fail){
 let guest=location.search.includes('guest')
 let key=trial?'sect-demo':guest?sessionStorage.getItem('visiting'):storage.get('id')
 if(!key){key=crypto.randomUUID();if(guest)sessionStorage.setItem('visiting',key);else storage.set('id',key)}
 const disk=multi||trial?null:await archive()
 const data=multi?null:trial?create():disk.saved||JSON.parse(storage.get('solo')||'null')||create(),active=new Map()
 if(trial&&location.hash==='#trade'){
  for(const [i,j] of [[3,0],[2,1],[0,3],[3,1]])found(data.frontier,plan(i,j))
  evolve(data.frontier,8*30+4)
 }
 function demo(choice){
  if(!trial||location.hash!=='#trade'||multi)return
  tick()
  if(choice===5)clock(data,new Map(),last,30)
  if(choice===6||choice===7)simulate(data.frontier,choice===6?'buy':'sell',100000)
  sync()
 }
 if(location.hash==='#annals')evolve(data.frontier,30*136)
 function persist(){
  if(multi||trial)return
  const warn=()=>fail('此浏览器无法保存，当前进度仅本页有效')
  const json=JSON.stringify(data)
  if(disk.db){
   try{
    const tx=disk.db.transaction('realm','readwrite')
    tx.onabort=warn;tx.objectStore('realm').put(json,'world')
    return
   }catch{}
  }
  if(!storage.set('solo',json))warn()
 }
 let previewStarted=false
 let last=performance.now(),lastsave=last,inflight=false,pending=[],off=false,timer
 function tick(){
  const now=performance.now()
  if(!multi){
   if(location.hash==='#trade'&&trial&&!previewStarted){last=now;return}
   clock(data,active,now,Math.min((now-last)/1000,1),Date.now());last=now
  }
 }
 function waitYears(){
  if(location.hash!=='#letters'||!trial||multi||!data)return
  tick()
  // A local, disposable world. Never a command accepted by the server.
  const seconds=30*16
  clock(data,new Map(),last,seconds)
  sync()
 }
 async function sync(){
  if(inflight)return
  inflight=true
  let job=pending[0],body={key,...read(),...job?.input}
  try{
   let r
   if(multi){
    const response=await fetch('/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(3800)})
    if(!response.ok)throw Error()
    r=await response.json()
   }else{
    tick()
    if(body.act==='enter')previewStarted=true
    r=exchange(data,active,body,last)
    if(!trial&&(last-lastsave>1500||job||document.hidden)&&r.p){
     persist()
     lastsave=last
    }
   }
   if(off){off=false;fail('已重新连上山河')}
   if(job)pending.shift()
   receive(r)
   if(job)job.resolve(r.result)
  }catch(e){
   if(!off){console.warn(e);off=true;fail('与山河失去连接，正在重试')}
  }finally{
   inflight=false
   if(pending.length&&!off)queueMicrotask(sync)
  }
 }
 function send(act,v=null){
  return new Promise(resolve=>{pending.push({input:{act,v,nonce:crypto.randomUUID()},resolve});sync()})
 }
 timer=setInterval(sync,145);sync()
 addEventListener('visibilitychange',sync)
 addEventListener('pagehide',()=>{
  if(trial)return
  if(!multi)persist()
  else fetch('/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...read(),key,present:false,active:false}),keepalive:true}).catch(()=>{})
 })
 return {send,sync,waitYears,demo,desk:signDesk(key,data,trial,multi,persist)}
}

// The full ledger may grow beyond the per-origin localStorage allowance.
// Keep the old save as a migration fallback; never write a trial to either.
function archive():Promise<{db?:IDBDatabase,saved?:any}>{
 return new Promise(resolve=>{
  try{
   const req=indexedDB.open('wenshan.annals',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('realm')
   req.onerror=req.onblocked=()=>resolve({})
   req.onsuccess=()=>{
    const db=req.result
    const read=db.transaction('realm','readonly').objectStore('realm').get('world')
    read.onsuccess=()=>{try{resolve({db,saved:read.result?JSON.parse(read.result):null})}catch{resolve({db})}}
    read.onerror=()=>resolve({})
   }
  }catch{resolve({})}
 })
}
