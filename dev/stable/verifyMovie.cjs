const pw=require(process.env.N+'/playwright')
;(async()=>{
 const b=await pw.chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:880,height:550}})
 await p.goto('file://'+process.cwd()+'/dev/stable/release/御剑穿云与落地实测.mp4')
 let v=p.locator('video')
 await v.evaluate(async(el)=>{el.muted=true;await el.play()})
 await p.waitForTimeout(190)
 const metadata=await v.evaluate(el=>[el.videoWidth,el.videoHeight,el.duration,el.getVideoPlaybackQuality()])
 console.log('Clip',metadata)
 for(let t of [1,4,6,8,10,12,14,16,18,20,22,24,26,29,32]){
  if(t>=metadata[2])continue;await v.evaluate(async(el,t)=>{el.pause();el.controls=false;await new Promise(r=>{el.onseeked=r;el.currentTime=t})},t)
  await p.waitForTimeout(180);await p.screenshot({path:'dev/stable/moment'+t+'.png'})
 }
 }finally{await b.close()}
})()
