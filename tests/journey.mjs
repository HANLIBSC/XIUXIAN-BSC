import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {create,exchange,clock} from '../src/session.js'
import {readArchive,writeArchive} from '../src/archives.js'
import {direction} from '../src/pilgrimage.js'
import {landmark,regionAt,nearby,seal,gatesTo,carve,names} from '../src/wonders.js'
import {planeSpawn,planeSites,planeFloor,planeHit,planeMonuments} from '../src/planeGround.js'
import {grid,cell,side,rawHeight,highBlock} from '../src/geography.js'
import {flight} from './test-flight.mjs'
import {year} from '../src/world.js'

let db=create(),links=new Map(),seq=0
const key='a'.repeat(32),other='b'.repeat(32)
const next=()=>String(++seq)
const send=(act,v,position,id=key,nonce=next())=>exchange(db,links,
 {key:id,act,v,position,nonce,present:true,active:true},seq)
const travel=(v,pos,id,nonce)=>send('journey',v,pos,id,nonce)
const ok=msg=>{assert(msg.result?.ok,msg.result?.msg);return msg.p}
const denied=msg=>assert.equal(msg.result?.ok,false)
const visit=p=>Object.fromEntries(['x','y','z','yaw','walk','hidden'].map(k=>[k,p[k]]))
const reset=()=>{
 const dir=mkdtempSync(join(tmpdir(),'wenshan-journey-')),file=join(dir,'synthetic.json')
 try{writeArchive(file,db);db=readArchive(file,311);links=new Map()}
 finally{rmSync(dir,{recursive:true,force:true})}
}
clock(db,links,0,0,10000)
ok(send('enter','临风'));ok(send('enter','问水',null,other))
for(const v of [-1,11,1.5,'10','back','light',null])denied(travel(v))
const me=()=>db.players[key]
for(const field of ['room','race']){
 me()[field]=field==='room'?0:{elapsed:1}
 denied(travel(8));delete me()[field]
}
const marches=db.frontier.dynasty.marches??={}
marches[me().uid]={uid:me().uid}
denied(travel(9));delete marches[me().uid]

// Check the triangulated terrain on both sides of all four tile seams
// around each monument, not only the height at the central approach.
for(let k=0;k<8;k++){
 const q=landmark(k),g=seal(q)
 assert.equal(regionAt(q.x,q.z).id,q.id)
 const a=ok(travel(k))
 assert.equal(a.zone,null)
 assert(a.y>rawHeight(a.x,a.z)&&!highBlock(a.x,a.y,a.z))
 assert.equal(nearby(a.x,a.z).k,k)
 denied(travel('light'))
 const pos={...g,y:g.y+2,yaw:0}
 assert.equal(rawHeight(g.x,g.z),q.y)
 assert(!highBlock(pos.x,pos.y,pos.z))
 const b=direction(pos,a)
 assert.equal(b.link,gatesTo[k]);assert(b.near&&!b.done)
 const before=a.stone,nonce=next()
 ok(travel('light',pos,key,nonce));ok(travel('light',pos,key,nonce))
 denied(travel('light',pos))
 assert.equal(a.stone,before+3)
 assert.equal(db.frontier.wonders[g.id].uid,a.uid)
 const one=ok(travel(k,null,other)),prior=one.stone
 ok(travel('light',pos,other))
 assert.equal(one.stone,prior+1)
 assert.equal(db.frontier.wonders[g.id].uid,a.uid)
 const i=cell(q.x),j=cell(q.z),n=side+1
 for(let u=i-1;u<=i;u++)for(let v=j-1;v<=j;v++){
  const tile=grid(u,v),right=grid(u+1,v),below=grid(u,v+1)
  for(let ix=0;ix<=side;ix++){
   assert.equal(tile[ix*n+side],right[ix*n])
   assert.equal(tile[side*n+ix],below[ix])
  }
 }
 for(const sign of [-1,1]){
  assert.equal(carve(q,q.x+315*sign,q.z,37),37)
  assert(Math.abs(carve(q,q.x+313.999*sign,q.z,37)-37)<1e-4)
 }
}
console.log('PASS eight landmarks, 32 tile corners, terrain seams, first visitor and nonce replay')

// Actual input integration: descend, take a step, remount and fly to each
// altar. Side routes use the air above the crags, the main aisle stays low.
function route(i,goal,hz){
 const f=flight(()=>{}),p=f.p
 f.spawn({...planeSpawn(i),zone:i})
 const run=(keys,condition)=>{
  f.clear()
  keys.forEach(k=>f.steer(k))
  let steps=0
  while(!condition()){
   assert(++steps<30*hz,'blocked route '+i+' '+goal.name+' '+keys.join(','))
   f.move(1/hz,db.s)
   assert(!planeHit(i,p.x,p.y,p.z))
  }
  f.clear()
 }
 run(['KeyQ'],()=>p.walk)
 assert.equal(p.y,planeFloor(i,p.x,p.z))
 run(['KeyW'],()=>p.z<=121)
 run(['Space','ShiftLeft'],()=>p.y>=(goal.x===0?13:72))
 p.yaw=Math.atan2(p.x-goal.x,p.z-goal.z)
 run(['KeyW','ShiftLeft'],()=>Math.hypot(p.x-goal.x,p.z-goal.z)<3)
 run(['KeyQ'],()=>p.y<goal.y+1)
 return {...p}
}
for(let i=0;i<3;i++){
 const before=visit(me()),order=db.frontier.order.slice(),count=Object.keys(db.frontier.cells).length
 let a=ok(travel(8+i))
 assert.equal(a.zone,i);assert.deepEqual(a.returnPoint,before)
 assert.equal(send().others.length,0)
 denied(travel('light'))
 for(const action of ['sail','school','south','restore','battle','beginRace'])denied(send(action,'2,0'))
 const [,x,z]=planeMonuments[i][0]
 for(const position of [{x,y:6,z,yaw:0,zone:i},{x:1e6,y:22,z:1e6,yaw:0,zone:i},{...before,zone:null},{...before,zone:(i+1)%3}]){
  const beforeInvalid=visit(a)
  const state=send(undefined,null,position)
  assert.deepEqual(visit(a),beforeInvalid)
  assert.equal(state.s.frontier.battle,null)
 }
 for(const [j,goal] of planeSites(i).entries()){
  let position
  for(const hz of [12,60,120])position=route(i,goal,hz)
  const hint=direction(position,a)
  assert(hint.near&&!hint.done);assert.equal(hint.goal.name,goal.name)
  const previous=a.stone,qi=a.qi
  ok(travel('light',position))
  assert.equal(a.stone,previous+3);assert.equal(a.qi,qi+2)
  if(j===0){
   reset();a=ok(send('enter','临风'))
   assert.equal(a.zone,i);assert.deepEqual(a.returnPoint,before)
  }
  denied(travel('light',position))
  assert.equal(a.stone,previous+3)
 }
 assert.deepEqual(db.frontier.order,order)
 assert.equal(Object.keys(db.frontier.cells).length,count)
 const back=ok(travel('back'))
 assert.deepEqual(visit(back),before);assert.equal(back.zone,null);assert(!back.returnPoint)
}
assert.equal(Object.keys(me().seenSeals).length,17)
assert.equal(Object.keys(db.frontier.wonders).length,17)
assert.equal(db.frontier.ink.pages.filter(e=>e.kind==='游历').length,25)
const home=visit(me())
ok(travel(8));ok(travel(10));assert.deepEqual(visit(ok(travel('back'))),home)
ok(travel(9));const old=me().uid
me().days=(me().limit-16)*year-.1
clock(db,links,seq+1,.2,10200)
assert(me().dead);denied(travel('back'));denied(travel('light'));denied(travel(9))
reset()
const reborn=ok(send('next','明月'))
assert.equal(reborn.past,old)
assert(reborn.zone==null&&!reborn.returnPoint&&!reborn.seenSeals)
assert.equal(Object.keys(db.frontier.wonders).length,17)
assert.equal(names.length,11)
console.log('PASS three realms, nine reachable altars at 12/60/120 Hz, scoped presence, reconnect, return and rebirth')
