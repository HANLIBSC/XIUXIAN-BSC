const pw=require(process.env.N+'/playwright'), fs=require('fs');
(async()=>{
 const browser=await pw.chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle='+(process.env.GPU||'swiftshader'),'--no-default-browser-check']})
 try{
 const p=await browser.newPage({viewport:{width:+process.env.W||1440,height:+process.env.H||900},deviceScaleFactor:1})
 p.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,490))});p.on('pageerror',e=>console.log(e.stack.slice(0,500)))
 await p.goto(process.env.URL||'http://127.0.0.1:5828/')
 const snap=async file=>{await p.waitForTimeout(530);await p.screenshot({path:'dev/'+file+'.png'})}
 await p.waitForSelector('#loading',{state:'detached',timeout:32000})
 await snap(process.env.NAME||'title')
 if(process.argv[2])await require('./'+process.argv[2]+'.cjs')(p,snap)
 }finally{await browser.close()}
})()
