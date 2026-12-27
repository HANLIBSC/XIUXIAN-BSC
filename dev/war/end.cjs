const assert=require('node:assert/strict')
module.exports=async(p,snap)=>{
 const {create,exchange}=await import('../../src/session.js')
 const {evolve}=await import('../../src/society.js')
 const data=create(),w=data.frontier,key='9'.repeat(32)
 const active=new Map()
 const send=(act,v)=>exchange(data,active,{key,act,v,nonce:act+v?.move,present:true},100)
 let b
 for(let n=0;n<300&&!b;n++){
  evolve(w,120)
  b=Object.values(w.dynasty.wars).find(b=>b.siege&&b.site==='2,0'&&b.teams[0].size>=150&&b.teams[1].size>=150)
 }
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 assert(p.url().startsWith('file:'))
 assert(send('enter','青云').p)
 assert(send('sail',b.site).result.ok)
 assert(send('battle',{id:b.id,move:'join',side:0}).result.ok)
 assert(send('battle',{id:b.id,move:'sword'}).result.ok)
 evolve(w,115)
 data.s.time=22;data.s.weather=0
 await p.addInitScript(([data,key])=>{
  localStorage.setItem('wenshan3.id',key)
  localStorage.setItem('wenshan3.solo',JSON.stringify(data))
 },[data,key])
 await p.reload()
 await p.waitForSelector('#loading',{state:'detached',timeout:30000})
 await p.keyboard.press('Enter')
 await p.waitForSelector('#bar')
 console.log("resume",await p.locator("#place").textContent(),await p.locator("#warfront").innerText())
 await p.waitForFunction(()=>document.querySelector('.warEnd')?.textContent?.includes('桃源洲'),null,{timeout:21000})
 await snap('war/end')
 await p.keyboard.press('j')
 await p.waitForFunction(()=>document.querySelector('.journal')?.textContent?.includes('此生战绩'),null,{timeout:5000})
 await snap('war/journal')
 assert((await p.locator('.journal').innerText()).includes('施法 1 次'))
 assert.deepEqual(errors,[])
 console.log('PASS finish an actual saved fight and read personal battle journal')
}
