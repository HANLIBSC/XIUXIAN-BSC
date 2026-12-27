const assert=require("node:assert/strict")
const pw=require(process.env.N+'/playwright')
;(async()=>{
 const b=await pw.chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 try{
 const p=await b.newPage({viewport:{width:800,height:480}})
 for(const [i,clip]of ['御剑穿双龙天阙','率二百六十弟子夺脉'].entries()){
  await p.goto('file://'+process.cwd()+'/dev/order/release/'+clip+'.mp4')
  const v=p.locator('video')
  const info=await v.evaluate(async el=>{el.muted=true;await el.play();el.pause();el.controls=false;return [el.videoWidth,el.videoHeight,el.duration]})
  assert(info[0]===1600&&info[1]===960&&info[2]>8)
  console.log('PASS',clip,info)
  for(let k=0;k<4;k++){
   await v.evaluate(async(el,t)=>await new Promise(r=>{el.onseeked=r;el.currentTime=t}),info[2]*[.07,.46,.74,.905][k])
   await p.waitForTimeout(141);await p.screenshot({path:'dev/order/decode'+i+k+'.png'})
  }
 }
 }finally{await b.close()}
})()
