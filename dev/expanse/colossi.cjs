// Run from the game root. OUT=... node dev/expanse/colossi.cjs [frame ...]
// FROZEN=... uses game.zip + game.html from a prior local release. The probe
// changes only the entry point and exposes the existing camera for assertions.
// MATCH=.../cameras.json will also check camera registration on a second run.
// Pass "woods" for the six outlying forest and mountain approaches only.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process')
const {chromium}=require(process.env.N?path.join(process.env.N,'playwright'):'playwright')
const es=require('esbuild')
const root=path.resolve(__dirname,'../..'),out=path.resolve(process.env.OUT||'dev/expanse/colossi')
const base=process.env.FROZEN&&path.resolve(process.env.FROZEN)
const match=require.main!==module?undefined:process.env.MATCH&&JSON.parse(fs.readFileSync(process.env.MATCH,'utf8'))
const woods=[
 ['wood-path',-9,21,3,-17,-0.79,0.185,43,9.4],
 ['wood-edge',-40,-22,3.6,-15,0.463,0.147,61,9.7],
 ['wood-pines',-24,-41,13,-47,-1.177,0.089,64,10.6],
 ['wood-valley',-35,-66,16,16,-1.688,0.064,33,10.5],
 ['wood-pass',-51,-33,75,67,-0.038,0.049,48,11.1],
 ['wood-ridge',-52,-96,73,57,-0.433,-0.168,65,11.3]
]
const forest=[
 ['pine-leaves-1',-40,-19.52,1.78,-26,.463,.16,61,9.7],
 ['sun-a',-9,24,3,-14,-.79,.18,43,9.4],
 ['rose-a',-40,-29,3,-19,.463,.16,59,9.7],
 ["sun-b", -9, 23.4, 3.8, -14.7, -0.79, 0.17, 45, 9.4],
 ["sun-d", -9, 23.4, 3.8, -14.7, -0.79, 0.17, 45, 9.4, 1],
 ["pine-a", -40, -21, 4.5, -22, 0.463, 0.16, 61, 9.7],
 ["rose-c", -40, -27, 4, -18, 0.463, 0.16, 51, 9.7],
 ["jade1", 999, -56, 19, -11, -0.42, 0.105, 45, 8.2],
 ["jade2", 999, -61, 22, -21, -0.67, 0.045, 49, 8.4],
 ["jade3", 999, 21, 12, 92, -0.95, 0.08, 47, 8.1],
 ["jade4", 999, 20, 9, 85, -1.771, 0.1, 47, 7.5],
 ["float", 999, 95, 69, -121, -0.04, 0.25, 43, 9.3],
 ["face3", -35, 89, 41.77, -83, 0.07, 0.19, 44, 7.1],
 ["flank", 6, 205, 87, 36, -0.365, 0.077, 51, 8.7]
]
const args=process.argv.slice(2)
const names=args.length?args.flatMap(k=>k==='forest'?forest.map(s=>s[0]):k==='woods'?woods.map(s=>s[0]):[k]):match?.shots.map(s=>s[0])||[]
const targets=[
 // name, landmark (negative: wilderness i,-i), east, up, south, yaw, pitch, sun phase, zoom, low quality
 ['lotus-wide',1,45,168,566,.237,.078,75,10.7],
 ['lotus-below',1,11,19,248,.242,.705,41,10.9],
 ['lotus-side',1,-168,105,189,-.911,.534,66,11.2],
 ['lotus-face',1,78,285,111,.418,.226,48,10.8],
 ['lotus-palm',1,-109,175,167,-.264,.468,19,11.3],
 ['lotus-low',1,45,168,566,.237,.078,75,10.7,1],
 ['tree-wide',6,-95,166,543,-.29,.11,48,10.7],
 ['tree-below',6,-24,14,183,-.332,.652,36,11.1],
 ['tree-side',6,167,92,147,1.078,.391,35,10.8],
 ['tree-bark',6,65,42,83,.466,.263,60,11.2],
 ['tree-canopy',6,-114,236,148,-.401,-.14,20,11],
 ['tree-low',6,-95,166,543,-.29,.11,48,10.7,1],
 ['snow',0,-35,191,685,-.184,.20,44,10.7],
 ['pass',5,77,114,381,.371,.10,34,10.7],
 ['ridge',-8,-42,108,249,.025,-.244,53,11.1],
 ['summit',-18,-76,146,197,-.421,-.298,29,10.6],
 ...woods
]
// Extra close-ups are opt-in so landmark edits do not change the default tour.
const extras=[
 ...forest,
 ['lotus-ridge',1,-181,32,52,-.18,-.09,54,8.4],
 ['tree-ridge',6,177,58,119,.54,-.12,48,8.4]
]
const shots=names.length?[...targets,...extras].filter(([name])=>names.includes(name)):targets
assert(shots.length&&names.every(x=>shots.find(s=>s[0]===x)),'Unknown shot name')
async function pageFile(tmp,entry=probe){
 let project=root
 if(base){
  execFileSync('unzip',['-qq',path.join(base,'game.zip'),'src/*','-d',tmp])
  project=tmp
 }
 const code=(await es.build({stdin:{contents:entry,resolveDir:project,loader:'ts'},nodePaths:[path.join(root,'node_modules')],bundle:true,minify:true,format:'iife',write:false,plugins:[{
  name:'observe',setup(build){build.onLoad({filter:/[/]view\.ts$/},({path:file})=>{
   const src=fs.readFileSync(file,'utf8')
   assert(src.includes('return {draw,projectAt,'),'View export changed')
   return {contents:src.replace('return {draw,projectAt,','return {camera,renderer,pilot,rider,peers,draw,projectAt,'),loader:'ts'}
  })}
 }]})).outputFiles[0].text
 const html=fs.readFileSync(base?path.join(base,'game.html'):path.join(project,'play/index.html'))
 const i=html.indexOf('<script>',html.indexOf('id="human"'))
 assert(i>0,'Malformed build')
 const file=path.join(tmp,'proof.html')
 fs.writeFileSync(file,html.subarray(0,i))
 fs.appendFileSync(file,'<script>'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 return file
}

const probe=`
 import {landmark} from './src/wonders.js'
 import {plan,coastHeight,highBlock,roofAt} from './src/geography.js'
 import {newWorld,discover,visibleWorld} from './src/society.js'
 import {createView} from './src/view'
 import {flight} from './src/flight'
 import {fresh} from './src/world.js'
 async function boot(){
  const canvas=document.getElementById('ocean'),view=await createView(canvas),sim=flight(()=>{}),p=sim.p
  sim.setSolids(view.solids)
  document.body.className='unframed'
  document.getElementById('loading').remove()
  const {camera,renderer,pilot}=view
  const next=()=>new Promise(ok=>requestAnimationFrame(ok))
  window.inspectColossus=async([name,k,x,y,z,yaw,pitch,time,zoom,low])=>{
   const site=k===999?{x:0,y:0,z:0}:k<0?plan(-k,k):landmark(k),w=newWorld(),s=fresh()
   sim.spawn({x:site.x+x,y:(k<0?site.base:site.y)+y,z:site.z+z,yaw,pitch})
   p.zoom=zoom
   view.quality(!!low)
   s.weather=0;s.time=time
   discover(w,p);s.frontier=visibleWorld(w,p)
   for(let i=0;i<7;i++){
    await next()
    view.draw(1/30,p,s,'fly',[],null)
   }
   const eye=camera.position,focus=view.projectAt(p,1)
   const bad=(v)=>highBlock(v.x,v.y,v.z,s.frontier,.24,.14)||v.y<=Math.max(coastHeight(v.x,v.z),roofAt(v.x,v.z,s.frontier))
   return {name,position:[p.x,p.y,p.z],camera:eye.toArray(),focus,visible:pilot.visible,playerHit:!!bad(p),cameraHit:!!bad(eye),size:[canvas.width,canvas.height],low:!!low,lost:renderer.getContext().isContextLost()}
  }
 }
 boot().catch(e=>window.cameraError=e.stack||e.message)
`

async function main(){
 fs.mkdirSync(out,{recursive:true})
 const tmp=fs.mkdtempSync(path.join(out,'.frame-'))
 let b
 try{
  const file=await pageFile(tmp)
  b=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--use-angle='+(process.env.GPU||'metal')]})
  const page=await b.newPage({viewport:{width:1600,height:945},deviceScaleFactor:1,serviceWorkers:'block'})
  const errors=[],checks=[]
  const warn=m=>{console.error(m);errors.push(m)}
  await page.route(/^https?:/,r=>{warn('Unexpected external request '+r.request().url().slice(0,90));return r.abort()})
  page.on('pageerror',e=>warn(e.message.slice(0,500)))
  page.on('console',m=>{if(m.type()==='error'||/context lost|shader error/i.test(m.text()))warn(m.text().slice(0,520))})
  page.on('crash',()=>warn('Renderer crashed'))
  await page.goto(pathToFileURL(file).href,{timeout:90000})
  await page.waitForFunction(()=>window.cameraError||window.inspectColossus,null,{timeout:65000})
  const init=await page.evaluate(()=>window.cameraError)
  if(init)throw Error(init)
  for(const shot of shots){
   const row=await page.evaluate(pose=>window.inspectColossus(pose),shot)
   await page.screenshot({path:path.join(out,row.name+'.png')})
   console.log(row.name,JSON.stringify({visible:row.visible,playerHit:row.playerHit,cameraHit:row.cameraHit,size:row.size}))
   checks.push(row)
   const framed=row.focus&&row.focus.x>0&&row.focus.x<1600&&row.focus.y>0&&row.focus.y<945
   if(row.lost||!framed||!row.visible||row.playerHit||row.cameraHit||![...row.position,...row.camera].every(Number.isFinite))warn('Check failed '+row.name)
   if(match){
    const prev=match.checks.find(last=>last.name===row.name),pose=match.shots.find(last=>last[0]===row.name)
    if(!prev||JSON.stringify(shot)!==JSON.stringify(pose)||row.size.some((n,i)=>n!==prev.size[i])||
      row.camera.some((n,i)=>Math.abs(n-prev.camera[i])>.04)||row.position.some((n,i)=>Math.abs(n-prev.position[i])>.04))warn('Pose differs from baseline '+row.name)
   }
  }
  fs.writeFileSync(path.join(out,'cameras.json'),JSON.stringify({shots,checks,errors},null,2))
  assert.deepEqual(errors,[])
  console.log('PASS',shots.length,'camera poses with visible rider, free camera, no shared traffic or WebGL errors')
 }finally{if(b)await b.close();fs.rmSync(tmp,{recursive:true,force:true})}
}
module.exports={pageFile,probe}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
