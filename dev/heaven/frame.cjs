const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path');
(async()=>{
 const code=es.buildSync({stdin:{contents:`import {createView} from './src/view';import {fresh,origin} from './src/world.js';
 const v=await createView(document.getElementById('ocean'));document.getElementById('loading').remove();document.body.classList.add('unframed')
 var s=fresh();s.gate={};s.beacons={13:{}};
 window.fly=(args,dt)=>{const [x,y,z,yaw=0,pitch=0,zoom=6.38,cycle=0,mode='fly',speed=0,spin=3.14]=args;let p={...origin(),x,y,z,yaw,pitch,zoom,v:speed,orbit:spin};s.time=cycle;v.draw(dt,p,s,mode)}
 `.replace('const v=await',';(async()=>{ const v=await')+'})()',resolveDir:process.cwd(),loader:'ts'},write:false,bundle:true,format:'iife',minify:true}).outputFiles[0].text;
 let html=fs.readFileSync('play/index.html','utf8');let idx=html.indexOf('<script>',html.indexOf('id="human"'))
 if(idx<0)throw Error('script marker')
 fs.writeFileSync('dev/heaven/test.html',html.slice(0,idx)+'<script>'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 let shots={approach:[309,137,-238,0,.042,6.41,4,'fly',15],entry:[309,137,-271,0,.065,6.32],start:[309,145,-166,0,.01,6.38],island:[242,154,-327,.31,.085],high:[303,212,-203,.01,-.252,6.3],plaza:[309,147,-355,0,.211],statue:[304,144,-347,.3,.017],spring:[236,148,-322,.16,.035],city:[309,169,-264,0,-.095,6,16,'fly',23],aerial:[308,181,-315,0,-.27,7,0],gate:[309,143,-352,0,.12,6,10],rise:[245,146,-239,-.46,.01,6.36],sunset:[309,169,-264,0,-.095,6,147],tower:[92,91,-98,0,-.107],sun:[309,154,-284,1.2,-.02,6.5],pier:[-7.5,.94,179,1.89,0,6,0,'title'],shore:[-6.9,1.2,167,-.06,0,6.4,0,'fly',13.5],forest:[-4,37,136,-.21,-.129],wind:[-6.1,3.2,161,.11,0,7,1,'portrait',21,1.69],wake:[-7,3.2,159,0,0,6,1,'fly',42],bay:[3,2.6,46,-.035,.08],peach:[382,11,110,0,-.09],harbor:[4,2.6,4,0,0,6,0,'harbor'],west:[-165,55,-72,2,-.179],hero:[-7,3.2,162,0,0,6,1,'portrait',0,3.18],east:[205,144,-369,-1.7,-.02,6.3],sky:[-22,127,3,0,-.079,6.8],dark:[309,156,-259,0,-.04,6,216]}
 Object.assign(shots,{far:[309,229,-425,0,.218,6.4],front:[309,217,-515,0,.266,6.4],side:[139,246,-531,-.588,.214,6.8],arch:[309,231,-622,0,.31,6.81],low:[309,182,-580,0,.28,6],vault:[333,227,-704,-.25,.22,6.4],roof:[426,338,-620,.63,.006,6.59],night:[309,221,-518,0,.252,6.4,214],above:[309,412,-500,0,-.55,6.4],spire:[396,300,-620,.13,.341],eaves:[338,290,-654,.25,.48]})
 Object.assign(shots,{parallax:[93,201,-473,-.493,.223,6.4],silhouette:[130,216,-481,-.374,.29],vista:[473,207,-464,.43,.292],terrace:[456,249,-505,.425,.258,6.5],cloudgate:[314,219,-456,.027,.209],pass:[312,241,-650,.09,.47],crossing:[314,246,-723,.02,.443],edge:[391,229,-497,.247,.23]})
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 p.on('console',m=>{if(m.type()!=='debug')console.log(m.type(),m.text().slice(0,1200))});p.on('pageerror',e=>console.log(e.stack.slice(0,500)))
 await p.goto(pathToFileURL(path.resolve('dev/heaven/test.html')).href)
 await p.waitForFunction(()=>typeof window.fly==='function',null,{timeout:30000})
 for(let n of process.argv.slice(2)){
 let t=await p.evaluate(async arg=>{let f=async()=>await new Promise(requestAnimationFrame);window.fly(arg,1.6);await f();let a=performance.now();for(let i=0;i<9;i++){window.fly(arg,.03);await f()}return Math.round(9000/(performance.now()-a))},shots[n])
 await p.screenshot({path:'dev/heaven/'+n+'.png'});console.log(n,t)
 }
 }finally{await b.close();fs.rmSync('dev/heaven/test.html',{force:true})}
})()
