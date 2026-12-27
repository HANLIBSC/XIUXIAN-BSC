import {build} from 'esbuild'
import fs from 'node:fs'
import {NodeIO} from '@gltf-transform/core'
import {KHRMaterialsEmissiveStrength} from '@gltf-transform/extensions'
import {dedup,prune,weld} from '@gltf-transform/functions'
import {gzipSync} from 'node:zlib'
const text=f=>fs.readFileSync(f,'utf8')
const gltf='art/life.glb'
const target='art/isle.gz'
if(!fs.existsSync(target)||fs.statSync(gltf).mtimeMs>fs.statSync(target).mtimeMs){
 const io=new NodeIO().registerExtensions([KHRMaterialsEmissiveStrength])
 const doc=await io.read(gltf);const names=doc.getRoot().listNodes().map(n=>n.getName())
 await doc.transform(dedup(),weld(),prune())
 if(!names.every(v=>doc.getRoot().listNodes().some(n=>n.getName()===v)))throw Error('Lost actor')
 fs.writeFileSync(target,gzipSync(await io.writeBinary(doc),{level:9}))
}
if(!fs.existsSync('src/main.ts'))process.exit()
const app=(await build({entryPoints:['src/main.ts'],bundle:true,format:'iife',write:false,target:'es2021',minify:true,legalComments:'inline'})).outputFiles[0].text
const notices=['node_modules/@noble/curves/LICENSE','node_modules/@noble/post-quantum/LICENSE','node_modules/@noble/hashes/LICENSE','node_modules/three/LICENSE','node_modules/three-mesh-bvh/LICENSE','art/brush-OFL.txt','art/fflate-LICENSE.txt','art/Lucide-LICENSE.txt'].map(text).join('\n\n')
import {assemble} from './src/assemble.mjs'
assemble(app,notices)
if(process.argv.includes('--runtime')){
 fs.mkdirSync('runtime',{recursive:true})
 fs.writeFileSync('runtime/client.txt',app)
 fs.writeFileSync('runtime/notices.txt',notices)
 await build({entryPoints:['server.mjs'],outfile:'runtime-server.mjs',bundle:true,platform:'node',format:'esm',target:'node22',minify:true,legalComments:'inline'})
}
