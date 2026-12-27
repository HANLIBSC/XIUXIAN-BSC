const assert=require('node:assert/strict')
module.exports=async(p)=>{
 const key=k=>p.keyboard.press(k),hold=n=>p.waitForTimeout(n),wait=s=>p.waitForSelector(s,{state:'attached',timeout:18000})
 const down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
 const height=(h,dir)=>p.waitForFunction(([h,dir])=>{
   const v=parseInt(document.querySelector('.tourKeys>span').textContent.replaceAll(',',''))
   return (v-h)*dir>=0
 },[h,dir],{timeout:22000})
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await key('i');await hold(850)
 await p.evaluate(()=>{
  const stream=document.querySelector('#ocean').captureStream(30),chunks=[]
  const rec=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.4d002a',videoBitsPerSecond:14000000})
  rec.ondataavailable=e=>chunks.push(e.data)
  window.endCapture=()=>new Promise(done=>{
   rec.onstop=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(chunks,{type:'video/mp4'}))
    a.download='Trial.mp4';a.click()
    stream.getTracks().forEach(t=>t.stop());done()
   }
   rec.stop()
  })
  rec.start(640)
 })
 await hold(1550);await down('q');await height(95,-1);await up('q')
 console.log('descended');await hold(540)
 await down('Space');await height(146,1);await up('Space')
 await down('w');await hold(2890);await up('w');await hold(700)
 console.log('climbed')
 await key('b');await wait('.directory');await p.click('[data-wing="0"]')
 await wait('[data-court="太微正殿"]');await key('i')
 await hold(1240);await down('w');await hold(2450);await up('w')
 await hold(730);await down('q');await wait('[data-motion="walk"]');await up('q')
 console.log('landed')
 await hold(600);await down('w');await wait('[data-motion="inside"]')
 await hold(1030);await down('Shift');await wait('[data-audience="yes"]')
 await up('Shift');await up('w');await hold(1450)
 const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>window.endCapture())])
 await dl.saveAs('dev/stable/release/御剑穿云与落地实测.mp4')
 assert.deepEqual(errors,[])
 console.log('PASS recorded cloud descent, climb, approach, Q, walk and entry')
}
