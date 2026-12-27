const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const app=es.buildSync({stdin:{contents:`
 import * as T from 'three'
 import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
 import {bindRider} from './src/rider'
 const scene=new T.Scene(),r=new T.WebGLRenderer({antialias:true}),camera=new T.OrthographicCamera(-5.13,5.13,2.28,-2.28,.05,100)
 r.setSize(2097,932)
 document.body.appendChild(r.domElement)
 scene.background=new T.Color(0x445a69)
 const sun=new T.DirectionalLight(0xffebc7,2.42),fill=new T.DirectionalLight(0xc5ecff,1.06),base=new T.HemisphereLight(0xe7eef9,0xd3dfd1,1.591)
 sun.position.set(-3,6,4);fill.position.set(2,4,-5)
 scene.add(sun,base,fill)
 const all=[]
 camera.position.set(0,0,5);camera.lookAt(0,0,0)
 ;(async()=>{
  const raw=Uint8Array.from(atob(document.getElementById('avatar').textContent.trim()),s=>s.charCodeAt(0))
  const result=await new GLTFLoader().parseAsync(raw.buffer,'')
  const high=result.scene.getObjectByName('Shen')
  const rig=bindRider(high.geometry,high.material)
  const common=rig.mesh
  for(const j of [0,1]){
   const stripe=new T.Mesh(new T.BoxGeometry(10.26,.014,.61),new T.MeshBasicMaterial({color:0xcfb592}))
   stripe.position.set(0,j?-2.182:.064,0);scene.add(stripe)
   for(let i=0;i<6;i++){
    const mesh=new T.Mesh(common.geometry.clone(),high.material)
    scene.add(mesh)
    mesh.position.set((i-2.5)*1.7,stripe.position.y+.007,0)
    all.push({mesh,j,i})
   }
  }
  const point=new T.Vector3(),original=common.geometry.getAttribute('position')
  window.show=(q)=>{
   let rendered=[]
   for(const {mesh,j,i}of all){
    let mode='walk',steps=112+i*9,forward=1.48,strafe=0,speed=0,climb=0,bank=0
    if(q===0){mode=i===0?'sword':i===1?'hover':i===2?'hover':i===3?'walk':i===4?'walk':'walk';forward=i<4?0:i===4?1.48:4.13;speed=i===2?.914:0}
    if(q===1||q===2){forward=q===1?1.55:4.21;steps=151+i*(q===1?9:6)}
    if(q===3){forward=j?0:-1.48;strafe=j?1.68:0;steps=142+i*9}
    if(q===4){mode='sword';steps=116;forward=0}
    for(let k=0;k<steps;k++)rig.update(k/60,1/60,speed,bank,climb,mode,forward,strafe)
    if(q===4)for(let k=0;k<i*5;k++)rig.update((steps+k)/60,1/60,.21,0,0,j?'hover':'walk',0,0)
    common.updateMatrixWorld(true)
    const g=mesh.geometry,attr=g.getAttribute('position')
    for(let k=0;k<attr.count;k++){
     point.fromBufferAttribute(original,k);common.applyBoneTransform(k,point);attr.setXYZ(k,point.x,point.y,point.z)
    }
    attr.needsUpdate=true
    g.computeVertexNormals()
    mesh.rotation.y=q===0?(j?2.947:.461):q===4?(j?1.23:-.317):j?(q===3?0:2.862):1.571
   }
   r.render(scene,camera)
  }
 })()
 `,resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'iife',minify:true}).outputFiles[0].text
 fs.writeFileSync('dev/walk/rig.html','<!doctype html><body style="margin:0"><script id="avatar" type="text/plain">'+fs.readFileSync('art/jade.glb').toString('base64')+'</script><script>'+app.replaceAll('</script>','<\\/script>')+'</script></body>')
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
  const p=await b.newPage({viewport:{width:2097,height:932}})
  p.on('console',m=>console.log(m.type(),m.text().slice(0,124)));p.on('pageerror',e=>console.log(e.stack.slice(0,434)))
  await p.goto(pathToFileURL(path.resolve('dev/walk/rig.html')).href)
  await p.waitForFunction(()=>typeof window.show==='function',null,{timeout:18000})
  let qs=process.argv.length>2?process.argv.slice(2).map(x=>+x):[1,0,2,3,4]
  for(let i of qs){
   await p.evaluate(i=>window.show(i),i)
   await p.screenshot({path:'dev/walk/stride'+i+'.png'})
  }
 }finally{await b.close()}
})()
