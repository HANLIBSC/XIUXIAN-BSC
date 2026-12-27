// node art/jade-court.mjs /path/to/inputs Name ... ; leaves original GLBs untouched
import fs from 'node:fs'
import {NodeIO} from '@gltf-transform/core'
import {prune} from '@gltf-transform/functions'
import {MeshoptSimplifier as S} from 'meshoptimizer'
import sharp from 'sharp'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
await S.ready
const io=new NodeIO()
const quality={GrandHall:[106000,3072],Spire:[84000,3072],TitanArch:[78000,2048],Atlas:[92000,3072],Regent:[56800,2048],Scribe:[56400,2048],Herbalist:[56500,2048],Vanguard:[56100,2048],Seer:[54500,2048],Tide:[60100,2048],Throne:[62800,2048],Shelf:[44400,1536],Rack:[41200,1536],Dragon:[64300,2048],Orrery:[48000,1536],Cauldron:[54000,2048],Sovereign:[178200,4096],Monastery:[99800,3072],Belfry:[71600,3072],Elder:[32000,1536],Dancer:[34000,1536],Oracle:[36000,1536],General:[32000,1536],Ship:[42700,2048],Vault:[49600,2048],Kun:[39600,2048],Head:[24750,1536],Hall:[78500,3072],Gate:[41900,2048],Bell:[64200,1536],Tower:[45200,2048],Lion:[19800,1536],Pillar:[15500,1536]}
const base=process.argv[2]||'dev/jade'
fs.mkdirSync('art/imperial',{recursive:true})
for(const id of process.argv.slice(3)){
 const f=base+'/'+id+'.glb',data=fs.readFileSync(f)
 if(data.slice(0,4).toString()!=='glTF'||data.readUInt32LE(8)!==data.length)throw Error('Not GLB')
 const doc=await io.readBinary(data),root=doc.getRoot(),obj=root.listNodes()[0],part=root.listMeshes()[0].listPrimitives()[0],n=part.getAttribute('POSITION').getCount(),faces=part.getIndices().getCount()/3
 if(root.listMeshes().length!==1||root.listMeshes()[0].listPrimitives().length!==1)throw Error('Unexpected layout '+id)
 const [limit,res]=quality[id],p=part.getAttribute('POSITION'),pos=p.getArray(),norm=part.getAttribute('NORMAL').getArray(),uv=part.getAttribute('TEXCOORD_0').getArray(),idx=part.getIndices().getArray()
 console.log(id,n,faces,obj.getRotation(),p.getMin([]),p.getMax([]))
 if(!pos.every(Number.isFinite)||!norm.every(Number.isFinite)||!uv.every(Number.isFinite))throw Error('Invalid vertex')
 const attrib=new Float32Array(5*n)
 for(let i=0;i<n;i++){
  let j=i*5,k=i*3
  attrib[j]=norm[k];attrib[j+1]=norm[k+1];attrib[j+2]=norm[k+2];attrib[j+3]=uv[i*2];attrib[j+4]=uv[i*2+1]
 }
 obj.setName(id);obj.getMesh().setName(id)
 function reduce(part,budget){
  let [lod,err]=S.simplifyWithAttributes(idx,pos,3,attrib,5,[.011,.011,.011,.112,.112],null,budget*3,.03,budget===limit?[]:['Prune','Permissive'])
  if(lod.length<budget||lod.length>Math.max(185000,2*budget)*3)throw Error('unsafe simplification '+id+' '+lod.length/3)
  let [remap,size]=S.compactMesh(lod)
  for(let [name,arr,stride]of [['POSITION',pos,3],['NORMAL',norm,3],['TEXCOORD_0',uv,2]]){
   const a=new Float32Array(size*stride)
   for(let i=0;i<n;i++)if(remap[i]<size)for(let j=0;j<stride;j++)a[remap[i]*stride+j]=arr[i*stride+j]
   part.setAttribute(name,part.getAttribute(name).clone().setArray(a))
  }
  part.setIndices(part.getIndices().clone().setArray(size>65535?lod:new Uint16Array(lod)))
  console.log(id,budget,'actual',lod.length/3,size,err.toFixed(5))
 }
 const low=part.clone()
 reduce(part,limit)
 reduce(low,Math.round(limit*.132))
 const sm=doc.createMesh(id+'Low').addPrimitive(low);let node=doc.createNode(id+'Low').setMesh(sm)
 node.setMatrix(obj.getMatrix());root.listScenes()[0].addChild(node)
 const mat=part.getMaterial()
 if(mat.getMetallicRoughnessTexture())mat.setMetallicRoughnessTexture(null)
 mat.setMetallicFactor(id==='Head'||id==='Lion'?.47:.17);mat.setRoughnessFactor(.73)
 if(!['GrandHall','Spire','TitanArch','Atlas','Throne','Cauldron','Orrery','Dragon','Rack','Regent','Vanguard','Tide'].includes(id)&&id!=='Kun'&&id!=='Head'&&id!=='Hall'&&id!=='Sovereign'&&id!=='Belfry'&&id!=='Monastery')mat.setNormalTexture(null)
 await doc.transform(prune())
 for(const tex of root.listTextures()){
  const diffuse=tex===mat.getBaseColorTexture()
  let b=await sharp(tex.getImage()).resize({width:diffuse?res:id==='Sovereign'?2048:1024,withoutEnlargement:true}).jpeg({quality:diffuse?88:82,chromaSubsampling:'4:4:4'}).toBuffer()
  tex.setImage(b).setMimeType('image/jpeg')
 }
 let buf=await io.writeBinary(doc),dest='art/imperial/'+id
 fs.writeFileSync(dest+'.glb',buf)
 const t=await io.read(dest+'.glb')
 if(t.getRoot().listMeshes().length!==2||t.getRoot().listTextures().length===0)throw Error('Bad export')
 fs.writeFileSync(dest+'.json',JSON.stringify({source:'Meshy 7.5 private, original concept',sha256:createHash('sha256').update(data).digest('hex'),triangles:faces,texture:res,gameLODs:t.getRoot().listMeshes().map(m=>m.listPrimitives()[0].getIndices().getCount()/3),validatedBytes:buf.length},null,2))
 console.log('DONE',id,buf.length)
}
