// Catch material loss in either detail level or the animated model shipped in-game.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {NodeIO} from '@gltf-transform/core'
import {plan,rawHeight} from '../src/geography.js'

const scene='GrandHall Spire TitanArch Atlas Gate Hall Tower Vault Pillar Lion Bell Monastery Belfry Sovereign Dragon Throne Ship Orrery Cauldron Rack'.split(' ')
const io=new NodeIO()
let parts=0
for (const id of [...scene,'jade']){
 const hero=id==='jade',name=hero?'art/jade':'art/imperial/'+id
 const meta=hero?null:JSON.parse(readFileSync(name+'.json','utf8'))
 const base=readFileSync(name+'.glb')
 if(hero)assert.deepEqual(gunzipSync(readFileSync(name+'.gz')),base)
 else{
  assert.equal(meta.validatedBytes,base.length,id)
  assert.equal(meta.visibilitySamples,48,id)
 }
 const colors=new Map()
 for(const ext of existsSync(name+'.motion')?['.glb','.motion']:['.glb']){
  const doc=await io.readBinary(ext==='.glb'?base:readFileSync(name+ext))
  const meshes=doc.getRoot().listMeshes()
  assert(meshes.length>0,id)
  for(const mesh of meshes){
   const label=id+ext+' '+mesh.getName()
   for(const part of mesh.listPrimitives()){
    const ao=part.getAttribute('COLOR_0')
    assert(ao&&ao.getNormalized()&&ao.getType()==='VEC3',label)
    assert.equal(ao.getCount(),part.getAttribute('POSITION').getCount(),label)
    const v=ao.getArray()
    assert(v instanceof Uint8Array&&v.some(x=>x<219)&&v.some(x=>x>243),label)
    if(ext==='.glb')colors.set(mesh.getName(),v)
    else assert.deepEqual(colors.get(mesh.getName()),v,label)
    if(!hero){
     const mat=part.getMaterial()
     assert.equal(mat.getMetallicRoughnessTexture()?.getSize()[0],meta.physical.roughnessMetalness,label)
     assert.equal(mat.getNormalTexture()?.getSize()[0],meta.physical.normal,label)
    }
    parts++
   }
  }
 }
}
// Sample across cell boundaries and sub-cell offsets at the two curbs and stairs.
let samples=0
for(let i of [-16,-7,-3,2,4,12])for(let j of [-5,0,2,7]){
 const p=plan(i,j)
 if(!p)continue
 for(let dx=-81.4;dx< -52;dx+=1.25)for(let dz=-9;dz<=9;dz+=1.5){
  assert(Math.abs(rawHeight(p.x+dx,p.z+dz)-p.base)<.001,'Raised ground under gate '+p.id)
  samples++
 }
}
assert(samples>1000)
console.log('PASS',scene.length,'physical models + hero,',parts,'primitives,',samples,'road samples')

