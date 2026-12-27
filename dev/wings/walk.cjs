const {strict:assert}=require('assert')
module.exports=async(p,snap)=>{
 const key=x=>p.keyboard.press(x),photo=n=>snap('wings/'+n),wait=s=>p.waitForSelector(s,{state:'attached',timeout:14500})
 const walk=async n=>{
  await key('p');await wait('[data-motion=walk]')
  await p.keyboard.down('Shift');await p.keyboard.down('w')
  await wait('[data-motion=inside]')
  if(n===0)await photo('enter')
  await wait('[data-audience=yes]');await p.keyboard.up('w');await p.keyboard.up('Shift')
  await photo('speak'+n)
  await key('e');await wait('[data-ra="begin"]')
  if(!n){await photo('question');await p.click('[data-ra="begin"]');await photo('game')}
  await key('Escape');await key('f');await wait('[data-motion="walk"]');await key('p');await wait('[data-motion="fly"]')
  console.log('pass lobby '+n)
 }
 await walk(0)
 await key('b');await photo('gallery');await p.click('[data-wing="34"]');await photo('last')
 await walk(34)
 await key('5');await key('p');await wait('[data-motion="air"]');await photo('levitate')
 await key('i');await photo('secret');await key('i');await key('p')
 await wait('[data-motion=fly]');assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0])
 console.log('PASS')
}

