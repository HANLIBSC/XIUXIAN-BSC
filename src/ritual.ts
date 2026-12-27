import {benefit,trialBoard,playStep,heatPoint,directions,jugActions,prizes,trot} from './rites.js'

const seq=n=>Array.from({length:n},(_,i)=>i)
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const school=['帝君金殿','藏书阁','丹鼎殿','剑堂','星台','龙宫水殿']
const signs=['敕','文','丹','剑','星','水']
const ink=['#344656','#a1c4b9','#a24e32','#973e36','#524461','#28696f']
const sky=['#dfae69','#d1b882','#e89956','#c7755b','#a893d1','#81bcb4']
const stars=(x,y,r=3)=>`<path d="M${x} ${y-r*2}q0 ${r*2} ${r*1.4} ${r*2}q-${r*1.4} 0 -${r*1.4} ${r*2}q0 -${r*2} -${r*1.4} -${r*2}q${r*1.4} 0 ${r*1.4} -${r*2}" fill="currentColor"/>`
// Six hand-drawn ink silhouettes, each with its own ceremonial dress and tool.
function scroll(b){
 const a=b.type,sun=sky[a]
 const tint=['#514554','#5e9a92','#b36a3e','#8b3420','#484974','#326b76']
 const robe=(Math.floor(b.id/6)%2?tint:ink)[a]
 const crest=[
  '<path d="M131 106l-1-21-11-12 56-3-14 11-1 20Z"/><path d="M121 74l54-3M125 79l43-2M129 79v23m-4-24v20m-4-18v13m34-16v9m6-10v12m6-13v14" fill="none" stroke="#ecbb6d"/>',
  '<path d="M132 106c-13-10-4-23 7-19 5-17 26-3 16 8l-3 7Z"/><path d="M114 100l50-17-43 21Z" fill="#fad590"/><circle cx="123" cy="92" r="5" fill="#f6d7b5"/>',
  '<path d="M134 106c-21-3-9-26 6-19 8-14 19-2 15 9l-3 10Z" fill="#c3c1a4"/><path d="M113 98l53-8" stroke="#9d6134" stroke-width="3"/>',
  '<path d="M141 106Q138 68 114 76Q98 90 61 66C83 96 114 83 124 106Q140 115 141 106"/><path d="M99 73Q126 67 142 91L124 78Q106 87 99 73" fill="#ba3931"/>',
  '<path d="M135 102l-9-25 9 5 7-24 7 17 9-3-4 26Z"/><path d="M132 94l11-25 5 26M117 91l53 1" stroke="#efc169" fill="none"/>',
  '<path d="M134 106q-17-7-25-29l14 12-5-21 11 16 1-11 8 25m12 0 14-18-1-15-8 15 1-11-11 18" fill="#e6bc6d"/>'
 ][a]
 const emblem=[
  '<path d="M181 163l34-55 4 3-29 60Z" fill="#c9b780"/><path d="M212 111l8 4m-13-1 8 5" stroke="#f4d086"/>',
  '<path d="M76 125l68 109-55-107-20-20Z"/><path d="M151 171l32-11 25 7-28 15Z" fill="#fee2a3"/>',
  '<path d="M75 108Q52 113 77 126L106 265" fill="none" stroke="#342923" stroke-width="6"/><path d="M91 125q-17 23-1 19c-22 19 17 33 7 4q10 1-6-23" fill="#c79646"/>',
  '<path d="M225 87L100 220l9 4L228 78Z" fill="#efdfba"/><path d="M125 180l23 19m-17-8-38 41" stroke="#ce9c51" stroke-width="5"/>',
  '<g fill="none" stroke="#efc575"><circle cx="192" cy="150" r="22"/><ellipse cx="192" cy="150" rx="9" ry="24" transform="rotate(44 192 150)"/><path d="M192 127v47m-24-24h48"/></g>',
  '<path d="M48 179Q67 141 95 132Q77 176 105 190Q136 215 201 180Q221 172 239 189Q225 190 217 202Q219 187 187 200Q81 240 87 156Z" fill="#7ec7b8" opacity=".75"/>'
 ][a]
 const city=(x,y,z,n)=>`<g transform="translate(${x} ${y}) scale(${z})" fill="#173039"><path d="M-2 0L0-32 2 0"/>${seq(n).map(i=>`<path transform="translate(0 ${i*17}) scale(${1+i*.1} 1)" d="M-12 18V5l-13-7Q-12 2 0-12Q13 2 25-2L12 5v13Z"/>`).join('')}</g>`
 return `<svg class="r-scroll" aria-hidden="true" viewBox="0 0 282 304" preserveAspectRatio="xMidYMid slice">
 <defs><linearGradient id="r-h" x2="0" y2="1"><stop stop-color="#0d2630"/><stop offset=".52" stop-color="${sun}"/><stop offset="1" stop-color="#10262b"/></linearGradient>
 <linearGradient id="r-ground" x2="0" y2="1"><stop stop-color="#10262b" stop-opacity="0"/><stop offset="1" stop-color="#10262b"/></linearGradient>
 <radialGradient id="r-moon"><stop stop-color="#fff4cc"/><stop offset="1" stop-color="${sun}"/></radialGradient></defs>
 <path fill="url(#r-h)" d="M0 0H282V304H0Z"/>
 <g transform="translate(0 ${b.tier*4})">
 <circle cx="149" cy="127" r="79" fill="url(#r-moon)"/>
 <g fill="none" stroke="#ffedb6" opacity=".58"><circle cx="149" cy="127" r="87"/><circle cx="149" cy="127" r="93" stroke-dasharray="1 5"/><path d="M18 126h263M149 4v228" opacity=".28"/>
 ${seq(20).map(i=>`<path transform="rotate(${i*18} 149 127)" d="M149 25l3 7-3 7-3-7Z"/>`).join('')}</g></g>
 ${seq(3).map(k=>`<path opacity="${.19+.17*k}" fill="#0b262c" d="M-10 280V${133+25*k}${seq(14).map(i=>` L${i*22} ${109+27*k+44*Math.sin(i*2.39+k*36+b.id*.66)+26*Math.cos(i*2.04)}`).join('')}V289Z"/>`).join('')}
 <g opacity=".6">${city(52,149,.59,6)}${city(229,169,.54,4)}${city(254,161,.42,5)}</g>
 <g opacity=".39" fill="none" stroke="#ffdf92"><path d="M-18 128q37-18 64-2t71 1M-16 139q38-25 64-9t53 4m91-6q31-21 63-8t53 3m-109 9q25-18 58-7t44 4"/></g>
 <g class="r-lights" color="#ffe19b">${seq(15).map(i=>stars(8+(i*41.71+b.id*23)%260,17+(i*83.2+b.id*9)%207,i%4===0?3:1.46)).join('')}</g>
 <g fill="#0a1e24">
 ${crest}
 <path d="M132 130q9-16 0-19l-2-11q3-10 16-9l9 4 4 10-2 5 4 5-5 1q1 8-8 7l1 8 23 14 18 42 25 65-68 38-79-20 26-59 12-63Z"/>
 <path d="M130 99C105 111 115 173 52 203Q117 187 134 126L139 101Z" fill="${a===2?'#e4d5ae':'#0e2025'}"/>
 ${a===2||a===0||a===4?'<path d="M152 118q14 8 6 32l-4-9 2 19q-14-15-11-38Z" fill="'+(a===2?'#f0dfb9':'#0c1c1d')+'"/>':''}
 ${emblem}
 <path d="M131 124l-24 15-12 39-32 45 47-11-67 65 123 29 49-31-43-81 37 22q-8-47-33-60l-9-14-17-11-13 42Z" fill="${robe}"/>
 <path d="M134 129l7 40 15-38 8 7-20 51 12 7 41 82-84-9 22-73-22-42Z" opacity=".5"/>
 <path d="M132 127l9 42 14-39m-31 4 14 52 26-49m-62 15q8 53-32 67m116-53 12 35-35-22m-47 32 41-12m-35-8 36 1m-22 10-28 53m42-55 36 56" stroke="#e7c178" stroke-width="1.25" fill="none"/>
 ${a===0?'<path d="M99 148l25 30-34-11 6-20m72 0 19 18-24 9Z" fill="#d6a968"/>':''}
 ${a===3?'<path d="M115 141Q85 139 69 170Q89 185 113 171L124 145ZM159 137l18 7 12 22-18 4Z" fill="#43221d" stroke="#efb258" stroke-width="2"/>':''}
 </g><path d="M0 304V236l36-21 21 18 23-4 27 24 44 1 52-19 41 4 42-40V304Z" fill="#132a2c"/>
 <path fill="url(#r-ground)" d="M0 207H282V304H0Z"/></svg>`
}
const chip=(i,html,cls='',name='',details='')=>`<button type="button" data-ri="${i}" class="${cls}" ${name?'aria-label="'+esc(name)+'"':''} ${details}>${html}</button>`
const op=(key,txt,cls='',off=false)=>`<button type="button" class="r-op ${cls}" data-ra="${key}" ${off?'disabled':''}>${txt}</button>`
const vec=(w,h,content,cls='')=>`<svg viewBox="0 0 ${w} ${h}" class="${cls}" aria-hidden="true">${content}</svg>`
const arrSum=a=>a.reduce((x,y)=>x+y,0)
const candle=vec(44,62,'<path d="M12 11q1-8 3-8h14l3 8m-17 37h14M22 47v12m-4-4 1-6m7 6-1-6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 11h20q19 18 0 33H12Q-7 29 12 11Z" fill="currentColor" fill-opacity=".24" stroke="currentColor" stroke-width="1.55"/><path d="M14 11Q4 30 14 44m16-33q10 19 0 33M22 0v11" stroke="currentColor" stroke-width="1" fill="none"/><path d="M22 15l7 12-7 12-7-12Z" fill="currentColor"/>')
function point(n,count,r,cx=150,cy=150){
 const a=n*2*Math.PI/count
 return [cx+r*Math.sin(a),cy-r*Math.cos(a)]
}
const at=([x,y])=>`style="left:${x/3}%;top:${y/3}%"`
const ring=(r,col,attr='')=>`<circle cx="150" cy="150" r="${r}" fill="none" stroke="${col}" ${attr}/>`
function dials(b){
 const body=b.rings.map((v,i)=>{
  const r=46+i*40
  return ring(r,'#dcbd7c99')+ring(r+6,'#e9c17536')+seq(8).map(k=>{
   const [x,y]=point(k,8,r)
   return `<circle cx="${x}" cy="${y}" r="3" fill="#d6b878"/>`
  }).join('')+`<g class="r-wheel" style="transform:rotate(${v*45}deg)"><circle cx="150" cy="${150-r}" r="12" fill="${v?'#daa655':'#93e7cb'}" stroke="#fff4cc" stroke-width="1.8"/>${stars(150,150-r,4.2)}</g>`
 }).join('')
 return `<div class="r-dials">${vec(300,300,'<path fill="#a9ffe717" d="M125 7h50l-25 143Z"/><path stroke="#9de3d6" d="M150 150V3"/>'+ring(140,'#ffe5a5','stroke-dasharray="1 6"')+body+stars(150,150,11))}<div>${['内轮','中轮','外轮'].map((x,i)=>chip(i,x+'　转',b.rings[i]===0?'is-bright':'' )).join('')}</div></div>`
}
function constellations(b){
 const pt=i=>point(i,6,[119,125,111,118,129,116][i])
 const lines=b.edges.map(([x,y],i)=>{
  const [l,t]=pt(x),[r,d]=pt(y),used=b.used.includes(i)
  return `<path d="M${l} ${t}L${r} ${d}" fill="none" stroke-width="${used?3:1.6}" stroke="${used?'#e1b366':'#83adae'}" stroke-dasharray="${used?'0':'6 4'}"/>`
 }).join('')
 return `<div class="r-stars">${vec(300,300,ring(138,'#d0b37764')+ring(129,'#ecd3a578','stroke-dasharray="1 9"')+lines)}${seq(6).map(i=>chip(i,'角亢氐房心尾'[i],b.at===i?'is-point':'','星宿'+('角亢氐房心尾'[i]),at(pt(i)))).join('')}</div>`
}
function gates(b){
 const lines=['M30 30V-1','M30 30H61','M30 30V61','M30 30H-1']
 return `<div class="r-channel"><span>泉</span>${b.tiles.map((v,i)=>{
  const d=lines.filter((_,k)=>v>>k&1).join('')
  const text=directions.filter((_,k)=>v>>k&1).join('、')
  return chip(i,vec(60,60,`<path stroke="#062229" stroke-width="14" fill="none" d="${d}"/><path stroke="currentColor" stroke-linecap="round" stroke-width="7" fill="none" d="${d}"/><circle cx="30" cy="30" r="4.5" fill="currentColor"/>`),b.flow.includes(i)?'is-wet':'',`第${Math.floor(i/4)+1}行第${i%4+1}列，连接${text}`)
 }).join('')}<span>田</span></div>`
}
function water(b){
 return `<div class="r-jugs">${b.cap.map((max,i)=>{
  const level=b.water[i]/max,y=116-93*level
  return `<div>${vec(130,132,`<defs><clipPath id="r-c${i}"><path d="M50 17h30v21c6 15 39 16 32 48l-15 29H33L18 86c-7-32 26-33 32-48Z"/></clipPath></defs><path d="M43 12h44v5H43Z" fill="#d6b277"/><g clip-path="url(#r-c${i})"><path fill="#173c42" d="M0 0H130V130H0Z"/><path d="M4 ${y}q30 -5 61 0t61 0V120H4Z" fill="#387f83" stroke="#ace4ce" stroke-width="2"/><path d="M40 85q20-20 30-6t20-8M20 64h90m-85 37h76" stroke="#ecd498" fill="none" opacity=".52"/></g><path d="M50 17h30v21c6 15 39 16 32 48l-15 29H33L18 86c-7-32 26-33 32-48Z" stroke="#e2c789" fill="none" stroke-width="1.5"/>`)}<b>${i?'右':'左'}壶　${b.water[i]} / ${max} 升</b></div>`
 }).join('')}</div><div class="r-jugactions">${[0,2,4,1,3,5].map(i=>chip(i,jugActions[i])).join('')}</div>`
}
const flame=vec(89,94,`<g stroke="#d59a5c" fill="#692f21"><path d="M20 85l13-33h26l11 33-15-4H35Z"/><path d="M23 37C-2 35 7 57 24 53M67 37c25-2 16 20-1 16" stroke-width="4" fill="none"/><path d="M15 31h59q-12 5-4 19 9 24-24 26Q9 74 19 50q7-13-4-19"/><path d="M21 27h48Q51 23 45 9 38 23 21 27"/><path d="M12 30h66M20 53h49" stroke-width="2"/></g><circle cx="45" cy="53" r="14" fill="#412418" stroke="#e6c788"/><path fill="#eeb865" d="M45 63q-9-2-4-13l3 5q-1-3 5-12c-2 8 10 14-4 20"/>`)
function puzzle(b){
 switch(b.game){
  case 0:return `<div class="r-lamps">${b.lamps.map((v,i)=>chip(i,candle+(v?'<span class="r-flame"></span>':''),v?'is-lit':'','第'+(i+1)+'盏，'+(v?'亮':'灭'),'aria-pressed="'+!!v+'"')).join('')}</div>`
  case 1:{
   const tilt=Math.max(-12,Math.min(12,(b.weight-b.goal)*1.11))
   return `<div class="r-scale">${vec(380,145,`<g stroke="#d7b377" stroke-width="2" fill="none"><path d="M190 26V135m-26 0h52m-40-5h28l-14-21Z"/><g transform="rotate(${tilt} 190 36)"><path d="M60 37H320m-272-5 12 5-12 5m284-10-12 5 12 5"/><circle cx="190" cy="36" r="7" fill="#d9b878"/>${[60,320].map((x,i)=>`<g transform="rotate(${-tilt} ${x} 37)"><path d="M${x} 37l-42 52q42 39 84 0Zm-42 52h84"/><text x="${x}" y="81" font-size="18" fill="#ffdf9f" text-anchor="middle" stroke="none">${i?b.weight:b.goal}</text></g>`).join('')}</g></g>`)}<div class="r-weights">${b.weights.map((n,i)=>chip(i,n,b.used.includes(i)?'is-bright':'',n+' 钱','aria-pressed="'+b.used.includes(i)+'"')).join('')}</div></div>`
  }
  case 2:return `<div class="r-script"><div>${Array.from(b.poem).join('　')}</div><div>${b.chars.map((ch,i)=>chip(i,ch,b.selected===i?'is-point':ch===b.poem[i]?'is-bright':'')).join('')}</div></div>`
  case 3:return `<div class="r-cards">${b.cards.map((ch,i)=>{
   const found=b.matched.includes(i),open=i===b.open||b.miss?.includes(i)||found
   return chip(i,open?ch:vec(36,36,'<path d="M3 18L18 3l15 15-15 15ZM8 18l10-10 10 10-10 10ZM14 18l4-4 4 4-4 4Z" fill="none" stroke="currentColor"/>'),found?'is-bright':open?'is-point':'','第'+(i+1)+'枚，'+(open?ch:'未翻'),found?'disabled':'')
  }).join('')}</div>`
  case 4:return `<div class="r-herbs">${b.herbs.map((h,i)=>`<div>${vec(68,64,`<g transform="rotate(${i*21-19} 34 34)" fill="currentColor"><path d="M34 58V18" stroke="#e9cd8d" stroke-width="2"/>${seq(4).map(k=>`<path transform="translate(34 ${48-8*k}) scale(${k%2?-1:1} 1)" d="M0 0Q5-21 23-17Q15-1 0 0"/>`).join('')}<path d="M34 23Q25 13 35 3Q46 16 34 23"/></g>`)}<strong>${h}</strong><small>药力 ${b.powers[i][0]}　寒性 ${b.powers[i][1]}</small><div>${chip(i+3,'−','','减一份'+h)}<b>${b.dose[i]}</b>${chip(i,'＋','','加一份'+h)}</div></div>`).join('')}</div>`
  case 5:{
   const h=b.heat[Math.min(2,b.stage)]
   return `<div class="r-heat">${flame}<div class="r-track"><b style="left:${h.center-h.width}%;width:${2*h.width}%"></b><i data-gauge></i></div>${chip(0,'收火　空格','r-hot')}</div>`
  }
  case 6:return `<div class="r-guard">${vec(300,300,ring(132,'#f8d19544')+ring(125,'#f8d19555','stroke-dasharray="1 6"')+ring(63,'#f8d1956c')+'<path fill="#f3d797" d="M150 89l7 18-4 63h-6l-4-63Zm-5 85h10v30h-10Zm-22-6q27 6 54 0l-7 10h-40Z"/>')}${directions.map((dir,i)=>chip(i,dir,b.cuts[b.stage]===i?'is-attack':'',dir+'方',at(point(i,4,101)))).join('')}<div class="r-sweep"><i data-gauge></i></div></div>`
  case 7:return `<div class="r-knight">${seq(25).map(i=>{
   const mark=b.marks.indexOf(i),ok=trot(b.at).includes(i)&&!b.block.includes(i)
   return chip(i,i===b.at?'剑':b.block.includes(i)?'山':mark>=0?'壹贰叁'[mark]:ok?'落':'·',i===b.at?'is-point':ok?'is-bright':mark===b.stage?'r-next':mark>=0&&mark<b.stage?'is-past':'','第'+(Math.floor(i/5)+1)+'行第'+(i%5+1)+'列'+(ok?'可落脚':''),b.block.includes(i)?'disabled':'')
  }).join('')}</div>`
  case 8:return dials(b)
  case 9:return constellations(b)
  case 10:return gates(b)
  case 11:return water(b)
 }
}

function goal(b){
 switch(b.game){
  case 0:return '点亮 '+arrSum(b.lamps)+' / 9 盏'
  case 1:return '右盘 '+b.used.length+' / '+b.k+' 块玉　'+b.weight+' / '+b.goal+' 钱'
  case 2:return '归位 '+b.chars.filter((x,i)=>b.poem[i]===x).length+' / 7 字'
  case 3:return '配对 '+b.matched.length/2+' / '+b.cards.length/2+' 组'
  case 4:return `药量 ${arrSum(b.dose)} / ${b.count}　 药力 ${b.level[0]} / ${b.target[0]}　 寒性 ${b.level[1]} / ${b.target[1]}`
  case 5:return '收火 '+b.stage+' / 3 炉'
  case 6:return '接住 '+b.stage+' / '+b.cuts.length+' 剑'
  case 7:return '踏过 '+b.stage+' / 3 桩'+(b.done?'':'　下一桩 「'+'壹贰叁'[b.stage]+'」')
  case 8:return '归正 '+b.rings.filter(x=>!x).length+' / 3 轮'
  case 9:return '星线 '+b.used.length+' / '+b.edges.length+' 段'
  case 10:return b.done?'清泉入田':'水流经过 '+b.flow.length+' 块渠石'
  case 11:return '右壶需要 '+b.goal+' 升　现有 '+b.water[1]+' 升'
 }
}
function advice(b){
 switch(b.game){
  case 0:return '从第二排开始，点每盏暗灯正下方的位置。末排仍有暗灯时，试换第一排。'
  case 1:return b.used.length===b.k?'总重'+(b.weight>b.goal?'偏重，试着换一块轻玉。':'偏轻，试着换一块重玉。'):'还需 '+(b.k-b.used.length)+' 块玉，差 '+(b.goal-b.weight)+' 钱。'
  case 2:return b.selected<0?'按上面原句，先挑一个错位的字。':'「'+b.chars[b.selected]+'」应在第 '+(b.poem.indexOf(b.chars[b.selected])+1)+' 位。'
  case 3:return b.open<0?'从左上到右下找，记住每一枚印的位置。':'再找一枚「'+b.cards[b.open]+'」印。'
  case 4:return '每味药都要有。寒性不够时，把一份「'+b.herbs[0]+'」换成「'+b.herbs[1]+'」。'
  case 5:return '每一炉都有两次经过金区的机会。没把握时开启慢练。'
  case 6:return '红色亮在哪一侧，就按哪一侧的方向键。'
  case 7:return '先向一个方向走两格，再向侧面走一格。可以重复踩同一格。'
  case 8:return '先把内星转到正上方，再调中轮，最后调外轮。'
  case 9:return b.edges.some((e,i)=>e.includes(b.at)&&!b.used.includes(i))?'留一条回来的路。虚线还没走过，实线已走。':'已无路可走，撤回几步再试。'
  case 10:return '从泉口开始看。水渠出口要和下一格的入口相对。'
  case 11:return '一个办法是反复装满右壶，往左倒。左壶满就倒空，再接着倒。'
 }
}

export function openRitual(modal,room,s,p,submit,close){
 const {id}=room
 let b=trialBoard(id,p.uid)
 if(!b)throw Error('未找到殿堂')
 const uid=p.uid,gift=prizes(b.type),saved=s.rites?.[id],visits=saved?.count||0
 const preview=/^#(hall|sky)/.test(location.hash)
 const draft='wenshan3.trial.v1.'+(document.documentElement.hasAttribute('data-shared')?'co.':'solo.')+uid+'.'+id
 const lifetime=new AbortController(),opts={signal:lifetime.signal}
 let won=!!p.rites?.[id],moves=[],phase='intro',flash='',fault=false,finished=false,slow=matchMedia('(prefers-reduced-motion:reduce)').matches
 let recent=0,clock=0,flip=0,sent=false,claim=0,started=0,spend=0,busy=false
 const timed=b.game===5||b.game===6
 function restore(arr){
  const puzzle=trialBoard(id,uid)
  if(!Array.isArray(arr)||arr.length>256)return false
  for(const i of arr)if(playStep(puzzle,i)||puzzle.done)return false
  b=puzzle;moves=arr.slice();b.miss=null
  return true
 }
 try{if(!preview&&!won)restore(JSON.parse(sessionStorage.getItem(draft)||'[]'))}catch{}
 function stash(){
  if(preview)return
  try{
   if(!moves.length||won||b.done)sessionStorage.removeItem(draft)
   else sessionStorage.setItem(draft,JSON.stringify(moves))
  }catch{}
 }
 modal.className='r-dialog r-tone-'+b.type
 const priorLabel=modal.getAttribute('aria-labelledby')
 modal.setAttribute('aria-labelledby','r-heading')
 modal.innerHTML=`<div class="r-page"><aside class="r-master">${scroll(b)}
  <div class="r-seal" aria-hidden="true">${b.npc.slice(-1)}</div>
  <div class="r-bio"><div class="r-role">${b.role}</div><strong>${b.npc}</strong>
  <p>「${b.story}」</p></div>
  <div class="r-award"><small>${won?'本世已受印':'本世初次通关'}</small><b>${gift.label}</b>${won?'':'<span>山河共益　'+esc(benefit(s,b.type).effect)+'</span>'}</div></aside>
  <section class="r-task">
   <div class="r-name"><div><small>${school[b.type]}　/　${b.name}</small><h2 id="r-heading">${b.trial}</h2></div>
   <button type="button" class="r-x" data-ra="close" aria-label="退出试炼" title="退出试炼　Esc">${vec(20,20,'<path stroke="currentColor" stroke-width="1.5" d="M3 3L17 17M17 3L3 17"/>')}</button></div>
   <div class="r-instruction">${b.rule}</div>
   <div class="r-goal" aria-live="polite"></div><div class="r-stage"></div>
   <div class="r-note" role="status"></div><div class="r-actions"></div>
  </section></div>`
 const root=modal.querySelector('.r-page'),stage=root.querySelector('.r-stage'),status=root.querySelector('.r-note'),actions=root.querySelector('.r-actions'),progress=root.querySelector('.r-goal')
 function focus(el){
  if(el&&!el.disabled&&!finished)el.focus({preventScroll:true})
 }
 function message(m,err=false){
  flash=m;fault=err
  status.textContent=flash;status.classList.toggle('r-warning',fault)
 }
 function back(){
  return moves.length?op('undo','撤回'):''
 }
 function paint(focusId=null){
  if(finished)return
  const intro=phase==='intro',play=phase==='play',end=phase==='end'
  root.dataset.phase=phase
  progress.textContent=goal(b)
  if(end||phase==='sent'||phase==='retry'){
   const headline=end?sent?'师门授印':'演练圆满':phase==='sent'?'师父正在验看':'暂未受印'
   stage.innerHTML=`<div class="r-finale ${end?'r-granted':''}"><div class="r-stamp">${end?signs[b.type]:'候'}</div><strong>${headline}</strong><div>${esc(flash)}</div></div>`
   message(end?(sent?(preview?'试游授印只在本次游览生效。':'已记入因果簿。此殿本世重练不再发奖。'):'此殿本世已受印。'):'')
   actions.innerHTML=end?op('new','再练一次')+op('close','辞别师父','r-primary'):phase==='sent'?op('close','离开'):op('new','重新演练')+op('submit','重新验看','r-primary')
   focus(actions.querySelector('.r-primary')||actions.firstElementChild)
   return
  }
  stage.inert=intro
  stage.innerHTML=puzzle(b)
  const hints=visits?'首位受印　'+(saved.first?.name||'无名')+'　·　已有 '+visits+' 人通过':won?'已受印　·　可随时重练':'本殿尚无人受印'
  if(intro){
   message(moves.length?'上次演练到第 '+moves.length+' 步，可接着练。':hints)
   actions.innerHTML=(moves.length?op('new','从头开始'):op('close','告辞'))+op('begin',moves.length?'继续演练':won?'重练此课':'开始试炼','r-primary')
   return
  }
  if(play){
   actions.innerHTML=`<div>${op('new','重置')}${timed?op('speed',slow?'恢复常速':'慢练'):back()}</div>`+op('hint','请师父指点')
   message(flash||'已走 '+moves.length+' 步　·　完成后自动验看',fault)
   const prev=focusId===null?null:stage.querySelector('[data-ri="'+focusId+'"]')
   focus(prev&&!prev.disabled?prev:stage.querySelector('button:not(:disabled)'))
  }
 }
 function running(now=performance.now()){return Math.max(0,Math.round(spend+(now-started)*(slow?.52:1)))}
 function restart(){spend=0;started=performance.now()}
 function tick(t){
  if(finished||phase!=='play'||!timed)return
  let ms=running(t)
  if(b.game===6&&ms>b.window){
   restart();ms=0;message('慢了一步。这一剑重来，已接的剑仍算数。',true)
  }else if(b.game===5&&ms>=110000){restart();ms=0}
  const gauge=stage.querySelector('[data-gauge]')
  if(gauge){
   if(b.game===5)gauge.style.left=heatPoint(b,ms)+'%'
   else gauge.style.transform='scaleX('+Math.max(0,1-ms/b.window)+')'
  }
  clock=requestAnimationFrame(tick)
 }
 function begin(reset=false){
  cancelAnimationFrame(clock);clearTimeout(flip);flip=0
  if(reset){restore([]);stash()}
  phase='play';recent=0;sent=false;flash='';fault=false
  paint()
  restart()
  if(timed)clock=requestAnimationFrame(tick)
 }
 async function finish(){
  if(busy||finished||!b.done)return
  cancelAnimationFrame(clock)
  if(won){
   phase='end';flash='再过「'+b.trial+'」，共 '+moves.length+' 步。';paint();return
  }
  busy=true;phase='sent';flash='正在验看第 '+moves.length+' 步。';paint()
  const stamp=++claim
  try{
   const result=await submit({id,uid,moves:moves.slice()})
   if(finished||stamp!==claim)return
   if(!result?.ok){phase='retry';flash=result?.msg||'未收到回音，请稍后再试。'}
   else{
    sent=won=true;phase='end';flash=result.msg||gift.label;stash()
    root.querySelector('.r-award small').textContent='本世已受印'
    root.querySelector('.r-award span')?.remove()
   }
  }catch{
   if(finished||stamp!==claim)return
   phase='retry';flash='传讯中断，已保留这一局。'
  }finally{busy=false}
  paint()
 }
 function take(i){
  if(phase!=='play'||finished||flip)return
  const n=performance.now()
  if(timed&&n-recent<88)return
  recent=n
  let value=i
  if(b.game===5)value=running(n)
  if(b.game===6)value=running(n)*4+i
  if(moves.length>=256){message('步数已满，请重置或撤回后再试。',true);return}
  const e=playStep(b,value)
  if(e){
   message(e,true)
   if(b.game===6)restart()
   return
  }
  moves.push(value)
  if(!b.done)stash()
  if(b.done){finish();return}
  if(timed)restart()
  flash='';fault=false
  if(b.game===1&&b.used.length===b.k){flash=advice(b);fault=true}
  if(b.game===2&&b.selected>=0)flash='选中「'+b.chars[b.selected]+'」，再点一字交换。'
  if(b.game===3&&b.miss){flash='两印不同，记住它们的位置。';fault=true}
  else if(b.game===3&&b.open<0)flash='双印相合，已收好一卷。'
  if(b.game===4&&arrSum(b.dose)===b.count){flash='两项药性还未合方，先减一份再试。';fault=true}
  if(b.game===5)flash='第 '+b.stage+' 炉已成，再看下一炉的火候。'
  if(b.game===6)flash='接住了！再看剑锋。'
  if(b.game===7&&b.stage&&b.at===b.marks[b.stage-1])flash='第 '+b.stage+' 根剑桩已过。'
  if(b.game===9&&!b.edges.some((e,j)=>e.includes(b.at)&&!b.used.includes(j))){flash=advice(b);fault=true}
  paint(i)
  if(b.game===3&&b.miss)flip=window.setTimeout(()=>{
   flip=0
   if(finished||phase!=='play')return
   const held=stage.contains(document.activeElement)
   b.miss=null;flash='';fault=false
   if(held)paint(i)
   else {stage.innerHTML=puzzle(b);message('继续翻印。')}
  },750)
 }
 function action(key){
  if(key==='close'){dispose();close();return}
  if(busy||finished)return
  if(key==='submit'){finish();return}
  if(key==='begin'||key==='new'){begin(key==='new');return}
  if(phase!=='play')return
  if(key==='hint')message(advice(b))
  if(key==='speed'&&timed){
   spend=running();started=performance.now();slow=!slow
   actions.querySelector('[data-ra="speed"]').textContent=slow?'恢复常速':'慢练'
   message(slow?'已减速，可以从容出手。':'已恢复常速。')
  }
  if(key==='undo'&&moves.length&&!timed){
   clearTimeout(flip);flip=0
   restore(moves.slice(0,-1));stash();flash='已撤回一步。';fault=false;paint()
  }
 }
 modal.addEventListener('click',e=>{
  const el=e.target.closest('button')
  if(!el||!root.contains(el)||el.disabled)return
  if(el.dataset.ra)action(el.dataset.ra)
  else if(el.dataset.ri!==undefined)take(Number(el.dataset.ri))
 },opts)
 const dirs=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft']
 modal.addEventListener('keydown',e=>{
  if(finished||e.altKey||e.ctrlKey||e.metaKey||e.key==='Escape')return
  if(e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();return}
  if(phase!=='play')return
  const d=dirs.indexOf(e.key)
  if(b.game===6&&d>=0){e.preventDefault();if(!e.repeat)take(d);return}
  if(b.game===5&&e.code==='Space'&&!e.target.closest('[data-ra]')){e.preventDefault();if(!e.repeat)take(0);return}
  if(d<0||!stage.contains(e.target))return
  e.preventDefault()
  const buttons=Array.from(stage.querySelectorAll('button')) as HTMLButtonElement[]
  const idx=buttons.indexOf(e.target),span=[3,b.weights?.length||4,7,4,2,1,1,5,1,1,4,3][b.game]
  let k=idx
  for(let j=0;j<buttons.length;j++){
   k=(k+[-span,1,span,-1][d]+buttons.length)%buttons.length
   if(!buttons[k].disabled){focus(buttons[k]);break}
  }
 },opts)
 function dispose(){
  if(finished)return
  finished=true;claim++
  cancelAnimationFrame(clock);clearTimeout(flip)
  lifetime.abort()
  if(modal.getAttribute('aria-labelledby')==='r-heading'){
   if(priorLabel)modal.setAttribute('aria-labelledby',priorLabel)
   else modal.removeAttribute('aria-labelledby')
  }
 }
 modal.addEventListener('close',()=>{if(!modal.open)dispose()},opts)
 paint()
 queueMicrotask(()=>{if(!finished&&modal.open&&phase==='intro')focus(actions.querySelector('.r-primary'))})
 return dispose
}
