import assert from 'node:assert/strict'
import {newWorld,evolve,visibleWorld,actWorld} from '../src/society.js'
import {create,exchange,clock} from '../src/session.js'
import {timeOf,formation,theatre,duration,cohort} from '../src/battle.js'
import {report} from '../src/sects.js'
import {coastHeight,roofAt} from '../src/geography.js'

const clone=x=>JSON.parse(JSON.stringify(x))
function find(siege){
 const w=newWorld()
 for(let n=0;n<300;n++){
  evolve(w,120)
  for(const b of Object.values(w.dynasty.wars)){
   if(b.siege!==siege||siege&&w.cells[b.site].city<2||b.teams.some(a=>a.size<150))continue
   return {w,k:b.site}
  }
 }
 throw Error('No autonomous large encounter')
}
const siege=find(true),lode=find(false)
let checked=0
for(const {w,k} of [siege,lode]){
 const b=w.dynasty.wars[k]
 assert(report(w).wars.some(a=>a.id===b.id))
 assert.equal(visibleWorld(w,{x:0,y:1,z:0}).battle,null)
 const x=clone(w),y=clone(w)
 for(let t=1;t<duration;t+=7){
  for(let side=0;side<=1;side++){
   for(let j=0;j<b.teams[side].size;j++){
    const p={}
    formation(b,side,j,t,p)
    assert(p.y>coastHeight(p.x,p.z)+1&&p.y>roofAt(p.x,p.z,w)+1)
    checked++
   }
  }
 }
 evolve(x,120)
 for(let j=0;j<480;j++){
  evolve(y,.25)
  if(j===275)Object.assign(y,clone(y))
  if(j!==479){
   const f=y.dynasty.wars[k]
   assert.equal(y.cells[k].owner,w.cells[k].owner)
   assert.equal(y.cells[k].keeper,w.cells[k].keeper)
   for(const a of f.teams){
    assert.equal(a.left,a.line.reduce((n,a)=>n+a,0))
    assert(a.line.every(v=>v<=cohort&&v>=0))
   }
  }
 }
 assert.deepEqual(x,y)
 assert.equal(x.dynasty.results[k].id,b.id)
 assert.notEqual(x.dynasty.wars[k]?.id,b.id)
}
console.log('PASS real skirmishes, ground and roof clearance',checked,'positions; 480 successive frames = unattended battle')

function outcome(state,side){
 const w=clone(state.w),k=state.k,b=w.dynasty.wars[k]
 const player={...theatre(b),uid:23,rank:0}
 const action=(move,side)=>actWorld(w,player,'battle',{id:b.id,move,side})
 evolve(w,11)
 if(side>=0){
  assert(action('join',side).ok)
  while(timeOf(w)<b.start+duration){
   assert(action('sword').ok)
   assert(!action('sword').ok)
   evolve(w,4)
  }
 }else evolve(w,109)
 const result=w.dynasty.results[k]
 assert(!action('sword').ok)
 if(side>=0){
  assert.equal(result.winner,side)
  assert(visibleWorld(w,player).diary.some(d=>d.battle===b.id&&d.text.includes('击退')))
  assert.equal(visibleWorld(w,{...player,uid:2}).diary.length,0)
 }
 const q=w.cells[k]
 if(side===0&&b.siege){assert.equal(q.owner,b.teams[0].id);assert.equal(q.city,state.w.cells[k].city-1)}
 if(side===1&&b.siege)assert.equal(q.owner,b.owner)
 if(side===0&&!b.siege){assert.equal(q.keeper,b.teams[0].id);assert.equal(q.owner,b.owner)}
 if(side===1&&!b.siege)assert.equal(q.keeper,b.keeper)
 return result.line
}
for(const state of [siege,lode])console.log('PASS spectator / attacker / defender',...[-1,0,1].map(s=>outcome(state,s)))

const db=create(),peers=new Map(),base=1860000000000
db.frontier=clone(siege.w)
const tick=ms=>clock(db,peers,ms,.05,base+ms)
tick(0)
let nonce=0
const b=db.frontier.dynasty.wars[siege.k]
function run(key,act,v,position,num=String(++nonce)){
 return exchange(db,peers,{key,act,v,position,nonce:num,present:true,active:false},100)
}
const cmd=(key,move,side,id=b.id,pos=null,n)=>run(key,'battle',{id,move,side},pos,n)
for(const key of ['one','two']){
 run(key,'enter',key)
 assert(!cmd(key,'join',0).result.ok)
 assert(run(key,'sail',b.site).result.ok)
 assert(!cmd(key,'join',2).result.ok)
}
assert(!cmd('one','join',1,'previous').result.ok)
assert(!cmd('one','sword').result.ok)
assert(cmd('one','join',0).result.ok);assert(!cmd('one','join',1).result.ok)
assert(cmd('two','join',1).result.ok)
const p=theatre(b)
assert(!cmd('one','sword',0,b.id,{...p,y:p.y+159}).result.ok)
const first=cmd('one','sword',0,b.id,p,'single')
assert(first.result.ok)
const total=b.teams[1].left
assert(cmd('one','sword',0,b.id,p,'single').result.ok)
assert.equal(b.teams[1].left,total)
assert(!cmd('one','sword').result.ok)
// The first autonomous siege can now be a tier-three capital. Exercise
// both sides of the actual shield boundary, including its final millisecond.
assert.equal(b.teams[1].ward,2*db.frontier.cells[siege.k].city)
const expires=b.teams[1].ward*3000
tick(expires-1)
assert(!cmd('two','ward').result.ok)
tick(expires)
assert(cmd('two','ward').result.ok)
assert(cmd('one','sword').result.ok)
assert.equal(b.casts.at(-1).hit,1)
const a=run('one'),c=run('two')
assert.deepEqual(a.s.frontier.battle.teams,c.s.frontier.battle.teams)
assert.equal(c.s.frontier.battle.me.side,1)
assert.equal(a.s.frontier.battle.me.side,0)
const cut=clone(db),cur=clone(db.players)
tick(120050)
clock(cut,new Map(),120050,.01,base+120050)
assert.deepEqual(cut.frontier,db.frontier);assert.deepEqual(db.players,cur)
assert.equal(db.frontier.dynasty.results[b.site].id,b.id)
assert(!cmd('one','sword').result.ok)
assert(!cmd('two','join',0).result.ok)
assert(visibleWorld(db.frontier,db.players.one).diary[0].text.includes('散修助阵 2 人'))
const old=newWorld()
delete old.dynasty.wars;delete old.dynasty.results
evolve(old,30)
assert(old.dynasty.wars&&old.dynasty.results)
console.log('PASS two opposing people, no remote or stale commands, same-cast replay, ward, departure, personal reports, legacy migration')
