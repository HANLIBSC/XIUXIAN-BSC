const assert=require('node:assert/strict')
module.exports=async p=>{
 const wait=n=>p.waitForTimeout(n)
 let requests=0
 p.on('request',r=>{if(r.url().endsWith('/state'))requests++})
 assert.match(await p.locator('.tourHead').innerText(),/云上京/)
 const active=i=>p.locator('[data-route="'+(i-1)+'"]').getAttribute('aria-pressed')
 assert.equal(await active(5),'true')
 assert.equal(await p.locator('[data-route]').count(),8)
 for(let width of [1280,1440,1728]){
  await p.setViewportSize({width,height:Math.round(width*.625)});await wait(288)
  const header=await p.locator('.tourHead').boundingBox(),links=await p.locator('.tourLinks').boundingBox()
  assert.ok(header.x+header.width+8<links.x)
  assert.ok(links.x+links.width<width)
 }
 for(const n of [1,4,3,2,6,8,7,5]){
  await p.keyboard.press(String(n));await wait(360)
  assert.equal(await active(n),'true')
 }
 for(let name of ['晚霞','云雨','雷暴','飘雪','云雾','晴空']){
  await p.keyboard.press('g');await wait(238)
  assert.equal(await p.locator('#cycleWeather span').innerText(),name)
 }
 await p.locator('[data-route="7"]').click();await wait(401)
 assert.equal(await active(8),'true')
 await p.locator('#cycleWeather').click()
 assert.equal(await p.locator('#cycleWeather span').innerText(),'云雾')
 await p.keyboard.down('Space');await wait(430);await p.keyboard.up('Space')
 await p.keyboard.press('f');await wait(610)
 assert.equal(await p.locator('#cycleWeather span').innerText(),'云雾')
 await p.keyboard.press('i');await p.screenshot({path:'dev/titan/onServer.png'})
 await p.goto(p.url().split('#')[0]+'#sky-6')
 await wait(260);await p.waitForSelector('[data-route="5"][aria-pressed=true]',{timeout:34000})
 assert.equal(await p.locator('#cycleWeather span').innerText(),'晚霞')
 assert.equal(requests,0)
 console.log('PASS local server, 3 desktop widths, 8 routes, 6 skies, key/button, manual, replay, deep link. No save requests.')
}
