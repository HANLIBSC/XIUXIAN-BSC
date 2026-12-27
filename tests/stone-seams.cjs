const {build}=require('esbuild')
const assert=require('node:assert/strict')
const path=require('node:path')
async function main(){
 const {outputFiles}=await build({entryPoints:[path.resolve(__dirname,'../src/stoneface.ts')],bundle:true,format:'esm',write:false,minify:true})
 const {stoneRelief}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
 const t=performance.now(),a=stoneRelief(),elapsed=performance.now()-t
 assert.equal(stoneRelief(),a)
 const {data,width,height}=a.image
 assert.equal(data.byteLength,width*height*4)
 assert(a.generateMipmaps)
 for(let k=0;k<4;k++){
  const d=(x,y)=>data[4*((x%width)+(y%height)*width)+k]
  let edge=0,mean=0
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const dx=Math.abs(d(x+1,y)-d(x,y)),dy=Math.abs(d(x,y+1)-d(x,y))
   if(x===width-1)edge+=dx
   if(y===height-1)edge+=dy
   mean+=dx+dy
  }
  const ratio=edge*width/mean
  console.log('channel','RGBA'[k],'wrap seam/mean local gradient',ratio.toFixed(3))
  assert(ratio>=.7&&ratio<1.4)
 }
 console.log('PASS one shared detail texture',a.image.width,a.image.height,'bytes',a.image.data.byteLength,'elapsed',elapsed.toFixed(1),'ms')
}
main().catch(e=>{console.error(e);process.exitCode=1})
