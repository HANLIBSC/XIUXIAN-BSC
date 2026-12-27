import {bakedFrame} from '../../art/baked-frame.mjs'
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {heaven} from '../../src/heaven'
const source=new T.Scene(),destination=new T.Scene()
const loader=new GLTFLoader(),sculptures=new Map()
for(const id of ['Head','Lion']){
 const raw=atob(document.getElementById('mesh'+id).textContent.trim())
 const bytes=Uint8Array.from(raw,ch=>ch.charCodeAt(0))
 const {scene}=await loader.parseAsync(gunzipSync(bytes).buffer,'')
 sculptures.set(id+'Low',scene.getObjectByName(id+'Low'))
}
const tick=heaven(source,sculptures,null,null,null,null)
const player=new T.Vector3(309,249,-719)
function frame(t){tick(t,{time:0},player,false,{wind:.32})}
frame(0)
const pivot=new T.Vector3(0,-174,0),m=new T.Matrix4(),nm=new T.Matrix3()
const sample=new T.Vector3(),col=new T.Color(),tracks=[]
const duration=5,steps=12
function bake(obj){
 const geometry=obj.geometry,ref=geometry.attributes,indices=geometry.index?.array
 const count=obj.count,n=ref.position.count,c=indices?.length||n
 const positions=new Float32Array(n*count*3),normals=positions.slice()
 const colors=new Uint8Array(positions.length),uvs=new Float32Array(n*count*2)
 const idx=new Uint32Array(c*count)
 for(let t=0;t<count;t++){
  obj.getMatrixAt(t,m);nm.getNormalMatrix(m)
  col.setHex(0xffffff);if(obj.instanceColor)obj.getColorAt(t,col)
  for(let j=0;j<n;j++){
   const a=t*n+j,b=3*a
   sample.fromBufferAttribute(ref.position,j).applyMatrix4(m).add(pivot).toArray(positions,b)
   sample.fromBufferAttribute(ref.normal,j).applyMatrix3(nm).normalize().toArray(normals,b)
   colors[b]=Math.round(col.r*255);colors[b+1]=Math.round(col.g*255);colors[b+2]=Math.round(col.b*255)
   if(ref.uv){uvs[2*a]=ref.uv.getX(j);uvs[2*a+1]=ref.uv.getY(j)}
  }
  for(let j=0;j<c;j++)idx[t*c+j]=t*n+(indices?indices[j]:j)
 }
 const ng=new T.BufferGeometry()
 ng.setAttribute('position',new T.BufferAttribute(positions,3));ng.setAttribute('normal',new T.BufferAttribute(normals,3))
 ng.setAttribute('color',new T.BufferAttribute(colors,3,true));ng.setIndex(new T.BufferAttribute(idx,1))
 if(obj.material.map)ng.setAttribute('uv',new T.BufferAttribute(uvs,2))
 return ng
}
function silks(geo,name){
 const keys=[],times=[],values=[]
 for(let i=0;i<steps;i++){
  frame(duration*i/steps)
  keys.push(geo.attributes.position.array.slice())
 }
 const base=keys[0].slice()
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=keys.map((a,i)=>{
  for(let j=0;j<a.length;j++)a[j]-=base[j]
  const b=new T.BufferAttribute(a,3);b.name='Wind_'+i;return b
 })
 geo.attributes.position.array.set(base)
 for(let i=0;i<=steps;i++){
  times.push(duration*i/steps)
  for(let j=0;j<steps;j++)values.push(+((i%steps)===j))
 }
 tracks.push(new T.NumberKeyframeTrack(name+'.morphTargetInfluences',times,values))
}
let records=0,triangles=0
source.traverse(obj=>{
 if(!obj.isMesh)return
 const name=obj.name,mat=obj.material.clone()
 let geo
 if(obj.isInstancedMesh){geo=bake(obj);mat.vertexColors=true;records+=obj.count}
 else{
  if(name==='CrimsonSilks')silks(obj.geometry,name)
  geo=obj.geometry.clone().translate(...pivot.toArray())
 }
 const a=geo.attributes.normal
 for(let k=0;k<a.count;k++){
  sample.fromBufferAttribute(a,k)
  if(sample.lengthSq()<1e-6)a.setXYZ(k,0,1,0)
 }
 if(mat.normalMap)bakedFrame(geo)
 const p=geo.index.count/3
 triangles+=p
 const mesh=new T.Mesh(geo,mat)
 mesh.name=name
 destination.add(mesh)
 console.log(name,obj.count||1,p)
})
const bounds=new T.Box3().setFromObject(destination)
console.log('TOTAL',records,triangles,'bounds',bounds.min.toArray(),bounds.max.toArray())
const clip=new T.AnimationClip('HeavenGate',duration,tracks)
for(let d of [90,150,230,369,534]){
 tick(1,{time:0},new T.Vector3(309,245,-735+d),false,{})
 let calls=0,tris=0
 source.traverseVisible(obj=>{
  if(obj.isMesh){calls++;tris+=(obj.isInstancedMesh?obj.count:1)*obj.geometry.index.count/3}
 })
 console.log('LOD',d,calls,tris)
}
const bytes=await new GLTFExporter().parseAsync(destination,{animations:[clip],binary:true,trs:true})
const result=await loader.parseAsync(bytes,'')
const mixer=new T.AnimationMixer(result.scene)
mixer.clipAction(result.animations[0]).play()
const mesh=result.scene.getObjectByName('CrimsonSilks'),p=new T.Vector3(),q=new T.Vector3()
mesh.getVertexPosition(mesh.geometry.attributes.position.count-1,p)
mixer.update(1.91)
mesh.getVertexPosition(mesh.geometry.attributes.position.count-1,q)
console.log('Roundtrip motion',p.distanceTo(q))
if(p.distanceTo(q)<.13)throw Error('Lost silk motion')
for(let j=0;j<bytes.byteLength;j+=1<<20){
 const a=new Uint8Array(bytes.slice(j,j+(1<<20)))
 let b=''
 for(let i=0;i<a.length;i+=8192)b+=String.fromCharCode(...a.subarray(i,i+8192))
 await window.pushBlock(btoa(b))
}
window.complete=bytes.byteLength
