const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{
 const code=es.buildSync({stdin:{contents:`import {createView} from './src/view';import {fresh,origin} from './src/world.js';
 const v=await createView(document.getElementById('ocean'));document.getElementById('loading').remove();document.body.classList.add('unframed')
 var s=fresh();s.gate={};s.beacons={13:{}};
 const lite=location.search.includes("low");v.quality(lite);window.fly=(list,dt)=>{const [args,weather,when]=list;s.weather=weather;const [x,y,z,yaw=0,pitch=0,zoom=6.38,cycle=0,mode='fly',speed=0,spin=3.14]=args;let p={...origin(),x,y,z,yaw,pitch,zoom,v:speed,orbit:spin};s.time=when??cycle;v.draw(dt,p,s,mode)}
 `.replace('const v=await',';(async()=>{ const v=await')+'})()',resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'iife',minify:true}).outputFiles[0].text;
 let html=fs.readFileSync('play/index.html','utf8');let idx=html.indexOf('<script>',html.indexOf('id="human"'))
 if(idx<0)throw Error('script marker')
 fs.writeFileSync('dev/titan/perf.html',html.slice(0,idx)+'<script>'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 let shots={
  thresholdWide:[130,216,-481,-.374,.29,8,36,'fly',17],
  archway:[309,232,-720,0,.431,7.7,47,'fly',19],
  road:[300,194,-774,0,.21,8,32,'fly',11],
  sunsetBell:[708,261,-776,.516,.446,7.4,39,'fly',19],
  towerBell:[773,382,-763,.967,.022,9.59,34,'fly',19],
  blade:[-150,183,-304,-.211,.393,6.76,6,'fly',17],
  chain:[-93,243,-365,.054,.283,8.14,6,'fly',18],
  returnGate:[315,239,-875,3.124,.188,9.33,199,'fly',11],
  deity:[376,446,-594,.024,.086,8.89,79,'fly',17],
  valley:[-4,38,139,-.171,-.088],
  water:[-6.2,1.16,159,.01,.005],
  ridge:[309,241,-345,.141,.066],
  upper:[309,506,-651,.086,-.114],
  edge:[309,720,-951,.357,-.58],
  dive:[309,715,-911,.17,-1.38],
  skyward:[309,455,-551,.117,.321],
  inside:[309,126,-257,.17,.026],
  crossing:[13,63,-56,.18,.098],
  night:[-4,38,139,-.171,-.088,6.38,211],
  walk:[309,179,-584,0,.092],
  threshold:[309,188,-624,0,.19],
  through:[309,195,-652,0,.067],
  lateral:[345,188,-613,.258,.046],
  gateHigh:[309,264,-550,0,.065],
  vault:[309,206,-736,0,.018],
  lookingUp:[309,647,-1031,1.73,.63],
  visor:[309,690,-1104,1.17,-.073],
  throne:[309,383,-684,.013,.225],
  distance:[-345,408,387,-.497,.007],
  worship:[376,446,-594,.024,-.013],
  farview:[309,385,180,-.01,.147],
  northward:[309,393,-454,.055,.41],
  statue:[309,562,-808,.16,.184],
  expanse:[-133,192,177,.04,-.102],
  back:[270,644,-1319,2.74,-.55],
  
  north:[-58,13,-379,0,.006,6,14],
  ford:[-20,6.21,69,-.31,-.045,7,0],
  onbridge:[-3,23,146,-.097,-.291,6,0],
  dawn:[-53,13,2,-1.822,-.15,7,43],
  orchard:[381.3,9,116,.04,-.014,6.76,54],
  darkorchard:[380,16,143,.2,-.152,7,189],
  westbank:[-388,14,-9,.1,-.045,7,33],
  south:[-81,7,454,.13,.054,8,28],
  high:[309,228,-263,.46,-.18,8,0],
  day:[209,164,-264,-1.7,.097,8,0],
  cloud:[309,174,-295,-1.12,-.176,8,0],
  otter:[245,29,-250,-.86,.177,7,8],
  skyRear:[309,185,-420,3.09,-.3,8,0],
  alps:[241,180,-298,.35,.021,8,0],
  horizon:[-134,170,41,.61,-.07,8,35],
  canyon:[-166,22,5,1.92,-.19,8,20],
  city:[309,169,-264,0,-.095,6,16,'fly',23],aerial:[308,181,-315,0,-.27,7,0],gate:[309,143,-352,0,.12,6,10],rise:[245,146,-239,-.46,.01,6.36],sunset:[309,169,-264,0,-.095,6,147],tower:[92,91,-98,0,-.107],sun:[309,154,-284,1.2,-.02,6.5],pier:[-7.5,.94,179,1.89,0,6,0,'title'],shore:[-6.9,1.2,167,-.06,0,6.4,0,'fly',13.5],forest:[-4,37,136,-.21,-.129],wind:[-6.1,3.2,161,.11,0,7,1,'portrait',21,1.69],wake:[-7,3.2,159,0,0,6,1,'fly',42],bay:[3,2.6,46,-.035,.08],peach:[382,11,110,0,-.09],harbor:[4,2.6,4,0,0,6,0,'harbor'],west:[-165,55,-72,2,-.179],hero:[-7,3.2,162,0,0,6,1,'portrait',0,3.18],east:[205,144,-369,-1.7,-.02,6.3],sky:[-22,127,3,0,-.079,6.8],dark:[309,156,-259,0,-.04,6,216]}
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 p.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,2300))});p.on('pageerror',e=>console.log(e.stack.slice(0,500)))
 await p.goto(pathToFileURL(path.resolve('dev/titan/perf.html')).href+(process.env.LOW?'?low':''))
 await p.waitForFunction(()=>typeof window.fly==='function',null,{timeout:30000})
 for(let n of process.argv.slice(2)){
 const [shot,w,at]=n.split('_')
 if(shot.startsWith('ascent'))shots[shot]=[-18,Number(shot.slice(6)),151,-.237,-.096]
 let t=await p.evaluate(async arg=>{let f=async()=>await new Promise(requestAnimationFrame);window.fly(arg,4.2);await f();let a=performance.now();for(let i=0;i<(arg[3]||9);i++){window.fly(arg,.03);await f()}return Math.round(1000*(arg[3]||9)/(performance.now()-a))},[shots[shot],+(w??0),at===undefined?null:+at,+(process.env.FRAMES||9)])
 await p.screenshot({path:'dev/titan/'+(process.env.LOW?'low-':'')+n+'.png'});console.log(n,t)
 }
 }finally{await b.close()}
})()
