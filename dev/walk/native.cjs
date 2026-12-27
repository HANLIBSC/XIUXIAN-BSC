const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const ids=['Regent','Scribe','Herbalist','Vanguard','Seer','Tide'].filter(n=>fs.existsSync('art/imperial/'+n+'.glb'))
 if(!ids.length){console.log('Waiting for meshes');return}
 const files=ids.map(n=>'<script type="text/plain" id="'+n+'">'+fs.readFileSync('art/imperial/'+n+'.glb').toString('base64')+'</script>').join('')
 const app=es.buildSync({stdin:{contents:`
 import * as T from 'three'
 import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
 import {society} from './src/retinue'
 const scene=new T.Scene(),r=new T.WebGLRenderer({antialias:true}),camera=new T.OrthographicCamera(-5.74,5.74,2.26,-2.26,.05,100)
 r.setSize(2040,805)
 document.body.appendChild(r.domElement)
 scene.background=new T.Color(0x536b79)
 const sun=new T.DirectionalLight(0xffebc7,2.42),fill=new T.DirectionalLight(0xc5ecff,1.06),base=new T.HemisphereLight(0xe7eef9,0xd3dfd1,1.69)
 sun.position.set(-3,6,4);fill.position.set(2,4,-5)
 scene.add(sun,base,fill)
 const all=[]
 camera.position.set(0,0,5);camera.lookAt(0,0,0)
 Promise.all(['Regent','Scribe','Herbalist','Vanguard','Seer','Tide'].map(async (id,i)=>{
  let source=document.getElementById(id);if(!source)return
  const raw=Uint8Array.from(atob(source.textContent.trim()),s=>s.charCodeAt(0))
  const result=await new GLTFLoader().parseAsync(raw.buffer,'')
  const high=result.scene.getObjectByName(id),low=result.scene.getObjectByName(id+'Low')
  const b=new T.Box3().setFromObject(high)
  const center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3())
  const cast=()=>{
   const m=new T.Group(),o=high.clone()
   o.position.set(-center.x,-b.min.y,-center.z)
   m.add(o)
   m.scale.setScalar(2/size.y)
   return {mesh:m,pose(){}}
  }
  console.log(id,size.toArray().map(a=>a.toFixed(3)),center.toArray())
  for(const j of [0,1]){
   const actor=cast()
   scene.add(actor.mesh)
   actor.mesh.position.set((i-2.5)*1.88,j?-2.15:.104,0)
   all.push({actor,j,i})
  }
 })).then(()=>{
  window.show=(q)=>{
   for(const {actor,j,i}of all){
    actor.mesh.rotation.y=j?Math.PI:0
    if(q===4){actor.mesh.skeleton.pose();continue}
    actor.pose(q===0?1.3:4,0,j?1:0,.035,q===1&&j?1:0,true)
   }
   r.render(scene,camera)
  }
 })
 `,resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'iife',minify:true}).outputFiles[0].text
 fs.writeFileSync('dev/walk/original.html','<!doctype html><body style="margin:0">'+files+'<script>'+app.replaceAll('</script>','<\\/script>')+'</script></body>')
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
  const p=await b.newPage({viewport:{width:2040,height:805}})
  p.on('console',m=>console.log(m.type(),m.text().slice(0,124)));p.on('pageerror',e=>console.log(e.stack.slice(0,434)))
  await p.goto(pathToFileURL(path.resolve('dev/walk/original.html')).href)
  await p.waitForFunction(()=>typeof window.show==='function',null,{timeout:8000})
  for(let i=0;i<1;i++){
   await p.evaluate(i=>window.show(i),i)
   await p.screenshot({path:'dev/walk/original'+i+'.png'})
  }
 }finally{await b.close()}
})()
