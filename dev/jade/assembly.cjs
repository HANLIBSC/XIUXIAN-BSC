// Export game placements and structural members. No user progress is read.
const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const script=(await es.build({stdin:{contents:`
 import {createView} from './src/view'
 import {fresh,origin} from './src/world.js'
 const v=await createView(document.getElementById('ocean'))
 const s=fresh();s.gate={};s.beacons={13:{}};s.time=81.5
 v.draw(.01,{...origin(),x:309,y:165,z:-157,yaw:0,pitch:0,v:10},s,'fly')
 const scene=window.probe,city=scene.getObjectByName('太微宫')
 const parts=[],ornaments=[]
 function pack(o){
  const g=o.geometry
  const geo={p:Array.from(g.getAttribute('position').array),idx:g.index?Array.from(g.index.array):null}
  const mat=o.material
  const mats=o.isInstancedMesh?Array.from(o.instanceMatrix.array):o.matrixWorld.toArray()
  const color=o.instanceColor?Array.from(o.instanceColor.array):mat.color.toArray()
  ornaments.push({geo,mats,color})
 }
 scene.updateMatrixWorld(true)
 for(let n of city.children){
  if(/^[a-zA-Z]+-/.test(n.name)){
   parts.push([n.name.split('-')[0],n.children[0].children[0].matrixWorld.toArray()])
  }else if(n.isInstancedMesh)pack(n)
  else if(n.isGroup)n.traverse(o=>{if(o.isMesh)pack(o)})
 }
 for(let n of scene.getObjectByName('云海巡游').children.slice(0,3))parts.push(['Kun',n.matrixWorld.toArray()])
 window.output={parts,ornaments}
 `,resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'esm',minify:true,plugins:[{name:'probe',setup(b){
  b.onLoad({filter:/\/view\.ts$/},args=>({loader:'ts',contents:fs.readFileSync(args.path,'utf8').replace(' const skyCourt=palace(', ' window.probe=scene;const skyCourt=palace(')}))
 }}]})).outputFiles[0].text
 const html=fs.readFileSync('play/index.html','utf8'),idx=html.indexOf('<script>',html.indexOf('id="human"'))
 const loc='dev/jade/preflight.html'
 if(idx<0)throw Error('no bundle')
 fs.writeFileSync(loc,html.slice(0,idx)+'<script type="module">'+script.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal']})
 try{
  const p=await b.newPage({viewport:{width:1440,height:900}})
  p.on('pageerror',e=>console.error(e.stack.slice(0,410)))
  await p.goto(pathToFileURL(path.resolve(loc)).href)
  await p.waitForFunction(()=>!!window.output,null,{timeout:23000})
  const data=await p.evaluate(()=>JSON.stringify(window.output))
  fs.writeFileSync('dev/jade/city.json',data)
  const desc=JSON.parse(data)
  console.log('Members',desc.ornaments.length,'Assets',desc.parts.length)
 }finally{await b.close();fs.rmSync(loc,{force:true})}
})()
