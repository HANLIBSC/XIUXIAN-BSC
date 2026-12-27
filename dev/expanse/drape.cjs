// Desktop camera rails for turn, dive, landing and takeoff. Replays normal
// flight controls and records the unmodified WebGL canvas. No network or saves.
// FROZEN=/dir selects game.zip + game.html. MATCH=/path/to/checks.json
// verifies trajectory and camera against a prior run. REEL=1 adds JPEG frames.
const {pageFile,probe}=require('./colossi.cjs')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {chromium}=require(process.env.N?path.join(process.env.N,'playwright'):'playwright')
const out=path.resolve(process.env.OUT||'dev/expanse/drape'),reel=!!process.env.REEL
const match=process.env.MATCH&&JSON.parse(fs.readFileSync(process.env.MATCH,'utf8'))
const shots={
 turn:{frames:108,stills:[0,17,29,38,55,64,73,82,98,107]},
 dive:{frames:96,stills:[0,14,24,32,42,51,54,57,60,64,73,86,95]},
 land:{frames:144,stills:[0,14,20,21,22,23,24,25,27,29,32,36,39,45,54,65,70,82,90,97,99,102,106,117,129,143]}
}
const entry=probe.replace('const next=()',`
  const w=newWorld(),s=fresh(),dt=1/24
  const {sin,cos}=Math
  const m=plan(9,-9),n=plan(40,-40)
  const eye=camera.position.clone(),aim=eye.clone(),bone=eye.clone()
  // Frame the entire body, including the trailing foot, with the orbit
  // camera. The camera offsets do not feed back into simulation or pose.
  const look=camera.lookAt.bind(camera)
  let height=1,range=4.35,pitch=.11
  camera.lookAt=(target)=>{
   const angle=p.yaw+p.orbit
   aim.copy(pilot.position);aim.y+=height
   eye.set(range*sin(angle),pitch,range*cos(angle))
   camera.position.copy(eye).add(aim)
   camera.fov=37;camera.updateProjectionMatrix()
   look(aim)
  }
  const ease=(x,a,b)=>{let k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)}
  const hero=view.rider.mesh,rig=hero.skeleton
  const coords=hero.geometry.getAttribute('position')
  const sample=[]
  for(let i=0;i<coords.count;i+=19){
   let y=coords.getY(i)
   if(y>1.86||y<.14)sample.push(i)
  }
  function hold(key,on){
   if(on&&!sim.keys.has(key))sim.steer(key)
   else if(!on)sim.keys.delete(key)
  }
  window.take=(clip,f,full,still)=>{
   const turn=clip==='turn',dive=clip==='dive'
   if(!f){
    const [x,y,z,yaw,time]=turn?[m.x+21,m.base+16,m.z-14,-.72,42]:
      dive?[309,222,-179,0,58]:[n.x-26,n.base+15,n.z-28,-2.55,46]
    sim.spawn({x,y,z,yaw,pitch:.03});p.zoom=5
    s.time=time;s.weather=0;discover(w,p);s.frontier=visibleWorld(w,p)
    for(let i=0;i<16;i++)view.draw(dt,p,s,'portrait',[],null)
   }
   if(turn){
    hold('KeyW',f>1&&f<81);hold('ShiftLeft',f>=8&&f<72)
    hold('KeyD',f>=17&&f<36);hold('KeyA',f>=45&&f<70)
    hold('Space',f>=6&&f<14)
    p.orbit=.34+.42*ease(f,3,38)-1.39*ease(f,38,86)
    range=4.35-.223*ease(f,6,42)+.252*ease(f,67,95);height=1.02;pitch=.39
   }else if(dive){
    hold('KeyW',f>=1&&f<58);hold('ShiftLeft',f>=5&&f<54)
    hold('KeyQ',f>=14&&f<50);hold('Space',f>=64&&f<74)
    p.orbit=-1.15-.34*ease(f,0,39)+1.12*ease(f,42,94)
    const plunge=ease(f,5,23)-ease(f,53,72)
    range=4.35-.161*plunge;height=1.008+.065*plunge;pitch=.14+.18*ease(f,7,40)
   }else{
    hold('KeyW',f>=1&&f<19||f>=52&&f<82||f>=111&&f<136)
    hold('KeyQ',f>=4&&f<47);hold('ShiftLeft',f>=7&&f<15||f>=57&&f<75)
    hold('Space',f>=97&&f<115)
    p.orbit=1.41+.32*ease(f,9,51)-1.17*ease(f,71,140)
    const drop=ease(f,1,14)-ease(f,18,34)
    range=4.238+.086*drop;height=.99+.052*drop;pitch=.086
   }
   const prev=p.y
   sim.move(dt,s);s.time+=dt
   view.draw(dt,p,s,'portrait',[],null)
   let top=1,bottom=0
   for(const i of sample){
    hero.applyBoneTransform(i,bone.fromBufferAttribute(coords,i))
    bone.applyMatrix4(hero.matrixWorld).project(camera)
    const y=.5-.5*bone.y
    top=Math.min(top,y);bottom=Math.max(bottom,y)
   }
   const side=pilot.rotation.z,tilt=pilot.rotation.x
   const image=full?canvas.toDataURL('image/jpeg',.96).split(',')[1]:null
   const png=still?canvas.toDataURL('image/png').split(',')[1]:null
   return {clip,f,at:[p.x,p.y,p.z,p.yaw],view:camera.position.toArray(),aim:aim.toArray(),top,bottom,
    side,tilt,speed:p.v,vy:(p.y-prev)/dt,walk:p.walk,hidden:p.hidden,visible:pilot.visible,
    lost:renderer.getContext().isContextLost(),image,png}
  }
  const next=()`)
async function main(){
 fs.mkdirSync(out,{recursive:true})
 const tmp=fs.mkdtempSync(path.join(out,'.drape-'))
 let b
 try{
  const file=await pageFile(tmp,entry)
  b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle='+(process.env.GPU||'metal')]})
  const page=await b.newPage({viewport:{width:1440,height:864},deviceScaleFactor:1,serviceWorkers:'block'})
  const errors=[],log=[]
  const warn=m=>{console.error(m);errors.push(m)}
  await page.route(/^https?:/,r=>{warn('Unexpected external request');return r.abort()})
  page.on('pageerror',e=>warn(e.message.slice(0,500)))
  page.on('console',m=>{if(m.type()==='error'||/context lost|shader error/i.test(m.text()))warn(m.text().slice(0,300))})
  await page.goto(pathToFileURL(file).href,{timeout:90000})
  await page.waitForFunction(()=>window.cameraError||window.take,null,{timeout:65000})
  const init=await page.evaluate(()=>window.cameraError)
  if(init)throw Error(init)
  let n=0
  for(const [key,{frames,stills}] of Object.entries(shots)){
   if(process.env.ONLY&&!process.env.ONLY.split(',').includes(key))continue
   for(let i=0;i<frames;i++){
    const {image,png,...r}=await page.evaluate(a=>window.take(...a),[key,i,reel,stills.includes(i)])
    if(image)fs.writeFileSync(path.join(out,String(n++).padStart(4,'0')+'.jpg'),Buffer.from(image,'base64'))
    if(png)fs.writeFileSync(path.join(out,key+'-'+i+'.png'),Buffer.from(png,'base64'))
    log.push(r)
    if(r.lost||![...r.at,...r.view,r.top,r.bottom,r.side,r.tilt].every(Number.isFinite)||!r.visible||r.top<.012||r.bottom>.988)warn('Inspect '+key+' '+i)
    if(match){
     const frozen=match.log.find(t=>t.clip===key&&t.f===i)
     if(!frozen||frozen.walk!==r.walk||['at','view','aim'].some(a=>r[a].some((x,j)=>Math.abs(x-frozen[a][j])>.001)))warn('Changed capture '+key+' '+i)
    }
   }
   const a=log.filter(e=>e.clip===key)
   const bounds=fn=>[Math.min(...a.map(fn)),Math.max(...a.map(fn))].map(x=>+x.toFixed(3))
   console.log(key,frames,'speed',bounds(r=>r.speed),'vertical',bounds(r=>r.vy),'roll',bounds(r=>r.side),'walk',a.filter(r=>r.walk).length,'foot',a.findIndex(r=>r.walk),'size',bounds(r=>r.bottom-r.top),'top',bounds(r=>r.top),'bottom',bounds(r=>r.bottom))
   if(key==='turn'&&!(a.some(r=>r.side<-.1)&&a.some(r=>r.side>.1)))warn('Turns not executed')
   if(key==='dive'&&!(a.some(r=>r.vy<-18&&r.speed>18)&&a.at(-1).speed<.5))warn('Dive or braking did not execute')
   if(key==='land'&&!(a.some(r=>r.walk&&r.speed>3)&&!a.at(-1).walk))warn('Grounding or takeoff did not execute')
   fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({shots,log,errors}))
  }
  assert.deepEqual(errors,[])
  console.log('PASS',log.length,'flight frames',n,'video frames',match?'matched to baseline':'')
 }finally{if(b)await b.close();fs.rmSync(tmp,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
