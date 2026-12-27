import {NodeIO} from '@gltf-transform/core'
import {MeshoptSimplifier as simplifier} from 'meshoptimizer'
import {writeFileSync} from 'node:fs'

await simplifier.ready
const sets={}
for(const role of ['General','Oracle','Elder','Dancer']){
 const source=await new NodeIO().read('art/imperial/'+role+'.glb')
 const primitive=source.getRoot().listMeshes().find(m=>m.getName()===role+'Low').listPrimitives()[0]
 const index=Uint32Array.from(primitive.getIndices().getArray())
 const p=primitive.getAttribute('POSITION').getArray()
 const uv=primitive.getAttribute('TEXCOORD_0').getArray()
 const [indices,error]=simplifier.simplifyWithAttributes(index,p,3,uv,2,[.057,.057],null,3*700,.05,['Permissive','Prune','RegularizeLight'])
 sets[role]=Array.from(indices)
 if(indices.some(i=>i>=p.length/3))throw Error(role)
 console.log(role,index.length/3,indices.length/3,error)
}
writeFileSync('src/wing-indices.json',JSON.stringify(sets))

