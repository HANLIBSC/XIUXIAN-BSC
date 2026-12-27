// Real desktop build, without entry-point instrumentation. No live saves.
const {chromium}=require(process.env.N?process.env.N+'/playwright':'playwright')
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const out=process.env.OUT||'dev/expanse/pass'
const url=process.env.URL||require('node:url').pathToFileURL(path.resolve('play/index.html')).href
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle='+(process.env.GPU||'metal')]})
 try{
  const errors=[]
  for(const key of ['battle','vein']){
   const page=await b.newPage({viewport:{width:1600,height:945},deviceScaleFactor:1})
   page.on('console',m=>{if(m.type()==='error'||/context lost|shader error/i.test(m.text()))errors.push(m.text().slice(0,320))})
   page.on('pageerror',e=>errors.push(e.message.slice(0,260)))
   page.on('request',r=>{if(r.url().includes('/state'))errors.push('Shared state request')})
   const wait=n=>page.evaluate(n=>new Promise(ok=>{function tick(){if(n--)requestAnimationFrame(tick);else ok(true)}tick()}),n)
   const shot=name=>page.screenshot({path:path.join(out,key+'-'+name+'.png')})
   await page.goto(url+'#'+key,{timeout:85000})
   await page.waitForSelector('#backToGame',{timeout:68000})
   const label=page.locator('.tourHead>span')
   const hint=page.locator('.tourKeys>span')
   await wait(13);await shot('start')
   console.log(key,await label.textContent(),await hint.textContent())
   assert.ok(page.url().endsWith('#'+key))
   assert.match(await hint.textContent(),/H 跟看弟子/)
   for(let step=0;step<4;step++){
    await page.keyboard.press('h');await wait(9)
    const text=await hint.textContent()
    console.log('focus',text)
    assert.match(text,/H 换人/)
    await shot('focus'+step)
   }
   await page.keyboard.press('Escape');await wait(6)
   assert.match(await hint.textContent(),/H 跟看弟子/)
   await page.keyboard.press('h');await wait(4)
   await page.keyboard.press(key==='battle'?'z':'x');await wait(7)
   const cue=page.locator('.warCue')
   assert.match(await cue.textContent(),/助阵/)
   assert.match(await hint.textContent(),/H 跟看弟子/)
   await page.keyboard.press('k');await wait(10)
   assert.match(await cue.textContent(),/击退 [1-4] 人/)
   console.log('fight',await cue.textContent())
   await shot('assist')
   await page.keyboard.press('i')
   await wait(6);await shot('wide')
   await page.keyboard.down('w')
   await wait(29);await page.keyboard.up('w')
   await shot('near')
   await page.keyboard.press('f');await wait(12);await shot('next')
   await page.close()
  }
  assert.deepEqual(errors,[])
  console.log('PASS spectating two battle types with tracking camera, switching fighters, intervening and changing sectors, no game save requested')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
