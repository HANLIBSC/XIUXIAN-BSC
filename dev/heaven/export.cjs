// Run from project root: N=/path/to/node_modules node dev/heaven/export.cjs
// The node_modules folder supplied via N must contain Playwright.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const pw=require(process.env.N?path.join(process.env.N,'playwright'):'playwright')
process.chdir(path.join(__dirname,'../..'))
const es=require('esbuild')
;(async()=>{
 const code=es.buildSync({entryPoints:['dev/heaven/model.ts'],bundle:true,format:'esm',write:false,minify:true}).outputFiles[0].text
 const fp=path.join(__dirname,'model.html'),dest=path.join(__dirname,'HeavenGate.glb')
 const html=fs.readFileSync('play/index.html','utf8')
 const sculpts=['Lion','Head'].map(id=>{
  const mark=html.indexOf('<script data-jade="'+id+'"')
  if(mark<0)throw Error('Missing '+id+' in play/index.html')
  return html.slice(mark,html.indexOf('</script>',mark)+9)
 }).join('')
 fs.writeFileSync(fp,'<!doctype html><meta charset="utf-8">'+sculpts+'<script type="module">'+code.replaceAll('</script>','<\\/script>')+'</script>')
 const b=await pw.chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-default-browser-check']})
 try{
  const p=await b.newPage(),chunks=[]
  p.on('console',m=>{if(m.type()!=='debug')console.log(m.text().slice(0,600))})
  const threw=new Promise((_,reject)=>p.once('pageerror',reject))
  await p.exposeFunction('pushBlock',s=>{chunks.push(Buffer.from(s,'base64'))})
  await p.goto(pathToFileURL(fp).href)
  await Promise.race([p.waitForFunction(()=>window.complete,null,{timeout:69000}),threw])
  const byteLength=await p.evaluate(()=>window.complete)
  const data=Buffer.concat(chunks)
  if(byteLength!==data.length||data.readUInt32LE(8)!==data.length||data.toString('ascii',0,4)!=='glTF')throw Error('incomplete')
  fs.writeFileSync(dest,data)
  const doc=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)))
  console.log('GLB',dest,'bytes',data.length,'nodes',doc.nodes.map(n=>n.name),'animations',doc.animations.map(a=>a.name))
 }finally{await b.close();fs.rmSync(fp,{force:true})}
})()
