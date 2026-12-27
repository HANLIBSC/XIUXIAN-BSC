import assert from 'node:assert/strict'
import {create,exchange,clock} from '../src/session.js'
import {actSchool,missionDistance,schoolBook,taskInfo} from '../src/school.js'
import {flight} from './test-flight.mjs'
import {evolve,visibleWorld} from '../src/society.js'
import {highBlock} from '../src/geography.js'
import {actBattle,place,timeOf} from '../src/battle.js'
const clone=x=>JSON.parse(JSON.stringify(x))
let seq=0
const db=create(),w=db.frontier,d=w.dynasty,connections=new Map()
const cmd=(key,act,v=null,position=null,nonce=String(++seq))=>exchange(db,connections,{key,position,nonce,active:false,present:true,act,v,school:-1},seq)
const invoke=(p,v)=>actSchool(w,p,v)
const pass=r=>{assert.equal(r.ok,true,r.msg);return r}
const fail=r=>assert(!r.ok,'应该被拒绝 '+r.msg)
const first=cmd('one','enter','沈鹤').p,second=cmd('two','enter','江遥').p
const task=p=>taskInfo(w,p)
const choice=(p,level)=>({move:'promote',level})
for(const p of [first,second]){
 pass(invoke(p,{move:'join',id:1}))
 fail(invoke(p,{move:'join',id:2}))
 fail(invoke(p,{move:'hire',from:'2,0',craft:0}))
 for(let level=0;level<4;level++){
  assert.equal(p.school.level,level)
  fail(invoke(p,choice(p,level)))
  const rite={move:'rite',level}
  fail(invoke(p,rite))
  const {x,y,z}=task(p);Object.assign(p,{x,y,z})
  pass(invoke(p,rite));fail(invoke(p,rite))
  if(level!==3||p===first)pass(invoke(p,choice(p,level)))
 }
}
fail(invoke(second,{move:'promote',level:3}))
assert.equal(d.groups[1].chief,first.uid)
pass(invoke(first,{move:'leave'}))
pass(invoke(second,{move:'promote',level:3}))
assert.equal(d.groups[1].master,'江遥')
const site=schoolBook(w,first).open[0].id
// A founder chooses the new path through the same paid action as the six
// original lineages. Their choice must reach remote visitors' world maps.
for(const [style,name] of [[6,'玉泉禅寺'],[7,'碧岚灵谷']]){
 const copy=clone(w),p=clone(first)
 const result=actSchool(copy,p,{move:'found',site,name,style})
 pass(result)
 const g=copy.dynasty.groups[p.school.id]
 assert.equal(g.style,style)
 assert.equal(g.chief,p.uid)
 assert.equal(p.stone,0)
 assert.equal(visibleWorld(copy,p).cells[site].sectStyle,style)
}
const proposal={move:'found',site,name:'照夜剑宗',style:0}
for(const v of [{name:'<b>x</b>'},{name:d.groups[2].name},{style:-1},{style:8},{site:'2,0'}])fail(invoke(first,{...proposal,...v}))
assert.equal(first.stone,1)
pass(cmd('one','school',proposal,null,'found').result)
pass(cmd('one','school',proposal,null,'found').result)
assert.equal(first.stone,0)
const g=d.groups[first.school.id],r=w.cells[site]
assert.equal(g.chief,first.uid)
const hire={move:'hire',from:site,craft:0}
fail(invoke(second,hire))
for(let i=0;i<5;i++)pass(invoke(first,{...hire,craft:i%3}))
assert.equal(r.guard,26);assert.equal(r.food,34);assert.equal(g.energy,22)
assert.equal(r.cadres.length,26)
assert.deepEqual(new Set(r.cadres.map(a=>a[1])),new Set([0,1,2]))
fail(invoke(first,hire))
console.log('PASS four duties, merit, succession race, names, founding, exact cost, no duplicate enlistment')
evolve(w,111.132)
const depart={move:'depart',from:site,site:'2,0',kind:'夺脉',n:23}
for(const x of [{n:27},{kind:'攻城'},{n:3.1},{n:-1},{site:'bad'},{from:'2,0'}])fail(invoke(first,{...depart,...x}))
const before=r.food,spirit=g.energy
pass(invoke(first,depart))
assert.equal(r.food,before-8);assert.equal(g.energy,spirit-5)
fail(invoke(first,depart));fail(invoke(first,{move:'leave'}))
const march=d.marches[first.uid]
const launch={move:'engage',id:march.id}
fail(invoke(first,launch));fail(invoke(second,launch))
const away=clone(w);evolve(away,350);assert(!away.dynasty.marches[first.uid])
const recall=clone(w),copy=clone(first)
pass(actSchool(recall,copy,{move:'recall'}))
assert(!recall.dynasty.marches[first.uid]);assert.equal(recall.cells[site].food,before-8)
const here=cmd('two',null,null,{x:first.x,y:first.y,z:first.z+10,yaw:0})
assert.equal(here.s.frontier.escort.n,23)
evolve(w,11)
assert.equal(r.guard,26)
const target=w.cells['2,0']
Object.assign(first,{x:march.x,y:march.y,z:march.z+70})
const reserved=r.cadres.slice(23).map(x=>x[0])
pass(invoke(first,launch))
const b=d.wars['2,0']
assert.equal(b.start,timeOf(w));assert.equal(b.teams[0].size,230)
assert.equal(b.members[first.uid].side,0)
fail(invoke(first,launch));fail(invoke(first,{move:'leave'}));fail(invoke(first,depart))
Object.assign(second,{x:first.x,y:first.y,z:first.z})
fail(actBattle(w,second,{move:'join',side:0,id:b.id}))
pass(actBattle(w,second,{move:'join',side:1,id:b.id}))
pass(actBattle(w,first,{move:'sword',id:b.id}))
evolve(w,32)
const resume=clone(w)
evolve(w,89);for(let i=0;i<89;i++)evolve(resume,1)
assert.deepEqual(clone(w),resume)
assert.equal(target.keeper,g.id);assert.equal(target.owner,1)
assert.deepEqual(r.cadres.slice(-3).map(x=>x[0]),reserved)
assert.equal(r.cadres.at(-1)[2],0)
assert(r.cadres[0][2]>0)
assert.equal(d.diary.filter(e=>e.uid===first.uid).length,1)
console.log('PASS 230 troops, 30 held in reserve, three warfare roles, exact time across council, offline outcome and replay')
const siege={...depart,kind:'攻城',n:Math.min(22,r.guard)}
pass(invoke(first,siege))
const rematch=d.marches[first.uid]
Object.assign(first,{x:rematch.x,y:rematch.y,z:rematch.z+94})
pass(invoke(first,{...launch,id:rematch.id}))
evolve(w,121)
assert.equal(target.owner,g.id)
assert.equal(target.keeper,g.id)
assert.equal(target.guard,target.cadres.length)
assert(!d.groups[1])
cmd('two',null)
assert(!second.school)
assert(second.oldSchool)
assert.equal(g.wins,2)
first.days=12*64
cmd('one',null);connections.get('one').active=true
clock(db,connections,seq+5,.1)
assert(first.dead)
assert(!g.chief)
assert(g.master===r.clan)
const next=cmd('one','next','远山')
assert.notEqual(next.p.uid,first.uid)
assert(!next.p.school)
console.log('PASS siege, territorial transfer, destruction, succession on death, fresh rebirth')
const fresh=create(),orig=fresh.frontier
const f=flight(()=>{})
let checks=0
for(const id of orig.order){
 const m=place(id)
 for(const hz of [12,36,60]){
  const ss={seals:0,frontier:visibleWorld(orig,m)}
  f.spawn({x:m.x,z:m.z+251,y:m.base+299,yaw:0})
  f.steer('KeyW');f.steer('ShiftLeft')
  for(let i=0;i<hz*11;i++){f.move(1/hz,ss);assert(!highBlock(f.p.x,f.p.y,f.p.z,ss.frontier))}
  assert(f.p.z<m.z-60&&f.p.z>m.z-95,'pass real arch stop before palace')
  for(const end of orig.order.filter(x=>x!==id)){
   const dest=place(end),q=ss.frontier.march={x:dest.x,z:dest.z,y:dest.base+50}
   f.spawn({x:m.x,z:m.z+150,y:m.base+297,yaw:0})
   f.lead()
   for(let i=0;i<hz*67&&f.leading;i++){
    ss.frontier.cells=orig.cells
    f.move(1/hz,ss)
    assert(!highBlock(f.p.x,f.p.y,f.p.z,ss.frontier),'flight blocked')
   }
   assert(!f.leading&&missionDistance(f.p,q)<145,id+' → '+end+' '+hz+'hz '+JSON.stringify(f.p));checks++
  }
 }
}
console.log('PASS',checks,'orders between the four capitals at 12/36/60 Hz and transit under the actual arch')

