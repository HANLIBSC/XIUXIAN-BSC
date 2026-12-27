import {NodeIO} from '@gltf-transform/core'
import sharp from 'sharp'
import {MeshoptSimplifier as S} from 'meshoptimizer'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
await S.ready
const io=new NodeIO(),doc=await io.read('art/reference.glb')
let root=doc.getRoot(),model=root.listMeshes()[0],part=model.listPrimitives()[0]
let pos=part.getAttribute('POSITION').getArray(),uv=part.getAttribute('TEXCOORD_0').getArray(),norm=part.getAttribute('NORMAL').getArray(),indices=part.getIndices().getArray(),n=pos.length/3
const att=new Float32Array(5*n),guard=new Uint8Array(n)
for(let i=0;i<n;i++){
 let o=3*i,a=i*5
 pos[o]=(pos[o]-.056)*1.085;pos[o+1]=(pos[o+1]+.950109)*1.085;pos[o+2]=(pos[o+2]-.05)*1.085
 if(pos[o+1]>1.689&&Math.abs(pos[o])<.15&&pos[o+2]>-.064&&!(i%7))guard[i]=1
 for(let j=0;j<3;j++)att[a+j]=norm[o+j]
 for(let j=0;j<2;j++)att[a+3+j]=uv[i*2+j]
}
function lod(p,level,lock){
 const [reduced,err]=S.simplifyWithAttributes(indices,pos,3,att,5,[.008,.008,.008,.055,.055],lock,3*level,.18,lock?['Prune']:['Prune','Permissive'])
 const [remap,count]=S.compactMesh(reduced)
 console.log('Triangles, vertices, metric',reduced.length/3,count,err)
 for(const [name,input,stride]of [['POSITION',pos,3],['NORMAL',norm,3],['TEXCOORD_0',uv,2]]){
  let out=new Float32Array(count*stride)
  for(let i=0;i<n;i++)if(remap[i]<count)for(let j=0;j<stride;j++)out[remap[i]*stride+j]=input[i*stride+j]
  p.setAttribute(name,p.getAttribute(name).clone().setArray(out))
 }
 p.setIndices(p.getIndices().clone().setArray(count>65534?reduced:new Uint16Array(reduced)))
}
const small=part.clone()
lod(part,163000,guard)
lod(small,20000,null)
const originals=root.listAccessors().slice(0,4)
for(const a of originals)a.dispose()
model.setName('Shen');root.listNodes()[0].setName('Shen')
root.listScenes()[0].addChild(doc.createNode('Far').setMesh(doc.createMesh('Far').addPrimitive(small)))
for(const [i,t]of root.listTextures().entries()){
 let tex=await sharp(t.getImage()).resize([4096,1024,2048][i]).jpeg({quality:[89,83,91][i],chromaSubsampling:'4:4:4'}).toBuffer()
 t.setImage(tex).setMimeType('image/jpeg');console.log(i,tex.length)
}
let bin=await io.writeBinary(doc)
fs.writeFileSync('art/check.glb',bin)
fs.writeFileSync('art/check.gz',gzipSync(bin,{level:7}))
