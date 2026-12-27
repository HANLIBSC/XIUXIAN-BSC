import fs from 'node:fs'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {NodeIO} from '@gltf-transform/core'
import {height,ceiling} from '../src/land.js'
import {outerCourts,outerLinks} from '../src/citadel.js'
const {tourSample}=await import('data:text/javascript;base64,'+Buffer.from((await build({entryPoints:['src/tour.ts'],bundle:true,format:'esm',write:false})).outputFiles[0].text).toString('base64'))
const io=new NodeIO()
let unique=new Set(),triangles=[0,0]
for(let id of ['Hall','Gate','Bell','Tower','Vault','Pillar','Lion','Head','Kun','Ship','General','Dancer','Oracle','Elder']){
 const path='art/imperial/'+id,meta=JSON.parse(fs.readFileSync(path+'.json'))
 const morph=fs.existsSync(path+'.motion')
 const artifact=path+(morph?'.motion':'.glb')
 const root=(await io.readBinary(fs.readFileSync(artifact))).getRoot()
 assert.equal(fs.statSync(path+'.glb').size,meta.validatedBytes)
 assert.equal(morph,['Bell','Ship','Head','Kun','Lion'].includes(id))
 unique.add(meta.sha256)
 for(const [i,tag] of [id,id+'Low'].entries()){
  const part=root.listMeshes().find(m=>m.getName()===tag).listPrimitives()[0]
  assert.equal(part.getIndices().getCount()/3,meta.gameLODs[i],tag)
  assert.ok(meta.gameLODs[i]>1000&&meta.gameLODs[i]<100000)
  assert.ok(part.getMaterial().getBaseColorTexture().getImage().length>8192)
  for(const a of ['POSITION','NORMAL','TEXCOORD_0'])assert.ok(part.getAttribute(a).getArray().every(Number.isFinite))
  if(morph){
   assert.equal(part.listTargets().length,2)
   for(const target of part.listTargets()){
    let v=target.getAttribute('POSITION').getArray()
    assert.ok(v.every(Number.isFinite)&&v.some(q=>Math.abs(q)>.0001),tag)
   }
  }
  triangles[i]+=meta.gameLODs[i]
 }
}
assert.equal(unique.size,14)
console.log('PASS 14 distinct assets, two levels of detail, five pairs of deforming meshes. Triangle sums',triangles)
assert.equal(outerCourts.length,18)
assert.equal(outerLinks.length,21)
for(const [[x,y,z],[a,b,c]] of outerLinks){
 assert.ok(height((x+a)/2,(z+c)/2,150)>=(y+b)/2)
}
assert.ok(height(309,-405,150)>191)
assert.ok(height(309,-487,187)<177)
assert.ok(height(309,-487,210)>226)
assert.ok(height(309,-315,141)<140)
assert.ok(height(309,-315,154)>161)
let errors=[]
for(let index=0;index<8;index++){
 let minima=[Infinity,Infinity,Infinity,Infinity],last
 for(let time=0;time<29;time+=.025){
  const {x,y,z,yaw,zoom,pitch,end}=tourSample(index,time)
  let tolerance=Infinity,ii=0
  assert.ok(y<=ceiling({gate:true}))
  for(const dist of [0,2.36,-2.36,zoom+.29]){
   const cy=y+(dist>5?2.43-dist*Math.sin(pitch):0)
   let d=cy-height(x+Math.sin(yaw)*dist,z+Math.cos(yaw)*dist,cy)
   if(d<.6&&last!==ii){errors.push({route:index+1,dist,time,x,y,z,d});last=ii}
   minima[ii]=Math.min(minima[ii],d)
   ii++
  }
  if(end)break
 }
 console.log('Tour',index+1,'minimum deck clearance, rider / hilt / blade / camera',minima.map(a=>a.toFixed(2)))
}
assert.equal(errors.length,0,JSON.stringify(errors.slice(0,5)))
console.log('PASS eight flight paths, open gate, upper roofs and 21 outer bridges')
