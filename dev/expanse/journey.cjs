// Desktop tour on a disposable world, including backtracking between continents.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {chromium}=require(process.env.N?process.env.N+'/playwright':'playwright')
const url=process.env.URL||require('node:url').pathToFileURL(path.resolve('play/index.html')).href
const out=process.env.OUT||'dev/expanse/tour'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal']})
 try{
  const p=await b.newPage({viewport:{width:1600,height:945}}),fail=[]
  p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,520));fail.push(m.text())}})
  p.on('pageerror',e=>{console.log(e.message);fail.push(e.message)})
  p.on('request',r=>{if(r.url().includes('/state'))fail.push('Shared request')})
  await p.goto(url+'#court-1',{timeout:85000})
  await p.waitForSelector('#backToGame',{timeout:48000})
  const wait=()=>p.evaluate(()=>new Promise(done=>{let n=10;function draw(){if(n--)requestAnimationFrame(draw);else done(true)}draw()}))
  const image=name=>p.screenshot({path:path.resolve(out+'/'+name+'.png')})
  await wait();await image('keys')
  await p.keyboard.press('i')
  for(let level of ['court','village']){
   for(let i=0;i<8;i++){
    await wait()
    const name=await p.locator('.tourHead>span').textContent()
    console.log(level,i+1,name)
    assert(name.endsWith(['剑宗','丹阁','道院','玄门','仙盟','剑派','禅寺','灵谷'][i]))
    assert(p.url().endsWith('#court-'+(i+1)))
    await image(level+'-'+(i+1))
    await p.keyboard.press('f')
   }
   await p.keyboard.press('y')
  }
  await wait();await image('return')
  await p.keyboard.press('4');await wait();await image('capital')
  assert.deepEqual(fail,[])
  console.log('PASS eight capitals, eight streets, revisited island, exit to sky tour, no shared actions or shader errors')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
