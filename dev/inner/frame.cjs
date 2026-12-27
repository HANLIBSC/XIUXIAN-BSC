const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path');
process.chdir(path.join(__dirname,'../..'))
;(async()=>{
 const code=es.buildSync({entryPoints:['dev/inner/check.ts'],write:false,bundle:true,format:'esm',minify:true}).outputFiles[0].text
 const base=fs.readFileSync('play/index.html','utf8')
 let html='<!doctype html><html><meta charset="utf-8"><style>body{margin:0}</style><body>'
 for(let key of ['id="relief"',...['Tower','Bell','Head','Lion','Sovereign','Throne','Shelf','Rack','Cauldron','Dragon','Orrery'].map(n=>'data-jade="'+n+'"')]){
  if(key.startsWith('data-jade')){
   const id=key.split('"')[1]
   const name='art/imperial/'+id
   const filepath=fs.existsSync(name+'.motion')?name+'.motion':name+'.glb'
   if(fs.existsSync(filepath)){
    const data=require('zlib').gzipSync(fs.readFileSync(filepath),{level:2})
    html+='<script data-jade="'+id+'" id="mesh'+id+'" type="application/octet-stream">'+data.toString('base64')+'</script>'
    continue
   }
  }
  const p=base.indexOf(key)
  if(p<0)continue
  html+=base.slice(base.lastIndexOf('<script',p),base.indexOf('</script>',p)+9)
 }
 const dest=path.resolve('dev/inner/test.html')
 fs.writeFileSync(dest,html+'<script type="module">'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
  const p=await b.newPage({viewport:{width:1344,height:840}})
  p.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,1200))})
  const threw=new Promise((_,fail)=>p.once('pageerror',e=>fail(e)))
  await p.goto(pathToFileURL(dest).href)
  await Promise.race([p.waitForFunction(()=>typeof window.probe==='function',null,{timeout:18000}),threw])
  if(process.env.AUDIT){
   const summary=await p.evaluate(async()=>{
    let max=0
    const measures=[]
    for(let k=0;k<48;k++){
     let a=performance.now(),out=window.probe([k,'stage',11+k*.03])
     if(k<6)measures.push([k,Math.round(performance.now()-a),out[2]])
     max=Math.max(max,out[2])
     await new Promise(requestAnimationFrame)
    }
    const start=performance.now()
    for(let i=0;i<65;i++){
     window.probe([0,'stage',14+i*.03]);await new Promise(requestAnimationFrame)
    }
    return {measures,max,fps:Math.round(65000/(performance.now()-start))}
   })
   console.log('AUDIT',JSON.stringify(summary))
  }
  for(let s of process.argv.slice(2)){
   const [name,id,sec]=s.split('-')
   const stats=await p.evaluate(async v=>{const run=window.probe(v);await new Promise(requestAnimationFrame);window.probe(v);return run},[+id||0,name,+sec||11])
   await p.screenshot({path:'dev/inner/'+s+'.png'});console.log(s,stats)
  }
 }finally{await b.close();fs.rmSync(dest,{force:true})}
})()
