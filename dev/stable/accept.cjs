const fs=require('node:fs')
const assert=require('node:assert/strict')
const directory='dev/stable/'+(process.env.OUT||'accept')+'/'
const audit=JSON.parse(fs.readFileSync(directory+'audit.txt'))
for(const key of ['doors','rounds','flightHits','fail','snap'])assert.deepEqual(audit[key],[],key)
assert.equal(audit.paths.length,8)
assert.ok(audit.paths.every(x=>!x[1]))
assert.ok(audit.turn.every(x=>x.slice(1).every(v=>!v)))
assert.ok(audit.up.every(([id,stop,after])=>after>stop+150))
let frames=0
function metrics(a){
 const peak=(f,first=1)=>Math.max(...a.slice(first).map((v,i)=>Math.abs(f(v,a[i+first-1]))))
 return {
  light:peak((v,w)=>v.l-w.l,6),
  y:peak((v,w)=>v.xyz[1]-w.xyz[1]),
  camera:peak((v,w)=>Math.hypot(...v.cam.map((x,j)=>x-w.cam[j]))),
  eye:peak(v=>v.eyeHit),meanMotion:peak(v=>v.diff,6)
 }
}
const tests='ascend cloud canopy cloudrun storm roof swing horiz boost fly idle run spin orbit look rise ceiling steep ultra plant side boost_30 boost_33 ascend_1 orbit_6 run_5'.split(' ')
for(let name of tests){
 const a=JSON.parse(fs.readFileSync(directory+name+'.json'))
 frames+=a.length
 assert.ok(a.every(v=>!v.bump&&!v.obstructed&&v.eyeHit<.00002),name+' intersection')
 const m=metrics(a)
 if(['ascend','ascend_1','cloud','canopy'].includes(name))assert(m.light<8,name+' cloud brightness')
 if(name==='storm')assert(m.light<10,'storm exposure')
 if(['roof','fly','boost','horiz','cloudrun'].includes(name)){
  assert(m.y<1.1&&m.camera<3.2,name+' sudden motion')
 }
 if(['orbit','orbit_6','look'].includes(name))assert(m.camera<1,name+' obstructed turn')
 if(name==='spin')assert(m.camera<.7,'gate tangent')
 if(name==='idle')assert(m.camera<.001,'hover movement')
 if(name==='run'||name==='run_5')assert.equal(a.at(-1).inside,name==='run'?0:5)
 if(name==='ultra')assert(a.at(-1).xyz[1]>9000)
 if(name==='ceiling')assert(a.at(-1).xyz[1]>350)
 const old='dev/stable/first/'+name+'.json'
 if(fs.existsSync(old)){
  const before=metrics(JSON.parse(fs.readFileSync(old)))
  console.log(name,Object.keys(m).map(k=>k+' '+before[k].toFixed(2)+' → '+m[k].toFixed(2)).join('   '))
 }
}
console.log('PASS',frames,'frames',tests.length,'scenarios, 35 entrances and 8 tours')

