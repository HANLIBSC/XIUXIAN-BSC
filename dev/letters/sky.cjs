const assert=require('node:assert/strict')
module.exports=async(p,snap)=>{
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const key=k=>p.keyboard.press(k)
 await p.waitForSelector('#stats')
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.mouse.move(1,1)
 const test=async n=>{
  await snap('letters/'+n)
  const fails=await p.evaluate(()=>Array.from(document.querySelectorAll('dialog[open],.postBody,.postRows,.inkDesk')).filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.className))
  assert.deepEqual(fails,[])
 }
 await p.waitForTimeout(1400);await test('palace')
 await key('o');await p.waitForSelector('.postText')
 await test('sun')
 await key('Escape');await key('r');await test('gear')
 await key('Escape');await key('l');await p.waitForSelector('dialog.dynasty')
 await test('power');await key('Escape')
 await key('b');await p.waitForSelector('.directory')
 await test('halls');await key('Escape')
 await key('n');await p.waitForSelector('dialog.almanac')
 await test('wild');await key('Escape')
 await key('m');await test('map');await key('Escape')
 await key('i');assert(!await p.locator('#stats').isVisible());await key('i')
 await key('h');await test('help');await key('Escape')
 assert.deepEqual(errors,[])
 console.log('PASS bright palace, mail, gear, power, halls, wild, map, help, reduced motion, hide')
}
