import {bakedFrame} from '../../art/baked-frame.mjs'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {inner} from '../../src/inner'
function bytes(id){
 const e=document.getElementById(id),s=atob(e.textContent.trim())
 e.remove()
 return gunzipSync(Uint8Array.from(s,x=>x.charCodeAt(0))).buffer
}
const loader=new GLTFLoader(),models=new Map()
for(let e of Array.from(document.querySelectorAll('[data-jade]'))){
 const id=e.getAttribute('data-jade')
 const doc=await loader.parseAsync(bytes(e.id),'')
 for(let name of [id,id+'Low']){
  const ref=doc.scene.getObjectByName(name)
  if(ref)models.set(name,ref)
 }
}
const stone=await new T.TextureLoader().loadAsync('data:image/png;base64,'+document.getElementById('relief').textContent.trim())
stone.flipY=false;stone.anisotropy=3;stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.needsUpdate=true
const pivot=new T.Vector3(0,0,0),m=new T.Matrix4(),nm=new T.Matrix3()
const sample=new T.Vector3(),col=new T.Color()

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

const type=Number(new URL(location.href).searchParams.get('hall'))
const hall=inner(models,stone,null)
const scene=new T.Scene(),player=new T.Vector3(0,0,0)
function frame(t){hall.tick(.03,t,{type},player,{})}
frame(0)
const room=hall.scene.children.find(obj=>obj.userData.instances)
const tracks=[],moving=[]
const floorMat=new T.MeshStandardMaterial({map:stone.clone(),color:0x888882,metalness:.29,roughness:.409})
floorMat.map.repeat.set(12,18);floorMat.map.needsUpdate=true
const paving=new T.Mesh(new T.PlaneGeometry(32.6,50.33),floorMat)
paving.rotation.x=-Math.PI*.5;paving.position.set(0,-.003,3.023);paving.name='Paving'
scene.add(paving)
let n=0,total=0
function copy(obj,target){
 const next=++n
 if(obj.isLight||obj.isPoints)return
 if(obj.isMesh&&['mist','shade','ray'].includes(obj.material.name))return
 let node
 if(obj.isMesh){
  if(obj.material.transparent&&!obj.material.isMeshStandardMaterial)return
  const geo=obj.isInstancedMesh?bake(obj):obj.geometry.clone()
  geo.morphAttributes={}
  const mat=obj.material.clone()
  mat.envMap=null
  if(mat.normalMap&&geo.attributes.uv&&geo.index)bakedFrame(geo)
  if(obj.isInstancedMesh)mat.vertexColors=true
  if(mat.name==='lamp'){mat.emissive.setHex(0xff7023);mat.emissiveIntensity=.58}
  if(mat.name==='lit'){mat.emissive.setHex(0xb5ceeb);mat.emissiveIntensity=.59}
  const a=geo.attributes.normal
  for(let i=0;i<a.count;i++){
   if(sample.fromBufferAttribute(a,i).lengthSq()<.0001)a.setXYZ(i,0,1,0)
  }
  node=new T.Mesh(geo,mat);total+=(geo.index?.count??geo.attributes.position.count)/3
 }else node=new T.Group()
 node.name=(obj.name||'Part').replace(/[^A-Za-z0-9_]/g,'_')+'_'+next
 node.position.copy(obj.position);node.scale.copy(obj.scale);node.quaternion.copy(obj.quaternion)
 target.add(node)
 if(obj.userData.kinetic){
  node.name='Motion_'+next
  moving.push({node,obj,p:[],q:[],s:[]})
 }
 for(const child of obj.children)copy(child,node)
}
copy(room,scene)
const times=[]
for(let j=0;j<=120;j++){
 const t=10*j/120
 frame(t)
 times.push(t)
 for(const {obj,p,q,s} of moving){
  p.push(...obj.position.toArray())
  q.push(...obj.quaternion.toArray())
  s.push(...obj.scale.toArray())
 }
}
for(const {node,p,q,s} of moving){
 for(const [values,prop,stride]of [[p,'position',3],[q,'quaternion',4],[s,'scale',3]]){
  if(!values.some((v,i)=>Math.abs(v-values[i%stride])>.0005))continue
  const Track=stride===4?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack
  tracks.push(new Track(node.name+'.'+prop,times,values))
 }
}
const clip=new T.AnimationClip('Sanctum_'+type,10,tracks)
const raw=await new GLTFExporter().parseAsync(scene,{binary:true,trs:true,animations:[clip]})
const loaded=await loader.parseAsync(raw,'')
const mixer=new T.AnimationMixer(loaded.scene)
mixer.clipAction(loaded.animations[0]).play()
const first=loaded.scene.getObjectByName(moving[0].node.name)
mixer.update(.774)
const old=first.matrix.clone()
first.updateMatrix()
old.copy(first.matrix)
mixer.update(1.381)
first.updateMatrix()
const delta=old.elements.reduce((sum,v,i)=>sum+Math.abs(v-first.matrix.elements[i]),0)
console.log('Round trip',type,'triangles',total,'tracks',loaded.animations[0].tracks.length,'motion',delta)
if(!Number.isFinite(delta)||delta<.0001)throw Error('No motion')
for(let j=0;j<raw.byteLength;j+=1<<20){
 const a=new Uint8Array(raw.slice(j,j+(1<<20)))
 let b=''
 for(let i=0;i<a.length;i+=8192)b+=String.fromCharCode(...a.subarray(i,i+8192))
 await window.pushBlock(btoa(b))
}
window.complete=raw.byteLength

