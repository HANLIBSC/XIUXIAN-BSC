const fs=require('node:fs'),assert=require('node:assert/strict')
module.exports=async p=>{
 const dir='dev/titan/'+(process.env.OUT||'tour')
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
 ts.push([.16,1,2.2,3.7,5.7,7.8,9.3,11,13.2,14.9,15.92,16.6,17.15,17.86,18.92,20.2,21.87,23.74,25.65],
 [1.9,3.2,4.76,6.71,8.9,10.26,12,13.4,15.73,18.24,20.74,21.65,23.28,25.3,26.5],
 [1.60,2.9,4.35,6.5,7.48,7.75,9.71,11.4,13.32,13.64,15.22,17.73,19.17,20.34,22.1,23.87,24.76],
 [1.73,3.75,5,7.46,9.87,11.94,13.69,15.56,17.45,18.89,20.18,21.62,23.84,25.69,27.63])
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
  await press('g')
  await wait(3100);await shot('mist')
  await press('g')
  await wait(2740);await shot('clear')
  await press('6');await wait(4290);await press('g')
  await wait(3000);await shot('rain')
  await press('g');await wait(4250);await shot('storm')
  await press('g');await wait(2890);await shot('snow')
  await press('g');await wait(2840);await shot('fog')
  await press('g');await wait(3960);await shot('return')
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
 console.log('PASS new tour choices, no local saves, key input and restart')
 await press('Enter')
 await p.locator('button[data-go=visit]').waitFor({timeout:18000});await wait(1230);await shot('back')
 await p.locator('button[data-go=visit]').click()
 await p.locator('.tourHead').waitFor({timeout:18000})
 assert.equal(faults.length,0,faults.join(' '))
 console.log('PASS title and return')
}
