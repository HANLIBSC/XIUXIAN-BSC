import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {newWorld,evolve,visibleWorld,found} from '../src/society.js'
import {plan,roofAt} from '../src/geography.js'
import {develop,wreck,reserve,workNotes,workShape,workHeight} from '../src/works.js'
import {workshops} from '../src/sectstyle.js'
import {openBook} from '../src/history.js'
import {council} from '../src/sects.js'

const copy=x=>JSON.parse(JSON.stringify(x))
const base=newWorld(),p=plan(2,0)
const shape=new Set(),positions=new Set()
for(let kind=0;kind<8;kind++){
 const r=copy(base.cells[p.id]),g={...base.dynasty.groups[r.owner],style:kind}
 Object.assign(r,{city:2,people:42,wood:80,food:96,water:57,houses:9})
 const tick=t=>develop(r,g,p,t,null)
 assert.equal(tick(4),undefined,'no resources reserved')
 reserve(r,24,16)
 r.food=0
 assert.equal(tick(4),undefined,'starvation blocks building')
 r.food=80
 assert.equal(tick(4).kind,'开工')
 assert.equal(r.beams,20);assert.equal(r.rations,14)
 assert.equal(tick(8),undefined)
 assert.equal(tick(12).kind,'落成')
 const a=r.outposts[0],old=workShape(r,a)
 assert.equal(tick(32).kind,'扩建')
 const b=workShape(r,a)
 assert(b.w>old.w&&b.h>old.h)
 assert.equal(b.id,workshops[kind][1])
 shape.add(b.id);positions.add(a.site)
 assert.equal(tick(64).kind,'开工')
 assert.equal(r.outposts.length,2)
 const event=wreck(r,g,p,80,'断粮撤离')
 assert.equal(event.kind,'遗迹')
 const now=workShape(r,a)
 assert.equal(now.x,b.x);assert.equal(now.z,b.z)
 assert(workHeight(r,b.x,b.z)>0&&workHeight(r,b.x,b.z)<b.y+b.h)
 assert(workNotes(r).some(e=>e[1].includes(g.name)))
 assert(r.outposts.every(e=>e.ruined===80))
 for(let j=0;j<9;j++){
  const other={...g,id:104+j,name:'新宗'+j}
  r.owner=r.keeper=other.id
  reserve(r,24,16)
  const tick=100+j*24
  assert.equal(develop(r,other,p,tick,null).kind,'开工')
  assert(r.outposts.some(a=>a.ruined===tick-(j===0?20:22)))
  wreck(r,other,p,tick+2,'断粮撤离')
  assert(r.outposts.length<=4)
 }
}
assert.equal(shape.size,8);assert(positions.size>=3)
const w=newWorld(),replay=copy(w)
evolve(w,240*30)
for(let i=0;i<240;i++)evolve(replay,30)
assert.deepEqual(w,replay)
const pages=[...w.ink.pages,...(w.ink.older||[])]
for(const type of ['开工','落成','扩建','遗迹']){
 const page=pages.find(e=>e.kind===type)
 assert(page&&w.cells[page.at])
 assert.equal(openBook(w,{uid:0},{tab:'world',id:page.id}).focus.text,page.text)
}
const publicMap=visibleWorld(w,p)
let lots=0
for(const r of Object.values(publicMap.cells)){
 const place=plan(r.i,r.j)
 for(const a of r.outposts||[]){
  const {x,z}=workShape(r,a)
  assert.equal(roofAt(place.x+x,place.z+z,publicMap),place.base+workHeight(r,x,z))
  lots++
 }
 for(let x=-84;x<84;x++)assert.equal(workHeight(r,x,0),0)
}
assert(lots>0)
const vacancy=newWorld(),q=vacancy.cells[p.id],prior=q.owner
q.people=0
vacancy.tick=4;council(vacancy,()=>{})
assert(!q.owner&&q.outposts.some(a=>a.owner===prior&&a.relic&&a.ruined===4))
assert(vacancy.ink.houses[prior].entries.some(e=>e[1]==='遗迹'))

// A legacy empire may have hundreds of eligible lots on its first day.
const mature=newWorld(),master=mature.cells[p.id].owner,estates=[]
for(let i=10;i<34;i++){
 const cell=found(mature,plan(i,20))
 Object.assign(cell,{owner:master,keeper:master,city:2,houses:7,people:50,wood:70,food:110,water:68})
 reserve(cell,24,16);estates.push(cell)
}
for(let t=4;t<=12;t+=4){
 mature.tick=t;council(mature,()=>{})
 const starts=estates.flatMap(r=>r.outposts||[]).filter(a=>a.born===t)
 assert(starts.length>0&&starts.length<=8)
}
assert(estates.every(r=>r.outposts?.length))
assert(estates.some(r=>r.outposts[0].level===1))

// Render with stubbed assets and a text canvas. No browser or saved world.
const bundle=buildSync({entryPoints:['src/worksView.ts'],bundle:true,format:'esm',platform:'node',write:false,minify:true})
const {mountWorks}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const labels=[]
globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(text){labels.push(text)}})})}
for(const a of [{...q.outposts[0]},...Array.from({length:3},(_,level)=>({...q.outposts[0],ruined:undefined,relic:false,level}))]){
 const r={...q,outposts:[a]},boards=[]
 const opts={r,center:{add(m){boards.push(m)}},land:[],homes:[],model:()=>({}),standards:[],shadows:[],lanterns:[]}
 mountWorks(opts)
 assert(opts.land.length>=3&&opts.land.flat().every(Number.isFinite))
 assert.equal(opts.homes.length,+(!a.ruined&&a.level>0))
 if(a.ruined)assert(boards[0].userData.board&&labels.includes(a.name))
}
delete globalThis.document
console.log('PASS eight schools, resource constraints, reserved lanes, expansion, capture and replay, visible remnants and old-owner inscriptions')
