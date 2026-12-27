const pw=require(process.env.N+'/playwright')
;(async()=>{
 const b=await pw.chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:880,height:550}})
 await p.goto('file://'+process.cwd()+'/dev/titan/tour/run.mp4')
 let v=p.locator('video')
 await v.evaluate(async(el)=>{el.muted=true;await el.play()})
 await p.waitForTimeout(190)
 const metadata=await v.evaluate(el=>[el.videoWidth,el.videoHeight,el.duration,el.getVideoPlaybackQuality()])
 console.log('Clip',metadata)
 for(let t of [1,5,17,34,60,83,104,118,126,132]){
  await v.evaluate(async(el,t)=>{el.pause();el.controls=false;await new Promise(r=>{el.onseeked=r;el.currentTime=t})},t)
  await p.waitForTimeout(180);await p.screenshot({path:'dev/titan/moment'+t+'.png'})
 }
 }finally{await b.close()}
})()
