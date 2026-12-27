import assert from 'node:assert/strict'
import * as T from 'three'
import {build} from 'esbuild'
import {planeSpawn,planeGoal,planeSites,planeHit,planeFloor,planeCeiling,planeMonuments} from '../src/planeGround.js'

const code=(await build({entryPoints:['src/planes.ts'],bundle:true,format:'esm',write:false})).outputFiles[0].text
const {createPlanes}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const camera=new T.PerspectiveCamera(50,1.78,.118,3000)
const cube=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
const models=new Map(planeMonuments.flat().map(([id])=>[id,cube]))
const {scene,update}=createPlanes(models,new T.Texture(),null)
for(let i=0;i<3;i++){
 const start=planeSpawn(i)
 assert.equal(planeSites(i).length,3)
 camera.position.copy(start)
 update(i,0,start,camera)
 update(i,2.4,start,camera,true)
 let bed
 scene.traverseVisible(o=>{
  if(['海底沙垄','熔脉','碎月台'].includes(o.name))bed=o
  if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite))
 })
 scene.updateMatrixWorld(true)
 for(const [id,x,z] of planeMonuments[i]){
  assert(scene.getObjectByName(id))
  assert(planeHit(i,x,planeFloor(i,x,z)+1,z))
 }
 for(const end of planeSites(i)){
  assert(scene.getObjectByName(end.name))
  for(const from of [start,planeGoal(i)]){
   const dx=end.x-from.x,dz=end.z-from.z
   if(dx===0&&dz===0)continue
   const length=Math.hypot(dx,dz)
   for(let j=-9;j<=Math.ceil(length*4)+9;j++){
    const f=j*.25/length,x=from.x+dx*f,z=from.z+dz*f
    assert(!planeHit(i,x,from.y+(end.y-from.y)*f,z),end.name+' route blocked at '+[x,z])
   }
  }
  assert(!planeHit(i,end.x,planeFloor(i,end.x,end.z),end.z))
  for(let y=0;y<=end.y;y+=.25)assert(!planeHit(i,end.x,y,end.z))
 }
 // Compare actual mesh triangles with collision interpolation between vertices.
 for(let j=1;j<=12;j++){
  const x=157.415*Math.sin(17.57*j),z=202.125*Math.cos(13.33*j)
  const ray=new T.Raycaster(new T.Vector3(x,500,z),new T.Vector3(0,-1,0))
  const hit=ray.intersectObject(bed)[0]
  assert(Math.abs(hit.point.y-planeFloor(i,x,z))<.0001)
 }
 assert(planeHit(i,260,25,0))
 assert.equal(planeHit(i,0,500,0),i<2)
 assert.equal(Number.isFinite(planeCeiling(i,0,0)),i<2)
}
update(0,4.2,planeSpawn(0),camera)
assert.equal(scene.children.filter(o=>o.visible).length,1)
assert.equal(scene.children.length,3)
console.log('PASS three realm meshes, nine aerial targets, unobstructed landings, triangle heights, bounds and return')
