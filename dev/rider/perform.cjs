const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const ids=['General','Oracle','Elder','Dancer'].filter(n=>fs.existsSync('art/imperial/'+n+'.glb'))
 if(!ids.length){console.log('Waiting for meshes');return}
 const names={General:'天阙卫',Oracle:'司潮使',Elder:'观星真人',Dancer:'绯衣剑使'};const files=ids.map(n=>'<script type="text/plain" id="'+n+'">'+fs.readFileSync('dev/rider/'+names[n]+'-三式.glb').toString('base64')+'</script>').join('')
 const app=es.buildSync({stdin:{contents:`
 import * as T from 'three'
 import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
 import {society} from './src/retinue'
 const scene=new T.Scene(),r=new T.WebGLRenderer({antialias:true}),camera=new T.OrthographicCamera(-4.35,4.35,1.535,-1.535,.05,100)
 r.setSize(1720,607)
 document.body.appendChild(r.domElement)
 scene.background=new T.Color(0x536b79)
 const sun=new T.DirectionalLight(0xffebc7,2.42),fill=new T.DirectionalLight(0xc5ecff,1.06),base=new T.HemisphereLight(0xe7eef9,0xd3dfd1,1.69)
 sun.position.set(-3,6,4);fill.position.set(2,4,-5)
 scene.add(sun,base,fill)
 const all=[]
 camera.position.set(0,0,5);camera.lookAt(0,0,0)
 Promise.all(['General','Oracle','Elder','Dancer'].map(async (id,i)=>{
  let source=document.getElementById(id);if(!source)return
  const raw=Uint8Array.from(atob(source.textContent.trim()),s=>s.charCodeAt(0))
  const result=await new GLTFLoader().parseAsync(raw.buffer,'')
  const body=result.scene.getObjectByName(id)
  if(result.animations.length!==3||body.skeleton.bones.length!==10)throw Error('Bad rig '+id)
  console.log(id,result.animations.map(a=>a.name).join(','))
  for(const j of [0]){
   const obj=j?await new GLTFLoader().parseAsync(raw.buffer,''):result
   scene.add(obj.scene)
   const mixer=new T.AnimationMixer(obj.scene)
   obj.scene.position.set((i-1.5)*2,-1.072,0)
   if(i!==0)obj.scene.scale.setScalar(1.039)
   all.push({obj,j,i,mixer})
  }
 })).then(()=>{
  const start=performance.now()
  let angle=0,offset=0,last=-1
  window.onpointermove=e=>{if(e.buttons===1)angle+=e.movementX*.008}

  window.show=()=>{}
  function frame(now){
   const t=(now-start)*.001+offset,q=(t/4.5|0)%3
   for(const {obj,i,mixer}of all){
    obj.scene.rotation.y=angle+Math.sin(t*.682)*.37
    if(last!==q){
     const clip=obj.animations[q]
     if(last>=0)mixer.clipAction(obj.animations[last]).fadeOut(.487)
     mixer.clipAction(clip).reset().fadeIn(.487).play()
    }
    mixer.update(Math.min(.08,(now-(mixer.frameTime||now))*.001));mixer.frameTime=now
   }
   last=q
   r.render(scene,camera)
   requestAnimationFrame(frame)
  }
  frame(start)
 })
 `,resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'iife',minify:true}).outputFiles[0].text
 fs.writeFileSync('dev/rider/四使演武.html','<!doctype html><meta charset="utf-8"><title>问山 · 四使演武</title><style>body{margin:0;background:#536b79;display:grid;place-items:center;height:100vh}canvas{width:min(100vw,283vh)!important;height:auto!important;cursor:grab}canvas:active{cursor:grabbing}</style><body>'+files+'<script>'+app.replaceAll('</script>','<\\/script>')+'</script></body>')
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
  const p=await b.newPage({viewport:{width:1720,height:607}})
  p.on('console',m=>console.log(m.type(),m.text().slice(0,124)));p.on('pageerror',e=>console.log(e.stack.slice(0,434)))
  await p.goto(pathToFileURL(path.resolve('dev/rider/四使演武.html')).href)
  await p.waitForFunction(()=>typeof window.show==='function',null,{timeout:8000})
  await p.waitForTimeout(1110);for(let i=0;i<1;i++){
   await p.evaluate(i=>window.show(i),i)
   await p.screenshot({path:'dev/rider/演武'+i+'.png'})
  }
 }finally{await b.close()}
})()
