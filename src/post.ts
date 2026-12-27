import {face,item,money,escapeText as esc} from './artwork'
import {lessons} from './letters.js'
import {temper} from './lives.js'

const btn=(op,s,cls='',disabled=false)=>`<button type="button" class="${cls}" data-letter="${op}" ${disabled?'disabled':''}>${s}</button>`
const when=t=>'第 '+t+' 候'
const line=e=>`<li><time>${when(e.t)}</time><div><b>${esc(e.kind)} · ${esc(e.where)}</b>${esc(e.text)}</div></li>`
const tabs=[['inbox','来信'],['pupils','徒弟'],['memories','往事']]
function teacher(p,me){
 if(!p.kin)return ''
 if(!p.met&&!p.dead)return btn('letter:'+p.echo,'看相认的信','sealBtn')
 if(p.canRecover)return btn('inherit:'+p.id,item(3)+'接回功法　修为 +8','sealBtn')
 if(p.learned||p.dead)return ''
 return `<div class="postTeach"><b>选一门功法教给${esc(p.name)}</b>
 <small>${me.stone?'用 1 枚灵石':'用 6 点修为'}，徒弟得到 8 点修为。只能选一次。</small>
 <div>${Object.entries(lessons).map(([k,l])=>btn('teach:'+p.id+':'+k,item(({blade:0,ward:2,calm:6})[k])+`<span>${l.name}<small>${l.effect}</small></span>`,'teachArt',!me.stone&&me.qi<6)).join('')}</div></div>`
}
function replies(m,a,me){
 if(m.answer)return `<p class="postDone">${esc(m.answer)}　·　${when(m.answered)}</p>`+(m.type==='recognize'?teacher(a,me):'')
 if(m.type==='notice')return teacher(a,me)
 if(m.type==='contact')return btn('bio:'+a.id,'了解这个人','plainBtn')
 if(a.dead)return '<span>这是一封旧信，写信人已经离开了人间。</span>'
 if(m.expired)return '<span>事情已经过去了，这封信留作纪念。</span>'
 if(m.type==='ask')return !a.canJoin?'<span>现在没法收这位修士为徒了。</span>':btn('accept:'+m.id,'收下这个徒弟','sealBtn')+btn('decline:'+m.id,'婉拒','plainBtn')
 if(m.type==='recognize')return btn('recognize:'+m.id,'和徒弟相认','sealBtn')
 if(!a.met||m.type==='study')return teacher(a,me)
 if(m.type==='hurt')return btn('heal:'+m.id,item(6)+'寄一株灵草','sealBtn',!me.herb)+`<small>现有 ${me.herb} 株　·　徒弟修为 +4</small>`
 if(m.type==='choice')return btn('stay:'+m.id,'劝徒弟留下','sealBtn')+btn('leave:'+m.id,'支持徒弟离开','plainBtn')
 return ''
}
const byline=(a,t)=>`<div class="postPerson">${face(a.id)}<div><h2>${esc(a.name)}</h2><span>${esc(t)}</span></div>${btn('bio:'+a.id,'看生平','under')}</div>`
function inside(data,me,proof,choice){
 const a=data.profile,m=data.mail
 if(!a)return `<section class="postEmpty">${item(data.tab==='inbox'?8:9)}<h2>${data.tab==='pupils'?'还没有徒弟':data.tab==='memories'?'还没有往事':'暂时没有来信'}</h2><p>${data.tab==='pupils'?'可以从来信里收徒，也可以在问山史记里找还没拜师的修士。':'有人来拜师、写信或学会功法，这里就会留下记录。'}</p>${btn('tab:inbox','看看来信','sealBtn')}${btn('seek','找徒弟','plainBtn')}</section>`
 if(data.fact)return `${byline(a,a.dead?a.reason:a.school)}<h3>${esc(data.fact.kind)}</h3><ol>${line(data.fact)}</ol><div class="postReply">${btn('only:'+a.id,'只看相关来信','sealBtn')}${a.kin?btn('pupil:'+a.id,'看师徒关系','plainBtn'):''}</div>`
 if(!m)return `${byline(a,esc(a.school)+' · '+a.age+' 岁 · '+temper[a.trait])}
 <h3>${a.dead?esc(a.reason):esc(a.where)+'　·　'+a.stage}</h3>
 <div class="postMetrics"><span>${item(5)}修为 ${a.qi}</span><span>${item(3)}${a.art?lessons[a.art].name:'还没传功'}</span><span>${item(7)}${when(a.since)}拜师</span></div>
 <div class="postReply">${teacher(a,me)}${btn('only:'+a.id,'看往来信件','plainBtn')}${!a.dead?btn('visit:'+a.at,'去'+esc(a.where),'under'):''}</div>
 <h4>最近的事　${btn('all:'+a.id,'查看全部','under')}</h4><ol>${data.facts.map(line).join('')}</ol>`
 const now=m.proof.at(-1)
 const heading=m.type==='notice'?`<div class="postPerson">${item(10)}<div><h2>师门记录</h2><span>${when(m.t)}</span></div>${btn('bio:'+a.id,'看生平','under')}</div>`:byline(a,'从'+now.where+'寄出　·　'+when(m.t)+'　·　第 '+m.life+' 世')
 const confirm=choice&&choice.split(':')[0]==='teach'
 return `${heading}
 <div class="postText"><h3>${esc(m.title)}</h3><p>${esc(m.words)}</p></div>
 <div class="postReply">${confirm?confirmRow(choice,me):replies(m,a,me)}${m.next?btn('bio:'+m.next.id,face(m.next.id,'portraitTiny')+'看徒孙'+esc(m.next.name)+'的生平','under'):''}</div>
 <div class="proofTitle">${btn('proof',item(10)+(proof?'收起记录':'查看当时的记录')+'　'+m.proof.length+' 条','under')}${a.kin?btn('pupil:'+a.id,'徒弟详情','under'):''}${!m.read?btn('read:'+m.id,'标为已读','under'):''}</div>
 ${proof?`<ol class="proofData">${m.proof.map(line).join('')}</ol>`:''}`
}
function confirmRow(choice,me){
 return `<div class="postCheck">用 ${me.stone?'1 枚灵石':'6 点修为'}教《${lessons[choice.split(':')[2]].name}》？确定后不能换。${btn('ok','确认传授','sealBtn')}${btn('cancel','再想想','plainBtn')}</div>`
}
export function mailbox(sync,send,show,close,trial,waitYears){
 let q:any={},request=0,data:any,choice='',proof=false,change=true
 const reset=(id=0)=>{
  data=null;q={tab:id?'pupils':'inbox',id,page:0,by:0};request++;choice='';proof=false;change=true
 }
 const ask=(tab,id=0,by=0,page=0)=>{
  request++;q={tab,id,page,by};proof=false;change=true;choice='';sync()
 }
 const receive=r=>{
  if(!r||r.request!==request)return false
  data=r;q.id=r.selected;q.page=r.page
  return true
 }
 function render(modal,me,status,again){
  const was=modal.querySelector('.postBody'),left=modal.querySelector('.postRows')
  const y=change?0:was?.scrollTop||0,x=change?0:left?.scrollTop||0
  const focused=(document.activeElement as HTMLElement)?.dataset?.letter
  modal.className='postBox'
  const top=`<header><div class="postTitle">${item(9)}师徒</div><nav>${tabs.map(([id,t])=>`<button data-letter="tab:${id}" aria-pressed="${q.tab===id}">${t}</button>`).join('')}</nav><div class="postEnd"><small>第 ${me.life} 世</small>${btn('close','×','postClose')}</div></header>`
  if(!data)modal.innerHTML=top+'<p>正在取信…</p>'
  else{
   const pg=data.page,max=Math.ceil(data.total/data.limit)
   const list=data.rows.map(r=>`<button class="postRow" aria-current="${data.selected===r.id}" data-letter="row:${r.id}">${r.name==='师门记录'?item(10):face(r.person)}<span><strong>${esc(r.name)}${r.unread?'<i aria-label="未读"></i>':''}</strong>${r.t!=null?`<time>${when(r.t)}</time>`:''}<em>${esc(r.title)}</em></span></button>`).join('')
   const right=inside(data,me,proof,choice)
   modal.innerHTML=top+`<div class="postDesk">
   <aside>${q.tab==='inbox'&&me&&data.total>1?btn('allRead:0','全部标为已读','allRead'):''}${q.by?btn('tab:'+q.tab,'显示所有人的记录','under'):''}<div class="postRows">${list||'<p>暂无记录</p>'}</div>
   <div class="postStrip">${btn('prev','上一页','',!pg)}<span>${max?pg+1:0} / ${max}</span>${btn('next','下一页','',pg+1>=max)}</div></aside>
   <section class="postBody" tabindex="0">${q.tab==='pupils'&&choice?confirmRow(choice,me):right}</section>
   </div><footer>${trial&&location.hash==='#letters'?btn('wait','推演 4 年 · 现在第 '+data.tick+' 候','timeTravel'):''}<div role="status">${esc(status)||(trial?'独立试游 · 不影响正式存档':q.tab==='pupils'?'最多同时带三位徒弟。':'来信和师徒经历会保存在这份存档里。')}</div>${money(me)}</footer>`
   modal.querySelector('.postBody').scrollTop=y
   modal.querySelector('.postRows').scrollTop=x
   if(change)modal.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
   if(focused)modal.querySelector('[data-letter="'+focused+'"]')?.focus({preventScroll:true})
   const closeButton=modal.querySelector('.postClose')
   closeButton.setAttribute('aria-label','关闭师徒面板')
   change=false
  }
  const run=e=>{
   const value=e.target.closest('[data-letter]')?.dataset.letter
   if(!value)return
   let [op,id]=value.split(':')
   if(op==='close')return close()
   if(op==='wait'){
    if(!trial)return
    waitYears();return ask('inbox')
   }
   if(op==='tab')return ask(id)
   if(!data)return
   if(op==='bio')return show('annals',+id)
   if(op==='seek')return show('annals',-1)
   if(op==='visit')return send('sail',id)
   if(op==='row')return ask(q.tab,+id,q.by,q.page)
   if(op==='prev'||op==='next')return ask(q.tab,0,q.by,q.page+(op==='prev'?-1:1))
   if(op==='letter')return ask('inbox',+id)
   if(op==='only')return ask('inbox',0,+id)
   if(op==='all')return ask('memories',0,+id)
   if(op==='pupil')return ask('pupils',+id)
   if(op==='proof'){proof=!proof;again();if(proof)modal.querySelector('.proofData')?.scrollIntoView({block:'nearest'});return}
   if(op==='teach'||op==='cancel'){
    choice=op==='cancel'?'':value;again();modal.querySelector('.postCheck')?.scrollIntoView({block:'nearest'});return
   }
   if(op==='ok'){
    const [,person,art]=choice.split(':');choice=''
    if(art)send('mail',{move:'teach',id:+person,art})
    return
   }
   send('mail',{move:op,id:+id})
  }
  modal.addEventListener('click',run)
  return ()=>modal.removeEventListener('click',run)
 }
 return {reset,receive,render,ask,query:()=>({...q,request,stamp:data?.request===request?data.stamp:''})}
}
