import {NodeIO} from '@gltf-transform/core'
import {KHRMaterialsEmissiveStrength} from '@gltf-transform/extensions'
import {copyToDocument,prune,dedup,unpartition} from '@gltf-transform/functions'
import fs from 'node:fs'
const io=new NodeIO().registerExtensions([KHRMaterialsEmissiveStrength])
const hardware=await io.read('art/life.glb')
fs.mkdirSync('cast',{recursive:true})
const colors=[[1,1,1],[.364,.138,.03],[.034,.21,.192],[.43,.05,.031]]
const sat=n=>Math.max(0,Math.min(1,n))
for(let [i,id] of ['Keel','Compass','Ranger','Messenger'].entries()){
 const file=['沈鹤-御剑','金衡-观势','陆隐-追踪','绛书-传讯'][i]
 const doc=await io.read('art/jade.glb'),root=doc.getRoot(),scene=root.listScenes()[0],n=root.listNodes()[0]
 scene.setName(file)
 root.listNodes()[1].dispose()
 const solid=n.getMesh().listPrimitives()[0],pts=solid.getAttribute('POSITION'),dye=new Uint8Array(pts.getCount()*3)
 if(i){
  const v=[]
  for(let k=0;k<pts.getCount();k++){
   const [x,y,z]=pts.getElement(k,v)
   let mask=sat((1.7-y)*10)*sat((y-.144)*10)
   mask*=1-sat((Math.abs(x)-.185)*25)*sat((1.09-y)*28)*sat((y-.8)*21)*sat((z+.036)*10)
   for(let j=0;j<3;j++)dye[k*3+j]=Math.round(255*(1+(colors[i][j]-1)*mask))
  }
  solid.setAttribute('COLOR_0',doc.createAccessor('染袍',root.listBuffers()[0]).setType('VEC3').setArray(dye).setNormalized(true))
 }else n.setTranslation([0,.043,0])
 n.setName('身形 · '+file)
 const parts=hardware.getRoot().listNodes().filter(o=>[id,id+'_L'].includes(o.getName())||o.getName().startsWith(id+'__'))
 const resources=copyToDocument(doc,hardware,parts)
 for(let node of parts){
  let accessory=resources.get(node);scene.addChild(accessory)
  if(!i)accessory.setRotation([0,1,0,0])
  for(const prim of accessory.getMesh().listPrimitives()){
   const m=prim.getMaterial().setDoubleSided(true)
   if(m.getName()==='Jade')m.setEmissiveFactor([.01,.11,.078])
   if(m.getName()==='Fire')m.setEmissiveFactor([.18,.9,.75])
  }
 }
 await doc.transform(prune(),dedup(),unpartition())
 await io.write('cast/'+file+'.glb',doc)
 const check=(await io.read('cast/'+file+'.glb')).getRoot()
 console.log(file,check.listNodes().length,check.listTextures().length)
 if(check.listNodes().length!==1+parts.length||check.listTextures().length<3)throw Error('Missing mesh or texture')
}
