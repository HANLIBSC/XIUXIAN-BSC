// Separate, fully embedded, Y-up assets at the same scale as the playable world.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {NodeIO,Document} from '@gltf-transform/core'
import {KHRMaterialsEmissiveStrength} from '@gltf-transform/extensions'
import {copyToDocument,prune,dedup,unpartition} from '@gltf-transform/functions'
const io=new NodeIO().registerExtensions([KHRMaterialsEmissiveStrength])
const all=await io.read('art/life.glb'),nodes=all.getRoot().listNodes()
fs.mkdirSync('models',{recursive:true})
const configs=[['Keel','鹤鸣剑'],['Sanctum','重檐正殿'],['Pagoda','五层八角塔'],['Lodge','临水小楼'],['Harbor','天枢港双阙'],['Deck','渡口栈桥']]
for(const [key,label] of configs){
 const d=new Document(),s=d.createScene(label)
 d.getRoot().setDefaultScene(s)
 const parts=nodes.filter(n=>n.getName().startsWith(key+'__')||key==='Harbor'&&['Beacon','Beacon_L'].includes(n.getName()))
 if(parts.some(o=>o.getMesh().listPrimitives().some(p=>p.getMaterial().getExtension('KHR_materials_emissive_strength'))))d.createExtension(KHRMaterialsEmissiveStrength)
 const map=copyToDocument(d,all,parts)
 for(const src of parts){
  const n=map.get(src)
  s.addChild(n)
  if(n.getName().startsWith('Beacon'))n.setTranslation([0,13.6,0]).setScale([.82,.82,.82])
  for(const p of n.getMesh().listPrimitives()){
   const m=p.getMaterial().setDoubleSided(true)
   // glTF's emissive term ignores vertex paint. Tint its constant term for portable viewers.
   const emit={Glass:[.65,.28,.052],Paper:[.33,.154,.056],Fire:[.18,.9,.75],Jade:[.01,.11,.078],Bronze:[.023,.013,.001],Firelight:[1,.55,.094]}
   if(emit[m.getName()])m.setEmissiveFactor(emit[m.getName()])
  }
 }
 await d.transform(prune(),dedup(),unpartition())
 const file='models/'+label+'.glb'
 await io.write(file,d)
 const r=(await io.read(file)).getRoot()
 assert.equal(r.listNodes().length,parts.length)
 assert.ok(r.listTextures().length>=2)
 assert.ok(r.listTextures().every(tex=>tex.getImage()?.byteLength>0))
 let total=0
 for(const n of r.listNodes())for(const p of n.getMesh().listPrimitives()){
  const pos=p.getAttribute('POSITION'),indices=p.getIndices().getArray()
  assert.ok(pos.getArray().every(Number.isFinite))
  assert.ok(indices.every(v=>v<pos.getCount()))
  assert.ok(p.getAttribute('COLOR_0') && p.getAttribute('NORMAL'))
  if(p.getMaterial().getBaseColorTexture())assert.ok(p.getAttribute('TEXCOORD_0'))
  total+=indices.length/3
 }
 console.log(label,total,r.listNodes().length,'nodes',r.listTextures().length,'maps')
}

