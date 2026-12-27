// Bake the existing valley ridges for instancing in the procedurally
// extended world. No new seed, reconstruction or external model is used.
import {build} from 'esbuild'
import {Document,NodeIO} from '@gltf-transform/core'
import {writeFileSync} from 'node:fs'
const {outputFiles}=await build({entryPoints:['src/valley.ts'],bundle:true,format:'esm',write:false,minify:true})
const {cliffs}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const ids=new Map([['-122,-128','pass'],['-100,258','grove'],['-57,-465','bank']])
const shapes={},io=new NodeIO(),todo=[]
cliffs(null,null,([x,z,w,d,h],xyz,shade,indices,trees)=>{
 const id=ids.get(x+','+z)
 if(!id)return
 const doc=new Document(),buffer=doc.createBuffer()
 const raw=new Float32Array(xyz)
 const coord=doc.createAccessor().setType('VEC3').setBuffer(buffer).setArray(raw)
 const low=coord.getMin([]),high=coord.getMax([])
 const dx=high[0]-low[0],dy=high[1]-low[1],dz=high[2]-low[2]
 const ox=low[0]+dx/2,oz=low[2]+dz/2,L=Math.max(dx,dy,dz)
 const convert=([x,y,z])=>[(x-ox)/L,(y-low[1])/L,(z-oz)/L]
 for(let j=0;j<raw.length;j+=3)raw.set(convert(raw.subarray(j,j+3)),j)
 const faces=doc.createAccessor().setType('SCALAR').setBuffer(buffer).setArray(new Uint16Array(indices))
 const tint=doc.createAccessor().setType('SCALAR').setBuffer(buffer).setArray(new Float32Array(shade))
 const mesh=doc.createMesh().addPrimitive(doc.createPrimitive().setAttribute('POSITION',coord).setAttribute('_TINT',tint).setIndices(faces))
 doc.createScene().addChild(doc.createNode().setMesh(mesh))
 todo.push(io.write('art/expanse/valley_'+id+'.glb',doc))
 shapes[id]={source:[x,z],size:[dx/L,dy/L,dz/L],trees:trees.map(t=>[...convert(t),t[3]/L])}
 console.log(id,shapes[id].size,indices.length/3,trees.length)
})
await Promise.all(todo)
if(todo.length!==3)throw Error('Valley profile missing')
writeFileSync('src/valleyProfiles.js','// Generated with dev/expanse/heritage.mjs from the original harbour.\nexport const profiles='+JSON.stringify(shapes,(k,v)=>typeof v==='number'?+v.toFixed(7):v,1)+'\n')
