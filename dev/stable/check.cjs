const fs=require('fs'),path=require('path'),es=require('esbuild'),{chromium}=require(process.env.N?process.env.N+'/playwright':'playwright')
const out='dev/stable/'+(process.env.OUT||'accept')
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const code=(await es.build({entryPoints:['dev/stable/replay.ts'],bundle:true,write:false,format:'iife',minify:true,plugins:[{name:'probe',setup(b){b.onLoad({filter:/[\/]view\.ts$/},({path})=>({contents:fs.readFileSync(path,'utf8').replace('return {draw,projectAt,','return {camera,renderer,pilot,draw,projectAt,'),loader:'ts'}))}}]})).outputFiles[0].text
 const html=fs.readFileSync('play/index.html','utf8');let idx=html.indexOf('<script>',html.indexOf('id="human"'))
 if(idx<0)throw Error('script marker')
 fs.writeFileSync(out+'/test.html',html.slice(0,idx)+'<script>'+code.replaceAll('</script>','<\\/script>')+'</script></body></html>')
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal']})
 try{
 const p=await b.newPage({viewport:{width:+process.env.W||960,height:+process.env.H||560}})
 p.on('console',e=>{if((e.text().startsWith('surfaces')||['error','warning'].includes(e.type()))&&!e.text().includes('ReadPixels'))console.log(e.text().slice(0,320))})
 p.on('pageerror',e=>console.log(e.stack.slice(0,300)))
 await p.goto(require('url').pathToFileURL(path.resolve(out+'/test.html')).href)
 await p.waitForFunction(()=>!!window.go)
 if(process.env.AUDIT) {
  const info=await p.evaluate(()=>window.audit())
  fs.writeFileSync(out+'/audit.txt',JSON.stringify(info))
  for(const [name,items]of Object.entries(info))console.log(name,items.length,JSON.stringify(items.slice(0,10)))
 }
 for(let spec of process.argv.slice(2)){
  const [name,n,step=10,hz=30,low=0]=spec.split(':')
  await p.evaluate(([name,low])=>window.go(name,low),[name,+low])
  const a=[]
  for(let i=-10;i<n;i++){
   let rec=await p.evaluate(([i,dt,pic])=>window.snap(i,dt,pic),[i,1/hz,i>=0&&i%step===0])
   if(rec.pic)fs.writeFileSync(out+'/'+name+'-'+i+'.jpg',Buffer.from(rec.pic,'base64'))
   delete rec.pic
   if(i>=0)a.push(rec)
  }
  fs.writeFileSync(out+'/'+name+'.json',JSON.stringify(a))
  if(/^(coast|distant)_/.test(name)&&a.some(q=>!q.visible||q.diff>4||q.strong>.025))
   throw Error('远航中的修士或地景不稳定 '+name)
  if(name==='seam_2'&&a.length>=28){
   const [x,,z]=a.at(-1).xyz,edge=(2**40+.5)*640
   if(x<=edge||z>=-edge||a.some(r=>!r.visible))throw Error('没有连续通过双轴洲界')
  }
  const max=k=>{let v=a.reduce((x,y)=>x[k]>y[k]?x:y);return k+' '+v[k].toFixed(3)+'@'+v.i}
  console.log(name,...['diff','dark','strong','eyeHit'].map(max),'hide',a.filter(x=>!x.visible).length,'room',a.at(-1).inside,'Y',a.at(-1).xyz[1], 'jumps',a.filter((x,j)=>j>0&&a[j-1].visible!==x.visible).length)
 }
 }finally{await b.close()}
})()
