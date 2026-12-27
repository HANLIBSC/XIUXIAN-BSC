import {MeshoptSimplifier as M} from 'meshoptimizer'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {NodeIO} from '@gltf-transform/core'
import sharp from 'sharp'
import fs from 'node:fs'
await M.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
const [id,filename]=process.argv.slice(2)
const budget={pine:7100,broad:6900,escarp:5400,bedrock:3500,sentinel:46800,healer:45800,elder:43800,guardian:78200,hall:74600,chime:52800,astrolabe:72500}
if(!['pine','broad','escarp','bedrock'].includes(id))throw Error('unknown asset')
const doc=await io.read(filename),root=doc.getRoot()
let count=0,old=0
for(const m of root.listMeshes())for(const p of m.listPrimitives())old+=p.getIndices().getCount()/3
for(const m of root.listMeshes())for(const p of m.listPrimitives()){
 // Three Studio exports contained zero bitangents and NaN tangents.
 // Keep authored normals and UVs. The renderer derives the tangent basis.
 const tangent=p.getAttribute('TANGENT')
 if(tangent){
  p.setAttribute('TANGENT',null)
  if(tangent.listParents().length<=1)tangent.dispose()
 }
 for(const a of p.listAttributes())if(!a.getArray().every(Number.isFinite))throw Error(id+': bad vertex attribute')
 const verts=p.getAttribute('POSITION').getArray()
 const tex=p.getAttribute('TEXCOORD_0').getArray()
 const index=p.getIndices().getArray()
 if(old<=budget[id]){count+=index.length/3;continue}
 const target=3*Math.round(budget[id]*index.length/3/old)
 let [idx,err]=M.simplifyWithAttributes(new Uint32Array(index),verts,3,tex,2,[.55,.55],null,target,.32,['Prune','Permissive'])
 console.log(id,'UV cut',index.length/3,'->',idx.length/3,err)
 const [remap,n]=M.compactMesh(idx)
 for(const att of p.listAttributes()){
  const arr=att.getArray(),d=att.getElementSize(),dest=new arr.constructor(d*n)
  for(let a=0;a<remap.length;a++){
   let b=remap[a];if(b>=n)continue
   for(let j=0;j<d;j++)dest[b*d+j]=arr[a*d+j]
  }
  att.setArray(dest)
 }
 p.getIndices().setArray(n<65536?new Uint16Array(idx):idx)
 count+=idx.length/3
}
for(const t of root.listTextures()){
 const mat=root.listMaterials()[0]
 const primary=mat.getBaseColorTexture()===t
 let s=primary?1536:mat.getNormalTexture()===t?1024:512
 if(id==="bedrock") continue
 t.setImage(await sharp(t.getImage()).resize(s,s,{fit:'inside',withoutEnlargement:true}).jpeg({quality:primary?91:84,chromaSubsampling:'4:4:4'}).toBuffer()).setMimeType('image/jpeg')
}
// The low outcrop shares the full model's material at runtime.
if(id==='bedrock'){
 for(const t of root.listTextures())t.dispose()
}
const out='art/expanse/'+id+'.glb'
fs.mkdirSync('art/expanse',{recursive:true})
await io.write(out,doc)
console.log('SAVED',id,count,fs.statSync(out).size)
