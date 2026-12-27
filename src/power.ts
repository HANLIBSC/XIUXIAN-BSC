import {plan,province,randomAt,grid,side} from './geography.js'
import {pigment,titles} from './sects.js'

const {min,max,round}=Math
const locationOf=(id)=>plan(...id.split(',').map(Number))
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const prints=new Map()
function stamp(p,tint){
 const key=p.id+tint
 if(prints.has(key))return prints.get(key)
 const cv=document.createElement('canvas')
 cv.width=cv.height=side
 const ctx=cv.getContext('2d'),img=ctx.createImageData(side,side)
 const g=grid(p.i,p.j),rgb=[1,3,5].map(k=>parseInt(tint.slice(k,k+2),16))
 for(let v=0;v<side;v++)for(let u=0;u<side;u++){
  const k=v*(side+1)+u,i=(v*side+u)*4,y=g[k]
  if(y<=0)continue
  const a=g[k+side+2]-y
  const shade=max(.36,min(1.29,.72+.017*a+.002*y+(y%25<1.4?.1:0)))
  for(let j=0;j<3;j++)img.data[i+j]=rgb[j]*shade+(y<5?47:0)
  img.data[i+3]=189
 }
 ctx.putImageData(img,0,0)
 if(prints.size>=150)prints.delete(prints.keys().next().value)
 const src=cv.toDataURL()
 prints.set(key,src)
 return src
}

const W=744,H=452
// Small-scale sovereignty, with a common centre and scale across snapshots.
// Administrative edges share vertices. They do not depend on the camera.
function coast(i,j){
 const pts=[]
 for(let k=0;k<4;k++){
  const x=k===0||k===3?i:i+1,z=k<2?j:j+1
  const d=(a,b)=>randomAt(x+a,z+b,682)
  const u=x-i-.5+(d(0,0)-.5)*.183,v=z-j-.5+(d(2,7)-.5)*.183
  const dx=k===0?1:k===2?-1:0,dz=k===1?1:k===3?-1:0
  const a=x+dx-i-.5+(d(dx,dz)-.5)*.183,b=z+dz-j-.5+(d(dx+2,dz+7)-.5)*.183
  for(let n=0;n<7;n++){
   const t=n/7,f=n?randomAt(round((x+dx*t)*7),round((z+dz*t)*7),76)-.5:0
   pts.push([u+(a-u)*t+Math.abs(dz)*f*.115,v+(b-v)*t+Math.abs(dx)*f*.115])
  }
 }
 return pts
}
function map(rows,all,at,selected,player,zoom,centred,wars){
 let left=-2,right=2,top=-3,bottom=2
 for(const [id] of all){
  const {i,j}=locationOf(id)
  left=min(i,left);right=max(i,right);top=min(j,top);bottom=max(j,bottom)
 }
 const px=locationOf(selected)
 const centreX=centred?px.i:(left+right)*.5,centreZ=centred?px.j:(top+bottom)*.5
 const fit=min(132,(W-59)/(right-left+1),(H-30)/(bottom-top+1))
 const unit=centred?max(22,fit)*zoom:fit
 const scale=min(1,unit/26)
 const x=i=>round(W/2+(i-centreX)*unit),z=j=>round(H/2+(j-centreZ)*unit)
 const nameOf=id=>at.get(id)?.name||'无主'
 let art='',markers='',text='',links=''
 const labels=unit>47
 let capital=`<g transform="translate(${x(0)} ${z(-.6)}) scale(${scale})">
  <g fill="none" stroke="#ddc59a" opacity=".28"><circle r="39"/><circle r="43" stroke-dasharray="1 5"/></g>
  <path fill="#dec89f" d="M-21 5H21L13 2L10-3H15L9-7L6-10H11L4-15L0-23L-4-15L-11-10H-6L-9-7L-15-3H-10L-13 2Z"/>
  <text class="courtLabel" y="24">云上京</text></g>`
 const route=['2,0','0,-3','-2,0','0,2','2,0'].map(id=>{const c=locationOf(id);return x(c.i)+','+z(c.j)}).join(' ')
 links=`<polyline points="${route}" fill="none" stroke="#ffdfaa" stroke-opacity=".44" stroke-dasharray="4 6"/>`
 for(const [id,owner,keeper,city]of rows){
  const c=locationOf(id),u=x(c.i),v=z(c.j),col=pigment(owner)
  if(u< -unit||u>W+unit||v< -unit||v>H+unit)continue
  const shape=coast(c.i,c.j)
  const path=(scale)=>shape.map(([a,b])=>[round(10*a*unit*scale)/10,round(10*b*unit*scale)/10].join(',')).join(' ')
  const here=selected===id,home=at.get(owner)?.seat===id,now=player===id
  const name=esc(c.name)
  const label=`${name}，${esc(nameOf(owner))}，${titles[city]}`
  const active=here?'#ffedbb':col
  const relief=unit>=21&&rows.length<=130?`<image href="${stamp(c,col)}" x="${-unit*.5}" y="${-unit*.5}" width="${unit}" height="${unit}"/>`:''
  art+=`<g transform="translate(${u} ${v})"><polygon points="${path(.98)}" fill="${col}" fill-opacity="${here?.57:owner?.22:.11}" stroke="${col}" stroke-width=".82"/>
   ${relief}<polygon points="${path(.78)}" stroke="${col}" stroke-opacity=".31" fill="${col}" fill-opacity=".09"/>
   <polygon points="${path(.59)}" stroke="${col}" stroke-opacity=".21" fill="none"/></g>`
  if(here)text+=`<polygon points="${path(.99)}" transform="translate(${u} ${v})" stroke="#ffdf94" stroke-width="2" fill="none"/>`
  let dot=home?`<path d="M-11 5H11L5 1V-3H8L2-7L0-12L-2-7L-8-3H-5V1Z"/>`:city?'<rect x="-5" y="-5" width="10" height="10"/>':'<circle r="3.8"/>'
  if(now)dot+='<circle r="14" fill="none" stroke="#aefff1" stroke-width="1.7" stroke-dasharray="2 2"/>'
  if(keeper!==owner&&keeper)dot+=`<path d="M10-6L15-14L20-6L15 2Z" fill="${pigment(keeper)}" stroke="#102627"/>`
  if(wars.some(b=>b.site===id))dot+=`<g transform="translate(-10 -10)"><circle r="9" stroke="#ffdda5" fill="#a12d19"/><path d="M-5 -5 L5 5 M-5 5L5 -5" stroke="#fff6c9" stroke-width="2.4"/></g>`
  const named=labels||here||now||home&&unit>28
  markers+=`<g data-pin="${id}" tabindex="0" role="button" aria-label="${label}" aria-pressed="${here}" transform="translate(${u} ${v})">
   <title>${label}</title><rect x="${-unit/2}" y="${-unit/2}" width="${unit}" height="${unit}" fill="transparent"/>
   <g fill="${active}" stroke="#0d2626" stroke-width="1.25" transform="translate(0 ${named?-5:0}) scale(${scale})">${dot}</g></g>`
  if(named)text+=`<text y="${v+14}" x="${u}" fill="${here?'#fff3bb':'#fffae9'}" font-size="${unit>62?14:unit>40?11:10}">${name}</text>`
 }
 return `<svg class="dominion" viewBox="0 0 ${W} ${H}" aria-label="修仙世界诸宗领土与灵脉">
 <defs><pattern id="tideGrid" width="33" height="33" patternUnits="userSpaceOnUse"><path d="M0 33V0H33" stroke="#9ec1b4" stroke-opacity=".12" fill="none"/></pattern>
 <radialGradient id="atlasSea"><stop stop-color="#265254"/><stop offset="1" stop-color="#102a30"/></radialGradient></defs>
 <rect width="100%" height="100%" fill="url(#atlasSea)"/><rect width="100%" height="100%" fill="url(#tideGrid)"/>
 <g fill="none" stroke="#abcebd" stroke-opacity=".095">${Array.from({length:18},(_,j)=>`<circle cx="${x(0)}" cy="${z(-.6)}" r="${56+j*25}"/>`).join('')}</g>
 ${links}${capital}${art}${markers}<g pointer-events="none">${text}</g>
 <g pointer-events="none" transform="translate(34 44)" fill="#d9c39a"><path d="M0-15 L5 6 L0 2 L-5 6Z"/><text y="-18">北</text></g></svg>`
}
export function powerBook(modal,report,p,me,act,close,advance=null){
 modal.className='dynasty'
 const data=modal.dataset
 if(!report){
  modal.innerHTML='<header><h2>诸宗势力</h2><button class="round" data-dismiss aria-label="关闭">×</button></header><p>正在收取各洲战报</p>'
  const dismiss=modal.querySelector('[data-dismiss]');dismiss.onclick=close
  return ()=>{dismiss.onclick=null}
 }
 const active=province(p.x,p.z)?.id
 let tab=data.list||'lords',id=data.province||active||'2,0'
 let historical=report.past.find(t=>t.tick===Number(data.era))
 let zoom=Number(data.mag)||1,centred=zoom>1
 const {tally}=report
 const newer=report.past.filter(s=>s.tick<report.tick)
 const frames=[...newer,report]
 const playerHistory=me?.away
 function draw(){
  const frame=historical||report,rows=frame.rows
  const present=!historical
  const lords=present?report.factions:frame.names.map(([id,name,seat])=>{
   const own=rows.filter(r=>r[1]===id)
   return {id,name,seat,lands:own.length,mines:rows.filter(r=>r[2]===id).length,army:own.reduce((n,r)=>n+r[4],0)}
  }).sort((a,b)=>b.lands-a.lands||b.army-a.army)
  const at=new Map(lords.map(g=>[g.id,g]))
  const selected=rows.find(r=>r[0]===id)||rows[0]
  const [k,owner,keeper,city,guard]=selected
  const q=locationOf(k),g=at.get(owner),mine=at.get(keeper)
  id=k
  data.era=historical?String(frame.tick):'live';data.province=k;data.mag=String(zoom)
  const wars=present?report.wars||[]:[]
  const activeWar=wars.find(b=>b.site===k)
  const counted=frame.tick
  if(!present)tab='lords'
  data.list=tab
  const seen=playerHistory&&playerHistory.to-playerHistory.from>=4
  const recap=seen?`离山 ${playerHistory.to-playerHistory.from} 候间，${playerHistory.found} 宗开山，${playerHistory.fallen} 宗覆灭，${playerHistory.taken} 次易主`:`开山 ${tally.found} 宗　覆灭 ${tally.fallen} 宗　城池易主 ${tally.taken} 次`
  const timeline=frames.map((v,i)=>`<button data-time="${v.tick}" aria-pressed="${v===frame}" title="第 ${v.tick} 候">${i===frames.length-1?'此刻':i===0?'最早':v.tick+' 候'}</button>`).join('')
  const old=modal.querySelector('.courtScroll')?.scrollTop||0
  const field=wars.map(b=>`<button data-seat="${b.site}" class="incident" aria-pressed="${b.site===k}"><small class="liveWar">${esc(b.town)} · ${b.kind}　${b.numbers.join(' / ')} 人</small>${esc(b.parties[0])}　对　${esc(b.parties[1])}</button>`).join('')
  const selectedEvent=tab==='field'?field||'<p>此刻各洲休战</p>':tab==='lords'?lords.map(t=>`<button data-seat="${t.seat}" class="leader" aria-pressed="${t.id===owner}"><i style="background:${pigment(t.id)}"></i><b>${esc(t.name)}</b><span>${t.lands} 洲</span><span>${t.mines} 脉</span><span>${t.army} 内门</span></button>`).join(''):(tab==='lost'?report.obituary:report.events).map(([t,id,type,line])=>`<button data-seat="${id}" class="incident"><small>${t} 候 · ${type}</small>${esc(line)}</button>`).join('')
  modal.innerHTML=`<header><div><small>第 ${counted} 候　·　${rows.length} 洲　·　${lords.length} 宗并立</small><h2>诸宗势力</h2></div>
   <div class="warNews">${present?esc(recap):'回看山河 · 第 '+counted+' 候'}</div>${advance?'<button class="courtTab simulate" data-advance title="仅改变本次试游">推演八小时</button>':''}
   <button class="courtTab" data-charts><kbd>N</kbd>山海志</button><button class="round" aria-label="关闭势力图" data-dismiss>×</button></header>
   <div class="atlasBody"><section><div class="warMap">${map(rows,report.rows,at,k,active,zoom,centred,wars)}
    <div class="mapScale"><button aria-label="缩小" data-zoom="-1">−</button><button data-zoom="0">全境</button><button aria-label="放大" data-zoom="1">＋</button></div>
   </div><div class="mapKeys">宗门旗色　·　楼阁为宗址　·　方印为城池　·　菱形为他宗占脉　·　红印为交战</div>
   <div class="pastTimes" aria-label="版图回看">${timeline}</div></section>
   <aside><div class="inspect"><div class="dynOwner" style="--banner:${pigment(owner)}">
    <i>${g?esc(g.name[0]):'野'}</i><div><small>${q.name}　·　${titles[city]}　·　内门 ${guard} 人</small>
    <strong>${g?esc(g.name):'无主之地'}</strong></div></div>
    <div>灵脉归属　<b style="color:${pigment(keeper)}">${mine?esc(mine.name):'尚无归属'}</b></div>
    ${g&&present?`<div>掌门 ${esc(g.master)}　·　${esc(g.ethos)}　·　灵气 ${g.energy}</div><div>本轮决策　${esc(g.action)}</div>`:`<div>${q.climate.land}　·　第 ${counted} 候</div>`}
    <button data-flight="${k}" class="embark" ${present?'':'disabled'}>${present?(activeWar?'御剑赴战 · ':'御剑前往')+q.name:'回到此刻可前往'}</button></div>
    <div class="mapTabs">${[['lords','诸宗'],['field','交战 '+wars.length],['news','战报'],['lost','覆灭录']].map(([s,l])=>`<button data-list="${s}" aria-pressed="${tab===s}" ${!present&&s!=='lords'?'disabled':''}>${l}</button>`).join('')}</div>
    <div class="courtScroll">${selectedEvent||'<p>尚无相关记载</p>'}</div></aside></div>
   <div class="warHint" role="status">${advance?'独立试游 · 推演只影响此处，退出后清空':'每候半分钟 · 每四候议事，城池与灵脉可分属两宗'}　·　${present?'选择洲或宗门查看详情':'正在回看第 '+counted+' 候的疆域'}</div>`
  modal.querySelector('.courtScroll').scrollTop=old
 }
 const use=b=>{
  if(!b)return
  const el=b.dataset
  if('dismiss' in el)return close()
  if('advance' in el)return advance()
  if('flight' in el)return act('sail',el.flight)
  if('charts' in el)return act('frontier',id)
  if('list' in el){tab=el.list;modal.querySelector('.courtScroll').scrollTop=0}
  if('time' in el)historical=newer.find(v=>v.tick===+el.time)
  if(el.pin||el.seat){id=el.pin||el.seat;centred=zoom>1}
  if('zoom' in el){zoom=el.zoom==='0'?1:min(6,max(1,zoom*(+el.zoom===1?1.6:.625)));centred=zoom>1}
  const attr=Array.from(b.attributes).find((a:any)=>a.name.startsWith('data-')) as any
  draw()
  if(attr)modal.querySelector('['+attr.name+'="'+CSS.escape(attr.value)+'"]')?.focus({preventScroll:true})
 }
 const click=e=>use(e.target.closest('[data-pin],button'))
 const key=e=>{
  if((e.key==='Enter'||e.key===' ')&&e.target.closest('[data-pin]')){
   e.preventDefault();use(e.target.closest('[data-pin]'))
  }
 }
 draw()
 modal.addEventListener('click',click);modal.addEventListener('keydown',key)
 return ()=>{modal.removeEventListener('click',click);modal.removeEventListener('keydown',key)}
}

