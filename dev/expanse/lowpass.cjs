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
  for(const key of ['forest','cliff','hall-3']){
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
   if(key==='forest'){
    assert.equal(await label.textContent(),'栖华洲')
    await page.keyboard.press('p');await wait(14)
    assert.match(await hint.textContent(),/唤剑/)
    await shot('free')
    await page.keyboard.down('q');await wait(26);await page.keyboard.up('q')
    await wait(10);assert.match(await hint.textContent(),/横移/)
    await page.keyboard.down('w');await page.keyboard.down('Shift');await wait(11)
    await shot('run');await page.keyboard.up('w');await page.keyboard.up('Shift')
    await page.keyboard.press('Space');await wait(16)
    assert.match(await hint.textContent(),/收剑/)
   }else if(key==='cliff'){
    await page.keyboard.down('Space');await wait(14);await page.keyboard.up('Space')
    await page.keyboard.down('a');await wait(7);await page.keyboard.up('a');await shot('rise')
   }else{
    await page.keyboard.press('p');await wait(7)
    await page.keyboard.down('w');await page.keyboard.down('Shift')
    await page.waitForFunction(()=>document.querySelector('.tourKeys>span').textContent.includes('出殿'),null,{timeout:40000})
    await page.keyboard.up('Shift');await page.keyboard.up('w')
    await wait(12);await shot('walk')
   }
   if(key!=='hall-3'){
    await page.keyboard.press('f');await page.keyboard.press('i');await wait(14)
    assert.ok(page.url().endsWith('#'+key))
    await shot('back')
   }
   await page.close()
  }
  assert.deepEqual(errors,[])
  console.log('PASS desktop controls and room entry, no game save requested')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
