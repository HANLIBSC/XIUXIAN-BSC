import {isDeepStrictEqual} from 'node:util'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {create,exchange,clock} from '../src/session.js'
import {evolve} from '../src/society.js'
import {openBook} from '../src/history.js'
import {warMemory,years,town} from '../src/lives.js'
import {readMail,unread} from '../src/letters.js'
import {realms} from '../src/land.js'
const copy=x=>JSON.parse(JSON.stringify(x))
let seq=0
function player(d,key='one'){
 const connections=new Map()
 const cmd=(act,v,position=null,nonce='n'+(++seq),mail={request:1})=>exchange(d,connections,{key,act,v,nonce,position,present:true,active:false,mail},seq)
 const ok=(...args)=>{const r=cmd(...args);assert(r.result?.ok,r.result?.msg);return r}
 const post=(move,id,art,nonce)=>cmd('mail',{move,id,art},null,nonce)
 const send=(move,id,art,nonce)=>{const r=post(move,id,art,nonce);assert(r.result?.ok,r.result?.msg);return r}
 const back=(alias='归鹤')=>{ok('rest',null,{x:-8,y:2,z:96,yaw:0});return ok('next',alias)}
 return {cmd,ok,post,send,back}
}
function begin(art='blade',start=0){
 const db=create()
 if(start)evolve(db.frontier,start*30)
 const c=player(db),initial=c.ok('enter','白露')
 const w=db.frontier,mail=initial.mail.mail,id=mail.person,a=w.ink.people[id],f=w.ink.lineages[initial.p.soul]
 assert.equal(mail.type,'ask');assert(!a.master);assert.equal(mail.proof[0].age,years(w,a))
 assert.equal(mail.proof[0].food,w.cells[a.site].food);assert.equal(mail.proof[0].stage,realms[a.rank])
 assert(mail.words.includes(town(a.site)));assert(mail.words.includes(a.name))
 c.send('accept',mail.id)
 const q=a.qi
 if(art){c.send('teach',id,art,'teach');c.send('teach',id,art,'teach')
  assert.equal(a.qi,q+8);assert(!c.post('teach',id,'calm').result.ok);assert.equal(a.art,art)}
 return {db,c,w,f,id,a}
}
function verify(f,w){
 const seen=new Set()
 for(const m of f.letters){
  const e=f.events[m.event-1],a=w.ink.people[e.person]||w.ink.dead[e.person]
  assert.equal(e.name,a.name)
  assert.equal(e.t,m.t)
  assert.equal(e.person,m.person)
  assert(!seen.has(e.id));seen.add(e.id)
  assert(m.ref.includes(e.id))
  assert(m.ref.every(id=>id<=m.event&&f.events[id-1].person===m.person))
  if(a.end!=null)assert(m.t<=a.end)
  if(e.kind==='突破'){
   assert.equal(e.rank,e.previous+1)
   assert(m.words.includes(realms[e.rank]))
   assert(a.events.some(([t,text])=>t===m.t&&text.includes(realms[e.rank])))
  }
  if(e.kind==='传功')assert(m.words.includes(e.method)&&a.events.some(([t,text])=>t===e.t&&text.includes(e.method)))
  if(e.kind==='传给下一代'){
   const next=w.ink.people[e.to]||w.ink.dead[e.to];assert.equal(next.taughtBy,a.id)
   assert.equal(next.art,a.art);assert(m.words.includes(next.name))
  }
  if(e.kind==='战伤')assert(a.events.some(([t,text])=>t===m.t&&text.includes('负伤')))
  if(e.kind==='转世')assert(f.lives.find(x=>x.uid===e.after))
 }
}
// The archive belongs to a soul, even when two players use identical names.
{
 const {db,c,w,f,id,a}=begin()
 const friend=player(db,'two'),other=friend.ok('enter','白露')
 assert(!friend.post('invite',id).result.ok)
 assert(!friend.post('inherit',id).result.ok)
 assert(!other.mail.rows.some(x=>x.person===id))
 assert(!JSON.stringify(other.s.frontier).includes('听风剑法'))
 assert(!('lineages' in other.p))
 const size=f.letters.length
 for(let i=0;i<40;i++)c.cmd(null,null)
 assert.equal(size,f.letters.length)
 const stamp=c.cmd(null).mail.stamp
 assert.equal(c.cmd(null,null,null,null,{request:1,stamp}).mail,undefined)
 c.back()
 const found=f.letters.at(-1)
 assert.equal(found.type,'recognize');assert(found.words.includes('白露')&&found.words.includes('听风剑法'))
 assert(!c.post('inherit',id).result.ok)
 const d=copy(db),next=player(d)
 next.send('recognize',found.id)
 next.send('inherit',id);assert.equal(d.players.one.qi,8)
 assert(!next.post('inherit',id).result.ok)
 next.back('白露')
 assert(!next.post('recognize',found.id).result.ok)
 const latest=d.frontier.ink.lineages[1].letters.at(-1)
 next.send('recognize',latest.id)
 assert(!next.post('inherit',id).result.ok)
 const same=friend.back('归鹤');assert(!same.mail.rows.some(x=>x.person===id))
 verify(d.frontier.ink.lineages[1],d.frontier)
 console.log('PASS invitations, contention, two identities, duplicate delivery, two rebirths, stale and repeated replies')
}
// Two forks of the same world. The actual decision alone changes practice.
{
 const {db,w,a,id}=begin(null)
 const d=copy(db),e=copy(db)
 const old=a.qi
 player(d).send('teach',id,'blade')
 player(e).send('teach',id,'ward')
 evolve(d.frontier,120);evolve(e.frontier,120)
 assert.equal(d.frontier.ink.people[id].qi,e.frontier.ink.people[id].qi+1)
 assert.equal(a.qi,old)
 const quit=c=>c.ok('rest',null,{x:-8,y:2,z:96,yaw:0})
 const z=player(db);quit(z);const reply=z.ok('next','阿晚').mail.mail
 assert(reply.words.includes(town(a.site))&&!reply.words.includes('听风剑法'))
 // Find the same real lethal roll in an unsheltered and a protected squad.
 const side={line:[0]},foe={id:a.sect===1?2:1,name:'测试对手'}
 const battle={teams:[side,foe],id:71,town:town(a.site)}
 const original=copy(w)
 let hit
 for(let i=0;i<18;i++){
  const t=copy(original);t.tick=i
  t.ink.people[id].art=null
  warMemory(t,battle,side,[[0,0,0,[id]]],new Set([0]))
  if(t.ink.dead[id]){hit=i;break}
 }
 assert(hit!=null)
 const ward=copy(original);ward.tick=hit;ward.ink.people[id].art='ward'
 warMemory(ward,battle,side,[[0,0,0,[id]]],new Set([0]))
 assert(ward.ink.people[id]?.shieldSpent)
 warMemory(ward,battle,side,[[0,0,0,[id]]],new Set([0]))
 assert(ward.ink.dead[id])
 console.log('PASS separate disciplines, one lethal strike absorbed, untrained pupil remembers only the actual meeting')
}
{
 // Join after the first two councils. Trade changes which applicant
 // actually fights and asks their teacher about leaving the sect.
 const {db,c,w,f,id}=begin('blade',8)
 const snapshot=copy(f.letters[0])
 let injury,decision
 for(let i=0;i<90;i++){
  evolve(w,30)
  if(!injury&&f.letters.some(m=>m.type==='hurt'))injury=copy(db)
  if(!decision&&f.letters.some(m=>m.type==='choice'))decision=copy(db)
 }
 assert(injury&&decision,'world should produce a real wound and a real decision')
 const message=(d,type)=>d.frontier.ink.lineages[1].letters.find(m=>m.type===type)
 const wound=message(injury,'hurt'),split=message(decision,'choice')
 assert(!player(injury).post('heal',wound.id).result.ok)
 injury.players.one.herb=1
 const late=copy(injury)
 evolve(late.frontier,30*13)
 assert(!player(late).post('heal',wound.id).result.ok);assert.equal(late.players.one.herb,1)
 const aid=player(injury)
 aid.send('heal',wound.id)
 assert(!aid.post('heal',wound.id).result.ok);assert.equal(injury.players.one.herb,0)
 const other=copy(decision)
 player(decision).send('stay',split.id);player(other).send('leave',split.id)
 assert(decision.frontier.ink.people[id].grief<other.frontier.ink.people[id].grief)
 assert.deepEqual(snapshot,f.letters[0])
 verify(f,w)
 assert(f.events.some(e=>e.kind==='传给下一代'))
 assert(f.events.some(e=>e.kind==='突破'))
 console.log('PASS event citations, teaching a subsequent generation, support vs leave, no herbs, late medicine')
}
{
 const {db,w,f,c,a,id}=begin()
 w.carry=4.54
 const z=copy(db)
 const early=copy(f.letters[1]),first=copy(w.ink.pages.at(-1))
 db.updated=500;clock(db,new Map(),0,.05,500+28800000)
 for(let i=0;i<960;i++)evolve(z.frontier,30)
 assert(isDeepStrictEqual(w,z.frontier),'fractional season: autonomous simulation differed with cadence')
 assert(w.ink.dead[id]&&Object.keys(w.ink.dead).length>490)
 verify(f,w)
 assert.deepEqual(f.letters[1],early)
 assert(w.ink.older.some(e=>e.id===first.id))
 assert.equal(openBook(w,db.players.one,{tab:'world',id:first.id}).focus.text,first.text)
 const d=copy(db),re=player(d)
 const archive=d.frontier.ink.lineages[1]
 const old=archive.letters.length
 const after=re.back('问月')
 assert(!archive.letters.slice(old).some(x=>x.person===id))
 assert(!archive.letters.some(x=>x.person===id&&x.type==='recognize'))
 assert.equal(readMail(d.frontier,after.p,{request:2,tab:'pupils',id}).profile.dead,true)
 assert(archive.letters.some(m=>m.type==='notice'&&m.person===id))
 re.send('inherit',id);assert(!re.post('inherit',id).result.ok)
 assert.equal(after.p.qi,8)
 assert.equal(openBook(d.frontier,after.p,{tab:'lives',id}).person.name,a.name)
 re.send('allRead',0);assert.equal(unread(d.frontier,after.p).count,0)
 console.log('PASS eight hours = 960 individual ticks; early letter, archived public event, later inheritance, no ghost letters.',Object.keys(w.ink.dead).length,'retained biographies')
}
{
 const db=create(),w=db.frontier,c=player(db)
 const init=c.ok('enter','谷青')
 const a=w.ink.people[init.mail.profile.id]
 const before=w.ink.lineages[1].letters.length
 const v={id:a.id,move:'offer'}
 c.ok('ink',v,null,'same')
 const r=c.ok('ink',v,null,'same')
 assert.equal(r.mail.total,before+1)
 assert.equal(r.mail.mail.type,'contact')
 assert(r.mail.mail.proof.at(-1).text.includes(a.name))
 assert.equal(a.qi,12)
 assert.equal(r.p.stone,0)
 console.log('PASS one factual letter per accepted gift even when retried')
}
if(process.env.OLD){
 const d=JSON.parse(readFileSync(process.env.OLD))
 const w=d.frontier,past=copy(d.players),before=copy(w.ink.pages)
 const sample=Object.entries(past).find(([key,p])=>!p.dead)
 assert(sample)
 const [key,start]=sample
 const r=player(d,key).ok('enter',start.name)
 assert.equal(r.p.uid,start.uid);assert.equal(r.p.qi,start.qi);assert.equal(r.p.life,start.life)
 assert(r.mail.rows.length>0);assert.deepEqual(w.ink.pages,before)
 const d2=copy(d)
 evolve(w,28800)
 for(let i=0;i<960;i++)evolve(d2.frontier,30)
 assert(isDeepStrictEqual(w,d2.frontier),'real save: simulated history changed with clock cadence');assert.deepEqual(d.players,d2.players)
 console.log('PASS migrated existing realm, 8h of offline mail on old save',w.tick,'pages',w.ink.pages.length+(w.ink.older||[]).length,'bytes',JSON.stringify(d).length)
}

