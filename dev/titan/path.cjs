const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{
 const code=es.buildSync({stdin:{contents:`import {tourSample} from './src/tour'; import {skylights} from './src/skypaths.js'; import {createView} from './src/view';import {fresh,origin} from './src/world.js';
 const v=await createView(document.getElementById('ocean'));document.getElementById('loading').remove();document.body.classList.add('unframed')
 var s=fresh();s.gate={};s.beacons={13:{}};
 window.fly=(args,dt)=>{if(typeof args==='string'){const [n,t]=args.split('_').map(Number);const a=tourSample(n-1,t),l=skylights[n-5];args=[a.x,a.y,a.z,a.yaw,a.pitch,a.zoom,t+l.sun,'fly',18,0,l.weather]};const [x,y,z,yaw=0,pitch=0,zoom=6.38,cycle=0,mode='fly',speed=0,spin=3.14]=args;let p={...origin(),x,y,z,yaw,pitch,zoom,v:speed,orbit:spin};s.time=cycle;s.weather=args[10]??0;v.draw(dt,p,s,mode)}
 `.replace('const v=await',';(async()=>{ const v=await')+'})()',resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'iife',minify:true}).outputFiles[0].text;
 let html=fs.readFileSync('play/index.html','utf8');let idx=html.indexOf('<script>',html.indexOf('id="human"'))
 if(idx<0)throw Error('script marker')
 fs.writeFileSync('dev/titan/path.html',html.slice(0,idx)+'<script>'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 let shots={colossus:[309,236,-530,0,.325,8.3,36,'fly',17],spire:[130,216,-481,-.374,.29,8,36,'fly',17],skate:[309,227,-650,0,.174,7,39,'fly',18],arch:[309,236,-718,0,.332,7,39,'fly',18],giant:[309,260,-804,0,.634,7.6,36,'fly',13],side:[190,390,-840,-.45,.477,7.9,68,'fly',17,3,1],portrait:[290,490,-892,-.09,.36,8,85,'fly',19,3,1],vista:[622,265,-616,-.13,.239,7,36],bell:[662,195,-735,0,.587,7,36,'fly',18],face:[422,536,-896,.48,.266,8.3,62,'fly',17],far:[-150,183,-304,-.211,.393,6.76,6,'fly',17],worship:[376,446,-594,.024,.086,7,78,'fly',18,3,1],sword:[37,226,-372,.514,.307,7,106,'fly',23,3,1],storm:[-97,282,-392,.07,.178,6.7,1.76,'fly',19,3,3],approach:[309,137,-238,0,.042,6.41,4,'fly',15],entry:[309,137,-271,0,.065,6.32],start:[309,145,-166,0,.01,6.38],island:[242,154,-327,.31,.085],high:[303,212,-203,.01,-.252,6.3],plaza:[309,147,-355,0,.211],statue:[304,144,-347,.3,.017],spring:[236,148,-322,.16,.035],city:[309,169,-264,0,-.095,6,16,'fly',23],aerial:[308,181,-315,0,-.27,7,0],gate:[309,143,-352,0,.12,6,10],rise:[245,146,-239,-.46,.01,6.36],sunset:[309,169,-264,0,-.095,6,147],tower:[92,91,-98,0,-.107],sun:[309,154,-284,1.2,-.02,6.5],pier:[-7.5,.94,179,1.89,0,6,0,'title'],shore:[-6.9,1.2,167,-.06,0,6.4,0,'fly',13.5],forest:[-4,37,136,-.21,-.129],wind:[-6.1,3.2,161,.11,0,7,1,'portrait',21,1.69],wake:[-7,3.2,159,0,0,6,1,'fly',42],bay:[3,2.6,46,-.035,.08],peach:[382,11,110,0,-.09],harbor:[4,2.6,4,0,0,6,0,'harbor'],west:[-165,55,-72,2,-.179],hero:[-7,3.2,162,0,0,6,1,'portrait',0,3.18],east:[205,144,-369,-1.7,-.02,6.3],sky:[-22,127,3,0,-.079,6.8],dark:[309,156,-259,0,-.04,6,216]}
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 p.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,1200))});p.on('pageerror',e=>console.log(e.stack.slice(0,500)))
 await p.goto(pathToFileURL(path.resolve('dev/titan/path.html')).href)
 await p.waitForFunction(()=>typeof window.fly==='function',null,{timeout:30000})
 for(let n of process.argv.slice(2)){
 let t=await p.evaluate(async arg=>{let f=async()=>await new Promise(requestAnimationFrame);window.fly(arg,5);await f();let a=performance.now();for(let i=0;i<9;i++){window.fly(arg,.03);await f()}return Math.round(9000/(performance.now()-a))},n)
 await p.screenshot({path:'dev/titan/'+n+'.png'});console.log(n,t)
 }
 }finally{await b.close()}
})()
