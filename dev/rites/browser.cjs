const assert=require('node:assert/strict')
module.exports=async page=>{
 const {solve}=await import('./solve.mjs'),{persona}=await import('../../src/rites.js')
 const open=async id=>{await page.evaluate(i=>window.take(i),id);await page.waitForTimeout(36)}
 const key=k=>page.keyboard.press(k)
 await open(0)
 assert.equal(await page.evaluate(()=>document.activeElement.dataset.ra),'begin')
 await key('Enter')
 await key('ArrowRight')
 await key('Enter')
 assert.match(await page.locator('.r-note').innerText(),/1 步/)
 await key('Escape')
 assert.equal(await page.locator('dialog[open]').count(),0)
 await open(0)
 assert.match(await page.locator('.r-note').innerText(),/上次/)
 await page.locator('[data-ra=new]').click()
 await page.locator('[data-ri="5"]').click()
 await page.locator('[data-ra=undo]').click()
 await page.locator('[data-ra=hint]').click()
 assert.match(await page.locator('.r-note').innerText(),/第二排/)
 await key('Escape')
 for(const id of [0,3,8,...Array.from({length:48},(_,i)=>i).filter(i=>![0,3,8].includes(i))]){
  const {game}=persona(id),moves=solve(id,47)
  await open(id)
  await key('Enter')
  if(game===5||game===6){
   if(game===6){
    await page.waitForTimeout(100)
    await key(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][(moves[0]+1)%4])
    assert.match(await page.locator('.r-note').innerText(),/方位不对/)
   }
   for(const move of moves){
    if(game===5)await page.waitForTimeout(move-7)
    else await page.waitForTimeout(130)
    await key(game===5?'Space':['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][move%4])
   }
  }else if(id===0||id===5||id===7){
   for(const move of moves)await page.locator('[data-ri="'+move+'"]').click({timeout:1500})
  }else {
   await page.evaluate(moves=>{for(const n of moves)document.querySelector('[data-ri="'+n+'"]').click()},moves)
  }
  const x=await page.evaluate(()=>({phase:document.querySelector('.r-page').dataset.phase,steps:window.p.rites?.[room]?.moves,sends:window.sends,goal:document.querySelector('.r-goal').textContent,msg:document.querySelector('.r-note').textContent}))
  assert.equal(x.phase,'end',id+' '+JSON.stringify(x))
  assert.equal(x.steps,moves.length);assert.equal(x.sends,1)
  if(id===0){
   await page.locator('dialog').screenshot({path:'dev/rites/success.png'})
   await page.locator('[data-ra=new]').click()
   await page.evaluate(moves=>{for(const n of moves)document.querySelector('[data-ri="'+n+'"]').click()},moves)
   assert.equal(await page.evaluate(()=>window.sends),1)
  }
  await key('Escape')
  console.log('passed',id)
 }
 for(const [width,height] of [[1440,900],[1280,720],[1024,640]]){
  await page.setViewportSize({width,height})
  const limits=await page.evaluate(()=>{
   const errors=[]
   for(let i=0;i<48;i++){
    take(i)
    const m=document.getElementById('modal')
    const x=m.scrollWidth-m.clientWidth,y=m.scrollHeight-m.clientHeight
    if(x||y)errors.push([i,x,y])
    document.querySelector('.r-x').click()
   }
   return errors
  })
  console.log('Layout',width,height,JSON.stringify(limits))
  assert.deepEqual(limits,[])
 }
}
