import assert from 'node:assert/strict'
import {NodeIO} from '@gltf-transform/core'
import {KHRMaterialsVolume} from '@gltf-transform/extensions'
import {MeshBVH} from 'three-mesh-bvh'
import {BufferGeometry,BufferAttribute,DoubleSide,Matrix4,Ray,Vector3} from 'three'
import {size} from '../src/hulls.js'
import {hitTitan} from '../src/hitTitan.js'
import {monuments,placements,hitsRelief} from '../src/titanSites.js'
import {obstruction,landmark} from '../src/wonders.js'
import {fresh} from '../src/world.js'
import {flight} from './test-flight.mjs'

// Fixed local landmarks include a gap between the forearm and the chest.
assert(hitTitan('buddha',0,.837,-.12),'head')
assert(hitTitan('buddha',-.17,.59,-.13),'chest')
assert(hitTitan('buddha',-.17,.59,.035),'palm')
assert(!hitTitan('buddha',-.17,.59,-.025,.015),'open space behind the palm')
assert(!hitTitan('buddha',-.17,.59,.07),'in front of the palm')
assert(hitTitan('buddha',-.17,.59,.07,.015),'sphere touches palm')
assert(hitTitan('cliff',0,.2,0),'rock interior')
assert(!hitTitan('cliff',.34,.6,0),'beside the cliff, inside its bounding box')
assert(hitTitan('fusang',0,.25,0),'trunk')
for(const y of [.43,.66])assert(hitTitan('fusang',.2,y,.18),'branch')
for(let i=-256;i<=256;i++)assert(!hitTitan('fusang',.2,.55,i/512,.012),'open passage between two branches')
for(const k of [1,6])assert(!hitsRelief(k,0,5,144,1),'seal must remain reachable')

// Compare the baked spans with an independent triangle BVH. For points
// farther than a voxel diagonal from any surface, ray parity must match.
let seed=7161
function random(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return seed/4294967296
}
const io=new NodeIO().registerExtensions([KHRMaterialsVolume])
const ray=new Ray(new Vector3(),new Vector3(1,.1234,.367).normalize())
for(const id of ['buddha','fusang','cliff']){
 const doc=await io.read('art/expanse/'+id+'.glb')
 const primitives=doc.getRoot().listMeshes().flatMap(m=>m.listPrimitives())
 assert.equal(primitives.length,1,'Expected one game mesh per landmark')
 const mesh=primitives[0],g=new BufferGeometry()
 g.setAttribute('position',new BufferAttribute(mesh.getAttribute('POSITION').getArray(),3))
 g.setIndex(new BufferAttribute(mesh.getIndices().getArray(),1))
 g.computeBoundingBox()
 const centre=g.boundingBox.getCenter(new Vector3()),length=g.boundingBox.getSize(new Vector3())
 const scale=1/Math.max(length.x,length.y,length.z)
 g.translate(-centre.x,-g.boundingBox.min.y,-centre.z)
 g.scale(scale,scale,scale)
 const pos=g.attributes.position
 for(let i=0;i<pos.count;i++)assert(hitTitan(id,pos.getX(i),pos.getY(i),pos.getZ(i)),id+' vertex '+i)
 // Verify every placed instance, including rocks with nonuniform scales.
 const p=new Vector3()
 let instances=0
 for(const [k,list] of placements.entries())for(const [name,x,y,z,w,h,d,yaw] of list){
  if(id!==name)continue
  instances++
  const transform=new Matrix4().makeRotationY(yaw).scale(new Vector3(w,h,d)).setPosition(x,y,z)
  for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(transform)
   assert(hitsRelief(k,p.x,p.y,p.z,1e-8),id+' at landmark '+k+', vertex '+i)
  }
 }
 assert(instances>0)
 const tree=new MeshBVH(g)
 let inside=0,outside=0
 for(let i=0;i<5000;i++){
  const p=ray.origin.set(random()-.5,random(),random()-.5)
  if(tree.closestPointToPoint(p).distance<=Math.sqrt(3)/size)continue
  const solid=tree.raycast(ray,DoubleSide).length%2===1
  if(solid)inside++
  else outside++
  assert.equal(hitTitan(id,p.x,p.y,p.z),solid,id+' at '+p.toArray())
 }
 assert(inside>30&&outside>3000)
 console.log('PASS',id,pos.count,'vertices in',instances,'placements,',inside,'interior and',outside,'exterior probes')
}

// Run the real sword controls in world space. The same heading must pass
// through the fork at one altitude and stop at both neighbouring branches.
function charge(k,u,v,w,hz){
 const site=landmark(k),s=fresh(),f=flight(()=>{})
 const [,x,y,z,width,height,depth,yaw]=monuments[k],c=Math.cos(yaw),sn=Math.sin(yaw)
 f.spawn({x:site.x+x+u*width*c+w*depth*sn,y:site.y+y+v*height,z:site.z+z-u*width*sn+w*depth*c,yaw})
 f.steer('KeyW');f.steer('ShiftLeft')
 const p=f.p
 for(let i=0;i<8*hz;i++){
  f.move(1/hz,s)
  assert(!obstruction(site,p.x,p.y,p.z,.1),'rider clipped during approach at '+hz+'Hz')
 }
 const dx=p.x-site.x-x,dz=p.z-site.z-z
 assert(Math.abs((dx*c-dz*sn)/width-u)<.01&&Math.abs((p.y-site.y-y)/height-v)<.01)
 return (dx*sn+dz*c)/depth
}
for(const hz of [14,60]){
 const head=charge(1,0,.837,.23,hz),hand=charge(1,-.17,.59,.28,hz)
 assert(head>-.021&&head<.01,'stopped near the forehead')
 assert(hand>.054&&hand<.08,'stopped near the palm')
 for(const y of [.43,.66]){
  const z=charge(6,.2,y,.28,hz)
  assert(z>.19&&z<.24,'stopped near branch at y='+y)
 }
 assert(charge(6,.2,.55,.26,hz)<-.25,'crossed the gap')
}
console.log('PASS 10 world-space flights at 14 and 60 Hz, including branch crossings and palm stops')
