import assert from 'node:assert/strict'
import {outerCourts,outerLinks,courtyards,courtTrees,courtGround,districts} from '../src/citadel.js'
import {halls,approachPoint,approach,facing} from '../src/rooms.js'

// A garden must keep its terrace and lose the pagoda's invisible roof.
assert.equal(courtyards.length,8)
for(const [x,y,z] of courtyards){
 for(const dx of [-4.5,0,4.5])for(const dz of [-4.5,0,4.5]){
  assert.equal(courtGround(x+dx,z+dz,y,0),y,'empty terrace at '+[x,z])
 }
}
for(const side of [-1,1]){
 assert(courtGround(309+side*32,-375.7,150,0)<146)
 assert.equal(courtGround(309+side*48.2,-472,180,0),173)
}
const beacons=outerCourts.filter(c=>c[8]==='Tower')
assert.equal(beacons.length,2)
const [[a,,b],[c,,d]]=beacons
assert(Math.hypot(a-c,b-d)>400)
assert((a-309)*(c-309)<0)
assert.equal(districts.length,4)
for(const district of districts){
 const {x,y,z,w,d,houses}=district
 assert.equal(houses.length,w>70?3:2)
 for(const [i,[kind,X,Y,Z,width]] of houses.entries()){
  assert.equal(kind,'Hall')
  assert.equal(y,Y)
  assert(Math.abs(X-x)+width*.52<=w/2&&Math.abs(Z-z)+width*.52<=d/2)
  for(const [,a,,b] of houses.slice(i+1))assert(Math.hypot(X-a,Z-b)>=36,'crowded at '+[x,z])
 }
}
assert.equal(outerLinks.length,21)
for(const [[x,y,z],[X,Y,Z]] of outerLinks){
 for(const t of [.1,.5,.9]){
  assert(courtGround(x+(X-x)*t,z+(Z-z)*t,150,0)>=y+(Y-y)*t)
 }
}
assert.equal(halls.length,35)
assert(courtTrees.length>=courtyards.length*2)
for(const h of halls){
 const p=approachPoint(h.id)
 assert.equal(approach(p)?.h.id,h.id)
 assert(courtGround(p.x,p.z,p.y,0)<p.y,'blocked landing at '+h.name)
 for(let i=0;i<=20;i++){
  const pt=facing(h,0,h.dist*i/20)
  for(const [x,y,z,r] of courtTrees){
   assert(Math.hypot(pt.x-x,pt.z-z,p.y-y)>r*.45+4,'crown over path at '+h.name)
  }
 }
}
console.log('PASS eight open gardens, two distant beacons, four spaced courts, 21 bridges and 35 unobstructed approaches')
