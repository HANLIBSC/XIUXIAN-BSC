const assert=require('node:assert/strict'),fs=require('fs')
module.exports=async(p,snap)=>{
 const key=k=>p.keyboard.press(k),hold=n=>p.waitForTimeout(n),wait=s=>p.waitForSelector(s,{state:'attached',timeout:24000})
 const shot=n=>p.screenshot({path:'dev/wings/movie/'+n+'.png'})
 fs.mkdirSync('dev/wings/movie',{recursive:true})
 const faults=[];p.on('pageerror',e=>faults.push(e.stack))
 await key('i');await hold(680)
 await p.evaluate(()=>{
  const stream=document.querySelector('#ocean').captureStream(30),blobs=[]
  const recorder=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.4d002a',videoBitsPerSecond:18500000})
  recorder.ondataavailable=e=>blobs.push(e.data)
  window.stopMovie=()=>new Promise(resolve=>{
   recorder.onstop=()=>{
    const el=document.createElement('a');el.href=URL.createObjectURL(new Blob(blobs,{type:'video/mp4'}))
    el.download='Court.mp4';el.click()
    stream.getTracks().forEach(t=>t.stop());resolve()
   }
   recorder.stop()
  })
  recorder.start(620)
 })
 for(let i=0;i<6;i++){
  if(i){
   await key('b');await p.click('[data-wing="'+i+'"]');await wait('[data-motion="fly"]');await key('i')
  }
  await hold(i?760:1550)
  await shot('gate'+i)
  if(i===1){await p.keyboard.down('q');await wait('[data-motion="walk"]');await p.keyboard.up('q')}
  else {await key('p');await wait('[data-motion="walk"]')}
  await hold(590)
  await p.keyboard.down('Shift');await p.keyboard.down('w')
  if(!i){await hold(2240);await shot('steps')}
  await wait('[data-motion="inside"]')
  await hold(710);await shot('hall'+i)
  await wait('[data-audience="yes"]')
  await p.keyboard.up('Shift');await p.keyboard.up('w')
  await hold(1050);await shot('visit'+i)
  await key('e');await wait('[data-ra=begin]');await hold(1250);await shot('audience'+i);await hold(580)
  await key('Escape')
  console.log('PASS movie hall',i)
 }
 await key('i');await key('f');await hold(900)
 await key('p');await p.keyboard.down('Space');await hold(2450)
 await p.keyboard.up('Space');await key('p');await hold(1230)
 const [download]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>window.stopMovie())])
 await download.saveAs('dev/wings/release/天宫入殿实录.mp4')
 assert.deepEqual(faults,[]);console.log('PASS movie')
}

