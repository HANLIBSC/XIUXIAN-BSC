import {sites,hoops,distance,height} from '../src/land.js'
import {fresh,origin} from '../src/world.js'
import {flight} from './test-flight.mjs'
const state=fresh()
state.gate='open'
let failures=[],count=0
for(const dt of [1/60,1/30,1/14]){
 for(const from of sites.concat([{...origin(),i:-1},{x:0,y:.85,z:70,i:-2}]))for(const site of sites){
  const f=flight(()=>{})
  f.spawn({...from,yaw:2.52});f.fly(site.i)
  let t=0
  for(;t<37&&f.guiding>=0;t+=dt)f.move(dt,state)
  if(f.guiding>=0||distance(f.p,site)>8.36)failures.push([from.i,site.i,+distance(f.p,site).toFixed(1)])
  count++
 }
}
console.log(count,'paths checked at 14, 30, 60 fps, failures:',failures.length,failures.slice(0,16))
if(failures.length)process.exit(1)
// Centre clearance alone misses a blade or a tassel approaching the upper eaves.
for(const yaw of [0,Math.PI]){
 const g=flight(()=>{})
 g.spawn({x:71,y:4,z:-77,yaw})
 g.move(1/60,state)
 const overhang=height(71,-79.33,4,true)
 if(g.p.y<overhang+.25)throw Error('Pagoda eave collision '+yaw)
}
console.log('PASS blade and tassel clearance')
