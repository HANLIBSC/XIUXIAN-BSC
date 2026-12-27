const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{
 const code=(await es.build({stdin:{contents:`import {createView} from './src/view';import {fresh,origin} from './src/world.js';
 const v=await createView(document.getElementById('ocean'));document.getElementById('loading').remove();document.body.classList.add('unframed')
 var s=fresh();s.gate={};s.beacons={13:{}};
 window.fly=(args,dt)=>{const [x,y,z,yaw=0,pitch=0,zoom=6.38,cycle=0,mode='fly',speed=0,spin=3.14,weather=0]=args;s.weather=weather;let p={...origin(),x,y,z,yaw,pitch,zoom,v:speed,orbit:spin};s.time=cycle;v.draw(dt,p,s,mode)}
 `.replace('const v=await',';(async()=>{ const v=await')+'})()',resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'iife',minify:true,plugins:[{name:'probe',setup(b){
 for(const [name,code] of [['throneground.js','export const throneGround=(x,z,y,h)=>h,throneAvoid=()=>{}'],['throne','export const throne=()=>()=>{},weatherSurfaces=()=>()=>{}']]){
  if(fs.existsSync('src/'+name)||fs.existsSync('src/'+name+'.ts'))continue
  b.onResolve({filter:new RegExp(name+'$')},args=>({path:name,namespace:'waiting'}))
  b.onLoad({filter:new RegExp(name+'$'),namespace:'waiting'},()=>({contents:code,loader:'js'}))
 }
 b.onLoad({filter:/\/view\.ts$/},args=>{
  let code=fs.readFileSync(args.path,'utf8');
  if(!code.includes("from './relic'")&&!code.includes('from "./relic"'))code="import {relic} from './relic'\n"+code.replace('const npcTick=retinue','const swordTick=relic(scene,ensemble,part,glow,stone,env.texture); const npcTick=retinue').replace('npcTick(t,st,p0,low)','swordTick(t,st,p0,low,window.rain||{});npcTick(t,st,p0,low)')
  return {loader:'ts',contents:code.replace('const npcTick=retinue','window.probe={scene,renderer};const npcTick=retinue')}
 })
 }}]})).outputFiles[0].text;
 let html=fs.readFileSync('play/index.html','utf8');let idx=html.indexOf('<script>',html.indexOf('id="human"'))
 if(idx<0)throw Error('script marker')
 fs.writeFileSync('dev/relic/test.html',html.slice(0,idx)+'<script>'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 let shots={
   guard:[-133,274,-341,-.105,.164,6,6,'first'],
   approach:[-150,183,-304,-.211,.393,6.76,6,'fly',17],
   sentinel:[-208,202,-308,-.328,.38,6.98,23,'fly',25],
   sea:[-208,202,-303,-.335,.398,6.91,92,'fly',21,3,1],
   heaven:[-204,251,-327,-.30,.26,6.76,11,'fly',20,3,3],
   pair:[-212,224,-317,-.406,.35,6.97,5,'fly',16],
   ridge:[-260,253,-352,-.438,.285,6.97,5,'fly',16],
   return:[-176,224,-311,-.22,.32,6.97,5,'fly',21],
   head:[-178,390,-548,.064,.138,6.66,19,'fly',18],
   gold:[-138,280,-345,.12,.147,6,5,'first'],
   oath:[-182,164,-475,.106,.553,6.66,17,'fly',14],
   prayer:[-88,158,-415,.09,.403,6.9,14,'fly',15],
   front:[-238,172,-317,-.32,.454,6.52,28,'fly',20],
   cloud:[-198,280,-378,-.194,.201,6.9,25,'fly',15,3.14,5],
   fall:[-132,264,-376,.211,.238,6.89,17,'first',0,3.14,4],
   storm:[-97,282,-392,.07,.178,6.61,8,'fly',19,3.14,3],
   evening:[-83,191,-272,.24,.389,6.38,103,'fly',11,3.14,1],
   actual:[37,226,-372,.514,.307,6,137,'fly',23,3.14,-1],
   red:[37,226,-372,.514,.307,6,107,'fly',23,3.14,1],
   altar:[-273,202,-555,.39,.202,6,12,'first'],
   north:[-92,178,-195,.143,.347,6.5,8,'fly',13],
   hero:[-88,158,-411,.191,.512,6.5,4,'fly',22],
   base:[-118,132,-526,0,.341,7,7,'fly',19],
   long:[-63,215,-303,.262,.287,6,4,'first'],
   temple:[-267,208,-535,.48,.131,6,3,'first'],
   climb:[-182,167,-627,-.137,.98,6,17,'first'],
   seal:[-171,266,-626,-.31,.147,6,17,'first'],
   brass:[-192,373,-585,-.124,.24,6,5,'first'],
   upper:[-218,403,-479,-.186,-.12,6,2,'fly',14],
   hilt:[-225,428,-591,-.296,.218,6,0,'first'],
   turn:[-318,264,-319,-.428,.197,6,0,'fly',26],
   dusk:[37,226,-372,.514,.307,6,137,'fly',23],
   night:[-201,283,-308,-.09,.151,6,216,'first'],
   day:[-104,294,-332,.152,.114,6,0,'first'],
   gate:[-117,136,-580,0,.223,6,17,'first'],
   aerial:[-347,414,-493,-.77,-.251,6,17,'first'],
   back:[-228,209,-1052,-2.96,.324,6,12,'first']
 }
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 p.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,1200))});p.on('pageerror',e=>console.log(e.stack.slice(0,500)))
 await p.goto(pathToFileURL(path.resolve('dev/relic/test.html')).href)
 await p.waitForFunction(()=>typeof window.fly==='function',null,{timeout:30000})
 for(let n of process.argv.slice(2)){
 let t=await p.evaluate(async arg=>{let f=async()=>await new Promise(requestAnimationFrame);window.fly(arg,1.6);await f();let a=performance.now();for(let i=0;i<9;i++){window.fly(arg,.03);await f()}return Math.round(9000/(performance.now()-a))},shots[n])
 await p.screenshot({path:'dev/relic/'+n+'.png'});console.log(n,t,await p.evaluate(()=>window.probe?.renderer.info.render.triangles))
 }
 }finally{await b.close()}
})()
