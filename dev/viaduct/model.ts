import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {viaduct} from '../../src/viaduct'
const {sin,cos,PI,abs}=Math
const destination=new T.Scene(),source=new T.Scene(),tracks=[],length=4.2
viaduct(source,null,null,null)
const home=source.children[0],alignment=new T.Vector3(-309,-123,286),sample=new T.Vector3(),m=new T.Matrix4(),nm=new T.Matrix3(),col=new T.Color()
const names=['Vaults','Stonework','StairEdging','Relief','ImperialPath','GildedTrim','Pilasters','Bracelets','Finials','Lotus','BrightPearls','GlowingPaper','Balusters','Buttresses','GalleryWindows','Brocade','Cascades']
function restoreNormals(geometry){
 const n=geometry.getAttribute('normal')
 for(let i=0;i<n.count;i++){
  sample.fromBufferAttribute(n,i)
  if(sample.lengthSq()<.001)n.setXYZ(i,0,1,0)
 }
}
function decorate(obj,base){
 if(!obj.isInstancedMesh)return
 const cur=obj.geometry,map=cur.attributes,j=map.position.count,faces=cur.index.array
 const positions=new Float32Array(j*obj.count*3),normals=positions.slice(),colors=new Uint8Array(positions.length),uvs=new Float32Array(j*obj.count*2)
 const idx=new Uint32Array(faces.length*obj.count)
 let cloth=obj.material.uniforms?.jadePiping,falls=obj.material.uniforms?.flowMap,effect=cloth||falls
 let mat
 if(cloth){
  const textile=document.createElement('canvas');textile.width=512;textile.height=1024
  const q=textile.getContext('2d')
  q.drawImage(cloth.value.image,0,0)
  const raw=q.getImageData(0,0,512,1024)
  for(let i=0;i<raw.data.length;i+=4){
   const a=Math.max(0,Math.min(1,(raw.data[i]-56)/122))
   raw.data[i]=164+80*a;raw.data[i+1]=29+154*a;raw.data[i+2]=15+80*a
  }
  q.putImageData(raw,0,0)
  const map=new T.CanvasTexture(textile);map.colorSpace=T.SRGBColorSpace
  mat=new T.MeshStandardMaterial({map,roughness:.55,side:T.DoubleSide})
 }else if(falls){
  mat=new T.MeshStandardMaterial({color:0x91bad4,transparent:true,opacity:.66,roughness:.106,side:T.DoubleSide,emissive:0x5688ab,emissiveIntensity:.32,vertexColors:true})
 }else{
  mat=new T.MeshStandardMaterial({vertexColors:true,map:obj.material.map??null,metalness:obj.material.metalness||.1,roughness:obj.material.roughness||.67,side:obj.material.side})
  if(obj.material.isMeshLambertMaterial)mat.emissive.setHex(0xd96d1e)
  if(base==='GalleryWindows'){
   const pane=document.createElement('canvas');pane.width=pane.height=512
   const ctx=pane.getContext('2d')
   ctx.beginPath();ctx.moveTo(0,512);ctx.lineTo(0,338)
   ctx.ellipse(256,338,256,337,0,Math.PI,2*Math.PI)
   ctx.lineTo(512,512);ctx.closePath();ctx.clip()
   ctx.drawImage(obj.material.map.image,0,0)
   const glass=new T.CanvasTexture(pane);glass.colorSpace=T.SRGBColorSpace
   mat.map=mat.emissiveMap=glass;mat.alphaTest=.5;mat.emissive.setHex(0x755533)
  }
 }
 const ng=new T.BufferGeometry()
 for(let n=0;n<obj.count;n++){
  obj.getMatrixAt(n,m);nm.getNormalMatrix(m)
  col.setHex(0xffffff);if(obj.instanceColor)obj.getColorAt(n,col)
  for(let k=0;k<j;k++){
   const index=(n*j+k),o=3*index
   sample.fromBufferAttribute(map.position,k).applyMatrix4(m).add(alignment).toArray(positions,o)
   sample.fromBufferAttribute(map.normal,k).applyMatrix3(nm).normalize().toArray(normals,o)
   col.toArray().forEach((v,i)=>colors[o+i]=Math.round(255*v))
   if(map.uv){uvs[2*index]=map.uv.getX(k);uvs[2*index+1]=map.uv.getY(k)}
  }
  for(let k=0;k<faces.length;k++)idx[n*faces.length+k]=n*j+faces[k]
 }
 ng.setAttribute('position',new T.BufferAttribute(positions,3));ng.setAttribute('normal',new T.BufferAttribute(normals,3))
 ng.setAttribute('color',new T.BufferAttribute(colors,3,true));ng.setIndex(new T.BufferAttribute(idx,1))
 if(mat.map)ng.setAttribute('uv',new T.BufferAttribute(uvs,2))
 if(effect){
  const keyCount=cloth?12:8
  const keys=[]
  for(let k=0;k<keyCount;k++){
   const arr=positions.slice()
   for(let n=0;n<obj.count;n++)for(let i=0;i<j;i++){
    let salt=sin(7.34*n)
    const id=n*j+i,p=id*3,q=id*2
    const x=uvs[q]-.5,jump=1-uvs[q+1],phase=k/keyCount*PI*2+salt
    if(cloth){
     const wave=sin(phase-jump*5.11+x*3.22),h=cos(phase*2-jump*10.7+x*6.84)
     arr[p]+=jump*(.74+.21*wave)
     arr[p+1]+=jump*jump*(1.33+.265*wave+.179*h)-Math.max(0,jump-.91)*6.6*Math.abs(x)
     arr[p+2]+=jump*(-2.17+.33*wave+.218*h)
    }else{
     const t=jump*3.3,foam=sin(phase*2-11*t+44*x)
     arr[p]+=x*t*1.61+foam*.036*t
     arr[p+1]-=.5-jump+4.88*t*t
     arr[p+2]+=t*4.25-.45*t*t+.063*t*foam
     const a=.64+.21*foam+.11*sin(x*121)
     colors[p]=Math.max(.37,a)*242;colors[p+1]=Math.max(.51,a)*255;colors[p+2]=255
    }
   }
   keys.push(arr)
  }
  positions.set(keys[0]);ng.computeVertexNormals()
  ng.morphTargetsRelative=true
  ng.morphAttributes.position=keys.map((a,i)=>{
   for(let j=0;j<a.length;j++)a[j]-=positions[j]
   const b=new T.BufferAttribute(a,3);b.name='Phase_'+i;return b
  })
  const times=[],values=[]
  for(let i=0;i<=keyCount;i++){
   times.push(length*i/keyCount)
   for(let j=0;j<keyCount;j++)values.push(+((i%keyCount)===j))
  }
  base=cloth?'Brocade':'Cascades'
  tracks.push(new T.NumberKeyframeTrack(base+'.morphTargetInfluences',times,values))
 }
 const mesh=new T.Mesh(ng,mat);mesh.name=base;destination.add(mesh)
}
home.children.forEach((obj,i)=>{
 if(obj.isPoints)return
 if(obj.isInstancedMesh)decorate(obj,names[i]||'Group'+i)
 else if(obj.isMesh){
  const mesh=new T.Mesh(obj.geometry.clone().translate(...alignment.toArray()),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78}))
  mesh.name='Vaults'
  destination.add(mesh)
 }
})
destination.children.forEach(o=>restoreNormals(o.geometry))
const clip=new T.AnimationClip('CloudBridge',length,tracks)
const bytes=await new GLTFExporter().parseAsync(destination,{animations:[clip],binary:true,trs:true})
const root=await new GLTFLoader().parseAsync(bytes,'')
const mixer=new T.AnimationMixer(root.scene)
mixer.clipAction(root.animations[0]).play()
const aa=root.scene.getObjectByName('Brocade'),bb=root.scene.getObjectByName('Cascades')
const p=new T.Vector3(),r=new T.Vector3(),w=new T.Vector3(),z=new T.Vector3()
aa.getVertexPosition(aa.geometry.attributes.position.count-1,p);bb.getVertexPosition(bb.geometry.attributes.position.count-1,w)
mixer.update(1.91)
aa.getVertexPosition(aa.geometry.attributes.position.count-1,r);bb.getVertexPosition(bb.geometry.attributes.position.count-1,z)
console.log('triangle count',root.scene.children.reduce((v,m)=>v+m.geometry.index.count/3,0),'delta',p.distanceTo(r),w.distanceTo(z))
if(p.distanceTo(r)<.1||w.distanceTo(z)<.008)throw Error('Insufficient motion')
for(let j=0;j<bytes.byteLength;j+=1<<20){
 const a=new Uint8Array(bytes.slice(j,j+(1<<20)))
 let b=''
 for(let i=0;i<a.length;i+=8192)b+=String.fromCharCode(...a.subarray(i,i+8192))
 await window.pushBlock(btoa(b))
}
window.complete=bytes.byteLength
