const assert=require('node:assert/strict')
module.exports=async(p,snap)=>{
 const wait=ms=>p.waitForTimeout(ms),key=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
 const trouble=[]
 p.on('pageerror',e=>trouble.push(e.message))
 p.on('console',e=>{if(e.type()==='error')trouble.push(e.text().slice(0,130))})
 await wait(1400)
 await p.evaluate(()=>{
  const stream=document.querySelector('#ocean').captureStream(30),chunks=[]
  const rec=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.4d002a',videoBitsPerSecond:13500000})
  rec.ondataavailable=e=>chunks.push(e.data)
  window.endCapture=()=>new Promise(done=>{
   rec.onstop=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(chunks,{type:'video/mp4'}))
    a.download='Battle.mp4';a.click()
    stream.getTracks().forEach(t=>t.stop());done()
   }
   rec.stop()
  })
  rec.start(640)
 })
 await wait(910);await key('x');await wait(570);await key('k')
 await wait(650);await down('w')
 await wait(3180)
 await p.mouse.move(700,410);await p.mouse.down();await p.mouse.move(640,425,{steps:20});await p.mouse.up()
 await wait(620);await key('c');await wait(1580)
 await up('w');await wait(700)
 await p.mouse.move(686,390);await p.mouse.down();await p.mouse.move(577,382,{steps:40});await p.mouse.up()
 await wait(2420)
 await down('w');await wait(1240);await up('w')
 await wait(380);await key('k');await wait(1530)
 const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>window.endCapture())])
 await dl.saveAs('dev/war/release/桃源洲攻城实录.mp4')
 console.log(await p.locator('.warCue').textContent())
 assert.deepEqual(trouble,[])
 console.log('PASS recorded a flight through the battle')
}
