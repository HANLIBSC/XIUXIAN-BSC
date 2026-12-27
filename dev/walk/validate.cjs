const fs=require('fs'),gl=require('../rider/qc/node_modules/gltf-validator');
(async()=>{
 for(let name of fs.readdirSync('dev/walk').filter(k=>k.endsWith('.glb'))){
  const raw=fs.readFileSync('dev/walk/'+name)
  const meta=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)))
  const status=await gl.validateBytes(raw)
  console.log(name,meta.skins.reduce((n,k)=>n+k.joints.length,0),'bones',meta.animations.length,'clips',status.issues.numErrors,'errors',status.issues.numWarnings,'warnings',JSON.stringify(status.issues.messages.filter(k=>k.severity<2).slice(0,2)))
 }
})()
