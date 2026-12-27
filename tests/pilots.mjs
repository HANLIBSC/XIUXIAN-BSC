import assert from 'node:assert/strict'
import {flight} from './test-flight.mjs'
import {newWorld,firstState} from '../src/society.js'
import {plan} from '../src/geography.js'
import {journey,direction} from '../src/pilgrimage.js'
import {landmark,affinities,seal,obstruction,updraft,overlookSite,nearby} from '../src/wonders.js'
import {planeSpawn} from '../src/planeGround.js'
import {ridgeGrid,topAt} from '../src/ranges.js'

for(let k=0;k<8;k++){
 const q=landmark(k),goal=seal(q),field=ridgeGrid(k)
 for(const hz of [12,30,60,120]){
  const f=flight(()=>{}),s={seals:0},p=f.p
  f.spawn(overlookSite(k));f.seek(goal)
  for(let n=0;n<45*hz&&f.seeking;n++)f.move(1/hz,s)
  assert(!f.seeking)
  assert(direction(p,{}).near,'missed landmark '+k+' at '+hz+' Hz, '+JSON.stringify(p))
  f.spawn(overlookSite(k));f.seek(goal);f.steer('KeyA');assert(!f.seeking)
 }
 for(let a=-245;a<256;a+=5)for(let b=-265;b<197;b+=7){
  const h=topAt(field,a,b)
  if(h>5)assert(obstruction(q,q.x+a,q.y+h-.3,q.z+b))
 }
 const w=newWorld(),g=Object.values(w.dynasty.groups)[0],r=w.cells[g.seat]
 g.style=affinities[k];r.beams=r.rations=0
 const p={name:'测试',uid:4000,school:{id:g.id},qi:0,stone:0,...goal,yaw:0}
 assert(journey(w,p,'light').ok)
 assert.deepEqual([r.beams,r.rations],[6,3])
 assert(!journey(w,p,'light').ok)
 assert.deepEqual([r.beams,r.rations],[6,3])
 const wrong={...p,uid:4001,seenSeals:{}}
 g.style=(g.style+1)%8
 assert(journey(w,wrong,'light').ok)
 assert.deepEqual([r.beams,r.rations],[6,3])
}
for(let zone=0;zone<3;zone++){
 const p={...planeSpawn(zone),zone}
 assert.equal(direction(p,{}).goal.id,'p'+zone+'-0')
}
const q=landmark(2)
assert(updraft(q.x,q.y,q.z)>20)
assert.equal(updraft(q.x,q.y,q.z+144),0)
const far=[]
for(let i=-78;i<78;i++)for(let j=12;j<78;j++){
 const p=plan(i,j)
 if(p.wild){assert.equal(firstState(p).people,0);far.push(p.id)}
 if(i%7===0&&j%7===0){
  const x=i*640+320,z=j*640+320,a=nearby(x,z),b=nearby(x+5,z+2)
  assert.equal(a?.id,b?.id)
 }
}
assert(far.length>1000&&far.length<4900)
console.log('PASS 32 guided approaches and manual overrides, rock surfaces, 8 schools and repeat-safe supply gifts, first altar navigation, heat and wilderness',far.length)

import {visibleWorld,found} from '../src/society.js'
import {isRoyal} from '../src/monuments.js'
import {skyStep} from '../src/geography.js'
const sim=newWorld(),capital=Object.values(sim.dynasty.groups)[0]
const farCity=plan(-8,13),state=found(sim,farCity)
Object.assign(state,{city:3,owner:capital.id})
for(const [seat,palace,show] of [['2,0',false,false],[farCity.id,false,true],['2,0',true,true]]){
 capital.seat=seat
 state.palace=palace
 const near=visibleWorld(sim,farCity)
 assert.equal(isRoyal(farCity,near.cells[farCity.id]),show)
 for(const world of [sim,near])assert.equal(!!skyStep(farCity.x,farCity.base+220,farCity.z+26,world),show)
}
console.log('PASS capital versus satellite rendering and stairs after seat changes, explicit palace pin')
