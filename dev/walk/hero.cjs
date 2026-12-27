const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path');
process.chdir(path.join(__dirname,'../..'))
;(async()=>{
 const code=es.buildSync({entryPoints:['dev/walk/hero.ts'],write:false,bundle:true,format:'esm',minify:true}).outputFiles[0].text
 const base=fs.readFileSync('play/index.html','utf8')
 let html='<!doctype html><html><meta charset="utf-8"><style>body{margin:0}</style><body>'
 for(let key of ['id="human"','id="relief"',...['Head','Lion','Sovereign','Throne','Shelf','Rack','Cauldron','Dragon','Orrery'].map(n=>'data-jade="'+n+'"')]){
  const p=base.indexOf(key)
  if(p<0)continue
  html+=base.slice(base.lastIndexOf('<script',p),base.indexOf('</script>',p)+9)
 }
 for(let name of ['General','Oracle','Elder','Dancer','Regent','Scribe','Herbalist','Vanguard','Seer','Tide']){
  const f='art/imperial/'+name+'.glb'
  if(fs.existsSync(f))html+='<script data-model="'+name+'" type="text/plain">'+fs.readFileSync(f).toString('base64')+'</script>'
 }
 const dest=path.resolve('dev/walk/test.html')
 fs.writeFileSync(dest,html+'<script type="module">'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
  const p=await b.newPage({viewport:{width:1344,height:840}})
  p.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,1200))})
  const threw=new Promise((_,fail)=>p.once('pageerror',e=>fail(e)))
  await p.goto(pathToFileURL(dest).href)
  await Promise.race([p.waitForFunction(()=>typeof window.probe==='function',null,{timeout:18000}),threw])
  for(let s of process.argv.slice(2)){
   const [name,id,sec]=s.split('-')
   const stats=await p.evaluate(async v=>{const run=window.probe(v);await new Promise(requestAnimationFrame);window.probe(v);return run},[+id||0,name,+sec||11])
   await p.screenshot({path:'dev/walk/'+s+'.png'});console.log(s,stats)
  }
 }finally{await b.close();fs.rmSync(dest,{force:true})}
})()
