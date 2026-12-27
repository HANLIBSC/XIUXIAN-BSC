// Exercise the regular game UI in its disposable single-page sect world.
// Use only visible controls. Do not read or modify an existing game profile.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require(process.env.N?path.join(process.env.N,'playwright'):'playwright')
const root=path.resolve(__dirname,'../..')
const url=new URL(process.env.URL||pathToFileURL(path.join(root,'play/index.html')))
assert(url.protocol==='file:'||url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))
url.hash='sect'
const out=path.resolve(process.env.OUT||'dev/expanse/actual')
fs.mkdirSync(out,{recursive:true})
const logfile=path.join(out,'traverse.log')
fs.writeFileSync(logfile,'')
function log(...items){
 const line=items.join(' ')
 console.log(line);fs.appendFileSync(logfile,line+'\n')
}
;(async()=>{
 const browser=await chromium.launch({
  executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless:true,args:['--use-angle=metal']
 })
 try{
  const page=await browser.newPage({viewport:{width:1600,height:945},serviceWorkers:'block'})
  const failures=[]
  const problem=msg=>{failures.push(msg);log('FAIL',msg)}
  await page.route(/\/state(?:\?|$)/,route=>{problem('shared state request');return route.abort()})
  page.on('pageerror',e=>problem(e.message))
  page.on('console',e=>{
   if(e.type()==='error'||/WebGL.*context lost|shader error/i.test(e.text()))problem(e.text().slice(0,700))
  })
  page.on('crash',()=>problem('renderer terminated'))
  const text=async selector=>(await page.locator(selector).innerText({timeout:4000})).trim()
  const at=async place=>{
   await page.locator('#place').filter({hasText:place}).waitFor({timeout:25000})
   assert.equal(await text('#place'),place)
  }
  const shot=async name=>{
   await page.mouse.move(1544,475)
   await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(done=>{
    let n=9
    function frame(){if(n--)requestAnimationFrame(frame);else done(true)}
    frame()
   })))
   await page.screenshot({path:path.join(out,name+'.png'),timeout:30000})
   const diag=await page.locator('#place,#dist,#action,#stone,#modal[open] h2,#modal[open] [aria-pressed=true]').allInnerTexts()
   log(name,diag.join(' / ').replace(/\s+/g,' '))
   assert.equal(new URL(page.url()).hash,'#sect')
   assert.equal(await page.locator('#backToGame').count(),0)
  }
  const embark=async (i,title)=>{
   await page.keyboard.press('n')
   await page.locator('[data-scenic]').waitFor()
   if(i===8)await shot('01-atlas')
   await page.locator('[data-scenic]').click()
   const choice=page.locator('[data-sight="'+i+'"]')
   await choice.waitFor()
   assert.equal(await page.locator('[data-sight]').count(),11)
   await choice.click()
   const button=page.locator('[data-embark]')
   await button.waitFor()
   if(i===8)await shot('02-realms')
   await button.click()
   await at(title)
   await button.waitFor({state:'hidden'})
  }
  try{
   await page.goto(url.href,{timeout:105000})
   await page.locator('.ordBottom').waitFor({timeout:60000})
   await page.keyboard.press('Escape')
   await page.locator('.ordBottom').waitFor({state:'hidden'})
   await page.locator('#place').waitFor()
   const start=await text('#place')
   assert(start&&start!=='海底龙宫')
   log('initial location',start)
   await embark(8,'海底龙宫')
   await shot('03-dragon')
   assert.match(await text('#action'),/返回/)
   assert.match(await text('#dist'),/龙宫潮珠.*前方/)
   try{
    const amount=async()=>Number((await text('#stone')).match(/\d+/)?.[0])
    const before=await amount()
    await page.keyboard.down('ShiftLeft')
    await page.keyboard.down('KeyW')
    try{
     await page.locator('#action').filter({hasText:/点亮/}).waitFor({timeout:48000})
    }finally{
     await page.keyboard.up('KeyW')
     await page.keyboard.up('ShiftLeft')
    }
    log('arrival',await text('#action'),await text('#dist'))
    await page.keyboard.press('e')
    await page.waitForFunction(n=>Number(document.getElementById('stone').innerText.match(/\d+/)?.[0])>n,before,{timeout:7000})
    assert.equal(await amount(),before+3)
    await shot('04-lit')
   }catch(err){problem('altar flight '+err.message)}
   await page.keyboard.press('f')
   // #place is the tracked waypoint on the surface, not the rider's position.
   await page.locator('#toast').filter({hasText:'已返回出发处'}).waitFor()
   await page.locator('#action').filter({hasText:'御剑前往'}).waitFor()
   await page.locator('#target').waitFor()
   await at(start)
   await shot('05-return')
   await embark(0,'万剑雪山')
   await shot('06-snow')
   assert.match(await text('#dist'),/剑心/)
   assert.match(await text('#op'),/上升|升高|光柱/)
   assert.match(await text('#action'),/飞向剑心/)
   await page.keyboard.press('f')
   await page.locator('#action').filter({hasText:'停止御剑'}).waitFor()
   await page.locator('#action').filter({hasText:'点亮剑心'}).waitFor({timeout:96000})
   await page.keyboard.press('e')
   await page.locator('#dist').filter({hasText:'已点亮'}).waitFor({timeout:5000})
   await shot('07-sword')
   await page.keyboard.press('n')
   await page.locator('[data-scenic]').click()
   await page.locator('figcaption').filter({hasText:'最先点亮'}).waitFor({timeout:6500})
   await shot('08-first')
   assert.deepEqual(failures,[])
   log('PASS regular HUD, atlas, eleven destinations, dragon altar flight and reward, return and snowy mountain. No shared actions or WebGL errors.')
  }catch(e){
   log('visible UI',(await page.locator('body').innerText({timeout:3000}).catch(()=>'' )).slice(0,900))
   await page.screenshot({path:path.join(out,'failure.png'),timeout:6000}).catch(()=>{})
   throw e
  }
 }finally{await browser.close()}
})().catch(e=>{log(e.stack||e.message);process.exitCode=1})
