import {workNotes} from './works.js'
import {cell,plan,province,grid,side,span,randomAt} from './geography.js'
import {stage,gates} from './society.js'

const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const {floor,max,min,abs}=Math
const compass=['东','西','南','北']
const fromId=id=>plan(...id.split(',').map(Number))

// Relief printing uses the actual mesh, never a second set of simulated islands.
function chart(canvas,c,p,here){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,g=grid(c.i,c.j),n=side+1
 const img=ctx.createImageData(w,h),a=img.data
 const at=(x,z)=>{
  const u=floor(x),v=floor(z),i=u+v*n
  x-=u;z-=v
  return x+z<1?g[i]*(1-x-z)+g[i+1]*x+g[i+n]*z:g[i+1]*(1-z)+g[i+n]*(1-x)+g[i+n+1]*(x+z-1)
 }
 const rgb=hex=>[hex>>16,(hex>>8)&255,hex&255]
 const peak=rgb(c.climate.peak),land=rgb(c.climate.turf),sea=[31,78,83]
 for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k+=4){
  const x=i*side/w,z=j*side/h,alt=at(x,z),rise=alt-at(max(0,x-.25),max(0,z-.25))
  const light=max(.61,min(1.32,1+rise*.036))+.086*(randomAt(i,j,1)-.5),v=min(1,alt/133)
  const ink=alt>0&&(alt%22<1.15||abs(alt-1)<.87)?.73:1
  for(let m=0;m<3;m++)a[k+m]=light*ink*(alt>0?(alt<2.1?[229,199,140][m]:(land[m]*(1-v)+peak[m]*v)+12):sea[m]+max(0,(alt+26)*.8))
  a[k+3]=255
 }
 ctx.putImageData(img,0,0)
 ctx.strokeStyle='#f5edb424';ctx.lineWidth=1
 for(let i=1;i<8;i++){
  ctx.beginPath();ctx.moveTo(i*w/8,0);ctx.lineTo(i*w/8,h);ctx.moveTo(0,i*h/8);ctx.lineTo(w,i*h/8);ctx.stroke()
 }
 const marker=(q,me)=>{
  ctx.save();ctx.translate((.5+q.x/span-c.i)*w,(.5+q.z/span-c.j)*h)
  ctx.shadowColor='#001c27';ctx.shadowBlur=12
  ctx.strokeStyle='#152b2a';ctx.lineWidth=3;ctx.fillStyle=me?'#9efffa':'#ffe095';ctx.beginPath()
  if(me){
   ctx.rotate(-q.yaw)
   ctx.moveTo(0,-17);ctx.lineTo(-12,13);ctx.lineTo(0,9);ctx.lineTo(12,13);ctx.closePath()
  }else{
   ctx.rotate(Math.PI/4);ctx.rect(-9,-9,18,18)
  }
  ctx.fill();ctx.stroke();ctx.restore()
 }
 marker(c,false)
 if(here)marker(p,true)
}
export function chartBook(modal,atlas,p,me,doAction,close,initial='',message=''){
 let selected=initial||province(p.x,p.z)?.id||gates[0]
 if(!atlas?.cells[selected])selected=gates[0]
 const ids=[...new Set([...gates,selected,...atlas.news.map(e=>e[1]),...Object.keys(atlas.cells).reverse()])].slice(0,12)
 const pick=id=>{
  const r=atlas.cells[id],c=fromId(id),here=cell(p.x)===c.i&&cell(p.z)===c.j
  const nearby=here&&Math.hypot(c.x-p.x,c.z-p.z)<=108&&p.y<=c.base+32
  const tired=me.aided===atlas.tick
  modal.dataset.selected=id
  modal.querySelectorAll('[data-chart]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.chart===id)))
  const sheet=modal.querySelector('.sheet')
  sheet.innerHTML=`<div class="relief"><canvas aria-label="${c.name}山势，北向上" width="648" height="648"></canvas>
    <b>北</b><small>${c.i} · ${c.j}　　${span} 丈</small></div>
    <div class="readingNote">
     <h3>${here?'所在之洲　·　':''}${c.climate.land}</h3>
     <strong>${c.name}</strong>
     <div>${stage(r)}　${r.people?esc(atlas.names?.[r.owner]||r.clan)+' · '+(r.prior||'勘察'):c.wild?'荒岭深处，迁居不易':'尚无住民'}</div>
     <dl>${[['人户',r.people],['民居',r.houses],['存粮',r.food],['水源',r.water],['林地',r.wood],['兽群',r.herd],['山狼',r.wolves],['农田',r.fields],['水渠',r.works]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
     <button class="embark" data-sail="${id}">${here?'回到此洲上空':'御剑前往'+c.name}</button>
     <small>${here?(tired?'本候已出手，下一候可再来':nearby?'此地可施法，每候一次':'在金色地标 108 丈内降至 '+(c.base+32)+' 丈'):'落地可护林、采药，按 N 再看山海志'}</small>
     <div class="tend"><button data-tend="restore" ${nearby&&!tired?'':'disabled'}>护林引泉</button><button data-tend="forage" ${nearby&&!tired?'':'disabled'}>采集灵草</button><button title="消耗一株灵草，支援本洲守军和粮仓" data-tend="supply" ${nearby&&r.owner&&me.herb&&!tired?'':'disabled'}>援城</button></div>
    </div>
    <div class="chronicle"><h3>本洲记事</h3>${workNotes(r,3).map(([t,line])=>`<div><time>第 ${t} 候</time>${esc(line)}</div>`).join('')||'此地还没有人留下足迹。'}</div>`
  chart(sheet.querySelector('canvas'),c,p,here)
 }
 modal.className='wide almanac'
 modal.innerHTML=`<header><div><small>第 ${atlas.tick} 候　·　已录 ${atlas.count} 洲　·　渡海迁居 ${atlas.expeditions} 次</small><h2>山海志</h2></div>
  <button class="courtTab" data-scenic>奇境</button><button class="courtTab" data-politics><kbd>L</kbd>势力图</button><div class="portNote">${esc(atlas.news[0]?.[2]||'四方渡口已开，循海路可达未名之地')}</div><button class="round" aria-label="关闭山海志" data-dismiss>×</button></header>
  <div class="book"><div class="routes">${ids.map((id,i)=>{
   const c=fromId(id)
   return `<button data-chart="${id}"><i>${compass[i]||'洲'}</i><span>${c.name}<small>${c.climate.land} · ${atlas.cells[id].people} 户</small></span></button>`
  }).join('')}</div><div class="sheet"></div></div>
  <div class="chartFoot" role="status">${message?esc(message):'金色为地标，青色为你。每 30 秒一候。按 N 收起山海志，按住 Shift 和 W 远游。'}</div>`
 pick(selected)
 const click=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-dismiss'))close()
  else if(b.hasAttribute('data-scenic'))doAction('scenic')
  else if(b.hasAttribute('data-politics'))doAction('power')
  else if(b.dataset.chart)pick(b.dataset.chart)
  else if(b.dataset.sail)doAction('sail',b.dataset.sail)
  else if(b.dataset.tend)doAction(b.dataset.tend)
 }
 modal.addEventListener('click',click)
 return ()=>modal.removeEventListener('click',click)
}


import {virtues} from './school.js'
import {names,badges,gatesTo,nearby,affinities} from './wonders.js'
import {planeSites} from './planeGround.js'

const passages=[
 '沿雪谷往巨剑根部飞，山门前有一座石台。','佛像双手下方，沿莲座正前方的山道找莲灯。',
 '热浪会把飞剑往上推，沿崖边找镇魂铃。','从药圃上空穿过去，丹炉前方能找到玉露。',
 '先飞往浑天仪下方，再沿塔身下降。','沿两岸石柱进入海峡，在龙首前方寻找龙鳞。',
 '顺着树干向下飞，留意盘根外侧的树灵。','沿两岸的船坞飞，航印就藏在水道入口。',
 '沿珊瑚间的石道前行。拿到第一颗潮珠后，转向两侧找另外两件神物。',
 '沿石脊飞入溶洞。头顶有岩壁，保持低空更容易找到灵髓。',
 '顺着断开的环形石路飞，三处残片分散在星门前方和两侧。'
]
export function scenicBook(modal,p,me,go,close,back,message='',discoveries={}){
 const got=me.seenSeals||{}
 const feats=names.map((_,k)=>k<8?[{id:'m'+k,name:badges[k]}]:planeSites(k-8).map((s,j)=>({id:'p'+(k-8)+'-'+j,name:s.name})))
 const earned=list=>list.filter(v=>got[v.id]).length
 const count=earned(feats.flat())
 let selected=p.zone!=null?p.zone+8:nearby(p.x,p.z,704)?.k??0
 modal.className='wide almanac atlasScenic'
 modal.innerHTML=`<header><div><small>这一世已点亮 ${count} / 17 处</small><h2>山海奇境</h2></div>
  <button class="courtTab" data-home>${p.zone!=null?'回到出发处':'返回山海志'}</button>
  <div class="portNote">八处山海　·　三处异境</div><button class="round" aria-label="关闭奇境" data-dismiss>×</button></header>
  <div class="book"><div class="routes" aria-label="选择目的地">${names.map((n,k)=>`<button data-sight="${k}"><i>${earned(feats[k])===feats[k].length?'印':k<8?'山':'境'}</i><span>${n}</span><small>${earned(feats[k])}/${feats[k].length}</small></button>`).join('')}</div><div class="geoview"></div></div>
  <div class="chartFoot" role="status">${message?esc(message):'靠近十四丈内按 E 点亮，获得修为和灵石。每世可点亮一次，全服首位发现者额外获得两块灵石。'}</div>`
 const pick=k=>{
  selected=k
  modal.querySelectorAll('[data-sight]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)))
  const g=modal.querySelector('.geoview')
  const record=discoveries['m'+k]
  const affinity=k<8?virtues[affinities[k]]+'门人点亮后可为山门补充建材和粮食。':''
  const discoverer=record?'最先点亮　'+esc(record.name)+' · 第 '+record.t+' 候':''
  const target=gatesTo[k]
  const info=target>=0?'点亮后再按 E，前往'+names[8+target]+'。':k>7?'按 F 可回到出发处。':''
  g.innerHTML=`<figure><img alt="${names[k]}实景"><figcaption><h3>${names[k]}</h3>
    <div>${feats[k].map(v=>`<span>${v.name}${got[v.id]?' · 已点亮':''}</span>`).join('')}${discoverer?'<span>'+discoverer+'</span>':''}</div></figcaption></figure>
    <section><p>${passages[k]}${info}${affinity}</p><button data-embark>${k>7?'进入异境':'御剑前往'}</button></section>`
  g.querySelector('img').src=(document.getElementById('sight-'+k) as HTMLTemplateElement).content.textContent
 }
 pick(selected)
 const click=e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-dismiss'))close()
  else if(b.hasAttribute('data-home'))p.zone==null?back():go('back')
  else if(b.hasAttribute('data-embark'))go(selected)
  else if(b.dataset.sight!==undefined)pick(+b.dataset.sight)
 }
 modal.addEventListener('click',click)
 return ()=>modal.removeEventListener('click',click)
}
