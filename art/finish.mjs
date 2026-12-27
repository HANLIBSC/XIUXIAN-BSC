// Rebuild the two game LODs' shading without changing topology, UVs or morph targets.
// clang++ -std=c++17 -O3 art/occlusion.cpp -o /tmp/occlusion
// node art/finish.mjs /tmp/occlusion /directory/with/originals [model names ...]
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {gzipSync} from 'node:zlib'
import {NodeIO} from '@gltf-transform/core'
import sharp from 'sharp'
const io=new NodeIO(),bake=process.argv[2],dirs=process.argv[3].split(':'),ids=process.argv.slice(4)
const read=f=>fs.readFileSync(f)
const base=process.env.INPUT||'art',out=process.env.OUTPUT||'art'
fs.mkdirSync(out+'/imperial',{recursive:true})
const tri=new Set(['TitanArch','Spire','GrandHall','Atlas','Gate','Sovereign','Hall','Monastery'])
const main=new Set(['Gate','Hall','Tower','Vault','Pillar','Lion','Bell','Monastery','Belfry','Sovereign','Dragon','Throne','Atlas','GrandHall','TitanArch','Spire','Ship','Orrery','Cauldron','Rack'])
for(const id of ids.length?ids:['GrandHall','Spire','TitanArch','Atlas','jade',...Array.from(main).filter(k=>!['GrandHall','Spire','TitanArch','Atlas'].includes(k))]){
 const hero=id==='jade',name=hero?'jade':'imperial/'+id
 const path=base+'/'+name,save=out+'/'+name
 const meta=hero?{}:JSON.parse(read(path+'.json'))
 const source=dirs.map(d=>d+'/'+id+'.glb').find(x=>fs.existsSync(x))
 let mr,normal
 if(!hero){
  if(!source)throw new Error('Missing original '+id)
  const raw=read(source)
  if(createHash('sha256').update(raw).digest('hex')!==meta.sha256)throw new Error('Source mismatch '+id)
  const end=20+raw.readUInt32LE(12),json=JSON.parse(raw.subarray(20,end))
  const img=slot=>{
   const image=json.images[json.textures[slot.index].source],v=json.bufferViews[image.bufferView]
   const start=end+8+(v.byteOffset||0)
   return raw.subarray(start,start+v.byteLength)
  }
  const m=json.materials[0]
  const width=tri.has(id)?1536:768,normalWidth=tri.has(id)?2048:1024
  mr=await sharp(img(m.pbrMetallicRoughness.metallicRoughnessTexture)).resize(width).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer()
  normal=await sharp(img(m.normalTexture)).resize({width:normalWidth,withoutEnlargement:true}).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer()
  meta.physical={source:'Meshy',roughnessMetalness:width,normal:normalWidth}
 }
 const colors=new Map()
 for(const ext of fs.existsSync(path+'.motion')?['.glb','.motion']:['.glb']){
  const doc=await io.readBinary(read(path+ext)),root=doc.getRoot()
  for(const mesh of root.listMeshes()){
   const p=mesh.listPrimitives()[0],mat=p.getMaterial()
   if(mr){
    if(!mat.getMetallicRoughnessTexture())mat.setMetallicRoughnessTexture(doc.createTexture(id+' roughness and metalness'))
    mat.getMetallicRoughnessTexture().setImage(mr).setMimeType('image/jpeg')
    mat.setMetallicFactor(1).setRoughnessFactor(1)
    if(!mat.getNormalTexture())mat.setNormalTexture(doc.createTexture(id+' normals'))
    mat.getNormalTexture().setImage(normal).setMimeType('image/jpeg')
   }
   const P=p.getAttribute('POSITION'),n=P.getCount()
   let color=colors.get(mesh.getName())
   if(!color){
    const buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
    const index=Uint32Array.from(p.getIndices().getArray())
    const col=execFileSync(bake,[],{input:Buffer.concat([buf(Uint32Array.of(n,index.length/3)),buf(P.getArray()),buf(p.getAttribute('NORMAL').getArray()),buf(index)]),maxBuffer:8*1024*1024})
    if(col.length!==n)throw Error('Invalid occlusion result')
    color=new Uint8Array(n*3)
    for(let i=0;i<n;i++)color.fill(Math.round(255-(255-col[i])*(hero?.67:.93)),i*3,i*3+3)
    colors.set(mesh.getName(),color)
   }
   if(color.length!==n*3)throw Error('Shape mismatch')
   let access=p.getAttribute('COLOR_0')
   if(!access)access=doc.createAccessor('Visibility').setBuffer(root.listBuffers()[0])
   p.setAttribute('COLOR_0',access.setType('VEC3').setArray(color).setNormalized(true))
  }
  const bytes=await io.writeBinary(doc)
  fs.writeFileSync(save+ext,bytes)
  if(ext==='.glb')meta.validatedBytes=bytes.length
  if(hero)fs.writeFileSync(save+'.gz',gzipSync(bytes,{level:7}))
 }
 if(!hero)fs.writeFileSync(save+'.json',JSON.stringify({...meta,visibilitySamples:48},null,2))
 console.log('PASS',id,meta.validatedBytes)
}
