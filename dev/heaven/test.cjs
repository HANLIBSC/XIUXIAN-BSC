const assert=require('node:assert/strict')
const fs=require('fs'),es=require('esbuild')
const ground={},file=fs.readFileSync(__dirname+'/HeavenGate.glb')
const n=file.readUInt32LE(12),meta=JSON.parse(file.toString('utf8',20,20+n))
for(let m of meta.meshes){
 const a=meta.accessors[m.primitives[0].attributes.POSITION]
 const view=meta.bufferViews[a.bufferView]
 let nearest=Infinity
 for(let j=0;j<a.count;j++){
  const p=n+28+(view.byteOffset||0)+(a.byteOffset||0)+j*(view.byteStride||12)
  const x=Math.abs(file.readFloatLE(p)),y=file.readFloatLE(p+4)+174
  if(y>=214&&y<=280)nearest=Math.min(x,nearest)
 }
 assert(nearest>=30.01,'Intrusion by '+meta.nodes.find(x=>x.mesh===meta.meshes.indexOf(m)).name+' at '+nearest)
}
const js=es.buildSync({entryPoints:[__dirname+'/../../src/heavenground.js'],bundle:true,format:'cjs',write:false})
new Function('module',js.outputFiles[0].text)(ground)
const {heavenGround,heavenAvoid}=ground.exports
let tested=0
for(let x=279;x<=339;x+=1.5)for(let y=214;y<=280;y+=2)for(let z=-794;z<=-570;z+=.7){
 const p={x,y,z}
 assert(heavenGround(x,z,y,.1)+.85<y)
 heavenAvoid(p)
 assert.equal(p.x,x);assert.equal(p.z,z);assert.equal(p.y,y)
 tested++
}
console.log('Clearance',tested)
for(let origin of [145,162.3,171.77,174,181.4,190.21,240,280]){
 let p={x:309,z:-518,y:origin},dy=0,dz=0
 for(let k=0;k<327;k++){
  let y=p.y,prev=p.z
  p.z-=1
  p.y=Math.max(p.y,heavenGround(p.x,p.z,p.y,0)+.85)
  heavenAvoid(p)
  dy=Math.max(dy,Math.abs(p.y-y))
  dz=Math.max(dz,Math.abs(p.z-prev+1))
 }
 assert.ok(dy<=1.5&&dz<=3.2)
 console.log('Fly-through',origin,'end',p.z,p.y,'peak y,z corrections',dy,dz)
 assert.ok(p.z< -800)
}
for(let x of [356,382,428,458]){
 const p={x,z:-641,y:247}
 for(let i=0;i<140;i++){p.z-=1;heavenAvoid(p)}
 assert(p.z>-694)
}
for(let x=145;x<=473;x+=7)for(let z=-792;z<-567;z+=4)for(let y=90;y<=378;y+=11){
 const p={x,y,z}
 heavenAvoid(p)
 assert(Math.hypot(p.x-x,p.z-z)<=3.401&&Math.abs(p.y-y)<=4)
}
console.log('PASS')
