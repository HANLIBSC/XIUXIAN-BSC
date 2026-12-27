const assert=require('node:assert/strict')
module.exports=async(p,snap)=>{
 const key=k=>p.keyboard.press(k),wait=t=>p.waitForTimeout(t)
 const hit=s=>p.locator(s).click({timeout:5000})
 await key('Enter');await p.waitForSelector('#stats',{timeout:5100});await snap('wild/sharedStart')
 await key('n');await snap('wild/map1')
 await hit('[data-chart="2,0"]');await hit('[data-sail]')
 await p.waitForSelector('#place:has-text("桃源洲")',{timeout:3500})
 await wait(1900);await snap('wild/town')
 await p.keyboard.down('Shift');await p.keyboard.down('w');await p.keyboard.down('q');await wait(1530)
 await p.keyboard.up('Shift');await p.keyboard.up('w');await p.keyboard.up('q')
 await wait(700);await key('n');await snap('wild/map2')
 if(!await p.locator('[data-tend=restore]').isEnabled()){
  await key('n');await p.keyboard.down('q');await wait(2600);await p.keyboard.up('q');await key('n')
 }
 await hit('[data-tend=restore]')
 await p.waitForSelector('.chartFoot:has-text("护林")',{timeout:3600})
 await snap('wild/restore')
 await key('n');await key('m');await hit('[data-go=south]')
 await wait(990)
 assert.equal(await p.locator('#qi').textContent(),'修为 2 / 30')
 console.log('PASS real journey, ecology and recall',await p.locator('#place').textContent())
}
