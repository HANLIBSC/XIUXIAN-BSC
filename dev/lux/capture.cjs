const fs=require('fs'),path=require('path'),es=require('esbuild'),{chromium}=require(process.env.N?process.env.N+'/playwright':'playwright')
const out='dev/lux/'+(process.env.OUT||'trial')
const names=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const code=(await es.build({entryPoints:['dev/lux/shots.ts'],bundle:true,write:false,format:'iife',minify:true,plugins:[{name:'probe',setup(b){b.onLoad({filter:/[\/]view\.ts$/},({path})=>({contents:fs.readFileSync(path,'utf8').replace('return {draw,projectAt,','return {camera,renderer,pilot,scene,draw,projectAt,'),loader:'ts'}))}}]})).outputFiles[0].text
 const html=fs.readFileSync(process.env.HTML||'play/index.html','utf8');let idx=html.indexOf('<script>',html.indexOf('id="human"'))
 if(idx<0)throw Error('script marker')
 const stage=out+'/test.html'
 fs.writeFileSync(stage,html.slice(0,idx)+'<script>'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal']})
 try{
 const p=await b.newPage({viewport:{width:+process.env.W||1440,height:+process.env.H||880},deviceScaleFactor:+process.env.DPR||1})
 let err=''
 p.on('console',e=>{if(e.text().startsWith('cost'))console.log(e.text());if(e.type()==='error'||e.text().includes('Shader Error')){if(!err)console.log(err=e.text().slice(0,1540))}})
 p.on('pageerror',e=>console.log(err=e.stack.slice(0,455)))
 await p.goto(require('url').pathToFileURL(path.resolve(stage)).href+(process.env.STATS?'#stats':''))
 await p.waitForFunction(()=>!!window.shot||!!window.failed,null,{timeout:46000})
 for(const name of names.length?names:'sky stair god gate lane valley green river hall street chamber face high rain night twilight'.split(' ')){
  const item=await p.evaluate(async ([id,low,measure])=>window.shot(id,low,measure),[name,!!process.env.LOW,!!process.env.BENCH])
  if(err)throw Error('browser error')
  console.log(JSON.stringify(item.metrics))
  fs.writeFileSync(out+'/'+name+'.png',Buffer.from(item.frame,'base64'))
  fs.writeFileSync(out+'/'+name+'.json',JSON.stringify(item.metrics))
 }
 }finally{await b.close();fs.rmSync(stage,{force:true})}
})()
