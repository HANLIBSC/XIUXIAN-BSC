const {chromium}=require(process.env.N+'/playwright'),fs=require('fs'),es=require('esbuild'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 let p=process.cwd()
 const code=es.buildSync({stdin:{contents:`import {openRitual} from './src/ritual.ts';import {rite,persona,trialBoard} from './src/rites.js';
 const m=document.getElementById('modal');let done,s,p;
 window.take=id=>{
  const modal=m;if(done)done()
  if(m.open)m.close()
  p={uid:47,qi:0,herb:0,stone:0,name:'江遥'};s={grass:3,sha:11,hp:7,orbs:[2,5,8,17,21],time:1}
  window.p=p;window.s=s;window.sends=0;window.room=id
  const submit=async v=>{window.sends++;return rite(s,p,id,v)}
  done=openRitual(modal,persona(id),s,p,submit,()=>{done();m.close()})
  m.showModal()
 }
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&m.open){e.preventDefault();done();m.close()}})
 `,resolveDir:p,loader:'ts'},write:false,bundle:true,format:'iife',minify:true}).outputFiles[0].text
 const css=fs.readFileSync('src/style.css','utf8').replace(/^@font-face.*\n/,'')+fs.readFileSync('src/ritual.css','utf8')
 const html='<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><style>'+css+'body{background:linear-gradient(145deg,#c9be88,#3e7e8d 38%,#032126)}</style></head><body><dialog id="modal"></dialog><script>'+code+'</script></body></html>'
 fs.writeFileSync('dev/rites/game.html',html)
 const chrome=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true})
 try{
 const page=await chrome.newPage({viewport:{width:1440,height:900}})
 const errors=[]
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
 page.on('pageerror',e=>errors.push(e.stack.slice(0,340)))
 await page.goto(pathToFileURL(path.resolve('dev/rites/game.html')).href)
 if(process.argv[2]==='test'){await require('./browser.cjs')(page);if(errors.length)throw Error(errors.join(' '));return}
 for(const name of process.argv.slice(2)){
  const [ix,width=1440,height=900]=name.split('_').map(Number)
  await page.setViewportSize({width,height})
  await page.evaluate(i=>window.take(i),ix)
  await page.waitForTimeout(300)
  const info=await page.evaluate(()=>{const m=document.querySelector('dialog');return [m.scrollHeight-m.clientHeight,m.scrollWidth-m.clientWidth,document.activeElement.innerText.slice(0,14)]})
  await page.locator('dialog').screenshot({path:'dev/rites/'+name+'.png'})
  console.log('ok',name,info)
 }
 if(errors.length)throw Error(errors.join(' '))
 }finally{await chrome.close()}
})()
