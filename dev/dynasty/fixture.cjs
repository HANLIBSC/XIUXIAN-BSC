const fs=require('fs'),path=require('path'),es=require('esbuild'),{chromium}=require(process.env.N?process.env.N+'/playwright':'playwright')
const out='dev/dynasty/'+process.argv[2]
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const code=(await es.build({entryPoints:['dev/dynasty/fixture.ts'],bundle:true,write:false,format:'iife',minify:true})).outputFiles[0].text
 const html=fs.readFileSync('play/index.html','utf8'),i=html.indexOf('<script>',html.indexOf('id="human"'))
 if(i<0)throw Error('script marker')
 fs.writeFileSync(out+'/run.html',html.slice(0,i)+'<script>'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 const p=await b.newPage({viewport:{width:1500,height:820}})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))});p.on('pageerror',e=>errors.push(e.stack.slice(0,380)))
 await p.goto(require('url').pathToFileURL(path.resolve(out+'/run.html')).href)
 await p.waitForFunction(()=>!!window.sample)
 for(const name of process.argv.slice(3)){
   const v=await p.evaluate(n=>window.sample(n, n==='night'?32:80),name)
   console.log(name,v)
   await p.screenshot({path:out+'/'+name+'.png'})
 }
 }finally{await b.close();fs.unlinkSync(out+'/run.html');if(errors.length)throw Error(errors.slice(0,3).join('\n'))}
})()
