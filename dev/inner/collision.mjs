import assert from 'node:assert/strict'
import {persona} from '../../src/rites.js'
import {innerMove,bays,aisleX} from '../../src/innerground.js'
let visits=0,ops=0
for(let i=0;i<48;i++){
 const room=persona(i)
 const mv=p=>{ops++;innerMove(p,room);assert.equal(p.y,0);return p}
 const player=mv({x:0,z:21})
 for(let j=0;j<550;j++){
  player.z-=.071
  mv(player)
  assert.equal(player.x,0)
 }
 assert(Math.abs(player.z+7.24)<.001)
 for(let j=0;j<456;j++){player.z+=.071;mv(player)}
 assert(player.z>23.5)
 for(let x of [-2.14,0,2.14])for(let j=0;j<160;j++){
  const z=20.04-j*.125
  const p=mv({x,z})
  assert.equal(p.x,x);assert.equal(p.z,z)
 }
 for(let s of [-1,1]){
  const guest=mv({x:0,z:-5})
  for(let j=0;j<67;j++){guest.x+=.091*s;mv(guest)}
  assert(Math.abs(guest.x)>5.19&&Math.abs(guest.x)<5.47)
  assert.equal(guest.z,-5)
  for(let z of bays){
   const b=mv({x:aisleX*s+.14,z})
   assert(Math.hypot(b.x-aisleX*s,b.z-z)>1)
  }
  const wall=mv({x:13*s,z:17.776})
  assert(wall.z<17.501)
  const stand=mv({x:11.48*s,z:5.4})
  assert(Math.abs(stand.z-5.4)>1.1)
 }
 visits++
}
console.log('PASS',visits,'halls',ops,'collision checks')

