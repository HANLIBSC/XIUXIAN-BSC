// A read-only BEP-736 receipt. No wallet, transaction, approval or transfer.
import {ml_dsa65 as pq} from '@noble/post-quantum/ml-dsa.js'
export const verifier='0x0000000000000000000000000000000000000071'
import {init65} from './mainnetCode.js'
const nodes=['https://bsc-dataseed.bnbchain.org','https://bsc-rpc.publicnode.com','https://bsc-dataseed1.bnbchain.org']
export const hex=a=>Array.from(a,b=>b.toString(16).padStart(2,'0')).join('')
function bytes(s,n){
 if(typeof s!=='string'||s.length!==2*n||!/^[0-9a-f]+$/.test(s))throw Error('签名格式有误')
 return Uint8Array.from(s.match(/../g),x=>parseInt(x,16))
}
const hash=async data=>new Uint8Array(await crypto.subtle.digest('SHA-256',data))
export const fingerprint=async pub=>hex(await hash(bytes(pub,1952)))
export const digest=async payload=>hex(await hash(new TextEncoder().encode(JSON.stringify(payload))))
export function valid65(proof){
 try{return pq.verify(bytes(proof.sig,3309),bytes(proof.message,32),bytes(proof.pub,1952))}catch{return false}
}
// ABI-encoded constructor arguments to a read-only eth_call. No state
// overrides, no deployment, no signer or transaction RPC.
const word=n=>n.toString(16).padStart(64,'0')
function evmCheck(input){
 const parts=[input.slice(2,3906),input.slice(3906,3970),input.slice(3970)]
 let offset=96,body='',head=''
 for(const v of parts){
  head+=word(offset)
  body+=word(v.length/2)+v.padEnd(Math.ceil(v.length/64)*64,'0')
  offset=96+body.length/2
 }
 return {data:'0x'+init65+head+body,gas:'0xf00000'}
}
export async function verify65(chain,proof,call=fetch){
 if(chain!==56||!valid65(proof))throw Error('请使用 BSC 主网和有效签名')
 const input='0x'+proof.pub+proof.message+proof.sig
 const ok='0x'+word(1),no='0x'+word(0)
 for(const url of nodes){
  const rpc=async(method,params=[])=>{
   const response=await call(url,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(4800)})
   if(!response.ok)throw Error('RPC '+response.status)
   const a=await response.json()
   if(a.id!==1||a.error||typeof a.result!=='string')throw Error('RPC 未返回结果')
   return a.result
  }
  try{
   const [network,at]=await Promise.all([rpc('eth_chainId'),rpc('eth_blockNumber')])
   if(network!=='0x38'||!/^0x[0-9a-f]{1,13}$/.test(at))continue
   const native=data=>rpc('eth_call',[{to:verifier,data},at])
   const sign=await native(input)
   if(sign!==ok&&sign!=='0x')continue
   const check=sign===ok?native:data=>rpc('eth_call',[evmCheck(data),at])
   if(sign!=='0x' || await check(input)===ok){
    const negative=input.slice(0,-1)+(input.endsWith('0')?'1':'0')
    if(await check(negative)!==no)continue
    return {chain,block:parseInt(at,16),node:new URL(url).hostname,via:sign===ok?'native':'evm'}
   }
  }catch{}
 }
 throw Error('主网节点不可用或验签未通过，请稍后重试')
}
// Keep the challenge outside the save. Bind it to the actual world, life,
// latest earned deed and signing key. Only a successful proof is retained.
export function sealOffice(data,mode,verify=verify65,now=Date.now){
 const pending=new Map()
 function entry(p){return p.deed||{id:'entry-'+p.uid,what:'入山登记',tick:p.enteredAt??0}}
 return async(key,{step,chain,pub,sig,nonce})=>{
  const p=data.players[key]
  if(!p||p.dead)throw Error('请先进入这一世')
  if(step==='read')return {proof:data.seals?.[p.soul]?.proof||null}
  if(chain!==56)throw Error('网络不支持')
  const fp=await fingerprint(pub),prior=data.seals?.[p.soul]
  if(prior&&prior.fingerprint!==fp)throw Error('签印设备已变，请回到首次签印的浏览器')
  const deed=entry(p)
  if(step==='start'){
   data.sealWorld??=crypto.randomUUID()
   const payload=['WENSHAN/RECEIPT/1',mode,chain,verifier,data.sealWorld,p.soul,p.uid,p.life,
    deed.id,deed.what,deed.tick,fp,crypto.randomUUID(),now()+120000]
   pending.set(key,{payload})
   return {payload}
  }
  const ticket=pending.get(key)
  const live=()=>ticket&&pending.get(key)===ticket&&ticket.payload[12]===nonce&&ticket.payload[13]>now()&&
   data.players[key]===p&&!p.dead&&ticket.payload[5]===p.soul&&ticket.payload[6]===p.uid&&ticket.payload[7]===p.life&&
   ticket.payload[8]===entry(p).id&&ticket.payload[9]===entry(p).what&&ticket.payload[10]===entry(p).tick&&
   ticket.payload[2]===chain&&ticket.payload[11]===fp
  if(step!=='finish'||!live()||ticket.busy)throw Error('请重新签印，记录已变或请求已过期')
  ticket.busy=true
  try{
   const payload=ticket.payload,proof={pub,sig,payload,message:await digest(payload)}
   if(!valid65(proof))throw Error('本地验签失败')
   proof.check=await verify(chain,proof)
   if(!live())throw Error('签印期间记录有变，请重试')
   data.seals??={}
   data.seals[p.soul]={fingerprint:fp,proof}
   return {proof}
  }finally{if(pending.get(key)===ticket)pending.delete(key)}
 }
}
export async function checkReceipt(proof){
 try{
  const a=proof.payload
  return Array.isArray(a)&&a.length===14&&a[0]==='WENSHAN/RECEIPT/1'&&a[3]===verifier&&
   a[2]===56&&a[2]===proof.check.chain&&a[11]===await fingerprint(proof.pub)&&proof.message===await digest(a)&&valid65(proof)
 }catch{return false}
}
export async function sign65(seed,chain,ask,actor,mode){
 const {publicKey,secretKey}=pq.keygen(seed)
 try{
  const pub=hex(publicKey)
  const {payload:a}=await ask({step:'start',pub,chain})
  if(a.length!==14||a[0]!=='WENSHAN/RECEIPT/1'||a[1]!==mode||a[2]!==chain||a[3]!==verifier||
   a[5]!==actor.soul||a[6]!==actor.uid||a[7]!==actor.life||a[8]!== (actor.deed?.id||'entry-'+actor.uid)||
   a[9]!==(actor.deed?.what||'入山登记')||a[10]!== (actor.deed?.tick??actor.enteredAt??0)||
   a[11]!==await fingerprint(pub))throw Error('签印内容已变，请核对后重试')
  const message=await digest(a),sig=hex(pq.sign(bytes(message,32),secretKey))
  if(!valid65({pub,message,sig}))throw Error('签名失败')
  const {proof}=await ask({step:'finish',chain,pub,sig,nonce:a[12]})
  if(proof.message!==message||!(await checkReceipt(proof)))throw Error('回执不符')
  return proof
 }finally{secretKey.fill(0)}
}
