import {build} from 'esbuild'
const source=(await build({entryPoints:['src/flight.ts'],bundle:true,format:'esm',write:false})).outputFiles[0].text
export const {flight}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
