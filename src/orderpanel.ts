import {face} from './artwork'
import {ranks,crafts,virtues,missionDistance} from './school.js'
import {pigment} from './sects.js'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(key,label,off=false,cls='')=>`<button type="button" data-order="${key}" class="${cls}" ${off?'disabled':''}>${label}</button>`
const select=(k,label,list,v)=>`<label>${label}<select data-choice="${k}">${list.map(([id,name])=>`<option value="${id}" ${String(id)===String(v)?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`
const options=arr=>arr.map((s,i)=>[i,s])
// The frieze is drawn in the same ink as the political atlas.
function landscape(){
 let svg='<circle cx="136" cy="111" r="78" fill="#e6c180" opacity=".66"/>'
 for(let i=0;i<4;i++){
  let path='M0 306'
  for(let x=0;x<=320;x+=2){
   const y=147+24*i+Math.sin(.026*x+i*65)*32+Math.cos(.056*x+i*147)*18+Math.sin(x*.31+i)*4+Math.cos(x*.15)*5
   path+=' L'+x+' '+Math.floor(y)
  }
  svg+=`<path fill="${['#476365','#355557','#1a373c','#112b31'][i]}" d="${path}V306Z"/>`
 }
 for(const [x,y,n,scale]of [[46,228,4,.58],[215,206,3,.53],[136,252,8,1]]){
  svg+=`<g transform="translate(${x} ${y}) scale(${scale})" fill="#112b31">`
  for(let i=0;i<n;i++){
   const w=39-i*3,v=i*-22
   svg+=`<g transform="translate(0 ${v})"><rect x="${-w*.72}" y="-20" width="${1.44*w}" height="23"/>
    <path stroke="#deb775" stroke-width="1.2" d="M${-w-11} -27 Q${-w-12} -16 ${-w} -16 Q-13 -21 -12 -28 H12 Q15 -21 ${w} -16 Q${w+12} -16 ${w+11} -27 Q${w+10} -11 ${w-2} -11 H${-w+2} Q${-w-10} -11 ${-w-11} -27Z"/>
    ${[-1,0,1].map(k=>`<rect x="${k*w*.43-2}" width="4" height="7" y="-10" fill="#ffda8c"/>`).join('')}</g>`
  }
  svg+=`<path d="M-12 ${-22*n-6}L0 ${-22*n-33}L12 ${-22*n-6}Z"/></g>`
 }
 return `<svg class="abbey" viewBox="0 0 270 305" aria-hidden="true">${svg}<path fill="#10282d" d="M0 208L65 221L92 245L152 239L210 215L278 191V310H0Z"/></svg>`
}
const scene=landscape()
export function orderPanel(modal,data,p,atlas,trial,send,close,status){
 const state=modal.dataset
 const prior=modal.querySelector('.ordList')?.scrollTop||0
 const slot=k=>modal.querySelector('[data-choice="'+k+'"]')
 const a=p.school,chief=a?.level===4,army=atlas.march,task=atlas.task
 const clan=data?.g
 const wars=!!data?.battle
 modal.className='orders'
 if(!data||a?.id!==clan?.id){
  modal.innerHTML='<h2>正在调取宗籍</h2>';return
 }
 const flags=chief?[['roster','收徒点兵'],['attack','领军亲征'],['news','宗门记事']]:
  a?[['practice','门中功课'],['roster','同门名录'],['news','宗门记事']]:[['visit','拜入宗门'],['build','自立山门']]
 const tab=flags.some(([id])=>id===state.ordTab)?state.ordTab:flags[0][0]
 const garrison=data.camps?.find(r=>r.id===state.camp)||data.camps?.[0]
 const dest=data.fronts?.find(d=>d.id===state.dest)||data.fronts?.[0]
 const craft=+state.craft||0,cost=Math.max(0,Math.min(garrison?.guard||0,+state.size||26))
 const pupil=task?.pass
 const campSelect=garrison&&(data.camps.length>1?select('camp','驻地',data.camps.map(c=>[c.id,c.name+' · '+c.guard*10+'人']),garrison.id):'<span>'+garrison.name+'</span>')
 const resources=garrison?`<div class="ordResources">${campSelect}<span>驻军 <b>${garrison.guard*10}</b> 人</span><span>粮 <b>${garrison.food}</b></span><span>灵 <b>${clan.energy}</b></span></div>`:''
 const supply=button('supply',garrison?'筹粮聚气 · 猎物 '+garrison.herd+' 矿 '+garrison.ore:'筹粮聚气',garrison?.held||!!army||wars)
 let html=''
 if(tab==='visit'){
  html=`<div class="ordList">${data.groups.map(g=>`<div class="ordRow"><i style="--dye:${pigment(g.id)}">${virtues[g.style][0]}</i><div><b>${esc(g.name)}</b><small>${g.seat}　掌门 ${esc(g.master)}${g.chief?' · 同游':''}</small></div><span>${g.guard*10} 人</span>${button('join'+g.id,'拜入')}</div>`).join('')||'<p>诸宗暂歇，可先自立山门。</p>'}</div>`
 }else if(tab==='build'){
  html=`<div class="ordForm"><label>宗名<input data-choice="name" placeholder="为宗门题名" value="${esc(state.name??'听松剑宗')}" maxlength="8" autocomplete="off"></label>
  ${select('style','宗风',options(virtues),state.style)}
  ${select('site','山门',data.open.map(m=>[m.id,m.name+' · '+m.land+'　'+m.id]),state.site)}</div>
  <p>开山后，你将带着四十名弟子落脚新洲，执掌宗印。过世或退位后由当地长老继任。</p>
  <div class="ordFoot">${p.stone?'耗一枚灵石，持有 '+p.stone+' 枚':'耗十二修为，现有 '+p.qi}${button('found','开宗立派',!data.open.length||!p.stone&&p.qi<12,'prime')}</div>`
 }else if(tab==='practice'){
  html=`<div class="ordRanks">${ranks.map((v,i)=>`<span class="${a.level===i?'now':i<a.level?'done':''}">${v}</span>`).join('')}</div>
   <div class="ordText"><small>${task.at}　·　门功 ${a.merit} / ${(a.level+1)*(a.level+2)/2}</small>
   <h2>${pupil?'晋升'+ranks[a.level+1]:task.name}</h2>
   <p>${pupil?clan.chief&&a.level===3?'本宗已有同游掌门，暂留长老之位，也可辞别师门自立。':'门功已足，领取新的门中职任。':task.desc+'。沿山门长街御剑，距目标九丈内按 G，得 '+task.gain+' 门功。'}</p>
   <small>本宗护林得 1 门功，赠药得 3 门功，助战前五次施法每次得 2 门功。</small></div>
   <div class="ordFoot">${button('return','回到山门')}${pupil?button('promote','晋升'+ranks[a.level+1],clan.chief&&a.level===3,'prime'):missionDistance(p,task)<=9?button('rite',task.name,false,'prime'):button('close','前往修行',false,'prime')}</div>`
 }else if(tab==='roster'){
  const n=garrison.hire
  html=resources+(chief?`<div class="train">${select('craft','传授',options(crafts),craft)}
   ${supply}${button('hire',n?'招收 '+n*10+' 人':garrison.held?'已点兵':garrison.guard>=26?'驻军已满':'粮灵不足',!n||army||wars,'prime')}</div>
   <small>${['优先追击残队','开战前两轮护阵','对无护阵敌军提高命中'][craft]}　·　每队耗 2 粮 1 灵，留 12 粮 8 灵作军资。</small>`:'')
  html+=`<div class="ordList roster">${garrison.roster.map(([name,w,n,ids])=>`<div>${ids?.[0]?`<button data-go="person${ids[0]}" class="inkCaptain" title="翻阅领队列传">${face(ids[0])}${esc(name)}</button>`:`<b>${esc(name)}</b>`}<span>${crafts[w]}　${n} 战</span></div>`).join('')||'<p>此处还没有驻军。</p>'}</div><small>每队一名内门弟子领九名外门弟子，名录列出领队。</small>`
 }else if(tab==='attack'){
  html=resources
  if(army)html+=`<div class="ordText"><small>已点兵 ${army.n*10} 人</small><h2>${army.name} · ${army.kind}</h2><p>按 G 引军飞往战场，接近后再按 G 下令。撤军不返还军粮与灵气。</p></div><div class="ordFoot">${button('recall','收兵回山')}${button('close','继续行军',false,'prime')}</div>`
  else if(wars)html+=`<div class="ordText"><h2>两军交锋中</h2><p>施展万剑诀或护山阵改变战局。胜负分晓后可再次点兵。</p>${button('battle','返回战场',false,'prime')}</div>`
  else if(dest){
   html+=`<div class="ordForm">${select('dest','目标',data.fronts.map(t=>[t.id,t.kind+' · '+t.name+'　'+t.enemy+'　'+t.num+'人'+(t.held?' · 交战中':'')]),dest.id)}
   <label>兵力<input aria-label="出战队数" type="range" data-choice="size" value="${cost}" min="${Math.min(cost,3)}" max="${garrison.guard}" step="1"><b id="ordCount">${cost*10} 人</b></label></div>
   <p>${dest.kind==='攻城'?'已控制灵脉。攻城若胜，将留下部分弟子驻守。':dest.kind==='复脉'?'夺回本宗灵脉，恢复当地灵气供给。':'先夺灵脉，每轮收入 '+dest.vein+' 灵。夺脉获胜后可发兵攻城。'}</p>
   <div class="ordFoot">${supply}<span>耗 ${dest.food} 粮　${dest.price} 灵</span>${button('depart',dest.held||garrison.held?'两军已动':cost<3?'至少三队':garrison.food<dest.food||clan.energy<dest.price?'粮灵不足':'御剑出征',cost<3||dest.held||garrison.held||garrison.food<dest.food||clan.energy<dest.price,'prime')}</div>`
  }else html+='<p>山河已定，暂时没有可征讨的势力。</p>'
 }else html=`<div class="ordList">${data.history.map(row=>`<div class="ordEvent"><small>第 ${row[0]} 候</small>${esc(row[3])}</div>`).join('')||'<p>近来山中安宁。</p>'}</div>`
 const title=clan?esc(clan.name):'山门择道'
 const summary=clan?ranks[a.level]+'　·　门功 '+a.merit:'散修　·　第 '+p.life+' 世'
 const leave=state.confirm==='yes'?button('leave',chief?'确认传位并离宗':'确认离宗',!!army||wars,'danger'):button('confirm',chief?'传位离宗':'辞别师门',!!army||wars)
 modal.innerHTML=`<div class="ordShell"><aside><small>${trial?'试　游　·　不存档':'问　山　·　宗籍'}</small><h2>${title}</h2>
 <p>${summary}</p>${scene}<div>${clan?data.camps.length+' 洲　'+data.mines+' 脉　'+clan.wins+' 胜':'入门修行，或自立一派'}</div></aside>
 <section><header>${flags.map(([id,name])=>button('tab'+id,name,false,id===tab?'active':'')).join('')}${button('close','关闭　T',false,'exit')}</header>
 <div class="ordBody">${html}</div>
 <div class="ordBottom"><span role="status">${esc(status||(clan?state.confirm==='yes'?'离宗后门功清零':'掌门 '+clan.master:p.oldSchool?p.oldSchool+' 已覆灭':'择一宗拜入，从外门弟子开始。'))}</span>${chief&&!army?button('return','回到山门'):''}${clan&&!army?button('vista','云上巨殿'):''}${clan?leave:''}</div></section></div>`
 const scroller=modal.querySelector('.ordList')
 if(scroller)scroller.scrollTop=prior
 function event(e){
  const choice=e.target.dataset.choice
  if(choice){
   if(e.target.value!==state[choice]){
    state[choice]=e.target.value
    if(choice==='size')modal.querySelector('#ordCount').textContent=e.target.value*10+' 人'
    if(choice==='camp'||choice==='dest'||choice==='craft')send('redraw')
   }
   return
  }
  if(e.type!=='click')return
  const b=e.target.closest('[data-order]'),op=b?.dataset.order
  if(!op||b.disabled)return
  if(op==='close')return close()
  if(op==='confirm'){state.confirm='yes';return send('redraw')}
  delete state.confirm
  if(op.startsWith('tab')){state.ordTab=op.slice(3);return send('redraw')}
  if(op==='battle')return send('sail',data.battle)
  if(op.startsWith('join'))return send('school',{move:'join',id:+op.slice(4)})
  send('school',{move:op,from:garrison?.id,craft,site:dest?.id??slot('site')?.value,kind:dest?.kind,
   n:+(slot('size')?.value||0),name:slot('name')?.value,style:+(slot('style')?.value||0),level:a?.level})
 }
 for(const ev of ['input','change','click'])modal.addEventListener(ev,event)
 return ()=>{for(const ev of ['input','change','click'])modal.removeEventListener(ev,event)}
}

