import {checkReceipt,sealOffice,sign65,verify65} from './seal65.js'

// Keep the seed on this origin. Use a non-exportable wrapping key. These
// keys have no authority over wallets, funds or other accounts.
async function device(id:string){
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('wenshan.seal65',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('device')
  req.onerror=()=>reject(Error('无法打开本机签印库'))
  req.onsuccess=()=>resolve(req.result)
 })
 try{
  const get=()=>new Promise<any>((resolve,reject)=>{
   const a=db.transaction('device').objectStore('device').get(id)
   a.onsuccess=()=>resolve(a.result);a.onerror=()=>reject(Error('无法读取签印'))
  })
  let box=await get()
  if(!box){
   const wrap=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
   const iv=crypto.getRandomValues(new Uint8Array(12)),s=crypto.getRandomValues(new Uint8Array(32))
   const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},wrap,s)
   s.fill(0)
   await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction('device','readwrite')
    tx.oncomplete=()=>resolve();tx.onabort=()=>reject(Error('签印写入失败，请刷新重试'))
    tx.objectStore('device').add({wrap,iv,sealed},id)
   })
   box=await get()
  }
  return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:box.iv},box.wrap,box.sealed))
 }finally{db.close()}
}
export function signDesk(key,data,trial,shared,persist){
 const mode=trial?'preview':shared?'shared':'solo'
 const local=data&&sealOffice(data,mode,document.documentElement.hasAttribute('data-shared')?
  (chain,proof)=>post('/verify65',{chain,proof}):verify65)
 async function post(path,body){
  const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(46000)})
  const a=await r.json()
  if(!r.ok)throw Error(a.error||'未能向主网验签')
  return a
 }
 const ask=o=>shared?post('/seal65',{key,...o}):local(key,o)
 let temporary
 return {
  async sign(p){
   const seed=trial?(temporary??=crypto.getRandomValues(new Uint8Array(32))).slice():await device(key)
   try{
    const proof=await sign65(seed,56,ask,p,mode)
    if(!shared&&!trial)persist()
    return proof
   }finally{seed.fill(0)}
  },
  async last(){
   const {proof}=await ask({step:'read'})
   if(proof&&!await checkReceipt(proof))throw Error('上次签印校验失败')
   return proof
  }
 }
}
