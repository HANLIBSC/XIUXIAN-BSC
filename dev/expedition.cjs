const fs=require('node:fs'),assert=require('node:assert/strict')
module.exports=async p=>{
 fs.mkdirSync('dev/expedition',{recursive:true})
 const wait=n=>p.waitForTimeout(n),key=k=>p.keyboard.press(k)
 const shot=n=>p.screenshot({path:'dev/expedition/'+n+'.png'})
 const click=k=>p.locator('dialog [data-go="'+k+'"]').click({timeout:4900})
 async function go(i){
  await key('m');await click('to'+i)
  await p.locator('#action [data-go=interact]').waitFor({timeout:39000})
  await wait(1480)
  let name=await p.locator('#place').innerText()
  console.log(i,name)
  await key('e');await wait(300)
  assert.equal(await p.locator('dialog h2').innerText(),name)
 }
 await key('Enter');await p.locator('#stats').waitFor({timeout:6500})
 for(const i of [9,10,12,11,1,13]){
  await go(i)
  if(i===1){
   await click('repair');await p.locator('[data-go=lift]').waitFor({timeout:5500});await key('Escape');continue
  }
  await click('lightWay');await wait(690)
  await shot('site'+i)
  await key('Escape');await wait(320);await key('p')
  await wait(1480);await shot('view'+i)
  await p.keyboard.down('s');await p.keyboard.down('Space')
  await wait(i===13?1390:679);await p.keyboard.up('Space');await wait(i===13?1650:723);await p.keyboard.up('s')
  await p.mouse.move(756,467);await p.mouse.down();await p.mouse.move(756,i===13?552:523,{steps:19});await p.mouse.up()
  await wait(800);await shot('wide'+i)
  await key('p')
 }
 await key('m');await wait(360);await shot('complete')
 assert.ok((await p.locator('dialog').innerText()).includes('5 / 5'))
 await click('south');await wait(900);await shot('return')
 console.log('PASS 5/5 lit, south trip')
}
