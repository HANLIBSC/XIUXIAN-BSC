import {described,contact} from './letters.js'
import {town,named,person,temper,stages,years,inscribe} from './lives.js'
import {province} from './geography.js'
const root=p=>p.soul||p.uid
const bonds=(w,p)=>w.ink.bonds[root(p)]||[]
const fail=msg=>({ok:false,msg})
const available=(a,w)=>a&&a.end==null&&years(w,a)>=16
const ever=(w,p,id)=>bonds(w,p).some(e=>e.person===id&&!e.closed)
function bind(w,p,a,sign,reason){
 const b=w.ink
 if(!a||!p?.uid||ever(w,p,a.id))return false
 const list=b.bonds[root(p)]??=[]
 if(list.filter(e=>e.uid===p.uid).length>=8)return false
 const g=w.dynasty.groups[a.sect]
 a.bound=1
 const e={person:a.id,name:a.name,old:p.name,uid:p.uid,life:p.life,sign,t:w.tick,sect:a.sect,school:g?.name||'散修',reason}
 list.unshift(e)
 contact(w,p,a,e)
 w.ink.serial++
 a.events.push([w.tick,reason+(sign>0?'一直记得这份好意。':'一直记得这件事。')])
 
 if(sign>0)a.grief=Math.max(0,(a.grief||0)-2)
 else a.grief=(a.grief||0)+3
 inscribe(w,'因果',a.name+(sign>0?'受恩':'结怨'),reason+(sign>0?'这份人情会留到下一世。':'这笔账也带到了下一世。'),a.id,a.site,2)
 return true
}
export function refused(w,p,id){
 return w.ink&&bonds(w,p).some(e=>!e.closed&&e.sign<0&&e.sect===id&&e.uid!==p.uid)
}
export function actInk(w,p,v){
 if(!p||p.dead||p.race||!v||!Number.isSafeInteger(v.id))return fail('此时不能结缘')
 const a=w.ink.people[v.id]
 if(v.move==='resolve'){
  const e=bonds(w,p).find(e=>e.person===v.id&&e.uid===v.from&&!e.closed&&e.uid!==p.uid)
  if(!e)return fail('此缘已了或尚在此生')
  if(e.sign<0&&p.qi<6)return fail('须备六点修为方可化解旧怨')
  p.qi+=e.sign>0?12:-6
  e.closed=w.tick+1;e.resolver=p.name
  const line=e.sign>0?p.name+'收到了'+e.name+'留给前世'+e.old+'的功法。':p.name+'还清了前世'+e.old+'欠下的修为，和'+e.name+'这一门和解了。'
  if(a){a.events.push([w.tick,line]);}
  inscribe(w,'因果',p.name+(e.sign>0?'受诀':'解怨'),line,a?.id||0,a?.site||'',3)
  return {ok:true,msg:e.sign>0?'故人赠诀，修为 +12':'旧怨已解，修为 −6'}
 }
 if(!available(a,w))return fail('此人已离世或尚未成年')
 if(ever(w,p,v.id))return fail('这一段因果尚未了结')
 if(bonds(w,p).filter(e=>e.uid===p.uid).length>=8)return fail('此生八段因果已满')
 if(v.move==='offer'){
  if(!p.stone)return fail('需一枚灵石')
  if(!bind(w,p,a,1,p.name+'送给'+a.name+'一枚灵石，帮忙修炼。'))return fail('此缘已记')
  p.stone--;a.qi+=12
  return {ok:true,msg:'灵石 −1，对方修为 +12。来世可受赠诀。'}
 }
 if(v.move==='take'){
  if(a.qi<6)return fail('对方修为不足六点')
  if(!bind(w,p,a,-1,p.name+'抢走了'+a.name+'六点修为。'))return fail('此缘已记')
  a.qi-=6;p.qi+=6
  return {ok:true,msg:'修为 +6。来世须解怨，方能拜入其宗。'}
 }
 return fail('无此事')
}
// Read each accepted action only once, inside the existing nonce guard.
export function witness(w,p,act,v,result,s,previous){
 if(!p||!result?.ok)return
 const b=w.ink,d=w.dynasty
 if(act==='next'){
  const n=bonds(w,p).filter(x=>!x.closed).length
  inscribe(w,'轮回',p.name+'再入山',previous.name+'结束了上一世，改名叫'+p.name+'，回到了南浦。'+(n?'还有 '+n+' 段前缘没有了结。':''),0,'',4)
 }else if(act==='supply'||act==='restore'||(act==='school'&&v?.move==='rite')){
  const g=act==='school'?p.school?.id:w.cells[province(p.x,p.z)?.id]?.owner
  const a=b.people[b.heads[g]]
  if(a)bind(w,p,a,1,p.name+(act==='supply'?'送药救了守军，':act==='restore'?'引水保护了树林，':'完成了师门的任务，')+'帮到了'+d.groups[g].name+'。')
 }else if(act==='battle'&&['sword','ward'].includes(v?.move)){
  const fight=Object.values(d.wars).find(x=>x.id===v.id),me=fight?.members?.[p.uid]
  if(!me)return
  for(const i of [me.side,1-me.side]){
   const team=fight.teams[i],a=b.people[b.heads[team.id]],good=i===me.side
   if(a)bind(w,p,a,good?1:-1,fight.town+'的战斗里，'+p.name+(good?'帮了':'对付的是')+team.name+'。')
  }
 }else if(['found','repair','lightWay','seal','ascend','rest','plant','strip'].includes(act)){
  const ev=s.events[0]
  if(ev?.who?.uid===p.uid)inscribe(w,'山中事',p.name+({found:'传法',repair:'开云路',lightWay:'燃灯',seal:'献石',ascend:'飞升',rest:'归隐',strip:'拔草',plant:'分种'})[act],p.name+ev.what,0,'',act==='ascend'?4:2)
 }
}
export function echo(w,p){
 const pending=bonds(w,p).filter(e=>!e.closed&&e.uid!==p.uid)
 return pending.length
}
export function headline(w){
 const b=w.ink,first=b.pages[0]
 if(!first)return null
 let top=first
 for(const e of b.pages){
  if(e.t<first.t-3)break
  if(e.weight>top.weight)top=e
 }
 return top
}
const who=(w,a)=>a.last||w.dynasty.groups[a.sect]?.name||(years(w,a)<16?'未入道':'散修')
function role(w,a){
 if(a.end!=null)return a.why
 if(w.ink.heads[a.sect]===a.id)return w.dynasty.groups[a.sect]?.chief?'护法':'掌门'
 if(a.sect)return '弟子'
 return years(w,a)<16?'幼年':'游历中'
}
const purposes=['很看重朋友','做什么都想争第一','遇到有人需要帮助，就想搭把手','喜欢一个人修炼','一心想活得更久','不喜欢被人管']
function portrait(w,p,a){
 const b=w.ink,sect=who(w,a),place=town(a.home),age=years(w,a)
 let lead=a.name+'来自'+place+'，'+purposes[a.trait]+'。'
 if(a.master||a.late)lead+='曾经跟着'+named(w,a.master||a.late)+'学过剑。'
 if(a.guide)lead+='师父是'+described(w,p,a.id).master+'。'
 if(a.friend)lead+='和'+named(w,a.friend)+'是朋友。'
 if(a.rebel)lead+='以前在'+a.former+'。'+a.reason+'，后来离开了。'
 if(a.founded)lead+='后来创立了'+(a.foundName||sect)+'。'
 if(a.wars)lead+='一共打过 '+a.wars+' 场仗。'
 if(a.end!=null)lead+=age+' 岁时'+(a.why==='寿终'?'去世了':a.why.replace('战殁于','战死在'))+'。'
 else if(age>=16)lead+='现在住在'+town(a.site)+'，练到了'+stages[a.rank]+'。'
 const squad=w.cells[a.site]?.cadres?.find(row=>row[3]?.includes(a.id))
 const kin=squad?squad[3].filter(id=>id!==a.id).map(id=>[id,named(w,id)]):[]
 const links=[]
 for(const [label,id] of [['师承',a.master||a.late],['道友',a.friend],['仇家',a.enemy],['首徒',a.first]]){
  if(!id)continue
  const c=person(w,id)
  links.push([label,named(w,id),c?.id||0,c?.end!=null?'故':''])
 }
 return {...described(w,p,a.id),id:a.id,name:a.name,sect,role:role(w,a),at:a.site,place:town(a.site),age,stage:stages[a.rank],qi:a.qi,
  trait:temper[a.trait],lead,links,kin,clan:a.founded||a.sect,alive:a.end==null,events:a.events.slice().reverse(),bound:ever(w,p,a.id)}
}
// A return notice is a private reading aid. It never enters the shared
// chronicle or changes other players' most recent chapter.
function whileAway(p){
 const d=p.away
 if(!d||d.to-d.from<4)return null
 const changes=[d.found?'新立'+d.found+'宗':'',d.fallen?d.fallen+'宗覆灭':'',d.taken?'城池易主'+d.taken+'次':'',d.built?'营建城池'+d.built+'次':''].filter(Boolean)
 return {id:-1,title:'离山小纪',kind:'归山',t:d.to,dates:'第'+d.from+'候至第'+d.to+'候',text:p.name+'离开了 '+(d.to-d.from)+'候。'+(changes.length?'这段时间，'+changes.join('，')+'。':'没有新宗门成立或覆灭，城池也没变。')}
}
const limit=12
export function openBook(w,p,q){
 const b=w.ink,tab=q.tab,term=String(q.term||'').trim().slice(0,18),skip=Math.max(0,Math.min(1000000,q.offset|0))
 const out={tab,term,offset:skip,tick:w.tick,stamp:b.serial+'-'+w.tick,request:q.request,
   count:b.count,total:0,limit,rows:[],person:null,focus:null,echo:echo(w,p)}
 if(tab==='houses'){
  const list=Object.values(b.houses).filter(h=>!term||(h.name+h.master+h.first+town(h.at)).includes(term))
   .sort((a,b)=>(b.end??Infinity)-(a.end??Infinity)||b.born-a.born||b.id-a.id)
  out.total=list.length
  out.rows=list.slice(skip,skip+limit).map(h=>({id:h.id,name:h.name,sub:h.end==null?town(h.at)+' · '+h.style:'亡于'+h.end+'候'}))
  const h=Number.isSafeInteger(q.id)&&q.id?b.houses[q.id]:list[skip]
  if(h){
   if(q.id&&list.includes(h)&&!out.rows.some(row=>row.id===h.id)){
    out.offset=Math.floor(list.indexOf(h)/limit)*limit
    out.rows=list.slice(out.offset,out.offset+limit).map(c=>({id:c.id,name:c.name,sub:c.end==null?town(c.at)+' · '+c.style:'亡于'+c.end+'候'}))
   }
   const g=w.dynasty.groups[h.id],master=g?.master||h.master
   const opens=h.rise|| (h.first?h.first+'。':h.name+'成立于第'+h.born+'候。')
   const where=town(h.at)
   let lands=0,mines=0
   if(g)for(const key of w.order){const r=w.cells[key];lands+=+(r.owner===g.id);mines+=+(r.keeper===g.id)}
   const present=g?'现在由'+master+'管理，驻地在'+where+'，有 '+lands+' 块地盘，守着 '+mines+' 处灵脉。':''
   const text=g?opens+'宗风'+h.style+'。'+present:((h.rise?'':opens)+h.final)
   const founder=person(w,g?.founder||h.founder),head=g&&!g.chief?person(w,b.heads[h.id]):null
   out.focus={id:h.id,kind:'世家',title:h.name+'世家',place:where,at:h.at,t:h.born,text,comment:'',
    dates:'第'+h.born+'候立　·　'+(g?'仍在发展':'第'+h.end+'候亡'),name:founder?.name,who:founder?.id,
    master:head&&head!==founder?head.name:'',head:head?.id,events:h.entries,related:[]}
  }
 }else if(tab==='lives'){
  const match=(a)=>q.group==='free'?a.end==null&&!a.master&&!a.guide&&a.rank<=1&&described(w,p,a.id).eligible:q.group==='sect'?p.school&&a.sect===p.school.id&&a.end==null:q.group==='chief'?b.heads[a.sect]===a.id:q.group==='dead'?a.end!=null:q.group==='rebel'?a.rebel:true
  const search=term?new Map():null
  const check=a=>{
   if(!match(a))return false
   if(!term)return true
   if(a.name.includes(term)||String(a.id)===term||who(w,a).includes(term))return true
   if(!search.has(a.site))search.set(a.site,town(a.site).includes(term))
   return search.get(a.site)
  }
  const direct=Number.isSafeInteger(q.id)?q.id:0
  const ids=new Set([...Object.values(b.heads),...b.pages.map(e=>e.who)])
  const list=[...Array.from(ids,i=>person(w,i)).filter(Boolean),...Object.values(b.people).filter(a=>!ids.has(a.id)),...Object.values(b.dead).filter(a=>!ids.has(a.id))].filter(check)
  out.total=list.length
  out.rows=list.slice(skip,skip+limit).map(a=>({id:a.id,name:a.name,young:years(w,a)<16,sub:who(w,a)+' · '+role(w,a)}))
  const a=person(w,direct||out.rows[0]?.id)
  if(a){
   out.person=portrait(w,p,a)
   if(!out.rows.some(r=>r.id===a.id)){
    const index=list.indexOf(a)
    if(index>=0){
     out.offset=Math.floor(index/limit)*limit
     out.rows=list.slice(out.offset,out.offset+limit).map(c=>({id:c.id,name:c.name,young:years(w,c)<16,sub:who(w,c)+' · '+role(w,c)}))
    }
   }
  }
 }else if(tab==='ties'){
  out.rows=bonds(w,p).map(e=>({...e,known:!!person(w,e.person),past:e.uid!==p.uid}))
  out.total=out.rows.length
 }else{
  const home=whileAway(p)
  const archive=b.older?.length?[...b.pages,...b.older.slice().reverse()]:b.pages
  const items=(home?[home,...archive]:archive).filter(e=>!term||(e.title+e.text).includes(term))
  out.total=items.length
  out.rows=items.slice(skip,skip+limit).map(({id,kind,t,title})=>({id,kind,t,title}))
  const entry=items.find(e=>e.id===q.id)||(!skip&&!term&&q.id!==-1?headline(w):items[skip])
  if(entry){
   if(q.id&&!out.rows.some(row=>row.id===entry.id)&&items.includes(entry)){
    out.offset=Math.floor(items.indexOf(entry)/limit)*limit
    out.rows=items.slice(out.offset,out.offset+limit).map(({id,kind,t,title})=>({id,kind,t,title}))
   }
   const candidates=archive.filter(e=>e.id<entry.id&&e.text!==entry.text)
   const personal=entry.who?candidates.filter(e=>e.who===entry.who).slice(0,3):[]
   const related=entry.id===-1?archive.filter(e=>e.t>p.away.from&&e.t<=p.away.to).sort((a,b)=>b.weight-a.weight||b.t-a.t).slice(0,6):[...new Set([...personal,...candidates.filter(e=>entry.at&&e.at===entry.at)])].slice(0,5).sort((a,b)=>b.id-a.id)
   const x=entry.who?person(w,entry.who):null
   out.focus={...entry,related,name:x?.name,place:entry.at?town(entry.at):''}
  }
 }
 return out
}

