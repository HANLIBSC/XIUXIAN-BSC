const pw=require(process.env.N+'/playwright')
;(async()=>{
 const b=await pw.chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:880,height:550}})
 await p.goto('file://'+process.cwd()+'/dev/wings/release/天宫入殿实录.mp4')
 let v=p.locator('video')
 await v.evaluate(async(el)=>{el.muted=true;await el.play()})
 await p.waitForTimeout(190)
 const metadata=await v.evaluate(el=>[el.videoWidth,el.videoHeight,el.duration,el.getVideoPlaybackQuality()])
 console.log('Clip',metadata)
 for(let t of [1,5,12,21,25,33,41,49,55,62,69,75]){
  if(t>=metadata[2])continue;await v.evaluate(async(el,t)=>{el.pause();el.controls=false;await new Promise(r=>{el.onseeked=r;el.currentTime=t})},t)
  await p.waitForTimeout(180);await p.screenshot({path:'dev/wings/moment'+t+'.png'})
 }
 }finally{await b.close()}
})()
