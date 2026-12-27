const assert=require('node:assert/strict')
module.exports=async(p,snap)=>{
 const wait=n=>p.waitForTimeout(n),key=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
 const trouble=[]
 p.on('pageerror',e=>trouble.push(e.message))
 p.on('console',e=>{if(e.type()==='error')trouble.push(e.text().slice(0,140))})
 await wait(1350);await key('i')
 await snap('wild/begin')
 await p.evaluate(()=>{
  const stream=document.querySelector('#ocean').captureStream(30),chunks=[]
  const rec=new MediaRecorder(stream,{mimeType:'video/mp4;codecs=avc1.4d002a',videoBitsPerSecond:11500000})
  rec.ondataavailable=e=>chunks.push(e.data)
  window.endCapture=()=>new Promise(done=>{
   rec.onstop=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob(chunks,{type:'video/mp4'}))
    a.download='NewWorld.mp4';a.click()
    stream.getTracks().forEach(t=>t.stop());done()
   }
   rec.stop()
  })
  rec.start(640)
 })
 await wait(350);await down('w');await wait(2650)
 await down('Shift');await down('Space');await wait(2350)
 await up('Space')
 await p.mouse.move(580,415);await p.mouse.down();await p.mouse.move(589,494,{steps:35});await p.mouse.up()
 await snap('wild/ridge')
 await wait(3460)
 await snap('wild/oversea')
 const waitForArrival=p.waitForFunction(()=>document.querySelector('.tourHead>span').textContent==='千川洲',null,{timeout:31000})
 await waitForArrival
 await wait(4400)
 await up('Shift');await up('w')
 await snap('wild/over3')
 const arrived=await p.locator('.tourHead>span').textContent()
 assert.equal(arrived,'千川洲')
 console.log('Continuous flight to',arrived)
 const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>window.endCapture())])
 await dl.saveAs('dev/wild/release/飞越新洲.mp4')
 await key('n')
 await snap('wild/discovery')
 assert((await p.locator('.sheet').textContent()).includes(arrived))
 for(let [id,name] of [['0,-3','winter'],['0,2','maple'],['-2,0','sand'],['2,0','peach']]){
  await p.locator('[data-chart="'+id+'"]').click({timeout:2500})
  await p.locator('[data-sail]').click()
  await key('i');await wait(1280);await snap('wild/'+name);await key('n')
 }
 await snap('wild/atlas')
 assert.deepEqual(trouble,[])
 console.log('PASS medium and long range flight, discovery and return')
}
