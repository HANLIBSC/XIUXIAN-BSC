import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,rmSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {buildSync} from 'esbuild'
const req=createRequire(import.meta.url)
const {chromium}=req(process.env.N+'/playwright')
const src=`
 import {bakedFrame} from './art/baked-frame.mjs'
 import * as T from 'three'
 import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
 import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
 import {gunzipSync} from 'three/addons/libs/fflate.module.js'
 import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
 import {throne} from './src/throne.ts'
 const ensemble=new Map()
 await Promise.all(['Belfry','Monastery','Sovereign','Pillar','Gate','Head','Tower','Lion'].map(async id=>{
  const el=document.querySelector('[data-jade="'+id+'"]')
  if(!el)return
  const group=await new GLTFLoader().parseAsync(gunzipSync(Uint8Array.from(atob(el.textContent.trim()),a=>a.charCodeAt(0))).buffer,'')
  ensemble.set(id,group.scene.getObjectByName(id));ensemble.set(id+'Low',group.scene.getObjectByName(id+'Low'))
 }))
 const scene=new T.Scene()
 const tick=throne(scene,ensemble,null,()=>({material:{}}),null,null)
 const root=scene.getObjectByName('太初道场')
 tick(0,{time:24},new T.Vector3(320,337,-824),false,{wind:.48})
 const singles=[],tracks=[],animations=['莲华背光','云篆','Belfry-Seat','垂铃0','垂铃1','垂铃2','垂铃3']
 let i=0
 for(let n of root.children){
  if(!n.name.endsWith('-Seat'))continue
  const base=n.children[0],main=base.children[0]
  n.visible=true;main.visible=true;base.remove(base.children[1])
  if(n.name!=='Belfry-Seat')n.name=n.name+'-'+(++i)
  if(main.material.normalMap&&!main.geometry.attributes.tangent)bakedFrame(main.geometry)
  // The scene shader has different uniforms per object. The offline copy can
  // share a single material when the sculpt, texture and colour all match.
 }
 const materialMap=new Map()
 root.traverse(n=>{
  if(n.isInstancedMesh)singles.push(n)
  else if(n.isMesh&&!n.material.map)n.geometry.deleteAttribute("uv")
  else if(n.isMesh&&n.material.map){
    if(!materialMap.has(n.geometry))materialMap.set(n.geometry,n.material)
    n.material=materialMap.get(n.geometry)
  }
 })
 const color=new T.Color(),matrix=new T.Matrix4()
 for(let item of singles){
  const geo=[]
  item.material.vertexColors=true
  for(let j=0;j<item.count;j++){
   const g=item.geometry.clone()
   item.getMatrixAt(j,matrix);item.getColorAt(j,color)
   g.applyMatrix4(matrix)
   const rgb=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
   g.setAttribute('color',rgb)
   for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,color.r,color.g,color.b)
   g.deleteAttribute('uv')
   geo.push(g)
  }
  const m=new T.Mesh(mergeGeometries(geo),item.material)
  m.name='雕饰'+(++i)
  item.parent.add(m);item.removeFromParent()
 }
 const duration=14.5
 for(let j=0;j<animations.length;j++){
  const n=root.getObjectByName(animations[j]),time=[],values=[]
  for(let k=0;k<=232;k++){
   const a=2*Math.PI*k/232,h=j-3
   const z=j===0?.116*Math.sin(a):j===1?-.28*Math.sin(a):j===2?.087*Math.sin(2*a):.16*Math.sin(3*a+h*.54)
   const x=j>=3?.093*Math.cos(4*a+h*.83):0
   const q=new T.Quaternion().setFromEuler(new T.Euler(x,0,z))
   time.push(k*duration/232);values.push(...q.toArray())
  }
  tracks.push(new T.QuaternionKeyframeTrack(n.name+'.quaternion',time,values))
 }
 const motion=new T.AnimationClip('太初 · The First Bell',-1,tracks)
 const output=await new GLTFExporter().parseAsync(root,{animations:[motion],binary:true,onlyVisible:true,trs:true,maxTextureSize:4096})
 const bytes=new Uint8Array(output)
 for(let i=0;i<bytes.length;i+=49152){
  const value=btoa(String.fromCharCode(...bytes.subarray(i,i+49152)))
  await window.write(value)
 }
 console.log('GLB',bytes.length,'bytes',tracks.length,'channels')
 const result=await new GLTFLoader().parseAsync(output,'')
 const mixer=new T.AnimationMixer(result.scene)
 mixer.clipAction(result.animations[0]).play()
 mixer.setTime(1.57)
 console.log('Reloaded clips',result.animations.length,'duration',result.animations[0].duration)
 window.done=true
`
const packed=buildSync({stdin:{contents:src,resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'esm',minify:true}).outputFiles[0].text
const original=readFileSync('play/index.html','utf8')
const data=Array.from(original.matchAll(/<script [^>]*data-jade="(?:Belfry|Monastery|Sovereign|Pillar|Gate|Head|Tower|Lion)"[^>]*>[A-Za-z0-9+/=\s]+<\/script>/g),x=>x[0]).join('')
if(!data.length)throw Error('No embedded meshes')
const page='dev/titan/stage.html'
const start=original.indexOf('>',original.indexOf('id="relief"'))+1
const stone='<script type="text/plain" id="relief">'+original.slice(start,original.indexOf('</script>',start))+'</script>'
writeFileSync(page,'<!DOCTYPE html><meta charset=utf-8>'+stone+data+'<script type="module">'+packed.replaceAll('</script>','<\\/script>')+'</script>')
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal']})
try{
 const p=await browser.newPage()
 const chunks=[]
 await p.exposeFunction('write',v=>chunks.push(Buffer.from(v,'base64')))
 p.on('console',m=>console.log(m.type(),m.text().slice(0,180)));p.on('pageerror',e=>console.log(e.stack.slice(0,450)))
 await p.goto(pathToFileURL(resolve(page)).href)
 await p.waitForFunction(()=>window.done,null,{timeout:120000})
 const file=Buffer.concat(chunks)
 writeFileSync('dev/titan/太初道场.glb',file)
 console.log('Saved',file.length)
}finally{await browser.close();rmSync(page,{force:true})}

