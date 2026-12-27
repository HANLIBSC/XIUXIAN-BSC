module.exports=async(p,snap)=>{
 await p.waitForTimeout(2100)
 await snap('wild/settled')
 await p.keyboard.press('n'); await snap('wild/book')
 for(let [id,f] of [['0,-3','snow'],['0,2','fall'],['-2,0','dunes'],['2,0','bloom']]){
  await p.locator('[data-chart="'+id+'"]').click({timeout:2500})
  await p.locator('[data-sail]').click()
  await p.waitForTimeout(1350)
  await snap('wild/'+f)
  await p.keyboard.press('n')
 }
 await p.keyboard.press('n')
 await p.keyboard.down('w');await p.waitForTimeout(2900); await p.keyboard.up('w')
 await snap('wild/close')
 await p.keyboard.down('Shift');await p.keyboard.down('Space'); await p.waitForTimeout(3900)
 await p.keyboard.up('Space');await p.keyboard.up('Shift')
 await snap('wild/sky')
}
