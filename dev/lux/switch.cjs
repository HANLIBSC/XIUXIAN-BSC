const assert=require('node:assert/strict')
module.exports=async (p,snap)=>{
 const errs=[]
 p.on('pageerror',e=>errs.push(e.message))
 p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Shader Error|context lost/i.test(m.text()))errs.push(m.text().slice(0,180))})
 await p.keyboard.press('h')
 const q=p.locator('[data-go="quality"]')
 await q.waitFor({timeout:5500})
 const size=async()=>p.locator('#ocean').evaluate(el=>[el.width,el.height])
 assert.deepEqual(await size(),[1440,900])
 for (let round=0;round<2;round++){
  const width=round?1440:1280,height=round?900:800
  await q.click()
  await p.setViewportSize({width,height});await p.waitForTimeout(520)
  assert((await q.innerText()).includes('流畅'))
  assert.deepEqual(await size(),[Math.floor(width*.74),Math.floor(height*.74)])
  await q.click()
  await p.waitForTimeout(520)
  assert((await q.innerText()).includes('精细'))
  assert.deepEqual(await size(),[width,height])
 }
 await p.keyboard.press('Escape')
 await snap('lux/resume')
 assert.deepEqual(errs,[])
 console.log('PASS resize, high/low toggles, graphics context')
}
