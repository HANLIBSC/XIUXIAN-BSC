const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path');
process.chdir(path.join(__dirname,'../..'))
;(async()=>{
 const code=es.buildSync({entryPoints:['dev/inner/model.ts'],write:false,bundle:true,format:'esm',minify:true}).outputFiles[0].text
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
 const dest=path.resolve('dev/inner/model.html')
 fs.writeFileSync(dest,html+'<script type="module">'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{

  const ids=process.argv.length>2?process.argv.slice(2):[0,1,2,3,4,5]
  for(const id of ids){
   const p=await b.newPage(),chunks=[]
   p.on('console',m=>{if(m.type()!=='debug')console.log(m.text().slice(0,300))})
   const threw=new Promise((_,fail)=>p.once('pageerror',fail))
   await p.exposeFunction('pushBlock',s=>chunks.push(Buffer.from(s,'base64')))
   await p.goto(pathToFileURL(dest).href+'?hall='+id)
   await Promise.race([p.waitForFunction(()=>window.complete,null,{timeout:82000}),threw])
   const n=await p.evaluate(()=>window.complete)
   const raw=Buffer.concat(chunks)
   if(n!==raw.length||raw.readUInt32LE(8)!==n)throw Error('GLB incomplete')
   const file='dev/inner/'+['GoldenHall','Archives','AlchemyHall','SwordHall','Observatory','DragonPalace'][id]+'.glb'
   fs.writeFileSync(file,raw);console.log('Saved',file,n)
   await p.close()
  }
 }finally{await b.close();fs.rmSync(dest,{force:true})}
})()
