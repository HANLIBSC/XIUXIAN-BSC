const assert=require("node:assert/strict")
module.exports=async(p,snap)=>{
 const press=k=>p.keyboard.press(k),btn=id=>p.locator('[data-order="'+id+'"]').click({timeout:5400}),wait=n=>p.waitForTimeout(n),log=s=>snap('order/'+s)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const play=async()=>{if(await p.locator('#modal').isVisible())await press('Escape')}
 const stats=async()=>console.log((await p.locator('#schoolSign').innerText()).replace(/\s+/g,' '),await p.locator('#decree').textContent(),(await p.locator('.ordBottom').allTextContents())[0])
 if(process.env.MODE==='join'){
  await btn('join1');await wait(950);await log('gate')
  for(let i=0;i<4;i++){
   await stats()
   await p.keyboard.down('w')
   try{await p.waitForFunction(()=>document.querySelector('#decree [data-go="order"]'),null,{timeout:12000})}finally{await p.keyboard.up('w')}
   await wait(250)
   await log('init'+i)
   await press('g');await wait(420);await stats()
   if(i===2){await press('t');await log('advance');await play()}
   await press('g');await wait(240)
  }
  assert.match(await p.locator('#schoolSign').textContent(),/掌门/)
  await press('t');await log('inherit')
  await btn('confirm');await btn('leave');await wait(400)
 }
 await btn('tabbuild');await p.fill('[data-choice=name]','照夜剑宗');await log('charter');await btn('found')
 await wait(1310);await log('homegate');await press('t');await wait(350);await stats()
 for(let i=0;i<5;i++){
  if(i===1||i===3)await p.selectOption('[data-choice=craft]',String(i===1?1:2))
  await btn('hire');await wait(245)
 }
 await stats();await log('list');await btn('tabattack');await log('command')
 await btn('depart');await wait(1370);await stats()
 await log('flying');await press('i');await log('wing');await press('i')
 await press('g')
 for(let i=0;i<45;i++){
  await wait(950)
  let dir=await p.locator('#decree').textContent()
  if(i%3===0)console.log(i,dir)
  if(i===4)await log('wind')
  if(dir.includes('下令')){
   await press('g');await wait(710);await log('arrive');await press('k');await wait(424);await log('target')
   break
  }
 }
 assert(await p.locator('#warfront:visible').count(),'battle started')
 console.log(await p.locator('#warfront').innerText())
 assert.deepEqual(errors,[])
 console.log('PASS 飞行亲征')
}
