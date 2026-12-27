import {strict as assert} from 'node:assert'
import {swordRoot,shrines,rake,relicGround,relicAvoid} from '../../src/relicground.js'
const [x,y,z]=swordRoot
for(const h of [0,30,71,99,164,302,428]){
 assert.equal(relicGround(150,-401,600,h),h)
 assert.equal(relicGround(x,z,y+59,h),Math.max(127,h))
}
let drift=0,maxHeight=0
for(let i=26;i<=399;i++){
 const p={x:x-Math.sin(rake)*i,y:y+Math.cos(rake)*i,z:z+.15}
 const target=p.y
 relicAvoid(p)
 assert.ok(Math.hypot(p.z-z,p.x-x+Math.sin(rake)*i)>8)
 assert.equal(p.y,target)
 const first={...p}
 relicAvoid(p)
 drift=Math.max(drift,Math.hypot(p.x-first.x,p.y-first.y,p.z-first.z))
 maxHeight=Math.max(maxHeight,relicGround(p.x,p.z,p.y,0))
}
console.log({drift,maxHeight});assert.ok(drift<.00001&&maxHeight<170)
for(let i=38;i<135;i++){
 const ground=relicGround(x,z+i,y+59,0)
 assert.ok(Math.abs(ground-(127-(i-37)*.34))<.02)
}
for(const [u,v,w,r]of shrines){
 const ground=relicGround(x+u,z+w,y+v+3,0)
 assert.ok(ground>y+v)
 const under=relicGround(x+u,z+w,y+v-33,0)
 assert.ok(under<y+v)
}
console.log('PASS 374 blade samples, 97 stair stations, six suspended shrines. Drift',drift,'max ground along blade',maxHeight)

