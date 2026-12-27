// Desktop gameplay capture using the same game, map, avatar and input
// controller as play/index.html. Set REEL=1 for consecutive 24fps frames.
const {pageFile,probe}=require('./colossi.cjs')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {chromium}=require(process.env.N?path.join(process.env.N,'playwright'):'playwright')
const out=path.resolve(process.env.OUT||'dev/expanse/flight')
const reel=!!process.env.REEL
const entry=probe.replace("const next=()",`
  const w=newWorld(),s=fresh()
  const m=plan(9,-9)
  let origin
  window.take=(shot,f,frames,full)=>{
   const dt=1/24
   const pine=shot==='leaf',rock=shot==='stone',ride=shot==='turn',walk=shot==='step',pair=shot==='pair'
   const air=ride||shot==='seal'
   if(!f){
    const start=pine?[23.4,3.8,-14.7,-.79,.17,9.4,45]:rock?[-61,22,-21,-.67,.045,8.4,49]:
      air?[23,14,-14,-.72,.078,4.3,42]:[17,0,-11,-.72,.034,5.87,42]
    const [x,y,z,yaw,pitch,zoom,time]=start
    const X=x+(rock?0:m.x),Z=z+(rock?0:m.z)
    sim.spawn({x:X,y:air||pine?m.base+y:rock?y:coastHeight(X,Z),z:Z,yaw,pitch,walk:walk||pair})
    p.zoom=zoom
    s.time=time;s.weather=0;discover(w,p);s.frontier=visibleWorld(w,p)
    for(let i=0;i<12;i++)view.draw(dt,p,s,'fly',[],null)
    origin=[p.x,p.y,p.z]
   }
   function hold(key,on){
    if(on&&!sim.keys.has(key))sim.steer(key)
    else if(!on)sim.keys.delete(key)
   }
   if(pine){
    hold('KeyW',f>=8&&f<36);hold('KeyA',f>=41&&f<49)
   }else if(rock){
    hold('Space',f>=5&&f<31);hold('KeyD',f>=22&&f<30)
   }else if(ride){
    hold('KeyW',f>=6&&f<71);hold('ShiftLeft',f>=13&&f<49)
    hold('KeyD',f>=16&&f<32);hold('KeyA',f>=45&&f<66);hold('Space',f>=14&&f<37)
   }else if(air){
    p.orbit=1.36-.99*f/frames
    if(f===8||f===47)sim.dismount()
    hold('KeyW',f>=23&&f<54)
   }else if(walk){
    p.orbit=-1.36+1.26*f/frames
    hold('KeyW',f>=4&&f<48);hold('ShiftLeft',f>=21&&f<43)
    hold('KeyA',f>=45&&f<59);hold('Space',f>=70&&f<80)
   }
   sim.move(dt,s)
   s.time+=dt
   let peers=pair&&f<frames-1?[{uid:'guest',x:p.x+2.4-f*.055,y:p.y,z:p.z-1.5,yaw:1.57,walk:true,hidden:true}]:[]
   view.draw(dt,p,s,shot==='seal'||walk?'portrait':'fly',peers,null)
   const rig=view.rider.mesh.skeleton
   const guest=view.peers.get('guest')
   const data=full?canvas.toDataURL('image/jpeg',.96).split(',')[1]:null
   return {frame:f,origin,at:[p.x,p.y,p.z],walk:p.walk,hidden:p.hidden,v:p.v,visible:pilot.visible,
    count:rig.bones.length,peer:view.peers.size,animated:guest&&guest.mesh.isSkinnedMesh&&guest.mesh.skeleton!==rig,
    lost:renderer.getContext().isContextLost(),data}
  }
  const next=()`)
const clips={leaf:58,stone:55,turn:86,seal:69,step:90,pair:28}
async function main(){
 fs.mkdirSync(out,{recursive:true})
 const tmp=fs.mkdtempSync(path.join(out,'.take-'))
 let b
 try{
  const file=await pageFile(tmp,entry)
  b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle='+(process.env.GPU||'metal')]})
  const page=await b.newPage({viewport:{width:1440,height:864},deviceScaleFactor:1,serviceWorkers:'block'})
  const errors=[],log=[]
  const warn=m=>{console.error(m);errors.push(m)}
  await page.route(/^https?:/,r=>{warn('Unexpected external request');return r.abort()})
  page.on('pageerror',e=>warn(e.message.slice(0,500)))
  page.on('console',m=>{if(m.type()==='error'||/context lost|shader error/i.test(m.text()))warn(m.text().slice(0,350))})
  await page.goto(pathToFileURL(file).href,{timeout:90000})
  await page.waitForFunction(()=>window.cameraError||window.take,null,{timeout:65000})
  const init=await page.evaluate(()=>window.cameraError)
  if(init)throw Error(init)
  let n=0
  for(const [key,len] of Object.entries(clips)){
   if(process.env.ONLY&&!process.env.ONLY.split(',').includes(key))continue
   for(let i=0;i<len;i++){
    const still=[0,10,16,23,32,45,55,64,79].includes(i)||i===len-1
    const {data,...r}=await page.evaluate(a=>window.take(...a),[key,i,len,reel&&key!=='pair'])
    if(data)fs.writeFileSync(path.join(out,String(n++).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'))
    log.push({key,...r})
    if(still)await page.screenshot({path:path.join(out,key+'-'+i+'.png')})
    if(r.lost||!r.at.every(Number.isFinite)||!r.visible)warn('Inspect '+key+' '+i)
    if(key==='pair')assert.equal(i===len-1?r.peer===0:r.animated,true)
   }
   const a=log.filter(e=>e.key===key)
   console.log(key,len,'frames',a[0].count,'bones',a.filter(x=>x.walk).length,'walk',a.filter(x=>x.hidden).length,'hidden',Math.max(...a.map(x=>x.v)).toFixed(1),'peak speed')
  }
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({log,errors}))
  assert.deepEqual(errors,[])
  console.log('PASS',log.length,'flight frames',n,'video frames')
 }finally{if(b)await b.close();fs.rmSync(tmp,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
