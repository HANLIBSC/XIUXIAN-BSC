// Desktop battle camera. Run from game root. Leave both FROZEN and MATCH
// unset to record live game sources. FROZEN selects a previous game.zip and
// game.html. MATCH points at its checks.json. No network or shared world.
// OUT=<directory> BASELINE=1 compares identical views, REEL=1 writes 24 fps.
const {pageFile,probe}=require('./colossi.cjs')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {chromium}=require(process.env.N?path.join(process.env.N,'playwright'):'playwright')
const frozen=!!process.env.FROZEN,reel=!!process.env.REEL
const out=path.resolve(process.env.OUT||'dev/expanse/encounter')
const match=process.env.MATCH&&JSON.parse(fs.readFileSync(process.env.MATCH,'utf8'))
const extras=`
  const gl=renderer.getContext()
  const {sin,cos,abs,min,max,sqrt,PI}=Math
  const w=newWorld(),s=fresh(),siege=location.hash==='#siege'
  // Find actual large engagements, without modifying troop counts, AI or
  // effects. The siege and vein fights both happen over the same settlement.
  const tick=${frozen}?(siege?592:692):(siege?832:804)
  while(w.tick<tick)evolve(w,120)
  const b=w.dynasty.wars[${frozen}?'0,3':'-2,-5']
  if(!b||b.siege!==siege||b.start!==tick*30)throw Error('Encounter not found')
  const troops=b.teams[0].size+b.teams[1].size
  if(troops!==(${frozen}?(siege?300:400):(siege?350:390)))throw Error('Unexpected opening numbers '+troops)
  const dt=1/24
  sim.spawn(theatre(b));p.zoom=6.66
  discover(w,p);s.frontier=visibleWorld(w,p)
  s.weather=0;s.time=42
  const look=camera.lookAt.bind(camera)
  const eye=camera.position.clone(),aim=eye.clone()
  const rig={fov:43}
  camera.lookAt=()=>{
   camera.position.copy(eye)
   camera.fov=rig.fov;camera.updateProjectionMatrix()
   look(aim)
  }
  function intro(f){
   const yaw=-.233+.004*f
   const dist=100-.173*f
   eye.set(b.x+sin(yaw)*dist,b.y+57-f*.124,b.z+cos(yaw)*dist)
   aim.set(b.x-3,b.y+32,b.z-7)
   rig.fov=39.8
  }
  function live(t){
   const add=b.start+t-timeOf(w)
   if(add>1.e-8)evolve(w,add)
   if(Math.abs(timeOf(w)-b.start-t)>1.e-6)throw Error('Time discontinuity '+add)
   s.frontier.time=timeOf(w)
   s.frontier.battle=battleView(w,p)
   if(!s.frontier.battle)throw Error('Battle not visible')
   s.time=42+t
  }
  function draw(step=dt){
   view.draw(step,p,s,'first',[],null)
  }
  // Freeze clocks for compilation, texture upload, terrain streaming.
  intro(0)
  for(let j=0;j<18;j++)draw(0)
  const field=pilot.parent.getObjectByName('诸宗交锋')
  if(!field)throw Error('Battle field is absent')
  function state(){
   const {disciples,fighters}=field.userData
   const actions={}
   const variety=new Set()
   let drawCalls=0,triangles=0,active=0
   for(const m of field.children)if(m.visible&&m.geometry){
    drawCalls++
    triangles+=Math.min(m.geometry.drawRange.count,m.geometry.index?.count||m.geometry.attributes.position.count)*(m.count??1)/3
   }
   if(fighters)for(let side=0;side<2;side++)for(let j=0;j<b.teams[side].size;j++){
    const a=fighters[side][j]
    if(!a?.visible)continue
    active++
    if(![a.x,a.y,a.z,a.yaw,a.bank,a.dive,a.progress].every(Number.isFinite))throw Error('Bad fighter '+j)
    actions[a.mode]=(actions[a.mode]||0)+1
    variety.add(a.mode+Math.floor(a.progress*10))
   }
   return {disciples,drawCalls,triangles:Math.round(triangles),active,actions,variety:variety.size}
  }
  function shot(encode,key){
   const image=encode?canvas.toDataURL('image/jpeg',.955).split(',')[1]:null
   const png=key?canvas.toDataURL('image/png').split(',')[1]:null
   return {image,png}
  }
  const next=()=>new Promise(ok=>requestAnimationFrame(ok))
  const clock=()=>performance.now()
  // Measure display-loop pacing and CPU frame submission separately from
  // readback/encoding. Rendering includes the terrain, city and sky.
  window.bench=async()=>{
   const cpu=[],interval=[],checks=[]
   const pixel=new Uint8Array(4)
   for(let n=0;n<12;n++){await next();draw(0)}
   gl.readPixels(4,4,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   await next()
   let start=clock(),prev=start
   for(let f=0;f<60;f++){
    intro(f)
    live((f+1)*dt)
    const a=clock()
    draw()
    cpu.push(clock()-a)
    checks.push({...state(),seat:camera.position.toArray(),aim:aim.toArray(),t:s.frontier.time-b.start})
    await next()
    const now=clock()
    interval.push(now-prev);prev=now
   }
   gl.readPixels(4,4,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   const end=clock()
   const stats=a=>{
    a.sort((a,b)=>a-b)
    return {median:+a[Math.floor(a.length*.5)].toFixed(2),p95:+a[Math.floor(a.length*.95)].toFixed(2)}
   }
   const result={size:[canvas.width,canvas.height],encounter:b.id,opening:troops,checks,
    timing:{cpu:stats(cpu),frame:stats(interval),fps:+(60000/(end-start)).toFixed(2)},
    lost:gl.isContextLost(),error:gl.getError()}
   return result
  }
  window.wide=f=>{
   intro(f)
   live((f+1)*dt)
   draw()
   return {...state(),...shot(false,true)}
  }
  // Real timeline in 1/24 s. A cut skips intervening time in the world.
  // Focus the camera on the fighter's actual position, never keyframe a pose.
  const towards=eye.clone()
  let lastTime=0
  window.take=({spec:[name,frame,before,length,side,j,yaw,goal],i,reel,key})=>{
   const f=frame-before+i,t=f*dt,u=i/(length-1),gap=t-lastTime
   live(t)
   const orbit=(heading,run,h,fov)=>{
    eye.set(aim.x+sin(heading)*run,aim.y+h,aim.z+cos(heading)*run)
    rig.fov=fov
   }
   let subject=null
   if(name==='wide')intro(f)
   else if(name==='city'){
    aim.set(b.x+4,b.y+33,b.z-6)
    orbit(.8+.20*u,53+39*u,10+30*u,42)
   }else{
    const a=formation(b,side,j,t,{})
    aim.set(a.x,a.y+1,a.z)
    if(name==='seal'){
     aim.y+=.18
     orbit(yaw+.56*u,4.38-.72*u,1.15-1.28*u,39)
    }else if(name==='evade'){
     orbit(yaw+.68*u,4.86+.45*u,-.04+.9*u,38)
    }else if(name==='fall'){
     orbit(yaw-.46*u,5.8,1,38)
    }else{
     const target=formation(b,1-side,j,t,{})
     towards.set(target.x-a.x,target.y-a.y,target.z-a.z)
     aim.addScaledVector(towards,min(.5,1.31/max(.01,towards.length())))
     if(name==='chase')orbit(yaw-1.74*(1-u)**2+.52*(u-.68),6.48+.45*u,1.8-1.56*u,35)
     if(name==='dodge')orbit(yaw-.52*(u-.60),7.03-.5*u,2.27-.82*u,37)
     if(name==='slash')orbit(yaw+.64*(u-.55),5.34+.28*u,.28+.8*u,37)
     if(name==='parry')orbit(yaw-.64*(u-.55),5.6+.28*u,1.55-1.36*u,39)
    }
   }
   draw(gap>.45?0:gap)
   const a=field.userData.fighters?.[side]?.[j]
   if(a){
    if(name==='fall'&&a.visible&&f>=frame){
     // The impact and tumble include displacement after formation evaluation.
     // Re-render at exactly the same instant to follow the true point.
     const down=max(0,(f-frame)/39)
     aim.copy(a);aim.y+=1-.75*down
     orbit(yaw-.46*u,5.8+4.75*down**2,1+5.25*down,38)
     draw(0)
    }
    const other=field.userData.fighters[1-side][a.mark]
    subject={side,j,mode:a.mode,visible:a.visible,drawn:a.drawn,mark:a.mark,
     progress:a.progress,location:a.toArray(),opponent:other?.mode,role:a.role,
     grip:a.grip.toArray(),tip:a.tip.toArray(),palm:a.palm.toArray(),
     flash:abs((side?other:a)?.slashAt-t)<.24,
     speed:a.speed,bank:a.bank,dive:a.dive,roll:a.rotation.toArray(),
     gap:other?.visible?a.distanceTo(other):null}
   }
   lastTime=t
   return {name,i,t,subject,...state(),seat:camera.position.toArray(),aim:aim.toArray(),
    lost:gl.isContextLost(),error:gl.getError(),...shot(reel,key)}
  }
  window.ready=true
`
const entry="import {evolve} from './src/society.js';import {formation,theatre,elapsed,timeOf,battleView,advanceBattle} from './src/battle.js';\n"+probe.replace('  const next=()',extras+'  const pending=()')

// shot, clock at peak, preceding frames, length, faction, fighter, bearing, expected move
const plan=[
 ['wide',32,31,62],
 ['chase',141,54,75,0,117,-2.70,'slash'],
 ['dodge',214,28,50,1,35,-1.67,'dodge'],
 ['slash',282,24,46,1,75,.19,'slash'],
 ['seal',389,28,56,0,88,.52,'seal'],
 ['evade',471,24,45,1,139,-.44,'dodge'],
 ['parry',511,15,33,1,117,-.05,'slash'],
 ['fall',576,18,56,1,159,-2.16,'fall'],
 ['city',674,24,49]
]
async function record(page,save,json,errors){
 assert(!process.env.SIEGE,'The follow shots are registered to the vein encounter')
 const frames=[],verify=[]
 let index=0
 for(const spec of plan){
  const [name,,before,n,,,,goal]=spec
  const keys=[0,before-7,before-2,before,before+3,before+6,n-1]
  if(name==='fall')keys.push(before+14,before+24,before+31)
  for(let i=0;i<n;i++,index++){
   const key=keys.includes(i)
   const {png,image,...frame}=await page.evaluate(args=>window.take(args),{i,spec,reel,key})
   if(image)save(String(index).padStart(4,'0')+'.jpg',image)
   if(png)save(name+'-'+i+'.png',png)
   frames.push({...frame,index})
   if(frame.lost||frame.error)throw Error('WebGL error at '+index)
   if(i===before){
    console.log(name,index,frame.t,frame.disciples,frame.subject?.mode,frame.subject?.progress,frame.subject?.opponent)
    if(goal&&!frozen)verify.push([name,goal,frame.subject?.mode])
   }
  }
 }
 json('film.json',{fps:24,plan,frames,errors})
 for(const [shot,goal,seen]of verify)assert.equal(seen,goal,shot)
 if(!frozen){
  const selected=frames.filter(f=>f.subject)
  assert(selected.length>20&&selected.some(f=>f.subject.mode==='chase'))
  const absent=selected.filter(f=>!f.subject.drawn||!f.subject.visible)
  assert.equal(absent.length,0,'Hidden subjects '+absent.map(f=>f.index).join(','))
 }
 assert.deepEqual(errors,[])
 console.log('PASS',frames.length,'frames')
}

async function main(){
 fs.mkdirSync(out,{recursive:true})
 const tmp=fs.mkdtempSync(path.join(out,'.battle-'))
 let browser
 try{
  const file=await pageFile(tmp,entry)
  const errors=[]
  const warn=m=>{errors.push(m);console.error(m)}
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle='+(process.env.GPU||'metal')]})
  const page=await browser.newPage({viewport:{width:1440,height:864},deviceScaleFactor:1,serviceWorkers:'block'})
  page.on('pageerror',e=>warn(e.message.slice(0,300)))
  page.on('console',m=>{if(m.type()==='error'||/context lost|shader error/i.test(m.text()))warn(m.text().slice(0,600))})
  page.on('crash',()=>warn('Renderer crashed'))
  await page.route(/^https?:/,r=>{warn('Unexpected external request');return r.abort()})
  await page.goto(pathToFileURL(file).href+(process.env.SIEGE?'#siege':'#vein'),{timeout:90000})
  await page.waitForFunction(()=>window.ready||window.cameraError,null,{timeout:90000})
  const stack=await page.evaluate(()=>window.cameraError)
  if(stack)throw Error(stack)
  const save=(name,data)=>fs.writeFileSync(path.join(out,name),Buffer.from(data,'base64'))
  const json=(name,data)=>fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2))
  if(reel||process.env.PREVIEW)return await record(page,save,json,errors)
  const a=await page.evaluate(()=>window.bench())
  for(const f of [60,70,80,92]){
   const {png}=await page.evaluate(f=>window.wide(f),f)
   save('wide-'+f+'.png',png)
  }
  console.log(a.encounter,a.opening,'initial fighters',a.timing,a.checks[23])
  json('checks.json',{...a,errors})
  assert(!a.lost&&!a.error)
  assert(a.checks.every(c=>c.disciples===a.opening&&c.drawCalls>5&&c.triangles>100000))
  if(match){
   assert.equal(a.encounter,match.encounter)
   assert.deepEqual(a.size,match.size)
   for(const [i,c]of a.checks.entries())for(const name of ['t','seat','aim','disciples'])assert.deepEqual(c[name],match.checks[i][name])
   console.log('MATCH',a.checks.length,'frames')
  }
  assert.deepEqual(errors,[])
  console.log('PASS battle camera')
 }finally{if(browser)await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
