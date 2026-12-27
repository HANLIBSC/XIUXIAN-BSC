const assert=require('node:assert/strict')
module.exports=async (p,snap)=>{
 const key=k=>p.keyboard.press(k),wait=m=>p.waitForTimeout(m),btn=k=>p.locator('[data-order="'+k+'"]').click({timeout:4800})
 const capture=async name=>{await p.screenshot({path:'dev/order/'+name+'.png'})}
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const start=async()=>{
  await p.evaluate(()=>{
   const stream=document.querySelector('#ocean').captureStream(30),parts=[]
   const recorder=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.4d002a',videoBitsPerSecond:14800000})
   recorder.ondataavailable=e=>parts.push(e.data)
   window.saveCut=()=>new Promise(ok=>{
    recorder.onstop=()=>{
     const a=document.createElement('a')
     a.href=URL.createObjectURL(new Blob(parts,{type:'video/mp4'}));a.download='Take.mp4';a.click()
     stream.getTracks().forEach(t=>t.stop());ok()
    }
    recorder.stop()
   })
   recorder.start(550)
  })
 }
 const finish=async name=>{
  const [d]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>window.saveCut())])
  await d.saveAs('dev/order/release/'+name+'.mp4')
  console.log('PASS',name)
 }
 await wait(2300);await key('i');await wait(360)
 await capture('panorama');await start();await wait(1100)
 await p.keyboard.down('Shift');await p.keyboard.down('w')
 await p.waitForFunction(()=>document.getElementById('op').textContent.includes('按 Q 落在阶上'),null,{timeout:13500})
 await wait(1140);await p.keyboard.up('w');await p.keyboard.up('Shift');await wait(640)
 await capture('courtView');await p.keyboard.down(' ');await wait(1930);await p.keyboard.up(' ')
 await p.mouse.move(740,407);await p.mouse.down();await p.mouse.move(520,455,{steps:38});await p.mouse.up()
 await wait(500);await finish('御剑穿双龙天阙')
 await key('i');await key('t');await btn('tabbuild');await p.fill('[data-choice=name]','照夜剑宗');await btn('found')
 await wait(2900);await key('i');await capture('cleanGate')
 await key('i');await key('t')
 for(let i=0;i<5;i++){
  if(i===2)await p.selectOption('[data-choice="craft"]','2')
  await btn('hire');await wait(130)
 }
 await btn('tabattack');await btn('depart');await wait(2700);await key('i');await capture('cleanWing')
 await start();await wait(1130);await key('g')
 await p.waitForFunction(()=>/下令/.test(document.querySelector('#decree').textContent),null,{timeout:58000})
 await wait(750);await key('g');await p.waitForSelector('#warfront:not([hidden])',{state:'attached',timeout:4800})
 await wait(880);await key('k');await wait(380);await capture('cleanBattle')
 await p.keyboard.down('w');await wait(3360);await key('c');await wait(1550)
 await p.keyboard.up('w');await wait(1100)
 await finish('率二百六十弟子夺脉')
 assert.deepEqual(errors,[])
}
