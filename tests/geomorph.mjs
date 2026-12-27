import assert from 'node:assert/strict'
import {build} from 'esbuild'
import * as T from 'three'
import {ridgeGrid,ridgeHit,topAt,lotusPad,fusangPad} from '../src/ranges.js'
import {landmark} from '../src/wonders.js'
import {rawHeight} from '../src/geography.js'

// Assemble the real scene geometry without a WebGL context. The leaf atlas
// has no bearing on positions, so discard its 2D painting commands in Node.
const source=(await build({entryPoints:['src/rangesView.ts'],bundle:true,format:'esm',write:false})).outputFiles[0].text
const {raiseRidges}=await import('data:text/javascript;base64,'+Buffer.from(source+'\n//# sourceURL=rangesView.test.js').toString('base64'))
const canvas={getContext:()=>new Proxy({},{get:()=>()=>{}})}
const {abs,sin,cos,hypot,PI,max}=Math
let faces=0,roots=0
for(let k=0;k<8;k++){
 const root=new T.Group()
 globalThis.document={createElement:()=>canvas}
 try{raiseRidges({root,env:null,stone:new T.Texture(),k})}
 finally{delete globalThis.document}
 const [cliff,forest]=root.children
 const grid=ridgeGrid(k),g=cliff.geometry,p=g.attributes.position.array,idx=g.index.array
 assert.equal(g.attributes.position.count,grid.heights.length)
 for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
 // Mismatched cell diagonals yield different heights even when the
 // four corner elevations agree. Check both rendered triangles.
 for(let i=0;i<idx.length;i+=3){
  const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
  const x=(p[a]+p[b]+p[c])/3,y=(p[a+1]+p[b+1]+p[c+1])/3,z=(p[a+2]+p[b+2]+p[c+2])/3
  assert(abs(topAt(grid,x,z)-y)<.0001)
  if(y>0){
   assert(ridgeHit(k,x,y-.01,z,0))
   assert(!ridgeHit(k,x,y+.01,z,0))
  }
  faces++
 }
 for(let z=0;z<=210;z+=2)for(let x=-64;x<=64;x+=2){
  assert(abs(topAt(grid,x,z)-grid.sea)<.0001,'blocked approach '+k)
 }
 if(forest){
  const m=forest.instanceMatrix.array
  assert.equal(forest.geometry.attributes.slot.count,forest.count)
  for(let n=0;n<forest.count;n++){
   const i=n*16,h=m[i+5],x=m[i+12],y=m[i+13],z=m[i+14]
   const rock=topAt(grid,x,z)
   assert(y<=rock&&y+h>rock,'detached tree in '+k)
   roots++
  }
 }
}
// Sweep the full footprints in local coordinates against both the
// province terrain and its finer ridge overlay, including sloping edges.
function clear(k,x,z,y,r,square=false){
 const q=landmark(k),mesh=ridgeGrid(k)
 for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
  if(!square&&hypot(a,b)>r)continue
  const h=max(rawHeight(q.x+x+a,q.z+z+b)-q.y,topAt(mesh,x+a,z+b))
  assert(h<y,'terrain above platform '+[k,x,z,a,b,y,h])
 }
}
for(const sign of [-1,1]){
 clear(0,sign*77,77,8,14)
 clear(0,sign*168,-69,92,17)
 clear(5,sign*133,74,83,30)
 for(let j=0;j<4;j++)clear(1,207*sign,134-j*55,8+j*16,21)
 for(let j=-4;j<=4;j++)clear(7,sign*(89+17*cos(j*.85)),j*38,1,21,true)
}
for(let j=0;j<17;j++){
 const a=j*2.399,r=79+j*4.4,x=r*sin(a),z=r*cos(a)
 if(z<=61||abs(x)>=36)clear(3,x,z,max(2,abs(x)-66)*.56,18)
}
for(let j=1;j<12;j++){
 const a=j*PI/6,r=204+24*cos(j*3),h=247+71*sin(22.7*j)+j*9
 assert(topAt(ridgeGrid(2),r*sin(a),r*cos(a))>=h-11,'loose chain '+j)
 clear(4,156*sin(a),156*cos(a),22+32*(1-cos(a)),13)
}
clear(1,lotusPad.x,lotusPad.z,1,lotusPad.r-36)
clear(6,fusangPad.x,fusangPad.z,7,fusangPad.r-12)
console.log('PASS ridge collision matches',faces,'triangles,',roots,'trees rooted, 8 approach lanes, rock platforms and 11 chain anchors clear')
