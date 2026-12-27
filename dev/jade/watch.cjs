const fs=require('node:fs'),assert=require('node:assert/strict')
module.exports=async p=>{
 const dir='dev/jade/'+(process.env.OUT||'tour')
 fs.mkdirSync(dir,{recursive:true})
 const wait=n=>p.waitForTimeout(n),press=k=>p.keyboard.press(k),shot=n=>p.screenshot({path:dir+'/'+n+'.png'})
 const check=(await p.evaluate(()=>({id:localStorage.getItem('wenshan3.id'),solo:localStorage.getItem('wenshan3.solo')})))
 assert.equal(check.solo,null);assert.equal(check.id,null)
 let faults=[]
 p.on('pageerror',e=>faults.push(e.stack))
 const t=await p.locator('.tourHead').innerText()
 assert.ok(t.includes('云上京'))
 await press('i')
 const recording=!!process.env.RECORD
 if(recording)await p.evaluate(()=>{
  let surface=document.querySelector('#ocean'),stream=surface.captureStream(30)
  const m=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.4d002a',videoBitsPerSecond:18500000})
  const bytes=[]
  m.addEventListener('dataavailable',e=>bytes.push(e.data))
  window.finish=()=>new Promise(resolve=>{
   m.onstop=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(bytes,{type:'video/mp4'}))
    a.download='Sky.mp4';a.click()
    stream.getTracks().forEach(t=>t.stop());resolve()
   }
   m.stop()
  })
  m.start(500)
 })
 const ts=[[.4,1.64,2.8,4.2,5.65,7.7,9.64,11.6,13.6,15.4,16.4,18.9,21.65],
  [1.4,3,5.4,7,9,12,14.8,17,20.4],[.54,3.6,5,9.4,12,14.2,17.8,20.4,23.56],
  [.52,3.7,7.04,10.4,13.7,16.6,19.5,22.3,25.2]]
 for(let r of (process.env.RECORD||'1234')){
  await press(r)
  let start=Date.now()
  for(let i of ts[Number(r)-1]){
   await wait(Math.max(12,Math.round(1000*i+start-Date.now())))
   await shot('r'+r+'-'+i)
  }
  console.log('route',r,'elapsed',(Date.now()-start)*.001,'s')
 }
 if(recording){
  const download=p.waitForEvent('download',{timeout:9000})
  await p.evaluate(()=>window.finish());await (await download).saveAs(dir+'/run.mp4')
  console.log('film',fs.statSync(dir+'/run.mp4').size,'bytes')
 }
 await press('i')
 await p.locator('button[data-route="1"]').click()
 await wait(540)
 await p.keyboard.down('w');await p.keyboard.down('a');await p.keyboard.down('Space')
 await wait(457);await p.keyboard.up('a');await p.keyboard.up('Space');await p.keyboard.up('w');await shot('manual')
 await p.mouse.move(780,315);await p.mouse.down();await p.mouse.move(870,450,{steps:22});await p.mouse.up();await p.mouse.wheel(0,193)
 await press('f');await wait(550);await shot('restart')
 const check2=await p.evaluate(()=>({id:localStorage.getItem('wenshan3.id'),solo:localStorage.getItem('wenshan3.solo')}))
 assert.deepEqual(check2,check)
 console.log('PASS tour 4 choices, no local saves, key input and restart')
 await press('Enter')
 await p.locator('button[data-go=visit]').waitFor({timeout:18000});await wait(1230);await shot('back')
 await p.locator('button[data-go=visit]').click()
 await p.locator('.tourHead').waitFor({timeout:18000})
 assert.equal(faults.length,0,faults.join(' '))
 console.log('PASS title and return')
}
