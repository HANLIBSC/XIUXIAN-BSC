module.exports=async(p,snap)=>{
 const k=a=>p.keyboard.press(a),b=a=>p.locator('#modal [data-go="'+a+'"]').click({timeout:2400})
 await k('Enter');await p.locator('#stats').waitFor({timeout:4000});await k('Escape');await p.waitForTimeout(1700)
 let setup=await p.evaluate(()=>{
  let data=JSON.parse(localStorage.getItem('wenshan3.solo')),m=Object.values(data.players)[0]
  data.s.gate={name:'祖师',uid:99};data.s.seals=4;data.s.donors=Array(4).fill(data.s.gate)
  data.s.time=160
  Object.assign(m,{x:94,y:81,z:-122,yaw:0,rank:4,qi:118,days:821,limit:136})
  return JSON.stringify(data)
 })
 await p.addInitScript(s=>localStorage.setItem('wenshan3.solo',s),setup)
 await p.reload();await p.waitForSelector('#loading',{state:'detached'});await k('Enter');await p.locator('#stats').waitFor();await snap('mature')
 await k('e');await b('thunder')
 for(let i=0;i<3;i++){
  await p.waitForFunction(()=>{const o=document.querySelector('#needle');let pct=Number.parseFloat(o?.style.left);return pct>=39&&pct<=49})
  await k('Space');await p.waitForTimeout(185)
 }
 await p.locator('dialog h2').filter({hasText:'此生已结'}).waitFor({timeout:4300})
 await snap('ascend');console.log('ending',await p.locator('dialog').innerText());await b('next')
 await p.waitForTimeout(400);await k('j')
 console.log('after', (await p.locator('dialog').innerText()).slice(0,140))
}
