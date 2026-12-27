import assert from 'node:assert/strict'
import * as T from 'three'
import {advanceBattle,incomingHits,formation} from '../src/battle.js'
import {battleMotion,fallTime} from '../src/warMotion.ts'
import {warLens} from '../src/warLens.ts'
import {warSteel} from '../src/warSteel.ts'
import {plan} from '../src/geography.js'

const {x,z,base:y,id:site}=plan(0,3)
const teams=[0,1].map(i=>({size:260,left:260,line:Array(26).fill(10),style:i?4:5,
 intent:'列阵',ward:0,previous:'列阵'}))
const encounter={id:'training',x,y,z,site,teams,round:0,seed:692,start:0,siege:false,
 points:[0,0],power:[19,13],falls:[],casts:[],salvos:teams.flatMap((_,s)=>Array.from({length:26},(_,j)=>[s,j*10+3,j*10+9]))}
const m=battleMotion(),lens=warLens(),camera=new T.PerspectiveCamera(47,16/9,.118,3000)
const rows=m.frame(encounter,0),body=rows[0][33]
assert.equal(rows.flat().length,520)
assert.equal(new Set(rows.flat()).size,520)
assert.equal(new Set(rows.flat().map(v=>v.role)).size,4)
const group=new T.Group(),steel=warSteel(group)
const refs=JSON.stringify(encounter)
for(let f=0;f<=100;f++){
 const t=f/50
 m.frame(encounter,t)
 assert.equal(body,rows[0][33])
 if(f%22===0)lens.pick()
 lens.apply(encounter,rows,.02,camera)
 assert(lens.active&&lens.label&&camera.matrixWorld.elements.every(Number.isFinite))
 steel.begin()
 for(const a of rows.flat()){
  assert(a.visible&&a.rotation.toArray().every(Number.isFinite))
  a.knot.copy(a);a.belt.copy(a);a.grip.copy(a);a.tip.copy(a);a.tip.y+=1.6
  steel.rider(a,15,camera.position,false)
 }
 steel.end()
}
assert.equal(JSON.stringify(encounter),refs,'render mutated battle')
const trail=group.getObjectByName('剑光与衣带').geometry
const drawn=trail.drawRange.count,index=trail.index.array
assert(drawn>20000&&drawn<index.length)
const coords=trail.attributes.position
for(let n=0;n<drawn;n+=3){
 const i=index[n],j=index[n+1],k=index[n+2]
 assert(i<coords.count&&j<coords.count&&k<coords.count)
 assert(Math.abs(j-i)<=2&&Math.abs(k-i)<=2&&i!==k&&i!==j,'trail connected separate riders')
}
assert(coords.array.every(Number.isFinite))
const original=camera.position.clone()
lens.apply({...encounter,id:'next'},rows,.02,camera)
assert(!lens.active&&camera.position.equals(original))
const expected=incomingHits(encounter)
advanceBattle(encounter,3)
assert.deepEqual(encounter.falls,expected.flatMap((arr,s)=>arr.map(([k,src])=>[s,k,3,src])))
assert(encounter.falls.length)
const [s,j,at,from]=encounter.falls[0]
// The authority can announce the next beat before the interpolated clock reaches it.
const check=t=>m.frame(encounter,t)[s][j]
assert(check(3-1e-8).visible)
const a=check(at)
assert(a.visible&&a.mode==='fall'&&a.mark===from&&a.progress===0&&a.hit===1)
const expectedPoint=formation(encounter,s,j,at,new T.Vector3())
assert(a.distanceTo(expectedPoint)<1e-6)
const again=check(at+.12)
assert(again.visible&&again.hit>0&&again.progress>0&&again.size===a.size)
const point=new T.Vector3().copy(again)
assert(point.distanceTo(battleMotion().frame(structuredClone(encounter),at+.12)[s][j])<1e-6)
const late=check(at+fallTime+.001)
assert(!late.visible&&!late.drawn)
assert.equal(m.fighters.flat().filter(a=>a.visible).length,teams[0].left+teams[1].left)
// Player cast with four victims, and a second one on another squad.
const player=structuredClone(encounter)
player.id='after';player.falls=[];player.casts=[]
for(const g of [3,7]){
 const team=player.teams[1],to=10*g+team.line[g]-1
 team.left-=4;team.line[g]-=4
 player.casts.push({move:'sword',t:5,x,y:y+38,z:z+22,to,hit:4,side:0})
}
for(const t of [5,5.3,5.70,5.71,5.84,6.01,7.5]){
 const xs=m.frame(player,t)[1]
 for(const cast of player.casts){
  for(let k=0;k<4;k++){
   const v=xs[cast.to-k]
   if(t<5.71)assert(v.visible&&v.mode!=='fall')
   else if(t<=5.84)assert(v.mode==='fall'&&v.visible&&v.mark===-1)
   else if(t>7.45)assert(!v.visible)
  }
 }
}
assert.equal(m.frame(player,5.82)[1].filter(a=>a.visible&&a.mode==='fall').length,8)
console.log('PASS 520 identities and sword trails, time alignment, forecast, 8 concurrent player hits, replay and spectator reset')

