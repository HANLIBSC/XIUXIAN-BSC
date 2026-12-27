// No package installation or network access is needed to assemble this build.
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {assemble} from './src/assemble.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
if(!existsSync('play/index.html')||process.argv.includes('--rebuild')){
 console.log('正在装配本地资源 · Assembling local art and sound…')
 assemble(readFileSync('runtime/client.txt','utf8'),readFileSync('runtime/notices.txt','utf8'))
}
await import('./runtime-server.mjs')
