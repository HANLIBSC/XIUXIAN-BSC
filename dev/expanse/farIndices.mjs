// Rebuild from the original imperial GLB files. Keep the UV cuts and
// the low skeleton's vertex addresses so detail switches preserve skinning.
import fs from 'node:fs'
import {NodeIO} from '@gltf-transform/core'
import {MeshoptSimplifier as M} from 'meshoptimizer'
const io=new NodeIO()
const cuts={}
await M.ready
for(const id of ['Regent','Scribe','Herbalist','Vanguard','Seer','Tide']){
 const d=await io.read('art/imperial/'+id+'.glb')
 const p=d.getRoot().listNodes().find(n=>n.getName()===id+'Low').getMesh().listPrimitives()[0]
 const vertices=p.getAttribute('POSITION').getArray()
 const uv=p.getAttribute('TEXCOORD_0').getArray()
 const [idx,error]=M.simplifyWithAttributes(new Uint32Array(p.getIndices().getArray()),vertices,3,uv,2,[.15,.15],null,3*900,.052,['Prune','Permissive'])
 console.log(id,idx.length/3,error)
 cuts[id]={count:vertices.length/3,index:[...idx]}
}
fs.writeFileSync('src/host-indices.json',JSON.stringify(cuts)+'\n')
