import assert from 'node:assert/strict'
import {ml_dsa65} from '@noble/post-quantum/ml-dsa.js'
import {sealOffice,sign65,verify65,valid65,checkReceipt,verifier} from '../src/seal65.js'
const p={uid:42,life:2,soul:6,deed:{tick:5,what:'帮千山洲砌墙',id:'c1'}}
const data={players:{p}},seed=crypto.getRandomValues(new Uint8Array(32))
let now=1,step
const office=sealOffice(data,'shared',async(chain,proof)=>{assert(valid65(proof));return {chain,block:12,via:'evm'}},()=>now)
const ask=a=>{step=a;return office('p',a)}
const first=await sign65(seed,56,ask,p,'shared')
assert(await checkReceipt(JSON.parse(JSON.stringify(first))))
await assert.rejects(ask(step))
assert(!await checkReceipt({...first,payload:first.payload.map((c,i)=>i===9?'其他行为':c)}))
assert(!await checkReceipt({...first,check:{chain:1}}))
await assert.rejects(sign65(seed,1,ask,p,'shared'))
await assert.rejects(sign65(crypto.getRandomValues(new Uint8Array(32)),56,ask,p,'shared'))
const alter=async cb=>assert.rejects(sign65(seed,56,async a=>{
 if(a.step==='finish')cb(a)
 return ask(a)
},p,'shared'))
await alter(a=>{a.sig=a.sig.slice(2)})
await alter(()=>{now+=121000})
await alter(()=>{p.deed={tick:6,id:'c2',what:'新记录'}})
await alter(()=>{data.players.p={...p,life:3,uid:43}})
assert.deepEqual(data.seals[6].proof,first)
assert.equal(JSON.stringify(data).includes(Buffer.from(seed).toString('hex')),false)
const valid='0x'+'0'.repeat(63)+'1',invalid='0x'+'0'.repeat(64)
function rpc(network,native,evm){
 return async(url,{body})=>{
  const {method,params}=JSON.parse(body)
  assert(!url.includes('testnet'))
  let result
  if(method==='eth_chainId')result=network
  else if(method==='eth_blockNumber')result='0x2a'
  else{
   assert.equal(method,'eth_call');assert.equal(params[1],'0x2a')
   const a=params[0]
   if(a.to){
    assert.equal(a.to,verifier);assert.equal(a.data.length,2+5293*2)
    const raw=Buffer.from(a.data.slice(2),'hex')
    const yes=ml_dsa65.verify(raw.slice(1984),raw.slice(1952,1984),raw.slice(0,1952))
    result=native?yes?valid:invalid:'0x'
   }else{
    assert(a.data.length>30000&&a.data.includes(first.pub))
    result=evm==='ok'?a.data.includes(first.sig)?valid:invalid:evm
   }
  }
  return {ok:true,json:async()=>({jsonrpc:'2.0',id:1,result})}
 }
}
assert.equal((await verify65(56,first,rpc('0x38',true))).via,'native')
assert.equal((await verify65(56,first,rpc('0x38',false,'ok'))).via,'evm')
for(const wrong of [rpc('0x1',true),rpc('0x38',false,'0x'),rpc('0x38',false,valid),rpc('0x38',false,invalid)])
 await assert.rejects(verify65(56,first,wrong))
console.log('PASS ML-DSA-65 issuance, domain, device, replay, altered work, expiry, rebirth, wrong network, empty / constant RPC results and negative controls')
