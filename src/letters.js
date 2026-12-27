// Private, durable correspondence. All facts are snapshots of committed state.
// A letter points backward into this ledger and never reads today's state to
// rewrite yesterday's story. A soul is stable, an incarnation is not.
import {plan} from './geography.js'
import {realms} from './land.js'
const place=k=>plan(...k.split(',').map(Number)).name
const root=p=>p.soul||p.uid
const alive=(w,id)=>w.ink.people[id]
const actor=(w,id)=>alive(w,id)||w.ink.dead[id]
const age=(w,a)=>Math.max(0,Math.floor(((a.end??w.tick)-a.born)/4))
const owner=(w,p)=>w.ink.lineages?.[root(p)]
const own=(w,a)=>a.guide&&w.ink.lineages?.[a.guide]
const fail=msg=>({ok:false,msg})
const success=msg=>({ok:true,msg})
const tone=['这事我想先告诉你。','这次我想自己试试。','你那边还好吗？','我不太会写信，就说到这儿。','等你有空，我还想跟你聊聊修炼的事。','我有自己的打算，也想听听你怎么说。']
export const lessons={
 blade:{name:'听风剑法',effect:'每年多练出 1 点修为'},
 ward:{name:'回风护身诀',effect:'能挡住一次致命战伤'},
 calm:{name:'静心诀',effect:'每年减少 2 点离门意愿'}
}
const student=(f,id)=>f.pupils[id]
const mark=f=>++f.rev
function record(w,f,a,kind,text,values={}){
 const e={id:f.events.length+1,t:w.tick,person:a.id,name:a.name,at:a.site,where:place(a.site),kind,text,...values}
 f.events.push(e);mark(f)
 return e
}
function send(f,e,type,title,words,refs=[]){
 // references are in the same private ledger and include the trigger.
 if(f.letters.at(-1)?.event===e.id&&f.letters.at(-1)?.type===type)return
 const ref=[...new Set([...refs.filter(Boolean),e.id])]
 if(!ref.every(id=>f.events[id-1]?.person===e.person))throw Error('来信缺少记录')
 const letter={id:f.letters.length+1,event:e.id,ref,person:e.person,t:e.t,type,title,words,uid:f.uid,life:f.life}
 f.letters.push(letter);mark(f)
 return letter
}
const activeCount=(w,f)=>Object.keys(f.pupils).filter(id=>alive(w,id)).length
// Someone the player has personally affected can write back about the
// actual exchange even if they never became a disciple.
export function contact(w,p,a,bond){
 const f=owner(w,p)
 if(!f||a.end!=null||!bond)return
 const e=record(w,f,a,bond.sign>0?'帮助':'冲突',bond.reason,{sign:bond.sign,sourceLife:p.uid})
 const lead=bond.sign>0?'这次谢谢你。':'这件事我还记着。'
 const words=bond.reason.replace(p.name,'你').replace(a.name,'我')
 const extra=bond.sign<0?'等你愿意和解时，我们再聊。':a.trait===3?'我不太会说客气话。':'以后有机会，我也想帮你一把。'
 send(f,e,'contact',lead,p.name+'，'+lead+'\n\n'+words+' '+extra,[student(f,a.id)?.start])
}
function suitable(w,a){
 return !!(a&&a.end==null&&!a.guide&&!a.master&&!a.art&&!a.rebel&&a.rank<=1&&age(w,a)>=16&&w.ink.heads[a.sect]!==a.id)
}
function motive(w,a){
 const r=w.cells[a.site]
 if(a.sect&&r.keeper!==a.sect)return '我们没守着这里的灵脉，我想多学点自保的本事。'
 if(r.food<14)return '这里的粮食不多了，我想早点学会独当一面。'
 return ['我想学点能护住身边人的本事。','我不想一直跟在别人后面。','我想学点能帮上别人的本事。','我平时一个人练，想找人帮我看看哪里不对。','我想知道，怎么练才能再往前走一步？','我想试试别的练法。'][a.trait]
}
function propose(w,f,force=false){
 if(!f||f.retired||(!force&&w.tick<(f.again||0))||activeCount(w,f)>=3)return
 const last=f.letters[f.pending-1]
 if(last&&!last.answer&&suitable(w,alive(w,last.person)))return
 if(!force&&Object.keys(f.pupils).some(id=>alive(w,id)))return
 // Candidates with a teacher, enemies and people already declined are out.
 // Temperament, access to a vein, progress and prior kindness affect interest.
 let best=-1,pick
 const past=new Set(f.letters.filter(e=>e.type==='ask').map(e=>e.person))
 const good=new Set(),bad=new Set()
 for(const e of w.ink.bonds[f.soul]||[])if(!e.closed)(e.sign>0?good:bad).add(e.person)
 for(const a of Object.values(w.ink.people)){
  if(!suitable(w,a)||past.has(a.id)||bad.has(a.id))continue
  const r=w.cells[a.site],taste=[2,3,2,-1,4,1][a.trait]
  const score=taste+(a.sect&&a.sect!==r.keeper?2:0)+(a.rank?0:3)+(a.sect===f.sect&&a.sect?4:0)+(good.has(a.id)?8:0)+a.qi*.08+Math.sin(a.id*31+f.soul*77+w.tick)
  if(score>best){pick=a;best=score}
 }
 f.again=w.tick+12
 if(!pick)return
 const a=pick,stage=realms[a.rank],at=place(a.site)
 const e=record(w,f,a,'求师',a.name+'在'+at+'，'+age(w,a)+' 岁，练到了'+stage+'，有 '+a.qi+' 点修为，暂时没有师父。'+(w.cells[a.site].food<14?'当地存粮只有 '+w.cells[a.site].food+'。':'')+(a.sect&&w.cells[a.site].keeper!==a.sect?'当地灵脉不归本宗管理。':''),{stage,age:age(w,a),qi:a.qi,food:w.cells[a.site].food,sect:a.sect,keeper:w.cells[a.site].keeper})
 const m=send(f,e,'ask','你愿意教我吗？','我叫'+a.name+'，住在'+at+'。我练到了'+stage+'，还没有师父。\n\n'+motive(w,a)+'你愿意收我当徒弟吗？')
 f.pending=m.id
}
export function enterLine(w,p,reborn=false){
 if(!p?.uid||p.dead)return
 const lines=w.ink.lineages??={}
 const soul=root(p)
 const f=lines[soul]??={soul,rev:0,pupils:{},letters:[],events:[],lives:[],skills:{}}
 if(f.uid!==p.uid){
  f.uid=p.uid;f.name=p.name;f.life=p.life;f.retired=false
  f.lives.push({name:p.name,uid:p.uid,life:p.life,t:w.tick})
  mark(f)
 }
 f.sect=p.school?.id||0
 if(reborn)for(const link of Object.values(f.pupils)){
  const a=alive(w,link.id)
  if(!a||link.met===p.uid||link.asked===p.uid)continue
  link.asked=p.uid
  const proof=f.events[(link.lesson||link.start)-1],mentor=link.teacher
  const event=record(w,f,a,'转世',mentor+'转世后，这一世叫'+p.name+'。'+a.name+'还记得当年拜师的事。',{before:link.master,after:p.uid,proof:proof.id})
  const shared=link.lesson?'你教我的《'+proof.method+'》，我还记得。':'第 '+proof.t+' 候，你收我当徒弟的时候，我在'+proof.where+'。'
  const news=f.events.findLast(x=>x.person===a.id&&x.id>proof.id&&x.id<event.id&&x.report)
  const msg=p.name+'，你以前叫'+mentor+'，是我的师父。\n\n'+shared+(news?'\n'+(news.kind==='传给下一代'?'后来，':'')+news.report:'')+'\n\n你这辈子还愿意认我这个徒弟吗？'
  send(f,event,'recognize','师父，我认出你了',msg,[link.start,proof.id,news?.id])
 }
 propose(w,f)
}
export function endLine(w,p){
 const f=owner(w,p)
 if(f&&!f.retired&&p.dead){
  f.retired=true
  const l=f.lives.at(-1)
  l.end=w.tick;l.reason=p.dead;mark(f)
 }
}
export function deliver(w){
 if(!w.ink?.lineages)return
 for(const f of Object.values(w.ink.lineages))propose(w,f)
}
// Called from the exact transition (including battles between council ticks).
export function reportLife(w,a,kind,fact,report,opts={}){
 const f=own(w,a)
 if(!f)return
 const link=student(f,a.id)
 if(!link)return
 const e=record(w,f,a,kind,fact,{report,...opts.details})
 if(opts.silent)return
 if(opts.ended){
  send(f,e,'notice',a.name+(a.why==='渡劫飞升'?'飞升了':'去世了'),fact+(link.lesson?' 你教过的《'+f.events[link.lesson-1].method+'》和以前的信都保存下来了。':''),[link.start,link.lesson])
  return
 }
 const kindOf=opts.ask||'news'
 if(kindOf==='news'&&!opts.important&&w.tick<(link.next||0))return
 if(kindOf!=='news'&&w.tick<(link[kindOf]||0))return
 link.next=w.tick+4
 if(kindOf!=='news')link[kindOf]=w.tick+12
 const evidence=link.lesson&&f.events[link.lesson-1]
 const recall=evidence&&kind==='突破'?evidence:kind==='离门'&&link.advice?f.events[link.advice-1]:kind==='参战'&&link.heal?f.events[link.heal-1]:null
 const memory=recall?(recall.kind==='传功'?'你教过我的《'+recall.method+'》，我一直记着。':recall.kind==='回信'?'我记得你在第 '+recall.t+' 候'+(recall.stay?'劝我留下。':'支持我离开。'):'谢谢你上次寄来的灵草。'):''
 const start=f.events[link.start-1]
 const time=kind==='突破'&&w.tick>start.t?'从拜师到现在，已经过了 '+(w.tick-start.t)+' 候。':''
 const words=kindOf==='hurt'?'你手头有灵草吗？能寄一株给我吗？':kindOf==='choice'?'我在想要不要离开这里。你会劝我留下，还是让我走？':kind==='传给下一代'?'当初是你教我，现在也轮到我教别人了。':kind==='突破'?time:tone[a.trait]
 send(f,e,kindOf,opts.title||kind,(link.met===f.uid?'师父，':'')+report+'\n\n'+memory+words,[link.start,kind==='传给下一代'&&link.lesson,recall?.id])
}
export function passOn(w,m,a){
 if(!m.art||a.art)return
 a.art=m.art;a.taughtBy=m.id
 a.events.push([w.tick,m.name+'把《'+lessons[m.art].name+'》教给了我。',m.id])
 reportLife(w,m,'传给下一代',m.name+'教会了'+a.name+'《'+lessons[m.art].name+'》。','我把《'+lessons[m.art].name+'》教给了'+a.name+'。',{important:true,silent:!!m.reportedArt,details:{to:a.id,art:a.art},title:'我把功法传下去了'})
 m.reportedArt=true
}
export function described(w,p,id){
 const f=owner(w,p),link=f?.pupils[id],a=actor(w,id)
 return {pupil:!!link,eligible:!!(f&&suitable(w,a)&&activeCount(w,f)<3),art:a?.art?lessons[a.art]?.name:'',master:a?.guide?w.ink.lineages[a.guide]?.pupils[id]?.teacher:''}
}
export function letterAction(w,p,v){
 const f=owner(w,p)
 if(!f||p.dead||p.race||!v||!Number.isSafeInteger(v.id))return fail('现在还不能回信')
 const m=f.letters[v.id-1],move=v.move
 if(move==='allRead'){for(const x of f.letters)x.read=true;mark(f);return success('都已标成已读')}
 if(move==='read'&&m){if(!m.read){m.read=true;mark(f)}return success('')}
 const independent=['teach','invite','inherit'].includes(move)
 if(!independent&&(!m||m.answer))return fail('这封信已经处理过了')
 const id=independent?v.id:m.person,a=actor(w,id),link=student(f,id)
 const answer=(msg)=>{
  if(!independent){m.answer=msg;m.answered=w.tick;m.read=true}
  mark(f);return success(msg)
 }
 if(move==='inherit'){
  if(!link?.lesson||link.master===p.uid||link.returned||(a?.end==null&&link.met!==p.uid))return fail('还不能接回这门功法')
  link.returned=p.uid;p.qi+=8
  const method=f.events[link.lesson-1].method
  f.skills[link.lesson]={method,t:w.tick,by:a.name}
  record(w,f,a,'接回功法',p.name+'接回了传给'+a.name+'的《'+method+'》，修为增加了 8 点。',{source:link.lesson})
  return answer('接回《'+method+'》，修为 +8')
 }
 if(!a||a.end!=null)return fail('这位修士已经离开人间，信还在，不能再回了')
 if(move==='accept'||move==='invite'){
  if(move==='accept'&&m.type!=='ask')return fail('这封信不是拜师申请')
  if(!suitable(w,a))return fail('对方已经有师父，或不再需要拜师了')
  if(activeCount(w,f)>=3)return fail('同时最多带三位徒弟')
  if(move==='invite'&&f.pending&&f.letters[f.pending-1]?.person===id){
   const offer=f.letters[f.pending-1]
   if(!offer.answer){offer.answer='收为徒弟';offer.read=true;offer.answered=w.tick}
  }
  a.guide=f.soul;a.bound=1
  const e=record(w,f,a,'拜师',p.name+'收下了'+a.name+'。当时'+a.name+'在'+place(a.site)+'，'+age(w,a)+' 岁，'+realms[a.rank]+'期，有 '+a.qi+' 点修为。',{master:p.uid,life:p.life,rank:a.rank,age:age(w,a),qi:a.qi})
  f.pupils[id]={id,start:e.id,master:p.uid,teacher:p.name,met:p.uid}
  a.events.push([w.tick,'我拜了'+p.name+'为师。'])
  w.ink.serial++
  send(f,e,'study','第一堂课学什么？','师父，我是'+a.name+'。我在'+e.where+'。现在我练到了'+realms[a.rank]+'，有 '+a.qi+' 点修为。\n\n'+['我想学会保护同伴。','我想把剑练得更快。','我希望能平平安安地回来。','我习惯自己慢慢练。','我很想早点突破。','我不喜欢被人管，但你的建议我愿意听。'][a.trait]+'你觉得我先学哪一门好？',move==='accept'?[m.event]:[])
  return answer('收下了'+a.name+'，可以教第一门功法了')
 }
 if(move==='decline'&&m.type==='ask'){f.again=w.tick+2;return answer('婉拒了拜师请求')}
 if(!link||a.guide!==f.soul)return fail('没有这段师徒关系')
 if(move==='recognize'&&m.type==='recognize'&&m.uid===p.uid&&link.met!==p.uid){
  link.met=p.uid
  const e=record(w,f,a,'相认',p.name+'认出了徒弟'+a.name+'。',{uid:p.uid,proof:m.event})
  a.events.push([w.tick,'我和转世后的师父'+p.name+'相认了。']);w.ink.serial++
  return answer('你和'+e.name+'相认了')
 }
 if(link.met!==p.uid)return fail('先回信和徒弟相认')
 if(move==='teach'){
  if(link.lesson||a.art||typeof v.art!=='string'||!Object.hasOwn(lessons,v.art))return fail('这门传承已经定下来了')
  if(p.stone<1&&p.qi<6)return fail('需要 1 枚灵石或 6 点修为')
  const cost=p.stone?'1 枚灵石':'6 点修为'
  if(p.stone)p.stone--;else p.qi-=6
  const method=lessons[v.art].name
  a.art=v.art;a.qi+=8
  const e=record(w,f,a,'传功',p.name+'用'+cost+'把《'+method+'》教给'+a.name+'，徒弟增加了 8 点修为。',{method,art:v.art,master:p.uid,qi:a.qi,stage:realms[a.rank]})
  link.lesson=e.id
  a.events.push([w.tick,'师父'+p.name+'教会了我《'+method+'》。']);w.ink.serial++
  const study=f.letters.find(x=>x.person===id&&x.type==='study')
  if(study){study.answer='教了《'+method+'》';study.read=true;study.answered=w.tick}
  send(f,e,'news','我学会了《'+method+'》','师父，刚才你教我的《'+method+'》，我学会了。\n\n我现在有 '+a.qi+' 点修为，境界是'+realms[a.rank]+'。'+tone[a.trait],[link.start])
  return answer('已传授《'+method+'》')
 }
 if(!['hurt','choice'].includes(m.type)||w.tick-m.t>12)return fail('现在已经过了回信的时机')
 if(m.type==='hurt'&&move==='heal'){
  if(!p.herb)return fail('需要一株灵草')
  p.herb--;a.grief=Math.max(0,(a.grief||0)-3);a.qi+=4
  const e=record(w,f,a,'寄药',p.name+'给'+a.name+'寄了一株灵草，徒弟增加了 4 点修为。',{source:m.event})
  link.heal=e.id
  a.events.push([w.tick,'师父寄来了一株灵草，修为增加了 4 点。']);w.ink.serial++
  return answer('寄出了一株灵草')
 }
 if(m.type==='choice'&&['stay','leave'].includes(move)&&a.reason&&a.choiceAt===m.t&&a.sect&&a.sect===f.events[m.event-1].sect&&!a.rebel){
  const stay=move==='stay'
  a.grief=stay?0:Math.min(18,(a.grief||0)+7)
  if(stay)delete a.reason
  const word=stay?'劝徒弟留下':'支持徒弟离开'
  link.advice=record(w,f,a,'回信',p.name+'回信，'+word+'。',{source:m.event,stay}).id
  a.events.push([w.tick,stay?'师父劝我再留一阵。':'师父支持我离开。']);w.ink.serial++
  return answer(word+'，决定权在徒弟手里')
 }
 return fail('现在不能这样回信')
}


export function unread(w,p){
 const f=owner(w,p)
 if(!f)return {count:0}
 const waiting=f.letters.filter(m=>!m.read)
 const latest=waiting.at(-1)
 return {count:waiting.length,last:latest?.title,from:latest?.type==='notice'?'师门记录':latest&&f.events[latest.event-1].name,rev:f.rev,students:activeCount(w,f),method:Object.values(f.skills).at(-1)?.method}
}
function status(w,f,p,id){
 const a=actor(w,id),l=student(f,id)
 if(!a)return null
 return {id,name:a.name,stage:realms[a.rank],qi:a.qi,age:age(w,a),trait:a.trait,where:place(a.site),at:a.site,
  school:w.dynasty.groups[a.sect]?.name||a.last||'散修',reason:a.why,dead:a.end!=null,canJoin:suitable(w,a)&&activeCount(w,f)<3,art:a.art,
  met:l?.met===p.uid,since:l&&f.events[l.start-1].t,learned:l?.lesson,
  canRecover:!!l?.lesson&&!l.returned&&l.master!==p.uid&&(a.end!=null||l.met===p.uid),
  kin:!!l,echo:l?.asked===p.uid?f.letters.findLast(m=>m.type==='recognize'&&m.person===id&&m.uid===p.uid)?.id:0}
}
export function readMail(w,p,q){
 const f=owner(w,p)
 if(!f||!q||!Number.isSafeInteger(q.request))return
 const stamp=f.rev+'/'+w.tick+'/'+w.ink.serial
 if(q.stamp===stamp)return
 const tab=['pupils','memories'].includes(q.tab)?q.tab:'inbox'
 const limit=8,by=q.by|0
 const all=tab==='pupils'?Object.values(f.pupils):tab==='memories'?f.events:f.letters
 const list=(by&&tab!=='pupils'?all.filter(x=>x.person===by):all.slice()).reverse()
 let page=Math.min(Math.max(0,q.page|0),Math.max(0,Math.ceil(list.length/limit)-1))
 let item=q.id?list.find(x=>x.id===q.id):null
 if(!item)item=list[page*limit]
 else page=Math.floor(list.indexOf(item)/limit)
 const rows=list.slice(page*limit,(page+1)*limit).map(x=>{
  if(tab==='pupils'){
   const statusNow=status(w,f,p,x.id)
   return {id:x.id,person:x.id,name:statusNow.name,title:statusNow.reason||statusNow.where+' · '+statusNow.stage}
  }
  const fact=tab==='inbox'?f.events[x.event-1]:x
  return {id:x.id,t:x.t,name:x.type==='notice'?'师门记录':fact.name,title:x.title||x.kind,person:fact.person,unread:tab==='inbox'&&!x.read}
 })
 const result={stamp,tick:w.tick,request:q.request,tab,page,by,total:list.length,limit,rows,selected:item?.id||0}
 if(!item)return result
 const id=item.person||item.id,profile=status(w,f,p,id)
 result.profile=profile
 if(tab==='inbox'){
  const event=f.events[item.event-1]
  const expired=(['choice','hurt'].includes(item.type)&&w.tick-item.t>12)||(item.type==='recognize'&&item.uid!==p.uid)||(item.type==='choice'&&(!actor(w,id)?.reason||actor(w,id).choiceAt!==item.t||actor(w,id).sect!==event.sect||actor(w,id).rebel))
  const proof=item.ref.map(i=>f.events[i-1])
  const third=proof.findLast(x=>x.to)
  const next=third&&actor(w,third.to)
  result.mail={...item,expired:!!expired,proof,next:next?{id:next.id,name:next.name}:null}
 }else if(tab==='memories')result.fact=item
 else result.facts=f.events.filter(e=>e.person===id).slice(-4).reverse()
 return result
}

