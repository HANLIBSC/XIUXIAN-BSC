import {plan,randomAt,code} from './geography.js'
import {reportLife,passOn} from './letters.js'
import {muster} from './roster.js'

// A roster row has one captain and nine companions. The last field contains
// their ten stable ids. Only this ledger owns biographies; moving a row moves
// those very people. No browser observation or wall-clock random numbers.
const {floor,min,max}=Math
export const temper=['重义','好胜','仁厚','孤介','求道','桀骜']
export const stages=['炼气','筑基','金丹','元婴','化神']
const surnames='池容陆魏方岳林张任沈余徐杜秦谢傅韩江崔顾吴许苏白朱楚洛李孙陈裴祁宋阮叶萧闻祝曾薛云季夏温梅赵黎钟梁唐乔虞安孟王屈程陈易程吕贺罗明丰尹'
const first='映临听长怀忘行从青望守辞千不砚落清栖微拾风知初梦秋慕行素远允姝归景朔雪鸣棠松闻书珩如飞心念若苍时夕舟明月寒南庭浮亦予然惊云见涵承安'
const last='平泉峰川秋舟雁昭宁溪寒岚灯羽霜生澄星澜岫崖玉荷亭枫蘅仪隐辰山衣棠石雪衡微月白歌璧遥岑尘剑知游竹心沙楚渊砚初堂青简安影琴野洲岳水舒'
const choose=(s,x)=>s[floor(x*s.length)]
const roll=(id,t,k)=>randomAt(id,t,1721+k)
const nameFor=id=>choose(surnames,roll(id,0,1))+choose(first,roll(id,0,2))+choose(last,roll(id,0,3))
const location=r=>code(r.i,r.j)
export const town=key=>key?plan(...key.split(',').map(Number)).name:'山野'
export const years=(w,a)=>max(0,floor(((a.end??w.tick)-a.born)/4))
const homeland=(w,a)=>w.dynasty.groups[a.sect]?.name||'散修'
export const person=(w,id)=>w.ink.people[id]||w.ink.dead[id]
export const named=(w,id)=>person(w,id)?.name||w.ink.names[id]||'佚名'
const histTypes=new Set(['开山','战果','易主','迁宗','覆灭','夺脉','复脉','出征','传位','营建','晋升'])
export function inscribe(w,kind,title,text,who=0,at='',weight=2,comment=''){
 const b=w.ink
 if(!b)return
 const id=++b.serial
 b.pages.unshift({id,t:w.tick,kind,title,text,who,at,weight,comment})
 if(b.pages.length>144)(b.older??=[]).push(b.pages.pop())
}
// One compact, durable record per house outlives the rolling news.
function house(w,g){
 const b=w.ink
 return b.houses[g.id]??={id:g.id,name:g.name,born:g.born,style:g.ethos,at:g.seat,entries:[],won:0,took:0}
}
function milestone(w,g,kind,line){
 if(!g)return
 const h=house(w,g)
 if(kind==='夺脉')h.won++
 if(kind==='易主')h.took++
 if(kind==='开山'){h.origin=g.seat;h.first=line}
 h.at=g.seat
 h.entries.unshift([w.tick,kind,line])
}
export function recordCourt(w,r,kind,line){
 const b=w.ink
 if(!b||!histTypes.has(kind))return
 if(kind==='营建'&&r.city<3)return
 const key=location(r),d=w.dynasty,g=d.groups[r.owner]
 const chief=g&&!g.chief?b.heads[g.id]:0
 const site=town(key)
 if(kind!=='覆灭'&&kind!=='战果'){
  const id=['夺脉','复脉'].includes(kind)?r.keeper:r.owner
  milestone(w,d.groups[id],kind,line)
 }
 if(kind==='覆灭'){
  const loss=Object.values(d.groups).find(z=>z.name===line.split('失守最后一洲')[0])
  const founder=loss&&person(w,loss.founder||b.heads[loss.id])
  if(loss){
   milestone(w,loss,kind,line)
   const history=house(w,loss)
   history.end=w.tick;history.at=key;history.founder=loss.founder||0
   history.master=loss.master
   const age=w.tick-loss.born
   const actor=founder?.name||loss.master
   const rise=founder?.founded===loss.id
   const pre=rise?actor+'原本在'+founder.former+'。'+founder.reason+'，后来离开了师门。过了 '+(loss.born-founder.rebel)+' 候，'+actor+'在'+town(loss.origin||key)+'创立了'+loss.name+'。':''
   const last=b.pages.find(e=>e.at===key&&e.kind==='易主'&&e.t===w.tick)
   const text=pre+(last?last.text:'')+line.replace('失守最后一洲','丢了最后一块地盘').replace(/为(.+)所灭，立宗(\d+)候/,'被$1打败了，一共存在了 $2 候')+'。'
   history.final=text
   const remark=rise?actor+'花了 '+(loss.born-founder.rebel)+' 候才建立自己的宗门。'+loss.name+'坚持了 '+age+' 候。':'从建立到解散，'+loss.name+'一共维持了 '+age+' 候。'
   inscribe(w,kind,loss.name+'兴亡记',text,founder?.id||0,key,6,remark)
   if(founder&&founder.end==null)note(w,founder,loss.name+'失去了最后一块地盘，宗门解散了。')
   return
  }
 }
 const text=line.replace(/[，。]+$/,'')+'。'
 if(kind==='战果'&&/破城|夺得灵脉/.test(line))return
 const who=['开山','迁宗','营建','传位'].includes(kind)?chief:0
 if(kind==='夺脉'||kind==='复脉'||kind==='战果'){
  const keeper=d.groups[r.keeper]
  const name=keeper?.name||''
  if(kind==='战果'&&!line.includes('护住灵脉')){
   inscribe(w,kind,site+'守城记',text,chief,key,2);return
  }
  if(kind!=='战果')b.claims[key]={t:w.tick,id:r.keeper,name}
  else if(b.claims[key]?.id===r.keeper)b.claims[key].held=w.tick
  inscribe(w,kind,site+(kind==='复脉'?'复脉':kind==='战果'?'守脉':'夺脉'),text,0,key,1)
 }else if(kind==='易主'){
  const c=b.claims[key],theirs=c&&c.id===r.owner
  const prefix=theirs?'第 '+c.t+' 候，'+c.name+'拿下了'+site+'的灵脉。'+(c.held!=null?'第 '+c.held+' 候，他们又守住了灵脉。':''):''
  inscribe(w,kind,site+'易主',prefix+text,0,key,4,theirs?'先拿下灵脉，再攻下城池，中间隔了 '+(w.tick-c.t)+' 候。':'')
  delete b.claims[key]
 }else{
  const label=kind==='开山'?(g?.name||site)+'开山':site+' · '+kind
  inscribe(w,kind,label,text,who,key,kind==='开山'||kind==='迁宗'?3:2)
 }
}
function note(w,a,line,id=0){
 const h=a.events
 h.push(id?[w.tick,line,id]:[w.tick,line])
}
function make(w,key,sect,age,kind,name=''){
 const b=w.ink,id=++b.next,n=name||nameFor(id)
 const a={id,name:n,site:key,home:key,sect,born:w.tick-4*age,trait:floor(6*roll(id,0,8)),limit:70+floor(18*roll(id,0,9)),
  rank:kind==='掌门'?3:age>21?1:0,qi:0,events:[]}
 b.people[id]=a
 const line=age?(kind==='掌门'?'开始记录时，在管理'+homeland(w,a)+'。':kind==='旧录'?'开始记录时已经在'+homeland(w,a)+'。':'加入了'+homeland(w,a)+'，和大家一起练剑。'):'出生在'+town(key)+'。'
 note(w,a,line)
 if(!age)b.count.born++
 return a
}
function end(w,a,why){
 const b=w.ink
 if(!b.people[a.id])return
 a.end=w.tick;a.why=why;a.last=homeland(w,a)
 note(w,a,why+'，当时 '+years(w,a)+' 岁。')
 delete b.people[a.id]
 b.dead[a.id]=a
 const notable=a.renown||a.rebel||a.bound
 const list=notable?b.heroes:b.graves
 list.push(a.id);b.count.died++
 // Only the quick index rolls over. Biographies and their dated
 // evidence remain in the saved ledger, even after a teacher dies.
 if(list.length>(notable?240:250))list.shift()
 const how=why==='渡劫飞升'?'飞升了':why==='寿终'?'寿命到了，去世了':'在'+why.replace('战殁于','')+'的战斗中去世了'
 reportLife(w,a,'离世',a.name+how+'，当时 '+years(w,a)+' 岁。','',{ended:true,details:{why,age:years(w,a)}})
}
function chief(w,g,heir=null){
 const b=w.ink
 const a=heir||make(w,g.seat,g.id,34+floor(12*roll(g.id,w.tick,2)),'掌门',g.chief?w.cells[g.seat].clan:g.master)
 a.renown=1;a.sect=g.id;a.site=g.seat
 if(g.chief&&!heir)a.events[0][1]='开始记录时担任'+g.name+'护法。'
 b.heads[g.id]=a.id
 if(!g.chief)g.master=a.name
 if(!heir&&g.born===w.tick&&!g.chief){
  g.founder=a.id;g.origin=g.seat
  const e=b.pages.find(e=>e.kind==='开山'&&e.at===g.seat&&e.t===w.tick)
  if(e)e.who=a.id
 }
 return a
}
export function register(w){
 if(w.ink)return w.ink
 const b=w.ink={next:0,people:{},heads:{},houses:{},dead:{},graves:[],heroes:[],names:{},claims:{},pages:[],serial:0,
  bonds:{},count:{born:0,died:0,taught:0,friends:0,broken:0,found:0},started:w.tick}
 // Migrating a realm never fabricates earlier relationships or battle deeds.
 for(const [t,at,kind,line] of [...w.dynasty.annals].reverse()){
  inscribe(w,kind,town(at)+' · '+kind,line+'。',0,at,kind==='覆灭'?5:2)
  b.pages[0].t=t
 }
 for(const g of Object.values(w.dynasty.groups)){
  const a=chief(w,g),h=house(w,g)
  h.first=w.dynasty.annals.find(e=>e[2]==='开山'&&e[0]===g.born&&e[3].includes('创立'+g.name+'，'))?.[3]||''
  if(g.chief){a.events[0][1]='开始记录时担任'+g.name+'护法。'}
 }
 syncRanks(w,true)
 for(const key of w.order){
  const r=w.cells[key],g=w.dynasty.groups[r.owner]
  if(!g||key!==g.seat||w.tick>0)continue
  const elder=b.people[b.heads[g.id]]
  for(const row of r.cadres||[]){
   const a=b.people[row[3][0]]
   if(!a)continue
   study(w,a,elder)
   const z=b.people[row[3][1]]
   if(z)befriend(w,a,z)
  }
 }
 if(!w.tick){
  const g=Object.values(w.dynasty.groups)[0]
  if(g){
   const a=b.people[b.heads[g.id]]
   inscribe(w,'立传',a.name+'第一次收徒',a.name+'在'+town(g.seat)+'管理'+g.name+'，收了 '+a.students+' 个徒弟。第一个徒弟叫'+named(w,a.first)+'。',a.id,g.seat,3)
  }
 }
 return b
}
function study(w,a,m){
 if(!m||a.id===m.id||m.end!=null||a.master===m.id||m.master===a.id||years(w,m)<=years(w,a))return
 a.master=m.id;m.students=(m.students||0)+1;m.first??=a.id
 note(w,a,'拜了'+m.name+'为师。',m.id)
 if(m.students===1)note(w,m,'收'+a.name+'做了第一个徒弟。',a.id)
 passOn(w,m,a)
 w.ink.count.taught++
}
function befriend(w,a,z){
 if(!z||a===z||a.friend||z.friend||z.enemy===a.id||a.enemy===z.id)return
 a.friend=z.id;z.friend=a.id
 note(w,a,'和'+z.name+'成了朋友。',z.id)
 note(w,z,'和'+a.name+'成了朋友。',a.id)
 for(const [x,y] of [[a,z],[z,a]])if(x.guide)reportLife(w,x,'交友',x.name+'和'+y.name+'成了朋友。','我在'+town(x.site)+'认识了'+y.name+'，我们成了朋友。',{title:'我交到了新朋友',details:{friend:y.id}})
 w.ink.count.friends++
}
function enlist(w,key,r,row,slot,pool,old){
 const b=w.ink
 let a=pool?.pop()
 if(a){
  a.sect=r.owner;a.site=key
  note(w,a,'加入了'+homeland(w,a)+'，重新拿起了剑。')
 }else a=make(w,key,r.owner,old?16+floor(roll(b.next,0,41)*15):16,old?'旧录':'入门',slot===0&&!row[3]?.[0]?row[0]:'')
 if(!slot)row[0]=a.name
 return a.id
}
// Reconcile transfers, healing, enlistment and demobilisation against the
// authoritative garrison. No extra simulated unit can be fielded for free.
export function syncRanks(w,old=false){
 const b=w.ink
 if(!b)return
 const d=w.dynasty,assigned=new Set(),pool=new Map()
 for(const a of Object.values(b.people)){
  if(a.sect||years(w,a)<16)continue
  const r=w.cells[a.site]
  if(!r?.owner||r.owner===a.exile||r.owner===a.hate)continue
  let list=pool.get(a.site)
  if(!list)pool.set(a.site,list=[])
  list.push(a)
 }
 for(const g of Object.values(d.groups)){
  const a=b.people[b.heads[g.id]]||chief(w,g)
  const h=house(w,g);h.master=g.master;h.founder=g.founder||0;h.at=g.seat
  assigned.add(a.id);a.site=g.seat
  if(!g.chief)g.master=a.name
 }
 for(const key of w.order){
  const r=w.cells[key]
  if(!r.owner){if(r.cadres?.length)r.cadres=[];continue}
  for(const row of muster(r)){
   const ids=row[3]??=[]
   for(let j=0;j<10;j++){
    if(!b.people[ids[j]]||assigned.has(ids[j]))ids[j]=enlist(w,key,r,row,j,pool.get(key),old)
    const a=b.people[ids[j]]
    assigned.add(a.id)
    if(a.site!==key){
     const old=a.site;a.site=key;note(w,a,'调去了'+town(key)+'。')
     if(a.guide)reportLife(w,a,'换防',a.name+'从'+town(old)+'调到'+town(key)+'。','我从'+town(old)+'调到'+town(key)+'了。',{title:'我换了个地方驻守',details:{from:old}})
    }
    a.sect=r.owner
   }
   row[0]=b.people[ids[0]].name
  }
 }
 for(const a of Object.values(b.people)){
  if(a.sect&&!assigned.has(a.id)){
   note(w,a,d.groups[a.sect]?'离队，入山散修。':'宗门已散，遂为散修。')
   if(a.guide)reportLife(w,a,'离队',a.name+'离开了队伍，成了散修。','我离开了队伍，现在是散修。',{title:'接下来我要一个人练了',details:{oldSect:a.sect}})
   a.sect=0
  }
 }
 for(const id of Object.keys(b.heads))if(!d.groups[id])delete b.heads[id]
}
export function warMemory(w,battle,side,rows,lost){
 const b=w.ink
 if(!b)return
 const foe=battle.teams[side===battle.teams[0]?1:0],opponent=b.heads[foe.id]
 rows.forEach((row,i)=>{
  const n=side.line[i]
  row[3]?.forEach((id,j)=>{
   const a=b.people[id]
   if(!a)return
   a.wars=(a.wars||0)+1
   if(lost.has(i)||n<=j){
    a.hate=foe.id;a.grief=min(12,(a.grief||0)+2)
    if(opponent)a.enemy=opponent
    note(w,a,battle.town+'一役负伤，记恨'+foe.name+'。',opponent)
    const fatal=lost.has(i)&&j>=n&&roll(id,w.tick,197)<.27
    if(fatal&&a.art==='ward'&&!a.shieldSpent){
     a.shieldSpent=true
     note(w,a,'回风护身诀替我挡住了致命的一击。')
     reportLife(w,a,'护身',a.name+'在'+battle.town+'靠回风护身诀活了下来。','我在'+battle.town+'受了伤。你教我的回风护身诀救了我一次。',{ask:'hurt',title:'师父，你教的功法救了我',details:{battle:battle.id,foe:foe.id}})
    }else if(fatal)end(w,a,'战殁于'+battle.town)
    else if(a.guide)reportLife(w,a,'战伤',a.name+'在'+battle.town+'和'+foe.name+'交战时受伤。','我在'+battle.town+'跟'+foe.name+'打了一仗，受了伤。',{ask:'hurt',title:'我在'+battle.town+'受伤了',details:{battle:battle.id,foe:foe.id}})
   }else if(a.wars===1||!j||a.guide){
    note(w,a,'跟着队伍去了'+battle.town+'，和'+foe.name+'交战。')
    if(a.guide)reportLife(w,a,'参战',a.name+'在'+battle.town+'与'+foe.name+'交手。','我跟着队伍去了'+battle.town+'，跟'+foe.name+'打了一仗。',{title:battle.town+'的战况',details:{battle:battle.id,foe:foe.id}})
   }
  })
 })
}
// A chief with a living sworn enemy is more likely to march against them.
export function bias(w,g,kind,target){
 const b=w.ink,a=b?.people[b.heads[g.id]]
 if(!a||g.chief||w.tick-b.started<24)return 0
 if(target&&['夺脉','攻城'].includes(kind)){
  const foe=kind==='攻城'?target.owner:target.keeper||target.owner
  if(foe&&a.hate===foe)return 6
  const companion=b.people[a.friend]
  if(foe&&companion?.sect===foe&&a.trait===0)return -8
  return a.trait===1?1.8:a.trait===2?-1.5:0
 }
 return (kind==='招徒'&&a.trait===2||kind==='筑城'&&a.trait===3)?2:0
}


const spirit=[16,36,67,108]
function mature(w,a,r,members,head,blocked){
 const b=w.ink,all=b.people,t=w.tick,age=years(w,a)
 if(age<16)return
 const friend=all[a.friend],teacher=all[a.master]
 if(a.friend&&!friend){
  const z=person(w,a.friend)
  if(z?.why?.startsWith('战殁')&&z.hate){a.hate=z.hate;a.enemy=z.enemy||0;a.grief=(a.grief||0)+2}
  note(w,a,'朋友'+named(w,a.friend)+'离开了人间。',a.friend);delete a.friend
 }
 if(a.master&&!teacher){
  const old=person(w,a.master)
  if(old?.hate){a.hate=old.hate;a.enemy=old.enemy||0}
  note(w,a,'师父'+named(w,a.master)+'离开了人间，开始自己练剑。',a.master)
  a.late=a.master;delete a.master
 }
 // A disciple compares actual elders in their own camp. Temper and old
 // quarrels change both the choice of teacher and willingness to accept.
 if(a.sect&&!a.guide&&!a.master&&a!==head&&a.rank<3&&roll(a.id,t,12)<(a.trait===3?.12:.61)){
  let best=null,merit=-1
  for(let k=0;k<5;k++){
   const m=k===4?head:choose(members,roll(a.id,t,13+k))
   if(!m||m.sect!==a.sect||m.rank<=a.rank||m.id===a.enemy||years(w,m)<=age||m.students>=12)continue
   const score=m.rank+(a.trait===m.trait?2:0)+(m.trait===2?1:0)-(m.students||0)*.18
   if(score>merit){best=m;merit=score}
  }
  if(best)study(w,a,best)
 }
 const peer=choose(members,roll(a.id,t,21))
 if(!friend&&peer&&peer!==a&&years(w,peer)>=16&&roll(a.id,t,22)<(peer.trait===a.trait?.62:a.trait===3?.08:.21))befriend(w,a,peer)
 const hardship=r.food<14||r.water<13
 const lost=a.sect&&r.keeper!==a.sect
 const skill=1+(a.trait===4?1:0)+(roll(a.id,t,26)>.45?1:0)
 const aid=friend&&friend.site===a.site&&friend.trait===2
 const gain=skill+(teacher&&teacher.rank>a.rank?1:0)+(aid?1:0)+(a.sect&&!lost&&r.vein>=4?1:0)
 a.qi+=max(1,gain-(hardship?2:0))+(a.art==='blade'?1:0)
 if(a.rank<4&&a.qi>=spirit[a.rank]){
  a.qi-=spirit[a.rank];a.rank++;a.limit+=10
  if(a.guide)reportLife(w,a,'突破',a.name+'从'+stages[a.rank-1]+'突破到了'+stages[a.rank]+'。','我在'+town(a.site)+'突破到'+stages[a.rank]+'了！',{important:true,title:'我突破到'+stages[a.rank]+'了',details:{rank:a.rank,previous:a.rank-1}})
  note(w,a,(teacher&&teacher.rank>=a.rank?'师父'+teacher.name+'给了指点，':aid?'朋友'+friend.name+'帮了忙，':'练了这么久，')+'突破到了'+stages[a.rank]+'。')
 }
 a.qi=min(a.qi,168)
 if(!a.sect||a===head||blocked)return
 let grief=a.grief||0
 if(hardship||lost)grief+=a.trait===0?1:2
 else grief=max(0,grief-1)
 if(a.trait===5&&teacher&&a.rank>=teacher.rank&&roll(a.id,t,73)<.6)grief+=3
 if(a.trait===1&&teacher&&teacher.first!==a.id&&roll(a.id,t,23)<.25)grief+=2
 if(a.art==='calm')grief=max(0,grief-2)
 if(grief>=4&&!a.reason){
  a.reason=hardship?r.food<14?'山里的存粮不多了':'山里的水快不够用了':lost?'宗门失去了当地灵脉':teacher&&a.trait===5&&a.rank>=teacher.rank?'觉得自己已经赶上师父，不想再受管束':teacher&&a.trait===1&&teacher.first!==a.id?'没能在同门中拔得头筹':'最近心里一直不痛快'
  note(w,a,a.reason+'，开始考虑离开宗门。')
  if(a.guide){
   a.choiceAt=w.tick;a.waiting=w.tick+2
   reportLife(w,a,'去留',a.name+'想离开'+homeland(w,a)+'。原因是'+a.reason+'。','我最近在'+homeland(w,a)+'过得不顺心。'+a.reason+'。',{ask:'choice',title:'我该不该离开宗门？',details:{sect:a.sect,reason:a.reason}})
  }
 }
 if(grief===0)delete a.reason
 if(grief||a.grief)a.grief=grief
}
function leave(w,a,r,head){
 const b=w.ink,g=w.dynasty.groups[a.sect],i=r.cadres.findIndex(row=>row[3].includes(a.id))
 if(i<0)return
 const row=r.cadres.splice(i,1)[0],teacher=b.people[a.master]||head
 r.guard--
 a.exile=g.id;a.hate=g.id;a.enemy=teacher.id;a.rebel=w.tick
 teacher.enemy=a.id
 if(a.master){a.late=a.master;delete a.master}
 let followers=0
 for(const id of row[3]){
  const x=b.people[id]
  if(!x)continue
  x.sect=0
  if(x===a)continue
  if(x.friend===a.id||x.master===a.id||x.trait===5){
   x.exile=g.id;x.follow=a.id;followers++
   note(w,x,'随'+a.name+'出走，别'+g.name+'。',a.id)
  }else note(w,x,'同队'+a.name+'离门，剑阵解散。',a.id)
 }
 const cause=a.reason||'和师门合不来'
 note(w,a,'因'+cause+'，叛出'+g.name+'，与'+teacher.name+'决裂。',teacher.id)
 note(w,teacher,a.name+'叛出'+g.name+'，自此交恶。',a.id)
 inscribe(w,'叛门',a.name+'离开了师门',a.name+'和'+teacher.name+'闹翻了。'+cause+'，于是离开了'+g.name+'。'+(followers?'同队有 '+followers+' 人跟着离开。':'队里没有人跟着离开。')+town(a.site)+'少了一队守军。',a.id,a.site,4)
 if(a.guide)reportLife(w,a,'离门',a.name+'离开了'+g.name+'，有 '+followers+' 人跟着离开。','我离开了'+g.name+'。'+(followers?'有 '+followers+' 个人跟我一起走。':'队里没人跟我走。'),{important:true,title:'我已经离开'+g.name+'了',details:{sect:g.id,followers}})
 b.count.broken++
}
function settleExile(w,a,r,found){
 const b=w.ink,old=a.exile
 const source=w.dynasty.groups[old]
 const rival=source?.name||a.former||'故宗'
 const g=found(w,r,{chief:a.name,style:a.id%11===0?6+a.id%2:(a.trait+1)%6})
 if(!g)return
 a.sect=g.id;a.site=g.seat;a.founded=g.id;a.foundName=g.name
 chief(w,g,a)
 g.founder=a.id;g.origin=g.seat
 g.grudge=old;g.anger=w.tick+44
 if(source){source.grudge=g.id;source.anger=w.tick+44}
 for(const friend of Object.values(b.people))if(friend.follow===a.id&&!friend.sect)friend.site=g.seat
 const line=a.name+'离开了'+rival+'。当时的原因是'+a.reason+'。过了 '+(w.tick-a.rebel)+' 候，'+a.name+'在'+town(g.seat)+'创立了'+g.name+'。'
 note(w,a,'在'+town(g.seat)+'创立了'+g.name+'。')
 inscribe(w,'立宗',g.name+'世家',line+(source?'两个宗门从此结下了仇。':''),a.id,g.seat,5,'一个离开师门的弟子，现在也成了掌门。')
 if(a.guide)reportLife(w,a,'开宗',a.name+'在'+town(g.seat)+'创立了'+g.name+'。','我在'+town(g.seat)+'创立了'+g.name+'。',{important:true,title:'我有自己的宗门了',details:{sect:g.id}})
 house(w,g).rise=line
 b.count.found++;b.lastFound=w.tick
}
// The council supplies real resources and the charter function. A refugee
// needs an unoccupied, provisioned village just like any other founder.
export function livesTurn(w,held,found){
 const b=w.ink,t=w.tick,d=w.dynasty
 if(!b||t%4)return
 const locals=new Map(),groups=new Map(),people=Object.values(b.people)
 const candidates=[]
 for(const a of people){
  const age=years(w,a),r=w.cells[a.site]
  if(!r)continue
  if(!held.has(a.site)&&(age>=a.limit||a.rank===4&&a.qi>=148&&a.trait===4)){
   const cause=age>=a.limit?'寿终':'渡劫飞升'
   if(a.renown||a.bound)inscribe(w,'身后',a.name+(cause==='寿终'?'去世了':'飞升了'),a.name+'来自'+town(a.home)+'，练到了'+stages[a.rank]+'，收过 '+(a.students||0)+' 名徒弟。'+age+' 岁时'+(cause==='寿终'?'寿命到了，离开了人世。':'渡劫成功，飞升了。'),a.id,a.site,3)
   end(w,a,cause);continue
  }
  if(!locals.has(a.site))locals.set(a.site,[])
  locals.get(a.site).push(a)
  if(a.sect){
   if(!groups.has(a.sect))groups.set(a.sect,[])
   groups.get(a.sect).push(a)
  }else if(a.rebel&&!a.founded&&age>=22&&a.rank>=2&&t>a.rebel)candidates.push(a)
 }
 for(const g of Object.values(d.groups)){
  if(b.people[b.heads[g.id]])continue
  const prior=named(w,b.heads[g.id])
  const heirs=groups.get(g.id)||[]
  let heir,top=-1
  for(const a of heirs){
   if(held.has(a.site))continue
   const score=a.rank*10+(a.wars||0)+(a.master===b.heads[g.id]?24:0)
   if(score>top){top=score;heir=a}
  }
  if(heir){
   const r=w.cells[heir.site]
   for(const row of r.cadres||[]){
    const j=row[3]?.indexOf(heir.id)??-1
    if(j>=0){row[3][j]=0;break}
   }
  }
  const a=heir?chief(w,g,heir):chief(w,g,make(w,g.seat,g.id,35,'入门'))
  const title=g.chief?'护法':'掌门'
  if(a.guide)reportLife(w,a,'接任',a.name+'接替'+prior+'当上了'+g.name+'的'+title+'。','我接替'+prior+'，当上了'+g.name+'的'+title+'。',{important:true,title:'我当上了'+title,details:{sect:g.id}})
  milestone(w,g,'承继',a.name+'接替'+prior+'，当上了'+g.name+title)
  note(w,a,'接替'+prior+'，当上了'+g.name+title+'。')
  inscribe(w,'承继',g.name+'更替',a.name+'接替'+prior+'当上了'+title+'。',a.id,g.seat,2)
  d.serial++
 }
 for(const [key,members] of locals){
  const r=w.cells[key],g=d.groups[r.owner],head=g&&b.people[b.heads[g.id]]
  const blocked=held.has(key)
  let rebel,best=0
  for(const a of members){
   mature(w,a,r,members,head,blocked)
   if(blocked||a.waiting>t||!g||!head||a===head||a.sect!==g.id||a.rebel||r.guard<5||a.rank<1||!a.reason||a.grief<5||t-(r.schism??-50)<40)continue
   const urge=a.grief+(a.trait===5?5:a.trait===1?2:a.trait===0?-8:-3)+roll(a.id,t,55)*2
   if(urge>max(11,best)){best=urge;rebel=a}
  }
  if(rebel){
   milestone(w,g,'叛门',rebel.name+'因'+rebel.reason+'，叛出'+g.name)
   rebel.former=g.name
   leave(w,rebel,r,head)
   r.schism=t;d.serial++
  }
 }
 // Independent births are spaced by local population. A mature wanderer
 // can enter an actual vacancy. Orphans need no faction to survive.
 for(const k of w.order){
  const r=w.cells[k]
  if(r.people>=14&&r.water>=15&&r.food>=12&&(t/4+Math.abs(r.i*7+r.j))%3===0)make(w,k,0,0,'生')
 }
 if(candidates.length&&t-(b.lastFound??-40)>=16){
  let sponsor,site,best=-Infinity
  for(const k of w.order){
   const r=w.cells[k]
   if(r.owner||r.keeper||held.has(k)||r.people<16||r.houses<3||r.food<23||r.wood<12||r.water<14||t<(r.vacant||0))continue
   for(const a of candidates){
    const p=w.cells[a.site]
    const score=5*a.rank+min(4,a.wars||0)+r.vein-Math.hypot(r.i-p.i,r.j-p.j)+roll(a.id,t,78)
    if(score>best){best=score;sponsor=a;site=r}
   }
  }
  if(site)settleExile(w,sponsor,site,found)
 }
 syncRanks(w)
 if(t%64===0){
  const need=new Set()
  for(const a of [...Object.values(b.people),...Object.values(b.dead)]){
   for(const id of [a.master,a.late,a.enemy,a.friend,a.first])if(id)need.add(id)
  }
  for(const id of Object.keys(b.names))if(!need.has(+id))delete b.names[id]
 }
}

