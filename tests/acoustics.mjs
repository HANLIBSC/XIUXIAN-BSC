import assert from 'node:assert/strict'
import {acousticPoint,craneFlight,movingPoint,soundHabitat} from '../src/acoustics.js'
import {listener} from '../src/soundscape.js'
import {plan,randomAt} from '../src/geography.js'
import {formation} from '../src/battle.js'

const p={x:-7,y:1,z:179,yaw:0,v:0,room:null,walk:false,hidden:false}
const sunny={time:0,weather:0}
const scene=(pos,w=sunny)=>soundHabitat({...p,...pos},w)
const daylight=scene({}),night=scene({},{time:Math.PI*69,weather:0}),storm=scene({},{time:0,weather:3})
assert(daylight.beds.canopy>.8&&daylight.beds.brook>.8&&daylight.beds.bamboo>.5)
assert.equal(daylight.beds.night,0)
assert.equal(night.beds.canopy,0);assert(night.beds.night>.88)
assert(storm.beds.rainbed>.9&&storm.beds.canopy<.3)
assert.equal(scene({y:126}).beds.brook,0)
assert.equal(scene({y:150}).beds.canopy,0)
assert.equal(scene({x:-58,y:7,z:-414}).beds.waterfall,1)
assert.equal(scene({x:118,y:7,z:-414}).beds.waterfall,0)
assert.deepEqual(scene({room:0}).beds,{})
assert.equal(scene({y:79998}).beds.rainbed,0)
const places=[]
for(let i=2;i<50;i++){
 const c=plan(i,0)
 if(c.active)places[c.kind]=scene({x:c.x,y:c.base+2,z:c.z}).beds
}
assert(places[0].bamboo>places[4].bamboo)
const start={x:0,y:10,z:0,yaw:0},point=d=>({x:d,y:10,z:0})
const fly=[5,35,90,162,236,274,309].map(d=>acousticPoint(start,point(d)))
for(let i=1;i<fly.length;i++){
 assert(fly[i-1].gain>fly[i].gain)
 assert(fly[i-1].hz>fly[i].hz)
}
assert.equal(fly.at(-1).gain,0)
const back=[-1,0,0,0,0,1,0,0,0,0,-1,0,0,0,0,1]
assert(acousticPoint(start,point(30)).pan>.9&&acousticPoint(start,point(30),back).pan<-.9)
const behind={x:0,y:10,z:42}
assert(acousticPoint(start,behind).hz<acousticPoint(start,behind,back).hz)
assert.equal(acousticPoint(start,{x:0,y:190,z:0}).pan,0)
assert.deepEqual(craneFlight(1,4),movingPoint({bird:1},4,.51))
const hear=listener(),bird={...p,x:309,y:159,z:-207}
let calls=[]
for(let i=0;i<100;i++){
 const a=hear(.05,bird,{},1,false,sunny,i*.05)
 for(const e of a.fx)calls.push([e.name,i])
}
assert(calls.find(v=>v[0]==='crane')[1]-calls.find(v=>v[0]==='temple')[1]>38)
const m=plan(2,0),at={...p,x:m.x,y:m.base+34,z:m.z+62}
const b={x:m.x,y:m.base,z:m.z,id:'field',site:'2,0',seed:43,round:0,salvos:[[0,1,4],[1,4,6]],teams:[{line:[10]},{line:[10]}],casts:[],start:0}
const frame=(ear,t,eye=at,reading=false)=>ear(.045,eye,{battle:b,time:t},11,reading,sunny,t)
const fire=.51+.97*randomAt(1,0,213)
function launch(eye){
 const ear=listener()
 frame(ear,fire-.02,eye)
 const m=frame(ear,fire+.02,eye)
 const e=m.fx.find(a=>a.name==='volley')
 assert(!frame(ear,fire+.02,eye).fx.some(a=>a.name==='volley'))
 return [m,e]
}
const [mix,shot]=launch(at)
assert.equal(mix.music,'war');assert(shot)
const origin=formation(b,0,1,fire+.02,{})
assert.equal(origin.x,shot.source.x)
const endpoint=formation(b,1,4,fire+.02+1.06,{},true)
assert.equal(endpoint.z,shot.source.to.z)
const track=[0,.25,.5,.81,1.06].map(t=>acousticPoint(at,movingPoint(shot.source,0,t)))
assert(track[0].pan<0&&track.at(-1).pan>0)
const [far,distant]=launch({...at,z:m.z+239})
assert.equal(far.music,'flight');assert(distant)
assert(!launch({...at,z:m.z+305})[1])
const user=listener()
b.casts=[{who:14,side:0,move:'sword',t:.1,to:3,...at}]
assert(frame(user,.1).fx.some(e=>e.name==='strike'&&e.source.to))
assert(!frame(user,.12).fx.some(e=>e.name==='strike'))
b.casts=[{who:14,move:'ward',t:.15,...at}]
assert(!frame(user,.16,at,true).fx.length)
assert(!frame(user,.20).fx.some(e=>e.name==='ward'))
b.casts=[{who:14,move:'ward',t:.25,x:NaN,y:1,z:2}]
assert(!frame(user,.26).fx.some(e=>e.name==='ward'))
console.log('PASS animal calls, timber, waterways, weather, rooms, height, projectile azimuth',track.map(p=>p.pan.toFixed(2)).join(' '),'range gain',fly.map(q=>q.gain.toFixed(3)).join(' '))
