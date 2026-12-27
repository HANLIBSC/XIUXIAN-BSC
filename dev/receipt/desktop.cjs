const {chromium}=require(process.env.N?process.env.N+'/playwright':'playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const base=process.env.BASE||'http://127.0.0.1:5849/',out=process.env.OUT||'qa'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle='+(process.env.GPU||'metal')]})
 const errors=[]
 try{
  const page=await browser.newPage({viewport:{width:1600,height:916},deviceScaleFactor:1})
  page.on('pageerror',e=>{console.log('error',e.stack?.slice(0,310));errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,185))})
  page.on('request',r=>{if(r.url().includes('/state'))errors.push('Trial touched shared save')})
  const press=k=>page.keyboard.press(k),shot=k=>page.screenshot({path:path.join(out,k+'.png')})
  const wait=n=>page.evaluate(n=>new Promise(ok=>{function step(){if(n--)requestAnimationFrame(step);else ok(true)}step()}),n)
  const text=async()=>console.log((await page.locator('#freight').innerText()).replaceAll('\n',' '))
  await page.goto(base+'#trade',{timeout:85000})
  await page.waitForSelector('#loading',{state:'detached',timeout:40000})
  await wait(8);await shot('ship');await text()
  await press('e');await wait(9);await text();await shot('aboard')
  if(process.env.REEL){
   await press('i')
   for(let i=0;i<50;i++)await shot('movie-'+String(i).padStart(3,'0'))
   await press('i')
  }
  await page.waitForFunction(()=>document.querySelector('#freight').innerText.includes('护住'),null,{timeout:15500})
  await shot('escort');await press('5');await wait(5);await press('5');await wait(5)
  await press('4');await wait(3);await shot('ledger')
  console.log(await page.locator('.deed').innerText())
  await press('6');await wait(3);await press('7');await wait(3)
  await page.locator('[data-go=sign65]').click()
  await page.waitForFunction(()=>document.querySelector('#imprint').innerText.includes('通过')&&document.querySelector('[data-go=proof65]').disabled===false,null,{timeout:37000})
  console.log(await page.locator('#imprint').innerText())
  await shot('signature')
  const download=page.waitForEvent('download');await page.locator('[data-go=proof65]').click()
  await (await download).saveAs(path.join(out,'sample-private.json'))
  await press('Escape')
  for(const [k,tag] of [['2','bridge'],['3','city']]){
   await press(k);await wait(12)
   for(let j=0;k==='3'&&j<14&&!(await page.locator('#freight').innerText()).includes('筑城');j++){
    await press('5');await wait(3);await press(k);await wait(7)
   }
   await text();await shot(tag)
   assert((await page.locator('#freight').innerText()).includes(k==='2'?'天桥':'筑城'))
   await press('i');await wait(5);await shot(tag+'-clean')
   if(process.env.REEL)for(let i=0;i<25;i++)await shot('movie-'+String(i+(k==='2'?50:75)).padStart(3,'0'))
   await press('i')
   if(process.env.REEL&&!((await page.locator('#freight').innerText()).includes(k==='2'?'天桥':'筑城'))){
    await press(k);await wait(7)
    for(let j=0;j<14&&!(await page.locator('#freight').innerText()).includes(k==='2'?'天桥':'筑城');j++){
     await press('5');await wait(3);await press(k);await wait(7)
    }
   }
   await press('e');await wait(4);await shot(tag+'-done')
   if(k==='2'){
    assert((await page.locator('#toast').innerText()).includes('铺'))
    for(let i=0;i<2;i++){await press('5');await wait(4)}
   }else assert((await page.locator('#toast').innerText()).includes('砌墙'))
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
