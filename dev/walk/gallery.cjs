const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const ids=['General','Oracle','Elder','Dancer','Regent','Scribe','Herbalist','Vanguard','Seer','Tide'].filter(n=>fs.existsSync('art/imperial/'+n+'.glb'))
 const files=ids.map(n=>'<script type="text/plain" id="'+n+'">'+fs.readFileSync('art/imperial/'+n+'.glb').toString('base64')+'</script>').join('')
 const app=es.buildSync({stdin:{contents:`
 import * as T from 'three'
 import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
 import {residents} from './src/walker.ts'
 import {persona} from './src/rites.js'
 import {halls} from './src/rooms.js'
 const renderer=new T.WebGLRenderer({antialias:true}),camera=new T.PerspectiveCamera(46,1.5,.015,68)
 renderer.setSize(768,624)
 const scene=new T.Scene()
 const panel=document.createElement('canvas'),c=panel.getContext('2d')
 panel.width=1920;panel.height=1040;document.body.appendChild(panel)
 scene.background=new T.Color(0x364357)
 const sun=new T.DirectionalLight(0xffebc7,2.37),back=new T.DirectionalLight(0xc5ecff,1.692),base=new T.HemisphereLight(0xe7eef9,0xd3dfd1,1.391)
 sun.position.set(-3,6,4);back.position.set(2,4,-5);scene.add(sun,base,back)
 const stage=new T.Mesh(new T.PlaneGeometry(45,48).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x394042}))
 scene.add(stage)
 const room=new T.Scene();room.background=new T.Color(0x65747b)
 function softbox(x,y,z,w,h,k){
  const light=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(k,k*.82,k*.64),side:T.DoubleSide}))
  light.position.set(x,y,z);light.lookAt(0,0,0);room.add(light)
 }
 softbox(2.6,2,1.3,3,2,3.8);softbox(-1.3,4,-1,3,3,1.9)
 const pm=new T.PMREMGenerator(renderer),env=pm.fromScene(room,.025,.1,12)
 pm.dispose()
 const ensemble=new Map()
 Promise.all(Array.from(document.querySelectorAll('script[type="text/plain"]')).map(async source=>{
  const raw=Uint8Array.from(atob(source.textContent.trim()),s=>s.charCodeAt(0))
  const result=await new GLTFLoader().parseAsync(raw.buffer,'')
  for(const name of [source.id,source.id+'Low'])ensemble.set(name,result.scene.getObjectByName(name))
 })).then(()=>{
  console.log('Available',Array.from(ensemble.keys()).filter(k=>!!ensemble.get(k)).join(','))
  const crew=residents(ensemble,env.texture)
  scene.add(crew.root)
  const items=new Set(),masters=new Set(),bodies=new Set()
  for(const h of halls){
   for(let k=0;k<=16;k++)crew.tick(.053,k*.053,h,{x:Math.cos(k),y:0,z:-4-.1*k})
   crew.root.updateMatrixWorld(true)
   const [cast,charm]=crew.root.children
   const main=cast.children[0]
   if(cast.children.length!==3||main.name!==h.npc||main.position.z!==-9||main.position.x!==0)throw Error('Incorrect resident at '+h.id)
   crew.root.traverse(n=>{if(!n.matrixWorld.elements.every(Number.isFinite))throw Error('Bad pose at '+h.id)})
   masters.add(main.name);bodies.add(main.children[0].name);items.add(charm)
   renderer.render(scene,camera)
  }
  if(masters.size!==halls.length||items.size!==12||bodies.size!==6)throw Error('Unexpected cast')
  console.log('All halls',halls.length,'named roles',masters.size,'rigs',bodies.size,'charms',items.size)
  crew.tick(.016,1,null,{x:0,z:0})
  window.show=(set)=>{
   for(let i=0;i<6;i++){
    const id=set<2?set*6+i:set===2?i:24+i
    let angle=set===2?.56:set===3?-.48:0
    let duration=set===2?25:81
    for(let k=0;k<duration;k++)crew.tick(.033,k*.033,persona(id),{x:0,y:0,z:set===3?-2:-6.08})
    camera.aspect=640/520;camera.updateProjectionMatrix()
    camera.position.set(3.39*Math.sin(angle),1.3,-9+3.39*Math.cos(angle));camera.lookAt(0,1.233,-9)
    renderer.render(scene,camera);c.drawImage(renderer.domElement,(i%3)*640,Math.floor(i/3)*520,640,520)
    if(set===0)console.log(id,'draws',renderer.info.render.calls,renderer.info.render.triangles)
   }
  }
 })
 `,resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'iife',minify:true}).outputFiles[0].text
 fs.writeFileSync('dev/walk/gallery.html','<!doctype html><body style="margin:0">'+files+'<script>'+app.replaceAll('</script>','<\\/script>')+'</script></body>')
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
  const p=await b.newPage({viewport:{width:1920,height:1040}})
  p.on('console',m=>console.log(m.type(),m.text().slice(0,736)));p.on('pageerror',e=>console.log(e.stack.slice(0,434)))
  await p.goto(pathToFileURL(path.resolve('dev/walk/gallery.html')).href)
  await p.waitForFunction(()=>typeof window.show==='function',null,{timeout:15000})
  for(let i=0;i<4;i++){
   await p.evaluate(i=>window.show(i),i)
   await p.screenshot({path:'dev/walk/roles'+i+'.png'})
  }
 }finally{await b.close()}
})()
