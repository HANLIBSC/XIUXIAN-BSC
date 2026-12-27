import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const text=f=>fs.readFileSync(f,'utf8')
// Assemble the desktop client from the checked in art. No remote assets.
export function assemble(app,notices){
const target='art/isle.gz'
const court=fs.readdirSync('art/imperial').filter(n=>n.endsWith('.glb')).sort().map(n=>{
 const id=n.slice(0,-4),a='art/imperial/'+id+'.motion',bytes=gzipSync(fs.readFileSync(fs.existsSync(a)?a:'art/imperial/'+n),{level:2})
 return '<script data-jade="'+id+'" id="mesh'+id+'" type="application/octet-stream">'+bytes.toString('base64')+'</script>'
}).join('\n')
const expanse=fs.readdirSync('art/expanse').filter(n=>n.endsWith('.glb')).sort().map(n=>{
 const id='Cloud_'+n.slice(0,-4),bytes=gzipSync(fs.readFileSync('art/expanse/'+n),{level:2})
 return '<script data-jade="'+id+'" id="mesh'+id+'" type="application/octet-stream">'+bytes.toString('base64')+'</script>'
}).join('\n')
const garden=fs.readdirSync('art/yanliu').filter(n=>n.endsWith('.webp')).sort().map(n=>'<script data-yun="'+n.slice(0,-5)+'" type="application/octet-stream">'+fs.readFileSync('art/yanliu/'+n).toString('base64')+'</script>').join('')
const sounds=fs.readdirSync('art/sound').filter(f=>/^[a-z]+\.mp3$/.test(f)).sort().map(f=>
 '<script id="sound-'+f.slice(0,-4)+'" type="application/octet-stream">'+fs.readFileSync('art/sound/'+f).toString('base64')+'</script>').join('\n')
const sights=Array.from({length:11},(_,k)=>'<template id="sight-'+k+'">data:image/webp;base64,'+fs.readFileSync('art/routes/'+(k+1)+'.webp').toString('base64')+'</template>').join('')
let html=text('src/index.html').replace('##SOUND##',()=>sounds).replace('##COURT##',()=>court+expanse+garden+sights).replace('##CUMULUS##',()=>fs.readFileSync('art/cumulus.png').toString('base64')).replace('##CLOUD##',()=>fs.readFileSync('art/sea-clouds.gz').toString('base64')).replace('##RELIEF##',()=>fs.readFileSync('art/basalt.png').toString('base64')).replace('##HUMAN##',()=>fs.readFileSync('art/jade.gz').toString('base64')).replace('</body>',()=>'<script type="text/plain" id="credits">'+notices+'</script></body>').replace('/*STYLE*/',()=>(text('src/style.css')+text('src/wings.css')+text('src/ritual.css')+text('src/orders.css')+text('src/annals.css')+text('src/glass.css')).replace('##FACES##',()=>fs.readFileSync('art/Portraits.png').toString('base64')).replace('##ITEMS##',()=>fs.readFileSync('art/Relics.png').toString('base64')).replace('##FONT##',fs.readFileSync('art/brush.woff2').toString('base64'))).replace('/*APP*/',()=>app.replaceAll('</script>','<\\/script>')).replace('##GLB##',()=>fs.readFileSync(target).toString('base64'))
fs.mkdirSync('play',{recursive:true});fs.writeFileSync('play/index.html',html)
}
