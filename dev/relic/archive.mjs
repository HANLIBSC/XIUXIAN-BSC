import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,rmSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {buildSync} from 'esbuild'
const req=createRequire(import.meta.url)
const {chromium}=req(process.env.N+'/playwright')
const src=`
 import * as T from 'three'
 import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
 import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
 import {gunzipSync} from 'three/addons/libs/fflate.module.js'
 import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
 import {relic} from './src/relic.ts'
 const ensemble=new Map()
 await Promise.all(['Hall','Tower','Bell','Pillar','Gate','Head'].map(async id=>{
  const el=document.querySelector('[data-jade="'+id+'"]')
  if(!el)return
  const group=await new GLTFLoader().parseAsync(gunzipSync(Uint8Array.from(atob(el.textContent.trim()),a=>a.charCodeAt(0))).buffer,'')
  ensemble.set(id,group.scene.getObjectByName(id));ensemble.set(id+'Low',group.scene.getObjectByName(id+'Low'))
 }))
 const scene=new T.Scene()
 const tick=relic(scene,ensemble,()=>new T.Group(),()=>null,null,null)
 const root=scene.children[0]
 const t0=new T.Vector3(-135,201,-503)
 tick(0,{},t0,false,{wind:.33})
 const count=26,tracks=[],hanging=[]
 let singles=[],remove=[]
 root.traverse(o=>{
  if(o.isPoints||o.isSprite)remove.push(o)
  if(o.isMesh&&o.material.normalMap&&!o.geometry.attributes.tangent)o.geometry.computeTangents()
  if(o.isMesh&&o.name==='断岳')o.geometry.deleteAttribute('uv')
  if(o.isInstancedMesh)singles.push(o)
  if(o.name.startsWith('守剑')){
   o.visible=true;o.children[0].visible=true;o.children[1].visible=false
  }
  if(o.name.startsWith('祈风带'))hanging.push(o)
 })
 for(let item of remove)item.removeFromParent()
 const color=new T.Color(),matrix=new T.Matrix4()
 for(let item of singles){
  const geo=[]
  for(let j=0;j<item.count;j++){
   const g=item.geometry.clone()
   item.getMatrixAt(j,matrix);item.getColorAt(j,color)
   g.applyMatrix4(matrix)
   const rgb=g.attributes.color
   for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,rgb.getX(i)*color.r,rgb.getY(i)*color.g,rgb.getZ(i)*color.b)
   if(!item.material.map)g.deleteAttribute('uv')
   geo.push(g)
  }
  const m=new T.Mesh(mergeGeometries(geo),item.material)
  if(item.material.alphaTest>0)m.material.alphaTest=.40
  m.name=item.name
  item.parent.add(m);item.removeFromParent()
 }
 const glaze=new Map()
 const age=new Image()
 age.src='data:image/png;base64,'+document.getElementById('relief').textContent.trim()
 await age.decode()
 function worn(name){
  if(glaze.has(name))return glaze.get(name)
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024
  const g=canvas.getContext('2d',{willReadFrequently:true});g.drawImage(age,0,0,1024,1024)
  const image=g.getImageData(0,0,1024,1024),a=image.data
  for(let i=0;i<a.length;i+=4){
   const n=a[i+2]/255
   const h=name==='青崖'?100+n*176:169+n*92
   const rust=name==='错金青铜'?Math.max(0,Math.min(1,(n-.61)*3.84)):0
   a[i]=h*(1-rust*.6);a[i+1]=h*(1-rust*.25);a[i+2]=h;a[i+3]=255
  }
  g.putImageData(image,0,0)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping
  glaze.set(name,tex);return tex
 }
 root.traverse(o=>{
  if(!o.isMesh||!['青崖','水淬剑锋','错金青铜'].includes(o.material.name))return
  const p=o.geometry.attributes.position
  const uv=new Float32Array(2*p.count)
  for(let i=0;i<p.count;i++){
   uv[i*2]=(p.getX(i)+.425*p.getZ(i))*.032
   uv[i*2+1]=(p.getY(i)+.713*p.getZ(i))*.02
  }
  o.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  o.material.map=worn(o.material.name)
 })
 const frames=hanging.map(item=>[])
 for(let i=0;i<count;i++){
  tick(i*.18,{},t0,false,{wind:.33})
  for(let j=0;j<hanging.length;j++)frames[j].push(hanging[j].geometry.attributes.position.clone())
 }
 tick(0,{},t0,false,{wind:.33})
 root.traverse(o=>{
  if(o.name.startsWith('守剑')){
   o.visible=true;o.children[0].visible=true;o.children[1].visible=false
  }
 })
 for(let i=0;i<hanging.length;i++){
  const item=hanging[i]
  const g=item.geometry
  g.morphAttributes.position=frames[i].slice(1)
  item.updateMorphTargets()
  let time=[],values=[]
  for(let k=0;k<=count+4;k++){
   time.push(.18*k)
   for(let j=1;j<count;j++)values.push(k===j||k>=count&&j===count-1?Math.max(0,Math.min(1,1-(k-count+1)/5)):0)
  }
  tracks.push(new T.NumberKeyframeTrack(item.name+'.morphTargetInfluences',time,values))
 }
 const motion=new T.AnimationClip('风入剑关 · Brocade',-1,tracks)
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
const data=Array.from(original.matchAll(/<script [^>]*data-jade="(?:Hall|Tower|Bell|Head|Gate|Pillar)"[^>]*>[A-Za-z0-9+/=\s]+<\/script>/g),x=>x[0]).join('')
if(!data.length)throw Error('No embedded meshes')
const page='dev/relic/stage.html'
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
 await p.waitForFunction(()=>window.done,null,{timeout:55000})
 const file=Buffer.concat(chunks)
 writeFileSync('dev/relic/镇山神剑.glb',file)
 console.log('Saved',file.length)
}finally{await browser.close();rmSync(page,{force:true})}

