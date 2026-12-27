import {face,item} from './artwork'
// Shared annals. Only the requested page is sent to the reader.
const esc=(s:any)=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const control=(cmd:string,title:string,cls='',off=false)=>`<button type="button" class="${cls}" data-ink="${cmd}" ${off?'disabled':''}>${title}</button>`
const label=(s:string)=>`<i class="inkSeal">${esc(s)}</i>`
// Preserve the original save. Render older chronicles in everyday language.
const plain=text=>String(text??'').replace(/^(.+?)者，(.+?)人也。/,'$1来自$2。')
 .replace('本宗灵脉旁落','宗门失去了当地灵脉').replace('遂与','然后和').replace('决裂，去','闹翻，离开了')
 .replace(/同队有(\d+)人从之。/g,'有 $1 个队友跟着离开。').replace('独去，无从者。','没人跟着离开。')
 .replace('少一队守卒','少了一队守军').replace('初载，已在','开始记录时已经在').replace('初载，主','开始时管理').replace('门事。','的事务。')
 .replace('遂为散修','成了散修').replace('破境入','突破到了').replace('潜修既久','努力练了一段时间').replace('始得亲授','开始跟着师父学习')
 .replace('修为已不在师下，不肯受制','觉得自己已经赶上师父，不想再受管束').replace('一役负伤','的战斗中受了伤')
 .replace('，渐生去意','，开始考虑离开').replace('，与同门争先失意','，在同门面前受了挫')
 .replace('一石一诺，录于门牒。','这份人情记下了。').replace('其人记之，未尝忘也。','对方一直记得。')
 .replace('负剑出走','离开了师门').replace('相契，结为道友','成了朋友')
const verse=text=>esc(plain(text))
const date=(t:number)=>'第'+t+'候'
export function whisper(e,fold,echo){
 if(!e)return ''
 const parts=plain(e.text).split('。').filter(Boolean)
 let text=parts[0]+'。'
 for(const phrase of parts.slice(1)){if((text+phrase).length>54)break;text+=phrase+'。'}
 if(e.kind==='覆灭'&&parts.length>1)text=parts[parts.length-1]+'。'
 return `<button class="inkNotice"  data-go="annals" aria-label="读问山史记，按 U 展开">
 <span><kbd>U</kbd>问山史记<small>${echo?'前缘未了 '+echo:date(e.t)}</small></span>
 ${fold?'':`<strong>${esc(e.title)}</strong><em>${esc(text)}</em>`}</button>
 <button class="inkFold" data-go="foldInk" aria-expanded="${!fold}" title="${fold?'展开纪事':'折起纪事'}" aria-label="${fold?'展开纪事':'折起纪事'}"><svg viewBox="0 0 18 18"><path d="M3 9h12${fold?'M9 3v12':''}" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></button>`
}
const scrollTitle=(type,text)=>`<div class="inkLabel">${label(type)} <span>${esc(text)}</span></div>`
function chapter(e){
 if(!e)return '<p class="inkEmpty">没有找到这条记录。</p>'
 return `${scrollTitle(e.kind,(e.dates||date(e.t))+(e.place?'　·　'+e.place:''))}
  <h2>${esc(e.title)}</h2>
  <p class="inkText">${verse(e.text)}</p>
  ${e.comment?`<blockquote><b>回头看</b>${verse(e.comment)}</blockquote>`:''}
  <div class="inkLinks">
   ${e.name?control('person:'+e.who,face(e.who,'miniFace')+'读《'+esc(e.name)+'列传》','inkGold'):''}
   ${e.master?control('person:'+e.head,'掌门 · '+esc(e.master),'inkLink'):''}
   ${e.at?control('visit:'+e.at,'御剑赴'+esc(e.place),'inkLink'):''}
  </div>
  ${e.events?.length?`<h3>宗门往事</h3><div class="inkEvents">${e.events.map(([t,k,line])=>`<div><time>${date(t)}</time><span>${verse(line)}</span></div>`).join('')}</div>`:''}
  ${e.related.length?`<h3>之前发生的事</h3><div class="inkEvents">${e.related.map(r=>control('entry:'+r.id,`<time>${date(r.t)}</time><span>${esc(r.title)}</span>`)).join('')}</div>`:''}`
}
function biography(a,me,confirm){
 if(!a)return '<p class="inkEmpty">没找到这个人，试试换个关键词。</p>'
 const adult=a.alive&&a.age>=16
 return `${scrollTitle('列传',a.sect+'　·　'+a.role+'　·　'+a.place)}
  ${a.age>=16?face(a.id,"bioFace"):item(9,"bioFace")}<h2>${esc(a.name)}<small>${a.age} 岁　·　${esc(a.stage)}　·　${esc(a.trait)}</small></h2>
  <p class="inkText">${verse(a.lead)}${a.art?'学会了《'+esc(a.art)+'》。':''}</p>
  <div class="inkKin">${a.links.map(([k,n,id,state])=>control('person:'+id,`<small>${k}</small> ${esc(n)}${state?'（故）':''}`,'',!id)).join('')}</div>
  <div class="inkLinks">
  ${a.pupil?`<button class="inkGold" data-go="pupil${a.id}">${item(8)}查看师徒关系</button>`:a.eligible?control('invite:'+a.id,item(9)+'收为徒弟','inkGold'):''}
  ${adult&&!a.bound?control('offer:'+a.id,item(4)+'赠一枚灵石','inkGold',me.stone<1)+control('take:'+a.id,item(5)+'夺六点修为','inkLink',a.qi<6):''}
  ${a.bound?control('tab:ties','查阅旧缘','inkGold'):''}
  ${a.clan?control('house:'+a.clan,'查宗门世家','inkLink'):''}
  ${control('visit:'+a.at,'赴'+esc(a.place),'inkLink')}
  </div>
  ${confirm?`<div class="inkConfirm"><span>${confirm.startsWith('invite')?'确认收下'+esc(a.name)+'？同时最多带三位徒弟。':confirm.startsWith('offer')?'给对方一枚灵石，帮对方增加 12 点修为。下辈子你能收到功法。':'抢走对方 6 点修为。下辈子想加入这个宗门，要先还清。'}</span>${control('agree','确定','inkGold')+control('cancel','取消')}</div>`:''}
  ${a.kin?.length?`<details class="inkTeam"><summary>同队九人</summary>${a.kin.map(([id,n])=>control('person:'+id,esc(n),'inkLink')).join('')}</details>`:''}
  <h3>经历</h3>
  <div class="inkEvents">${a.events.map(([t,line])=>`<div><time>${date(t)}</time><span>${verse(line)}</span></div>`).join('')}</div>`
}

function legacy(data,me){
 const pending=data.rows.filter(e=>!e.closed)
 return `${scrollTitle('前缘','第'+me.life+'世　·　'+me.name)}
 <h2>前世结下的缘分</h2>
 <p class="inkText">${data.rows.length?(pending.length?'还有 '+pending.length+' 段前缘没有了结。这辈子结下的缘分，转世以后就能处理。':'以前的恩怨都处理好了。'):'你还没有跟谁结下缘分。打开列传给修士送灵石，或帮他们守城，对方都会记得。'}</p>
 ${!data.rows.length?control('tab:lives','寻访故人','inkGold'):''}
 ${data.rows.map(e=>`<section class="inkBond"><div>${label(e.sign>0?'恩':'怨')}　${e.known?control('person:'+e.person,esc(e.name),'inkLink'):esc(e.name)}　<span>${esc(e.school)}　·　第${e.life}世　${date(e.t)}</span></div>
 <p>${esc(e.reason)}</p>
 ${e.closed?'已由'+esc(e.resolver)+'了结':e.past?control('resolve:'+e.person+':'+e.uid,e.sign>0?'受赠诀　修为 +12':'解旧怨　修为 −6','inkGold',e.sign<0&&me.qi<6)+(e.sign<0?'　还清前，暂不能拜入此宗。':''):e.sign>0?'转世后可以领取对方送的功法。':'下辈子想加入这个宗门，要先还 6 点修为。'}</section>`).join('')}`
}
const titles=[['world','本纪'],['houses','世家'],['lives','列传'],['ties','前缘']]
const filters=[['all','天下'],['free','能收徒'],['chief','掌门'],['sect','同门'],['rebel','离门'],['dead','故人']]
const newView=(tab='world',id=0)=>({tab,id,term:'',offset:0,group:'all'})
export function reader(sync,send,trial){
 let q=newView(),request=0,data,confirm='',stack=[],dirty=false,scheduled,turnPage=false
 function ask(view,mem=false){
  if(mem){stack.push({...q});if(stack.length>18)stack.shift()}
  else stack=[]
  turnPage=q.tab!==view.tab||q.offset!==view.offset||q.group!==view.group||q.term!==view.term
  q=view;request++;confirm='';dirty=true
  clearTimeout(scheduled);sync()
 }
 function reset(tab='world',id=0){
  data=null;q=newView(tab,id===-1?0:id);if(id===-1)q.group='free'
  request++;confirm='';dirty=true;stack=[];turnPage=true
 }
 function receive(reply){
  if(!reply||reply.request!==request)return false
  if(q.offset!==reply.offset){q.offset=reply.offset;turnPage=true}
  if(reply.focus)q.id=reply.focus.id
  if(reply.person)q.id=reply.person.id
  data=reply
  return true
 }
 function render(modal,me,close,status){
  const old=modal.querySelector('.inkIndex'),previous=modal.querySelector('.inkBody')
  const active=document.activeElement as HTMLElement
  const wasSearch=active?.id==='inkSearch',value=wasSearch?(active as HTMLInputElement).value:''
  const from=wasSearch?(active as HTMLInputElement).selectionStart:0
  const left=old?.scrollTop||0,top=dirty?0:previous?.scrollTop||0
  const focus=active?.dataset?.ink
  modal.className='inkBook'
  const tab=q.tab,world=tab==='world',houses=tab==='houses',ties=tab==='ties'
  const tabs=titles.map(([key,t])=>`<button data-ink="tab:${key}" aria-pressed="${tab===key}">${t}${key==='ties'&&data?.echo?' · '+data.echo:''}</button>`).join('')
  const head=`<header><div class="inkBrand">问山史记${label(trial?'试读':'卷宗')}</div>
   <nav aria-label="史书篇目">${tabs}</nav><div class="inkTools"><small>${data?date(data.tick):''}</small><button aria-label="合上史记" data-ink="close">×</button></div></header>`
  if(!data)modal.innerHTML=head+'<p class="inkEmpty">正在翻页…</p>'
  else{
   const index=ties?`<div class="inkSelf"><strong>${esc(me.name)}</strong><p>第 ${me.life} 世</p><span>修为　${me.qi}<br>灵石　${me.stone}<br>未了前缘　${data.echo}</span></div>`:`
   <div class="inkFind"><input type="search" id="inkSearch" autocomplete="off" maxlength="18" aria-label="搜寻史册" value="${esc(wasSearch?value:q.term)}" placeholder="${world?'搜寻人名、宗门或洲名':'搜寻道号、宗门或洲名'}">
    ${tab==='lives'?`<div>${filters.map(([key,t])=>`<button data-ink="group:${key}" aria-pressed="${q.group===key}">${t}</button>`).join('')}</div>`:''}</div>
   <div class="inkIndex">${data.rows.map(e=>`<button data-ink="row:${e.id}" aria-current="${e.id===q.id}">${tab==='lives'?(e.young?item(9,'inkFace'):face(e.id,'inkFace')):tab==='houses'?item(14,'inkFace'):''}<span>${world?verse(e.title):esc(e.name)}</span><small>${esc(world?date(e.t)+'　'+e.kind:e.sub)}</small></button>`).join('')||'<p>本页没有条目</p>'}</div>
   <div class="inkPage">${control('prev','上页','',!q.offset)}<span>${data.total?Math.floor(q.offset/data.limit)+1:0} / ${Math.ceil(data.total/data.limit)}</span>${control('next','下页','',q.offset+data.limit>=data.total)}</div>`
   modal.innerHTML=head+`<div class="inkDesk"><aside>${index}</aside>
    <section class="inkBody" tabindex="0" aria-label="卷文">${stack.length?control('back','回上篇','inkBack'):''}${world||houses?chapter(data.focus):ties?legacy(data,me):biography(data.person,me,confirm)}</section></div>
    <footer><span role="status">${esc(status)||(trial?'试读进度不影响正式世界':'大家看到的是同一段历史')}</span><span>${ties?'':world?'本纪　'+data.total+' 则':houses?'世家　'+data.total+' 宗':'列传　'+data.total+' 人'}　　U　关闭</span></footer>`
   const list=modal.querySelector('.inkIndex')
   if(list)list.scrollTop=turnPage?0:left
   modal.querySelector('.inkBody').scrollTop=top
   if(wasSearch){
    const field=modal.querySelector('#inkSearch')
    field?.focus({preventScroll:true});field?.setSelectionRange(from,from)
   }else if(focus)Array.from(modal.querySelectorAll('button')).find((b:HTMLButtonElement)=>b.dataset.ink===focus)?.['focus']({preventScroll:true})
   if(dirty)list?.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
   dirty=false;turnPage=false
  }
  const run=(ev)=>{
   const action=ev.target.closest('button')?.dataset.ink
   if(!action)return
   const [op,k,prior]=action.split(':')
   if(op==='close'){close();return}
   if(!data)return
   if(op==='tab')ask(newView(k))
   if(op==='group')ask({...newView('lives'),group:k})
   if(op==='house')ask(newView('houses',+k),true)
   if(op==='person')ask(newView('lives',+k),true)
   if(op==='entry')ask(newView('world',+k),true)
   if(op==='row')ask({...q,id:+k})
   if(op==='next'||op==='prev')ask({...q,offset:q.offset+(op==='next'?1:-1)*data.limit,id:0})
   if(op==='back'&&stack.length){const view=stack.pop(),memory=stack;ask(view);stack=memory}
   if(op==='visit')send('sail',k)
   if(op==='resolve')send('ink',{move:'resolve',id:+k,from:+prior})
   if(op==='invite'||op==='offer'||op==='take'||op==='cancel'){
    confirm=op==='cancel'?'':action;send('redraw')
    modal.querySelector('.inkConfirm')?.scrollIntoView({block:'nearest'})
   }
   if(op==='agree'&&confirm){
    const [move,id]=confirm.split(':');confirm=''
    send(move==='invite'?'mail':'ink',{move,id:+id})
   }
  }
  const search=ev=>{
   if(ev.target.id!=='inkSearch'||ev.isComposing)return
   clearTimeout(scheduled)
   scheduled=setTimeout(()=>ask({...q,term:ev.target.value.trim(),offset:0,id:0}),180)
  }
  modal.addEventListener('input',search)
  modal.addEventListener('click',run)
  return ()=>{modal.removeEventListener('click',run);modal.removeEventListener('input',search)}
 }
 return {reset,receive,render,leave:()=>clearTimeout(scheduled),query:()=>({...q,request,stamp:dirty?'':data?.stamp})}
}
