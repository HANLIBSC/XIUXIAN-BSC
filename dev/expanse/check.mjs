import assert from 'node:assert/strict'
import {NodeIO} from '@gltf-transform/core'
import {build} from 'esbuild'
import * as T from 'three'
import {halls,approachPoint} from '../../src/rooms.js'
const src="export {skyWards} from './src/skywards.ts';export {skySolids} from './src/solid.ts';export {tourSample} from './src/tour.ts'"
const code=await build({stdin:{contents:src,resolveDir:process.cwd()},bundle:true,format:'esm',write:false,minify:true})
const {skyWards,skySolids,tourSample}=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].text).toString('base64'))
const io=new NodeIO(),ensemble=new Map(),scene=new T.Scene()
let tris=0
for(const name of ['healer','sentinel','elder','guardian','astrolabe','chime','hall']){
 const doc=await io.read('art/expanse/'+name+'.glb'),root=doc.getRoot()
 const mesh=root.listMeshes()[0].listPrimitives()[0]
 for(const a of root.listAccessors())assert(a.getArray().every(Number.isFinite),name+' invalid tangent or coordinate')
 assert(mesh.getMaterial().getBaseColorTexture())
 assert(mesh.getMaterial().getNormalTexture())
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(mesh.getAttribute('POSITION').getArray(),3))
 g.setIndex(new T.BufferAttribute(mesh.getIndices().getArray(),1))
 tris+=g.index.count/3
 ensemble.set('Cloud_'+name,new T.Mesh(g,new T.MeshStandardMaterial()))
}
assert(tris<320000)
const tick=skyWards(scene,ensemble,null,null)
const solids=skySolids(scene),rider=new T.Vector3(),eye=new T.Vector3()
assert(solids.count>=12)
for(const h of halls){
 const p=approachPoint(h.id)
 for(let i=0;i<220;i+=.4)assert(!solids.hit(p.x,p.y+i,p.z,p.yaw),'new ceiling at '+h.name)
}
for(let i=0;i<8;i++){
 for(let t=0;t<=30;t+=.025){
  const p=tourSample(i,t)
  rider.set(p.x,p.y+1.59,p.z)
  eye.set(p.x+Math.sin(p.yaw)*p.zoom,p.y+2.43-p.zoom*Math.sin(p.pitch),p.z+Math.cos(p.yaw)*p.zoom)
  assert(!solids.hit(p.x,p.y,p.z,p.yaw),'body route '+i+' t='+t)
  assert.equal(solids.fraction(rider,eye),1,'camera route '+i+' t='+t)
  if(p.end)break
 }
}
const bird=scene.getObjectByName('丹顶鹤')
tick(1,rider.set(308,174,-211),false,{wind:0})
const before=bird.position.clone(),flap=bird.children[0].rotation.z
tick(1.41,rider,true,{wind:.67})
assert(bird.visible&&bird.position.distanceTo(before)>1&&bird.children[0].rotation.z!==flap)
console.log('PASS 7 clean meshes,',tris,'triangles, 6 exterior placements, 35 clear takeoffs, 8 tour paths, moving flock')
