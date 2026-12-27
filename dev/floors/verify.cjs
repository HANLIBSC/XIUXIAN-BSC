const fs=require('node:fs'),assert=require('node:assert/strict')
const [current='trial',baseline]=process.argv.slice(2)
const dir=name=>__dirname+'/'+name+'/'
const json=(name,file)=>JSON.parse(fs.readFileSync(dir(name)+file))
const sum=a=>a.reduce((s,v)=>s+v,0)
const files=fs.readdirSync(dir(current)).filter(f=>f.endsWith('.json'))
assert(files.length,'no sampled routes')
let count=0
for(const file of files){
 const shot=json(current,file)
 const {id,n,poses,cores,caps,color,gap,switches}=shot
 assert.equal(n,18)
 assert.equal(gap.length,n)
 assert.equal(poses.length,n)
 assert.equal(cores.length,28)
 assert.equal(caps.length,cores.length)
 for(const [i,[x,y,z,w,d,bottom]] of caps.entries()){
  const [cx,top,cz,cw,cd,base]=cores[i]
  assert(cx===x&&cz===z&&cw<w&&cd<d&&base<top)
  assert(y-top>.35&&Math.abs(top-bottom)<.00004,'support must end under the slab at '+[x,z])
 }
 assert(gap.every(([ink,white])=>ink===0&&white>100),id+' exposed support tops or empty capture')
 if(['east','west'].includes(id)){
  assert.equal(switches.length,n-1)
  assert(color.every(([points])=>points===1008))
  assert.equal(sum(switches),0,id+' unexpected changes above 42 levels')
 }
 if(baseline){
  const old=json(baseline,file)
  for(const name of ['id','n','poses','w','h','caps','low'])assert.deepEqual(shot[name],old[name],id+' '+name)
  for(const [i,c] of cores.entries())assert(Math.abs(c[5]-old.cores[i][5])<.00004,'base moved')
  assert(old.gap.some(([bad])=>bad>0),'baseline must reproduce z-fighting')
  console.log(id,'support pixels',sum(old.gap.map(r=>r[0])),'to 0','large sample changes',sum(old.switches),'to',sum(switches))
 }
 count+=n
}
console.log('PASS',count,'frames, 28 slabs, continuous stone, zero exposed support caps')
