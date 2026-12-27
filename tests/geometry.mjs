import assert from 'node:assert/strict'
import {NodeIO} from '@gltf-transform/core'
import {KHRMaterialsEmissiveStrength} from '@gltf-transform/extensions'
import {buildings,height} from '../src/land.js'
const io=new NodeIO().registerExtensions([KHRMaterialsEmissiveStrength])
const art=(await io.read('art/life.glb')).getRoot()
const parts=key=>art.listNodes().filter(n=>n.getName().startsWith(key+'__')).flatMap(n=>n.getMesh().listPrimitives())
const budget={Keel:70000,Harbor:240000,Deck:26000,Sanctum:240000,Pagoda:240000,Lodge:120000,SanctumFar:26000,PagodaFar:26000,LodgeFar:26000}
for(const [key,max] of Object.entries(budget)){
 const meshes=parts(key)
 assert.ok(meshes.length>=3,key)
 const count=meshes.reduce((sum,p)=>sum+p.getIndices().getCount()/3,0)
 assert.ok(count<=max,key+' over budget')
 for(const p of meshes){
  for(const type of ['COLOR_0','NORMAL','POSITION','TEXCOORD_0'])assert.ok(p.getAttribute(type).getArray().every(Number.isFinite),key+' '+type)
  const m=p.getMaterial()
  if(m.getBaseColorTexture())assert.ok(m.getBaseColorTexture().getImage().length>0,key)
 }
 console.log(key,count)
}
const floors=parts('Keel').filter(p=>['Steel','Silver'].includes(p.getMaterial().getName()))
for(let z=-.21;z<=.26;z+=.02){
 let width=0
 for(const p of floors){
  const a=p.getAttribute('POSITION').getArray()
  for(let i=0;i<a.length;i+=3)if(Math.abs(a[i+2]-z)<.025&&a[i+1]>.001)width=Math.max(width,Math.abs(a[i]))
 }
 assert.ok(width>.263,'foot overhang at '+z+': '+width)
}
const errors=[]
for(const kind of ['Pagoda','Sanctum','Lodge','Harbor']){
 const [cx,cy,cz,k,,yaw]=kind==='Harbor'?[4,0,-4,1,kind,0]:buildings.find(q=>q[4]===kind)
 let gap=-100,point,checked=0
 for(const p of parts(kind)){
  const a=p.getAttribute('POSITION').getArray()
  for(let i=0;i<a.length;i+=3){
   const x=a[i],y=a[i+1],z=a[i+2]
   if(y<2.2)continue
   const X=cx+k*(x*Math.cos(yaw)+z*Math.sin(yaw)),Z=cz+k*(z*Math.cos(yaw)-x*Math.sin(yaw))
   const offset=cy+k*y-height(X,Z,cy+20)
   checked++
   if(offset>gap){gap=offset;point=[x,y,z].map(a=>a.toFixed(2))}
  }
 }
 console.log(kind,checked,'surface vertices, highest excess',gap.toFixed(3),point)
 if(gap>.05)errors.push(kind)
}
assert.deepEqual(errors,[])

