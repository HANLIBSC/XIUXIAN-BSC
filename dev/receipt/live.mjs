import {sign65,sealOffice,verify65} from '../../src/seal65.js'
const p={uid:1,soul:1,life:1},data={players:{a:p}}
const trace=async(url,opt)=>{
 const {method,params}=JSON.parse(opt.body)
 const r=await fetch(url,opt)
 const a=await r.clone().json()
 console.log(url,method,params[0]?.to||'',a.result||a.error?.message)
 return r
}
const ask=sealOffice(data,'probe',(chain,proof)=>verify65(chain,proof,trace))
const proof=await sign65(crypto.getRandomValues(new Uint8Array(32)),56,o=>ask('a',o),p,'probe')
console.log(proof.check)
