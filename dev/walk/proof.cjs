const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const app=es.buildSync({stdin:{contents:`
 import * as T from 'three'
 import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
 const renderer=new T.WebGLRenderer({antialias:true}),camera=new T.PerspectiveCamera(35,1,.035,76)
 renderer.setSize(680,636)
 const scene=new T.Scene()
 const plate=document.createElement('canvas'),ctx=plate.getContext('2d')
 plate.width=1860;plate.height=1160;document.body.appendChild(plate)
 const sky=document.createElement('canvas');sky.width=sky.height=256
 const c=sky.getContext('2d'),grad=c.createLinearGradient(0,0,0,256)
 grad.addColorStop(0,'#182533');grad.addColorStop(1,'#abb7b9')
 c.fillStyle=grad;c.fillRect(0,0,256,256)
 const map=new T.CanvasTexture(sky);map.colorSpace=T.SRGBColorSpace
 scene.background=map
 const sun=new T.DirectionalLight(0xffe0ac,2.69),rim=new T.DirectionalLight(0x99d3ff,1.89),bounce=new T.HemisphereLight(0xe7eeff,0xdcdac2,1.82)
 sun.position.set(1.42,2,3);rim.position.set(-2.81,3,-2.06);scene.add(sun,rim,bounce)
 const grid=new T.GridHelper(9.37,18,0x77888d,0x506476)
 grid.position.y=-.008;scene.add(grid)
 const raw=Uint8Array.from(atob(document.getElementById('file').textContent.trim()),s=>s.charCodeAt(0))
 new GLTFLoader().parseAsync(raw.buffer,'').then(obj=>{
  const mixer=new T.AnimationMixer(obj.scene)
  scene.add(obj.scene)
  window.show=set=>{
   for(let j=0;j<6;j++){
    let clipIndex=set===0?j:set===1?j+7:j+12
    if(clipIndex===17)clipIndex=6
    const clip=obj.animations[clipIndex]
    const a=set===0?[.181,1.124,-.56,1.04,-1.09,2.81][j]:set===1?[.193,1.47,-1.03,.82,-.28,-.367][j]:[.467,-.618,1.13,.21,-.26,2.6][j]
    const r=set===0||clipIndex===6?5.22:4.26
    const phase=set===1?[.34,.332,.287,.311,.326,.379][j]:set===2?[.671,.381,.412,.215,.269,.479][j]:.443
    mixer.stopAllAction()
    mixer.clipAction(clip).play();mixer.setTime(phase*clip.duration)
    camera.position.set(r*Math.sin(a),set===0?2.312:1.537,r*Math.cos(a));camera.lookAt(0,set===0?.991:1.099,0)
    grid.visible=set>0&&clipIndex!==6&&clipIndex!==14&&clipIndex!==13
    renderer.render(scene,camera)
    ctx.drawImage(renderer.domElement,(j%3)*620,Math.floor(j/3)*580,620,580)
    console.log(clip.name,clip.duration.toFixed(2))
   }
  }
 })
 `,resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'iife',minify:true}).outputFiles[0].text
 fs.writeFileSync('dev/walk/check.html','<!doctype html><body style="margin:0"><script type="text/plain" id="file">'+fs.readFileSync('dev/walk/沈鹤-行止十七式.glb').toString('base64')+'</script><script>'+app.replaceAll('</script>','<\\/script>')+'</script></body>')
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
  const p=await b.newPage({viewport:{width:1860,height:1160}})
  p.on('console',m=>console.log(m.type(),m.text().slice(0,122)));p.on('pageerror',e=>console.log(e.stack.slice(0,434)))
  await p.goto(pathToFileURL(path.resolve('dev/walk/check.html')).href)
  await p.waitForFunction(()=>typeof window.show==='function',null,{timeout:15000})
  for(let i=0;i<3;i++){
   await p.evaluate(i=>window.show(i),i)
   await p.screenshot({path:'dev/walk/hero'+i+'.png'})
  }
 }finally{await b.close()}
})()
