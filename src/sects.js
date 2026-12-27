import {beginCity,advanceCities} from './cargo.js'
import {develop,wreck,reserve} from './works.js'
import {inscribe,recordCourt,bias,livesTurn,warMemory,syncRanks} from './lives.js'
import {mobilize,advanceBattle,briefWar,duration,cohort,beat} from './battle.js'
import {plan,code,randomAt} from './geography.js'

// A council meets every four 30s seasons. Holdings are authoritative on the
// province. Roster sizes are derived from local garrisons, never a second ledger.
const {min,max,round,floor,ceil}=Math
export const interval=4
const routes=['2,0','0,-3','-2,0','0,2']
const schools=['剑宗','丹阁','道院','玄门','仙盟','剑派','禅寺','灵谷']
const mottos=['尚武','重农','固守','纳贤','通商','好战','息争护众','驭灵守脉']
const syllables='凌栖沧太无归御玄逐望青九藏天照紫飞流霜秋离丹问崇云明落玉临'
const tails='霄虚川月阙泉羽山澜尘华阳星雪衡苍镜鸣渊霞峰霞岚玄岳潮霁光'
const choice=(s,v)=>s[floor(v*s.length)]
const coord=r=>code(r.i,r.j)
const region=r=>plan(r.i,r.j)
export const titles=['未筑城','城寨','府城','仙都']
export const tones=['#e88b67','#6ac9bb','#dcb469','#a7adf4','#95c877','#d68ba8','#64b8db','#dfcd88','#b492da','#85c5a2','#ec9d51','#84a9eb']
export const pigment=id=>tones[(id-1)%tones.length]||'#9da89b'
export const grade=r=>2+floor(4*randomAt(r.i,r.j,251))
const die=(r,t,k)=>randomAt(r.i,r.j,t*131+k)
const stats=()=>({found:0,recruited:0,built:0,seized:0,taken:0,fallen:0})
export function soil(r){
 r.city??=0;r.owner??=0;r.keeper??=0;r.guard??=0;r.vein??=grade(r);r.ore??=r.people?r.vein*2:0
 r.apprentices??=min(6,floor(r.people/4))
 return r
}
export function log(w,r,type,line,major=false){
 const d=w.dynasty
 recordCourt(w,r,type,line)
 const e=[w.tick,coord(r),type,line]
 d.events.unshift(e);if(d.events.length>28)d.events.pop()
 if(type==='覆灭'){d.obituary.unshift(e);if(d.obituary.length>40)d.obituary.pop()}
 if(major){d.annals.unshift(e);if(d.annals.length>32)d.annals.pop()}
 r.history.unshift([w.tick,line]);if(r.history.length>5)r.history.pop()
 d.serial++
}
function documentWorks(w,r,event){
 if(!event)return
 const {kind,text,title,owner}=event
 // Keep construction in the town notes and searchable chronicle. The
 // political feed must not lose its last battle to a wave of town repairs.
 r.history.unshift([w.tick,text])
 if(r.history.length>5)r.history.pop()
 if(!w.ink)return
 const group=w.dynasty.groups[owner]
 const head=group&&!group.chief?w.ink.heads[owner]||0:0
 const page=w.ink.houses[owner]
 if(page)page.entries.unshift([w.tick,kind,text])
 inscribe(w,kind,region(r).name+' · '+title+' · '+kind,text+'。',head,coord(r),kind==='遗迹'?3:1)
}
function construction(w,locked){
 // A finite rotation of crews, persisted with the council. A mature realm
 // loaded from an old save must not commission hundreds of halls in one turn.
 const d=w.dynasty,n=w.order.length,start=d.crewCursor||0
 let available=8
 for(let i=0;i<n;i++){
  const index=(start+i)%n,k=w.order[index],r=w.cells[k]
  if(!r.owner||locked.has(k)||w.tick<(r.nextBuild||0))continue
  const g=d.groups[r.owner]
  if(!g)continue
  const enemy=d.groups[r.keeper!==r.owner?r.keeper:g.anger>w.tick?g.grudge:0]
  const post=enemy&&w.cells[enemy.seat]
  const threat=post?{x:Math.sign(post.i-r.i),z:Math.sign(post.j-r.j)}:null
  const event=develop(r,g,region(r),w.tick,threat,available>0)
  if(!event)continue
  documentWorks(w,r,event)
  if(event.kind==='开工'&&!--available)d.crewCursor=(index+1)%n
 }
}
export function found(w,r,charter=null){
 const d=w.dynasty,k=coord(r)
 if(r.owner||r.people<16||r.houses<3||r.food<23||r.wood<12||r.water<14||w.tick<(r.vacant||0))return
 const id=++d.next
 // Keep first-day seats and old founder rolls stable. Later unaffiliated
 // villages can also grow into a monastery or spirit sanctuary.
 const rare=w.tick>0&&die(r,w.tick,83)<.14
 const style=charter?.style??(rare?6+floor(die(r,w.tick,84)*2):floor(die(r,w.tick,81)*6))
 const name=charter?.name??(choice(syllables,die(r,id,37))+choice(tails,die(r,id,91))+schools[style])
 const taken=Object.values(d.groups).some(g=>g.name===name)
 const g=d.groups[id]={id,name:taken?name+'·'+id:name,style,ethos:mottos[style],master:r.clan,seat:k,born:w.tick,energy:12,rest:0,action:'开山',wins:0}
 r.owner=id;r.keeper=id;r.guard=min(4,floor(r.people/5))
 r.food-=12;r.wood-=7
 r.since=w.tick
 d.tally.found++;d.tally.recruited+=r.guard
 log(w,r,'开山',(charter?.chief||r.clan)+'在'+region(r).name+'创立'+g.name+'，首收'+r.guard+'队弟子',true)
 return g
}
function record(w){
 const d=w.dynasty
 const rows=w.order.map(k=>{const r=w.cells[k];return [k,r.owner,r.keeper,r.city,r.guard]})
 const names=Object.values(d.groups).map(g=>[g.id,g.name,g.seat])
 d.past.push({tick:w.tick,rows,names})
 while(d.past.length>9)d.past.shift()
}
export function councilSeed(w){
 if(w.dynasty){
  w.dynasty.obituary??=[];w.dynasty.wars??={};w.dynasty.results??={}
  return w.dynasty
 }
 w.dynasty={groups:{},wars:{},results:{},started:w.tick,next:0,serial:1,events:[],annals:[],obituary:[],past:[],tally:stats()}
 for(const k of w.order)found(w,soil(w.cells[k]))
 record(w)
 return w.dynasty
}
export function around(w,r){
 const list=[],j=routes.indexOf(coord(r))
 for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
  if(!x&&!z)continue
  const q=w.cells[code(r.i+x,r.j+z)]
  if(q)list.push(q)
 }
 // The four founding ports are joined by the same sea lanes players can use.
 if(j>=0)for(const a of [1,3]){
  const q=w.cells[routes[(j+a)%4]]
  if(q)list.push(q)
 }
 return list
}
const capacity=r=>min(26,4+floor(r.people*.24)+r.city*2+(r.trade&&r.city>=2?2:0))
const seatPower=r=>r.guard+1.85*r.city
const ready=(r,t)=>r.people>0&&t>=(r.vacant||0)
function count(w){
 const d=w.dynasty,by=new Map()
 for(const g of Object.values(d.groups))by.set(g.id,{g,lands:[],mines:0,income:0,army:0})
 for(const k of w.order){
  const r=w.cells[k],lord=by.get(r.owner),miner=by.get(r.keeper)
  if(lord){lord.lands.push(r);lord.army+=r.guard}
  if(miner){miner.income+=r.vein;miner.mines++}
 }
 return by
}
export function reconcile(w,defeats){
 const d=w.dynasty,dead=new Set()
 for(const {g,lands} of count(w).values()){
  if(lands.length){
   if(w.cells[g.seat].owner!==g.id){
    const r=lands.sort((a,b)=>seatPower(b)-seatPower(a))[0]
    g.seat=coord(r)
    log(w,r,'迁宗',g.name+'移宗至'+region(r).name,true)
   }
   continue
  }
  const q=defeats.get(g.id),r=q?.r||w.cells[g.seat]
  const line=g.name+'失守最后一洲，'+(q?.by?'为'+q.by+'所灭':'门人四散')+'，立宗'+(w.tick-g.born)+'候'
  log(w,r,'覆灭',line,true)
  d.tally.fallen++;delete d.groups[g.id];dead.add(g.id)
 }
 if(dead.size)for(const k of w.order){
  const r=w.cells[k]
  if(dead.has(r.keeper))r.keeper=r.owner
 }
}
// All chiefs evaluate the same snapshot. A plan spends a real turn, local
// grain and stored aura. A rival may use the turn to reinforce the target.
export function decide(w,entry){
 const {g,lands}=entry,t=w.tick
 // Monks conserve strength and prioritise friendly relief. Spirit
 // keepers specialise in recovering a lost lode and protecting rich veins.
 const peaceful=g.style===6,keeper=g.style===7
 let best={score:peaceful?9:3,kind:'蓄灵',from:lands[0],target:null}
 const choose=(value,kind,r,target=null)=>{
  let preference=0
  if(peaceful)preference=kind==='驰援'?12:kind==='筑城'?4:kind==='攻城'?-16:kind==='夺脉'?-12:0
  if(keeper)preference=kind==='复脉'?24:kind==='夺脉'?(target.vein-3)*4:kind==='招徒'?3:0
  const score=value+preference+bias(w,g,kind,target)+die(r,t,53+(target?.vein||0)+g.id)*4.6
  if(score>best.score)best={score,kind,from:r,target}
 }
 for(const r of lands){
  const exposed=r.keeper!==g.id,free=r.food,fort=r.city
  const rivals=around(w,r)
  const border=rivals.some(q=>q.owner&&q.owner!==g.id)
  const gap=capacity(r)-r.guard
  if(gap>0&&r.apprentices>0&&free>=13&&g.energy>=3)
   choose(5+min(gap,10)*1.35+(exposed?11:0)+(g.style===3?3:0)+(r.guard<5?13:0),'招徒',r)
  if(!r.raising&&fort<3&&r.houses>=4+fort*2&&free>=19+fort*5&&r.wood>=17+fort*4&&g.energy>=9+fort*6)
   choose(17-fort*2+(border?4:0)+(g.style===2?6:0)+(r.guard<5?-10:0),'筑城',r)
  if(exposed&&r.guard>=3&&free>=9&&g.energy>=3)choose(23+r.guard*.45,'复脉',r,r)
  if(!free||r.guard<5)continue
  for(const q of rivals){
   if(q.owner===g.id){
    if(q.guard<6&&r.guard>q.guard+5&&free>=7)
     choose(15+(q.keeper!==g.id?16:0),'驰援',r,q)
    continue
   }
   if(!ready(q,t)||t<g.rest||t-(q.since??-90)<12||t-(g.lastRaid??-90)<8)continue
   const siege=q.keeper===g.id
   const target=seatPower(q)
   const revenge=g.grudge===q.owner&&t<g.anger
   const wealth=q.vein+(q.food>50?1:0)
   const drive=(g.style===0||g.style===5?5:0)+(revenge?5:0)-max(0,lands.length-2)*1.8
   const advantage=(r.guard-target)*1.25
   if(siege&&r.guard>=6&&free>=15&&g.energy>=8)
    choose(26+wealth+drive+advantage,'攻城',r,q)
   else if(!siege&&free>=10&&g.energy>=5)
    choose(6+wealth*1.7+drive+advantage+(!q.owner?7:0)+(r.guard>=capacity(r)-1?4:0),'夺脉',r,q)
  }
 }
 return best
}
function home(w,p){
 const {from:r,kind,who:g,target:q}=p
 const d=w.dynasty,gain=r.city
 g.action=kind
 if(kind==='招徒'){
  const n=min(3,r.apprentices,capacity(r)-r.guard,floor(g.energy/2))
  if(n<=0)return
  r.food-=n*3;r.apprentices-=n;g.energy-=2*n;r.guard+=n
  d.tally.recruited+=n
  if(r.guard<=7||r.guard>=capacity(r))log(w,r,'收徒',g.name+'在'+region(r).name+'收徒'+n+'队，驻守'+r.guard+'队')
 }else if(kind==='筑城'){
  r.food-=13+gain*5;r.wood-=14+gain*4;g.energy-=9+gain*6
  reserve(r,6+gain*2,4)
  beginCity(w,r)
  log(w,r,'营建',g.name+'在'+region(r).name+'开工建'+titles[r.city+1])
 }else if(kind==='驰援'){
  r.food-=5;r.guard-=3;q.guard+=3
  if(r.cadres&&q.cadres)q.cadres.push(...r.cadres.splice(-3))
  log(w,q,'驰援',g.name+'从'+region(r).name+'调来三队门人')
 }else if(kind==='蓄灵')g.energy=min(120,g.energy+2)
}
// Select once at muster. A third faction may be holding the lode.
export function defender(w,q,kind){
 if(kind==='攻城'||!q.keeper||q.owner===q.keeper)return q
 const local=around(w,q).filter(a=>a.owner===q.keeper)
 return local.sort((a,b)=>b.guard-a.guard)[0]||w.cells[w.dynasty.groups[q.keeper]?.seat]
}
// An army can only be on one road or battlefield. Locks belong to the world
// clock and expire even when the commander has closed the browser.
export function occupied(w,except=0){
 const cells=new Set(),d=w.dynasty
 for(const b of Object.values(d.wars)){
  cells.add(b.site)
  for(const team of b.teams)cells.add(team.at)
 }
 for(const m of Object.values(d.marches||{}))if(m.uid!==except){
  cells.add(m.from);cells.add(m.site);cells.add(m.hold)
 }
 return cells
}
export function contest(w,p,defeats){
 const {from:r,target:q,who:g,kind}=p,t=w.tick,d=w.dynasty
 if(r.owner!==g.id||q.owner!==p.owner||q.keeper!==p.keeper||r.guard<3){g.action='撤军';return}
 const siege=kind==='攻城',recover=kind==='复脉'
 const foe=d.groups[siege?q.owner:q.keeper||q.owner]
 const price=siege?8:recover?3:5,food=siege?12:recover?7:8
 if(!p.paid&&(r.food<food||g.energy<price)){g.action='整补';return}
 if(!p.paid){g.energy-=price;r.food-=food}
 g.action=kind+' · '+region(q).name
 if(!recover)g.lastRaid=t
 const force=(p.deployed??r.guard)*(.89+.27*die(r,t,501+g.id))+(g.style===5?1:0)
 let defense,other=defender(w,q,kind)
 if(recover||!siege&&foe&&foe.id!==q.owner){
  defense=max(2,other?.guard||0)*.72+2
 }else{
  defense=(q.guard*(siege?.76:.67)+q.city*(siege?1.38:.39)+1)*(.83+.38*die(q,t,527))
 }
 if(foe&&other?.guard&&other.owner===foe.id){
  const battle=mobilize(w,p,other,foe,force,defense)
  r.blocked=q.blocked=t+12
  log(w,q,'交战',g.name+'与'+foe.name+'在'+battle.town+'交锋，'+kind+'之战已起')
  return
 }
 // Empty settlements and abandoned lodes do not raise an imaginary army.
 outcome(w,r,q,g,foe,kind,force>defense,0,defeats,p.deployed)
}
function outcome(w,r,q,g,foe,kind,victory,loss,defeats,deployed=undefined){
 const t=w.tick,d=w.dynasty,siege=kind==='攻城',recover=kind==='复脉',site=region(q).name
 if(foe){foe.grudge=g.id;foe.anger=t+44}
 if(!victory){
  g.rest=t+12
  if(siege)documentWorks(w,q,wreck(q,foe,region(q),t,'守城时损失了城外工坊',true))
  log(w,q,'守住',(foe?.name||site)+'挡下'+g.name+'，来军折损'+loss+'队')
  return
 }
 g.wins++
 if(!siege){
  q.keeper=g.id;d.tally.seized++
  log(w,q,recover?'复脉':'夺脉',g.name+(recover?'夺回':'占据')+site+'灵脉，每轮得灵气 '+q.vein)
  return
 }
 if(q.owner)documentWorks(w,q,wreck(q,d.groups[q.owner],region(q),t,'被'+g.name+'攻破城池'))
 if(q.owner)defeats.set(q.owner,{r:q,by:g.name})
 const n=max(1,min(r.guard,ceil((deployed??r.guard)*.46)))
 if(r.cadres&&r.lineage===r.owner){
  q.lineage=g.id;q.cadres=r.cadres.splice(0,n)
 }else{delete q.lineage;delete q.cadres}
 r.guard-=n;q.guard=n;q.injured=0;q.owner=g.id;q.keeper=g.id;q.city=max(0,q.city-1);q.since=t
 q.food=max(0,q.food-6);q.civic=max(0,q.civic-12)
 d.tally.taken++
 log(w,q,'易主',g.name+'攻下'+site+'，调入'+n+'队弟子驻守',true)
}
// Finish the preceding campaign before fresh council orders. No client or
// scene needs to be watching. A save can resume on any volley.
export function campaigns(w,now){
 // A sleeping server can settle many volleys at once. Resolve them by
 // world time, including the moments at which a marching army returns.
 // Otherwise two sieges ending in one season can be recorded out of order.
 const times=new Set()
 for(const army of Object.values(w.dynasty.marches||{})){
  if(army.until<now)times.add(army.until)
 }
 for(const b of Object.values(w.dynasty.wars)){
  for(let i=b.round+1;i<=duration/beat;i++){
   const due=b.start+i*beat
   if(due>=now-1e-7)break
   times.add(due+1e-7)
  }
 }
 for(const time of [...times].sort((a,b)=>a-b))resolveAt(w,time)
 resolveAt(w,now)
}
function resolveAt(w,now){
 const d=w.dynasty,defeats=new Map()
 let settled=false
 for(const m of Object.values(d.marches||{}))if(m.until<=now){
  delete d.marches[m.uid]
  const g=d.groups[m.group]
  if(g){g.action='回师';log(w,w.cells[m.from],'回师',g.name+'军粮用尽，收兵回山')}
 }
 for(const [key,res] of Object.entries(d.results))if(now>=res.at+15)delete d.results[key]
 for(const [key,b] of Object.entries(d.wars)){
  const previous=b.round
  advanceBattle(b,now)
  d.serial+=b.round-previous
  if(now<b.start+duration&&b.teams[0].left&&b.teams[1].left)continue
  delete d.wars[key];settled=true
  const [a,e]=b.teams,r=w.cells[a.at],q=w.cells[key],g=d.groups[a.id],foe=d.groups[e.id]
  if(!g||!foe||!r||!q||r.owner!==a.id||q.owner!==b.owner||q.keeper!==b.keeper||!q.people){
   if(q)log(w,q,'罢战',b.town+'战局有变，两军撤离')
   continue
  }
  const losses=[]
  for(const side of b.teams){
   const camp=w.cells[side.at]
   let n=0
   if(camp?.owner===side.id){
    // Survivors regroup. Wounds carry over to the next field engagement.
    const hits=side.size-side.left+(camp.wounded||0)
    n=min(camp.guard,floor(hits/cohort));camp.wounded=hits%cohort
    if(camp.cadres&&camp.lineage===camp.owner){
     // Lost squads disband first. The reserve did not take the field.
     const troops=camp.cadres.splice(0,side.line.length)
     troops.forEach(row=>row[2]++)
     const lost=new Set(side.line.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]).slice(0,n).map(x=>x[1]))
     warMemory(w,b,side,troops,lost)
     camp.cadres.unshift(...troops.filter((_,i)=>!lost.has(i)))
    }
    camp.guard-=n;camp.injured=min(8,(camp.injured||0)+n)
   }
   losses.push(n)
  }
  const victory=r.guard>0&&a.left>0&&(e.left===0||b.points[0]>b.points[1])
  const winner=victory?0:1,champ=b.teams[winner]
  const helped=Object.values(b.members).filter(m=>m.casts>0).length
  const line=champ.name+'在'+b.town+(victory?(b.siege?'破城':'夺得灵脉'):(b.siege?'守住城池':'护住灵脉'))+(helped?(b.leader?'，修士助阵 ':'，散修助阵 ')+helped+' 人':'')
  const at=min(now,b.start+duration,b.start+b.round*beat)
  if(now<at+15)d.results[key]={at,id:b.id,line,winner,site:key,points:b.points}
  for(const [uid,m] of Object.entries(b.members)){
   // No character clock, rank or position is touched by an offline report.
   const diary=d.diary??=[]
   diary.unshift({uid:Number(uid),tick:w.tick,battle:b.id,text:b.town+' · '+b.kind+'　助'+b.teams[m.side].name+'，'+(m.side===winner?'胜':'败')+'。施法 '+m.casts+' 次，击退 '+m.hits+' 人。'+line})
   if(diary.length>120)diary.pop()
  }
  log(w,q,'战果',line,true)
  outcome(w,r,q,g,foe,b.kind,victory,losses[0],defeats,b.leader?max(1,a.line.length-losses[0]):undefined)
  if(b.leader&&victory)q.truce=w.tick+6
  if(b.siege&&victory)q.wounded=0
 }
 if(defeats.size)reconcile(w,defeats)
 if(settled)syncRanks(w)
}
export function completeCity(w,r){
 w.dynasty.tally.built++
 log(w,r,'营建',w.dynasty.groups[r.owner].name+'在'+region(r).name+'建成'+titles[r.city],r.city===3)
}
export function council(w,catchUp){
 const d=councilSeed(w),t=w.tick
 advanceCities(w,r=>completeCity(w,r))
 if(t%interval)return
 const defeats=new Map(),reserved=occupied(w)
 livesTurn(w,reserved,found)
 for(const k of w.order){
  if(reserved.has(k))continue
  const r=soil(w.cells[k])
  if((r.owner||r.people)&&r.last<t)catchUp(w,r)
  if(!r.owner){found(w,r);continue}
  if(!r.people){
   documentWorks(w,r,wreck(r,d.groups[r.owner],region(r),t,'失去了最后一户居民'))
   defeats.set(r.owner,{r});r.owner=r.keeper=r.guard=0;r.vacant=t+20
   if(r.city)r.city--
   continue
  }
  // Households feed the garrison. Famine or a severed vein is a real cost.
  const supply=ceil(r.guard/6)+r.city
  if(r.food<supply||r.water<9)r.guard=max(0,r.guard-3)
  if(r.keeper!==r.owner)r.guard=max(0,r.guard-1)
  if(r.food>=supply)reserve(r,0,r.city)
  r.food=max(0,r.food-supply)
  r.apprentices=min(8,r.apprentices+(r.food>16&&r.water>24?2:0))
  if(t-r.since>64&&!r.guard&&r.food<8){
   const g=d.groups[r.owner]
   documentWorks(w,r,wreck(r,g,region(r),t,'断粮撤离'))
   log(w,r,'离散',g.name+'粮道断绝，撤出'+region(r).name,true)
   defeats.set(r.owner,{r});r.owner=r.keeper=0;r.vacant=t+24
  }
 }
 reconcile(w,defeats)
 const orders=[]
 for(const entry of count(w).values()){
  const {g,lands,income}=entry
  g.energy=max(0,min(120,g.energy+income-max(0,lands.length-1)))
  if(lands.some(r=>reserved.has(coord(r))))continue
  const p=decide(w,entry),q=p.target
  if(g.chief&&['攻城','夺脉','复脉','驰援'].includes(p.kind)){g.action='待命';continue}
  if(q&&(reserved.has(coord(q))||t<(q.truce||0)))continue
  orders.push({...p,who:g,owner:q?.owner,keeper:q?.keeper})
 }
 const raids=[]
 for(const p of orders){
  if(['攻城','夺脉','复脉'].includes(p.kind))raids.push(p)
  else home(w,p)
 }
 // Stable priority, with a single winner per contested site. A commander
 // whose base has fallen cannot also spend its troops in the same council.
 const initiative=p=>p.score+die(p.from,t,687)*7
 raids.sort((a,b)=>initiative(b)-initiative(a)||a.who.id-b.who.id)
 const locked=new Set(reserved)
 for(const p of raids){
  const k=coord(p.target)
  if(locked.has(k)||locked.has(coord(p.from))){p.who.action='观望';continue}
  const other=p.kind==='攻城'?p.owner:p.keeper
  if(other&&other!==p.owner&&around(w,p.target).some(q=>q.owner===other&&locked.has(coord(q)))){p.who.action='观望';continue}
  const hold=defender(w,p.target,p.kind)
  if(hold&&locked.has(coord(hold)))continue
  contest(w,p,defeats);locked.add(k)
  if(d.wars[k])for(const army of d.wars[k].teams)locked.add(army.at)
 }
 reconcile(w,defeats)
 construction(w,locked)
 syncRanks(w)
 d.serial++
 if(t-d.past.at(-1).tick>=120)record(w)
}
export function summary(w){
 const d=councilSeed(w)
 return {...d.tally,tick:w.tick,active:Object.keys(d.groups).length}
}
export function report(w){
 const d=councilSeed(w)
 const factions=Array.from(count(w).values()).map(({g,lands,mines,army,income})=>({...g,lands:lands.length,mines,army,income})).sort((a,b)=>b.lands-a.lands||b.army-a.army||a.id-b.id)
 const rows=w.order.map(k=>{const r=w.cells[k];return [k,r.owner,r.keeper,r.city,r.guard]})
 const events=d.events.filter(e=>!['收徒','驰援'].includes(e[2])).slice(0,9)
 const feed=[...events,...d.annals].filter((a,i,l)=>l.findIndex(b=>a[0]===b[0]&&a[3]===b[3])===i).sort((a,b)=>b[0]-a[0])
 return {wars:Object.values(d.wars).map(briefWar),tick:w.tick,serial:d.serial,rows,factions,obituary:d.obituary,events:feed.slice(0,28),past:d.past,tally:d.tally}
}

