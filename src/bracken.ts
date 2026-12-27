import * as T from 'three'
import {seeded} from './valley'
import {buildings} from './land.js'
const {sin,cos,PI}=Math,TAU=2*PI

// Small real tussocks, ferns and flowering stalks break up the wet edges of the
// channel. All geometry is instanced and all stems bend around their own root.
export function waterside(scene,bank,clock){
 const rnd=seeded(82141),r=(a,b)=>a+rnd()*(b-a)
 const pos=[],idx=[],col=[]
 const c=new T.Color()
 function add(x,y,z,hex,k){
  pos.push(x,y,z);c.setHex(hex).multiplyScalar(k);col.push(c.r,c.g,c.b)
 }
 for(let blade=0;blade<16;blade++){
  const a=blade*2.399,d=r(.04,.21),h=r(.35,1.12),l=r(.16,.57),w=r(.01,.039)
  const color=[0xb3b44b,0xbeb95d,0x969f57,0xacc274,0xc2b585][blade%5]
  const n=pos.length/3
  for(let j=0;j<=3;j++){
   const u=j/3,v=h*u*(1-.78*l*u),t=d+l*u*u,p=w*(1-u**1.37)
   for(let e of [-1,1]){
    add(t*cos(a)-p*e*sin(a),v,t*sin(a)+p*e*cos(a),color,.14+u*u*1.11)
   }
   let k=n+j*2
   if(j<3)idx.push(k,k+1,k+2,k+1,k+3,k+2)
  }
 }
 for(let j=0;j<3;j++){
  const a=j*2.399,h=r(.79,1.09),d=r(.09,.33)
  const n=pos.length/3
  for(let k=0;k<=3;k++){
   const u=k/3
   for(let e of [-1,1])add(d*u*u*cos(a)-.012*e*sin(a),h*u,d*u*u*sin(a)+.012*e*cos(a),0x939844,.18+u)
   const m=n+k*2
   if(k<3)idx.push(m,m+1,m+2,m+1,m+3,m+2)
  }
  for(let k=0;k<6;k++){
   let m=pos.length/3,t=a+k*TAU/6,q=d*cos(a),v=d*sin(a),hex=j?0xffebb1:0xff6b22
   add(q,h,v,0xe59227,.91)
   add(q+.035*cos(t-.65),h+.013,v+.035*sin(t-.65),hex,1.23)
   add(q+.094*cos(t),h+.055,v+.094*sin(t),hex,1.34)
   add(q+.041*cos(t+.63),h+.021,v+.041*sin(t+.63),hex,1.03)
   idx.push(m,m+1,m+2,m,m+2,m+3)
  }
 }
 const bladeGeo=new T.BufferGeometry()
 bladeGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));bladeGeo.setAttribute('color',new T.Float32BufferAttribute(col,3));bladeGeo.setIndex(idx)
 const silk=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 silk.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`#ifdef USE_FOG
    outgoingLight*=mix(vec3(.146,.238,.364),vec3(1.),smoothstep(.36,.839,fogColor.r));
    #endif
    #include <opaque_fragment>`)
  s.uniforms.gust=clock
  s.vertexShader='uniform float gust;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 root=instanceMatrix[3].xyz;
   float wave=sin(gust*2.9+dot(root.xz,vec2(.32,.5)));
   transformed.xz+=vec2(.134,.077)*position.y*position.y*wave;
   transformed*=1.-smoothstep(29.,67.,length(root-cameraPosition));`)
 }
 const batches=new Map()
 for(let [x,y,z,s] of bank){
  if(z<34&&rnd()<.59)continue
  if(z>105&&Math.abs(x+5.71)<4.26)continue
  let obstructed=false
  for(const [cx,cy,cz,k,t] of buildings){
   if(cy<55&&Math.abs(x-cx)<6.6*k&&Math.abs(z-cz)<4.4*k){obstructed=true;break}
  }
  if(obstructed)continue
  const px=Math.floor(x/63),pz=Math.floor(z/63),key=px*20+pz
  if(!batches.has(key))batches.set(key,[])
  batches.get(key).push([x,y,z,s])
 }
 const pivot=new T.Object3D()
 for(let items of batches.values()){
  const meadow=new T.InstancedMesh(bladeGeo,silk,items.length)
  items.forEach(([x,y,z,s],i)=>{
   const k=s*r(.33,.91)
   pivot.position.set(x,y-.083,z)
   pivot.rotation.set(-.09,r(0,TAU),.16)
   pivot.scale.set(k,k*r(.63,1.19),k)
   pivot.updateMatrix();meadow.setMatrixAt(i,pivot.matrix)
   meadow.setColorAt(i,c.setHex(i%8?0xb0c8a7:0xffd483).multiplyScalar(r(.41,.97)))
  })
  meadow.computeBoundingSphere()
  const bounds=meadow.boundingSphere
  meadow.onBeforeRender=(_,world,camera)=>{
   meadow.count=bounds.distanceToPoint(camera.position)<69?items.length:0
  }
  meadow.name='Wildflowers'
  scene.add(meadow)
 }
}

