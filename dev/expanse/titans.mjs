// node dev/expanse/titans.mjs /path/to/originals
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import sharp from 'sharp'
import {mkdtempSync,writeFileSync,readFileSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
const tmp=mkdtempSync(join(tmpdir(),'ws-visibility-'))
for(const id of ['buddha','fusang','cliff']){
 const doc=await io.read(join(process.argv[2],id+'.glb')),root=doc.getRoot()
 const p=root.listMeshes()[0].listPrimitives()[0],mat=p.getMaterial()
 const tangent=p.getAttribute('TANGENT')
 if(tangent){p.setAttribute('TANGENT',null);tangent.dispose()}
 for(const att of p.listAttributes())if(!att.getArray().every(Number.isFinite))throw Error(id+' bad attribute')
 const index=p.getIndices(),pos=p.getAttribute('POSITION'),norm=p.getAttribute('NORMAL')
 const file=join(tmp,id)
 writeFileSync(file,Buffer.concat([pos.getArray(),norm.getArray(),new Uint32Array(index.getArray())].map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))))
 execFileSync(process.env.BLENDER||'/Applications/Blender.app/Contents/MacOS/Blender',['--background','--factory-startup','--python-exit-code','1','--python','dev/expanse/ambient.py','--',file,String(pos.getCount()),String(index.getCount()/3)],{stdio:'inherit'})
 const ao=readFileSync(file+'.ao')
 if(ao.length!==pos.getCount())throw Error('bake length')
 const colors=new Uint8Array(3*ao.length)
 ao.forEach((v,i)=>colors.fill(v,3*i,3*i+3))
 p.setAttribute('COLOR_0',doc.createAccessor().setType('VEC3').setArray(colors).setNormalized(true).setBuffer(pos.getBuffer()))
 // Evaluate a smooth midpoint on each edge from its two tangent planes.
 // Average coincident offsets at UV splits to preserve watertight edges.
 if(id!=='cliff'){
  const attrs=p.listAttributes(),a=pos.getArray(),b=norm.getArray(),idx=index.getArray()
  const split=new Map(),edges=[],out=[],points=new Map()
  const key=i=>a[3*i]+','+a[3*i+1]+','+a[3*i+2]
  const keys=[]
  for(let i=0;i<ao.length;i++)keys[i]=key(i)
  function cut(i,j){
   const k=i<j?i*ao.length+j:j*ao.length+i
   if(split.has(k))return split.get(k)
   const pair=keys[i]<keys[j]?keys[i]+'/'+keys[j]:keys[j]+'/'+keys[i]
   let di=0,dj=0
   for(let l=0;l<3;l++){
    const v=a[3*j+l]-a[3*i+l]
    di+=v*b[3*i+l];dj+=v*b[3*j+l]
   }
   if(!points.has(pair))points.set(pair,[0,0,0,0])
   const e=points.get(pair);e[3]++
   for(let l=0;l<3;l++)e[l]+=.094*(dj*b[3*j+l]-di*b[3*i+l])
   let h=ao.length+edges.length;split.set(k,h);edges.push([i,j,e]);return h
  }
  for(let i=0;i<idx.length;i+=3){
   let x=idx[i],y=idx[i+1],z=idx[i+2],l=cut(x,y),m=cut(y,z),n=cut(z,x)
   out.push(x,l,n,l,y,m,n,m,z,l,m,n)
  }
  for(const att of attrs){
   const orig=att.getArray(),d=att.getElementSize(),dst=new orig.constructor((ao.length+edges.length)*d)
   dst.set(orig)
   edges.forEach(([i,j,e],at)=>{
    const o=(ao.length+at)*d
    for(let l=0;l<d;l++)dst[o+l]=.5*(orig[i*d+l]+orig[j*d+l])+(att===pos?e[l]/e[3]:0)
    if(att===norm){const len=Math.hypot(dst[o],dst[o+1],dst[o+2])||1;for(let l=0;l<3;l++)dst[o+l]/=len}
   })
   att.setArray(dst)
  }
  index.setArray(new Uint32Array(out))
 }
 for(const t of root.listTextures()){
  const base=mat.getBaseColorTexture()===t,normal=mat.getNormalTexture()===t
  const max=id==='buddha'?(base?4096:normal?3072:1536):base||normal?2048:1024
  if(base&&id!=='buddha')continue
  t.setImage(await sharp(t.getImage()).resize(max,max,{fit:'inside',withoutEnlargement:true}).jpeg({quality:base?95:normal?92:88,chromaSubsampling:'4:4:4'}).toBuffer()).setMimeType('image/jpeg')
 }
 const out='art/expanse/'+id+'.glb'
 await io.write(out,doc)
 console.log(id,index.getCount()/3,statSync(out).size)
}
