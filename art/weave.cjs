// Optional texture source. The game and Blender scenes ship the two finished banners.
const fs=require('node:fs')
const pw=require(process.env.N+'/playwright')
;(async()=>{
 const browser=await pw.chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 try{
  const p=await browser.newPage()
  for(const [side,name]of ['Tianshu','Standard'].entries()){
   const image=await p.evaluate(side=>{
    const canvas=document.createElement('canvas')
    const w=canvas.width=512,h=canvas.height=2048,c=canvas.getContext('2d')
    c.fillStyle=side?'#efb92c':'#1a1e23'
    c.fillRect(0,0,w,h)
    c.fillStyle=c.strokeStyle=side?'#211e16':'#ffce49'
    for(let i of [17,34]){
     c.lineWidth=i===17?8:3;c.strokeRect(i,i,w-2*i,h-2*i)
    }
    for(let a=0;a<2;a++)for(let b=0;b<2;b++){
     c.save();c.translate(a*w,b*h);c.scale(a?-1:1,b?-1:1)
     c.lineWidth=8;c.beginPath();c.moveTo(35,138);c.lineTo(60,138);c.lineTo(60,60);c.lineTo(118,60)
     c.lineTo(118,103);c.lineTo(87,103);c.lineTo(87,35);c.stroke();c.restore()
    }
    for(let y of [123,h-123]){
     c.save();c.translate(w/2,y);c.rotate(Math.PI*.25)
     c.fillRect(-26,-26,52,52);c.fillStyle=side?'#efb92c':'#1a1e23';c.fillRect(-9,-9,18,18);c.restore()
    }
    c.textAlign='center'
    if(side){
     c.translate(w/2,h/2);c.rotate(Math.PI*.5);c.font='bold 352px Arial'
     c.fillText('BINANCE',0,124,1664)
    }else{
     c.font='bold 283px STKaiti, Songti SC, serif'
     for(let [j,letter] of [...'币安天枢'].entries())c.fillText(letter,w/2,527+j*399)
    }
    return canvas.toDataURL().split(',')[1]
   },side)
   fs.writeFileSync('art/'+name+'.png',Buffer.from(image,'base64'))
  }
 }finally{await browser.close()}
})()
