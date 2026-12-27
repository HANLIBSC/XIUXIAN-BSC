import {listener,inCourt} from '../src/soundscape.js'
import {plan} from '../src/geography.js'
import {halls,approachPoint} from '../src/rooms.js'
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const files='home flight palace war charge temple draw sheath resonance wind dash strike volley clash impact ward qi jade canopy bamboo night brook waterfall rainbed crane wings peal thrush'.split(' ')
assert.deepEqual(readdirSync('art/sound').filter(k=>k.endsWith('.mp3')).sort(),files.map(k=>k+'.mp3').sort())
for(const id of files)assert(readFileSync('art/sound/'+id+'.mp3').length>12000)
const p={x:-7,y:1,z:179,yaw:0,v:0,room:null,walk:false,hidden:false}
const a={cells:{},time:1,battle:null}
const at=listener(),frame=(mutate={},reading=false)=>at(1/30,Object.assign(p,mutate),a,1,reading)
const has=(m,id)=>m.fx.some(f=>f.name===id)
assert.equal(frame().music,'home')
frame({walk:true,hidden:true})
const mount=frame({walk:false,hidden:false,y:3.36})
assert(has(mount,'draw')&&!has(mount,'dash'))
assert.equal(mount.wind,0)
assert.equal(frame({v:8.5}).music,'flight')
const slow=frame().wind
const boost=frame({v:28})
assert(boost.wind>slow&&has(boost,'dash'))
assert(!has(frame(),'dash'))
assert(has(frame({hidden:true}),'sheath'))
assert(has(frame({hidden:false}),'draw'))
assert.equal(frame({x:-20,y:275,z:8}).music,'flight')
const city=frame({x:315,y:151,z:-177})
assert.equal(city.music,'palace')
assert(has(city,'temple'))
assert.equal(frame({z:-168}).music,'palace')
assert(!has(frame({z:-179}),'temple'))
// Cooldown is measured from the last actual bell, even on repeated crossings.
const gate=listener(),cross=z=>gate(.05,{...p,z},a,1)
assert(has(cross(-181),'temple'))
for(let k=0;k<196;k++)cross(-120)
assert(!has(cross(-181),'temple'))
for(let k=0;k<4;k++)cross(-120)
assert(has(cross(-181),'temple'))
for(let h of halls)assert(inCourt(approachPoint(h.id)),h.name)
assert.equal(frame({x:0,y:0,z:0,room:0,walk:true}).music,'palace')
const m=plan(2,0)
a.cells[m.id]={owner:1,palace:true}
assert.equal(frame({room:null,walk:false,x:m.x,y:m.base+299,z:m.z+251}).music,'palace')
assert.equal(frame({y:m.base+51,z:m.z}).music,'flight')
const b=a.battle={x:m.x,z:m.z,y:m.base,id:'real',round:0,salvos:[[0,2,5],[1,3,6]],casts:[],start:1}
assert.equal(frame().music,'war')
b.me={side:1};assert.equal(frame().music,'charge')
a.time=1.15
b.casts.push({...p,who:1,t:.15,move:'sword'})
assert(has(frame(),'strike'))
for(let i=0;i<5;i++)assert(!has(frame(),'strike'))
a.time=8;b.round=2
b.casts.push({...p,who:1,t:7,move:'ward'})
assert(has(frame(),'ward'));assert(!has(frame(),'ward'))
assert.equal(frame({z:m.z+196}).music,'charge')
assert.equal(frame({z:m.z+241}).music,'flight')
assert.equal(frame({room:8}).music,'palace')
a.time=124;assert.equal(frame({room:null,z:m.z}).music,'flight')
assert.equal(at(1/30,null,a,1).music,'home')
console.log('PASS 5 score states, 23 effects and beds, all hall approaches, remote provinces, hysteresis, speed, blades, spectating, joining, casts, duplicate packets and leaving')
