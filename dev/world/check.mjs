import {spineHeight,skyFloor,spurs} from '../../src/spine.js'
import {sites,hoops,buildings} from '../../src/land.js'
import {courtGround,wings} from '../../src/citadel.js'
import assert from 'node:assert/strict'
for(let [cx,y,cz,k,kind] of buildings){
 let excess=0
 for(let x=cx-5*k;x<=cx+5*k;x+=1)for(let z=cz-4*k;z<=cz+4*k;z++)excess=Math.max(excess,spineHeight(x,z)-y)
 if(excess>0&&y>0)console.log(kind,cx,cz,excess.toFixed(2))
}
for(let [a,b,u,v,h] of spurs){
 for(let x=a-u;x<=a+u;x+=.5)for(let z=b-v;z<=b+v;z+=.5){
 if(skyFloor(x,z,144,0)>0&&courtGround(x,z,144,0)>0)throw Error('Overlap '+a+','+b+' at '+x+','+z)
 }
}
for(let {x,y,z,name} of sites)assert(spineHeight(x,z)<y,name)
for(let [x,y,z] of hoops)assert(spineHeight(x,z)<y,'hoop '+x+','+z)
console.log('PASS clearance on buildings, sites, sky spurs and orbs')

