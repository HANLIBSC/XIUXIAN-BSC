import assert from 'node:assert/strict'
import {create,exchange} from '../src/session.js'
import {actSchool} from '../src/school.js'
import {plan,skyStep} from '../src/geography.js'
import {visibleWorld} from '../src/society.js'
import {flight} from './test-flight.mjs'
const data=create(),w=data.frontier,key='tmp'
const player=exchange(data,new Map(),{key,act:'enter',nonce:'enter',v:'行舟',present:true},0).p
assert(actSchool(w,player,{move:'join',id:1}).ok)
const m=plan(-2,0),group=w.dynasty.groups[w.cells[m.id].owner]
Object.assign(player,{x:m.x,z:m.z+225,y:m.base+298})
const res=actSchool(w,player,{move:'vista'})
assert(res.ok&&res.msg.includes(group.name))
assert.equal(player.x,m.x)
assert.equal(player.school.id,1)
for(const kind of [0,1,2,3,4,5,6,7]){
 group.style=kind
 const s={frontier:visibleWorld(w,player),seals:0}
 const f=flight(()=>{})
 f.spawn({x:m.x,z:m.z+26,y:m.base+238,yaw:0})
 f.steer('KeyQ')
 for(let i=0;i<105;i++)f.move(1/30,s)
 assert(f.p.walk,'landing '+kind)
 assert.equal(f.p.y,skyStep(f.p.x,f.p.y,f.p.z,s.frontier))
 f.clear();f.steer('KeyW')
 for(let i=0;i<360;i++)f.move(1/30,s)
 assert(f.p.z<m.z-4&&f.p.walk&&f.p.y>m.base+222)
}
console.log('PASS visiting a different school, landing on each of the eight reception platforms and climbing to the palace')
