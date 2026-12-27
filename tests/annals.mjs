import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {create,clock,exchange} from '../src/session.js'
import {newWorld,evolve,visibleWorld} from '../src/society.js'
import {register,person,years,bias} from '../src/lives.js'
import {headline,openBook} from '../src/history.js'
const clone=x=>JSON.parse(JSON.stringify(x))
const check=(w)=>{
 const b=w.ink,d=w.dynasty,seen=new Set()
 for(const r of Object.values(w.cells)){
  if(!r.owner)continue
  assert.equal(r.guard,r.cadres.length)
  for(const [captain,craft,wars,ids] of r.cadres){
   assert.equal(ids.length,10);assert.equal(captain,b.people[ids[0]].name)
   for(const id of ids){
    const a=b.people[id]
    assert(a&&!seen.has(id)&&a.sect===r.owner&&a.site===r.i+','+r.j)
    assert(a.events.length&&a.trait>=0&&a.trait<6&&a.rank>=0&&a.rank<=4)
    seen.add(id)
   }
  }
 }
 for(const g of Object.values(d.groups)){
  const a=b.people[b.heads[g.id]]
  assert(a&&a.sect===g.id&&!seen.has(a.id))
  if(!g.chief)assert.equal(a.name,g.master)
  seen.add(a.id)
 }
 for(const a of Object.values(b.people)){
  assert.equal(!!a.sect,seen.has(a.id),'orphan #'+a.id+' at '+w.tick)
  const f=b.people[a.friend]
  if(f)assert.equal(f.friend,a.id)
  assert.notEqual(a.master,a.id)
  assert.notEqual(a.enemy,a.id)
 }
}
const sim=newWorld()
check(sim)
let born,held
for(let i=0;i<240;i++){
 evolve(sim,120)
 if(i%8===0)check(sim)
 if(!born)born=Object.values(sim.ink.people).find(a=>a.born>=0&&years(sim,a)===0)
 // The trial is sampled on the day of a real founder's defeat. New
 // doctrine choices change the date, never the required evidence.
 if(sim.tick===136){
  const article=headline(sim)
  assert.equal(article.kind,'覆灭')
  const a=person(sim,article.who),h=sim.ink.houses[a.founded]
  assert(h.end===article.t&&a.rebel<h.born)
  assert(article.text.includes(a.name)&&article.text.includes(h.name))
  const book=openBook(sim,{uid:19},{tab:'lives',id:a.id})
  assert(book.person.links.some(e=>e[0]==='师承'))
  const row=openBook(sim,{uid:19},{tab:'houses',id:h.id})
  assert.equal(row.focus.who,a.id)
  assert(row.focus.events.find(x=>x[1]==='覆灭'))
  held=h.id
 }
}
check(sim)
const b=sim.ink
assert(b.count.taught&&b.count.friends&&b.count.broken&&b.count.found&&b.count.died&&b.count.born)
assert(!b.people[born.id]&&born.end!=null&&born.qi>0)
assert(b.houses[held].end&&b.pages.length<=144)
assert(Object.values(b.people).some(a=>a.rank>=3))
const g=Object.values(sim.dynasty.groups)[0],a=b.people[b.heads[g.id]]
a.hate=93
assert(bias(sim,g,'攻城',{owner:93})>bias(sim,g,'攻城',{owner:94}))
console.log('PASS individual roster, birth to death, kin, teaching, rivalry, revolts, charters, archives',b.count)
let db=create(),seq=0
const links=new Map(),cmd=(key,act,v=null,position=null,nonce='n'+(++seq),book=undefined)=>exchange(db,links,{key,act,v,nonce,position,active:false,present:true,book},1)
const yes=r=>assert(r.result?.ok,r.result?.msg)
const origin={x:-8,y:2,z:96,yaw:0}
for(const key of ['a','b'])yes(cmd(key,'enter','同名'))
evolve(db.frontier,480)
const first=db.players.a.uid,second=db.players.b.uid
const elder=Object.values(db.frontier.ink.people).find(a=>a.sect&&a.qi>=6&&a.rank>=1)
const id=elder.id,sect=elder.sect,qi=elder.qi,choose={move:'offer',id}
yes(cmd('a','ink',choose,null,'fixed'));yes(cmd('a','ink',choose,null,'fixed'))
assert.equal(0,db.players.a.stone);assert.equal(elder.qi,qi+12)
assert(!cmd('a','ink',{move:'take',id}).result.ok)
yes(cmd('b','ink',{move:'take',id}))
assert.equal(db.players.b.qi,6);assert.equal(elder.qi,qi+6)
for(const key of ['a','b'])yes(cmd(key,'rest',null,origin))
db=clone(db)
for(const key of ['a','b'])yes(cmd(key,'next','后身'))
const read=(key,tab='ties',stamp='')=>cmd(key,null,null,null,null,{request:2,tab,stamp})
const A=read('a'),B=read('b')
assert.equal(A.book.rows[0].sign,1);assert.equal(B.book.rows[0].sign,-1)
assert.equal(A.book.echo,1);assert.equal(B.book.echo,1)
assert.deepEqual(read('a','world').book.focus,read('b','world').book.focus)
assert(!read('a','ties',A.book.stamp).book)
assert(!cmd('b','school',{move:'join',id:sect}).result.ok)
const repay=(k,from)=>cmd(k,'ink',{move:'resolve',id,from})
assert(!repay('b',first).result.ok)
assert(!repay('b',second).result.ok)
yes(repay('a',first));assert.equal(db.players.a.qi,12)
assert(!repay('a',first).result.ok);assert.equal(read('a').book.echo,0)
yes(cmd('b','spend'));yes(repay('b',second));assert.equal(db.players.b.qi,16)
yes(cmd('b','school',{move:'join',id:sect}))
assert.equal(read('b').book.echo,0)
assert(!('ink' in A.s.frontier))
assert(!Object.values(A.s.frontier.cells).some(r=>r.cadres))
console.log('PASS two names, isolated souls, no duplicate, shared history, independent book requests, gifts and debts after rebirth')
const journal=read('a','world').book
const liveCopy=clone(db.players.a)
liveCopy.away={from:0,to:12,found:3,fallen:1,taken:2,built:4}
const digest=openBook(db.frontier,liveCopy,{tab:'world',id:-1})
assert.equal(digest.focus.title,'离山小纪')
assert(digest.focus.text.includes('3宗'))
assert.deepEqual(read('a','world').book,journal)
const stop=clone(db.players.a.lastCouncil)
evolve(db.frontier,30*152)
yes(cmd('a','enter','后身'))
const tally=db.frontier.dynasty.tally,home=db.players.a.away
assert.equal(home.from,stop.tick)
assert.equal(home.to,db.frontier.tick)
for(const key of ['found','fallen','taken','built'])assert.equal(home[key],tally[key]-stop[key])
const notice=cmd('a',null,null,null,null,{request:4,tab:'world',id:-1}).book.focus
assert.equal(notice.title,'离山小纪')
assert(notice.related.length>0&&notice.related.every(e=>e.t>home.from&&e.t<=home.to))
assert(!read('b','world').book.rows.some(e=>e.id===-1))
assert(!db.frontier.ink.pages.some(e=>e.id===-1))
console.log('PASS return notice, personal time range and actual faction changes',notice.text)
if(process.env.LEGACY){
 const data=JSON.parse(readFileSync(process.env.LEGACY))
 const was=clone(data.players),t=data.frontier.tick,w=data.frontier
 const counts=w.order.map(id=>w.cells[id].guard),prior=w.dynasty.annals.length
 delete w.ink
 register(w);check(w)
 assert.deepEqual(w.order.map(id=>w.cells[id].guard),counts)
 assert.equal(w.ink.pages.length,prior)
 assert(!Object.values(w.ink.people).some(a=>a.events.some(e=>e[0]<t)))
 const k=clone(data)
 clock(data,new Map(),10000,.1,data.updated+28800000)
 for(let j=0;j<960;j++)evolve(k.frontier,30)
 check(w)
 assert.deepEqual(w,k.frontier)
 assert.deepEqual(data.players,was)
 const payload=JSON.stringify(visibleWorld(w,{x:0,y:80,z:0})).length
 assert(payload<160000)
 console.log('PASS old save, retained identities, eight hours, 960 matching steps',Object.keys(w.ink.people).length,'living, public size',payload)
}

