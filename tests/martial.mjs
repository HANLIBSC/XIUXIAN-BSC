import assert from 'node:assert/strict'
import * as T from 'three'
import {NodeIO} from '@gltf-transform/core'
import {combatRig} from '../src/flightCast.ts'
import wing from '../src/wing-indices.json' with {type:'json'}

const io=new NodeIO(),V=()=>new T.Vector3()
for(const id of ['General','Dancer','Elder','Oracle']){
 const doc=await io.read('art/imperial/'+id+'.glb')
 const prim=doc.getRoot().listNodes().find(o=>o.getName()===id+'Low').getMesh().listPrimitives()[0]
 const g=new T.BufferGeometry()
 for(const [a,b,k] of [['position','POSITION',3],['normal','NORMAL',3],['uv','TEXCOORD_0',2]]){
  g.setAttribute(a,new T.BufferAttribute(prim.getAttribute(b).getArray(),k))
 }
 g.setIndex(new T.BufferAttribute(prim.getIndices().getArray(),1))
 const rig=combatRig(id,new T.Mesh(g,new T.MeshStandardMaterial()))
 const near=new T.BufferGeometry(),far=new T.BufferGeometry()
 near.setIndex(g.index);far.setIndex(wing[id])
 rig.attach(near,128);rig.attach(far,128)
 const shader={vertexShader:T.ShaderLib.lambert.vertexShader,uniforms:{}}
 rig.compile(shader)
 const {data,width,height}=shader.uniforms.kataAtlas.value.image
 const {motionRow:row,motionWind:wind,motionSway:sway,position,clothCut:cut}=near.attributes
 const n=position.count,layers=Math.ceil(n/width)
 const vertex=(layer,i,v)=>v.fromArray(data,(width*layer+i)*4)
 const grip=V(),tip=V(),palm=V(),knot=V(),belt=V()
 const base={mode:'cruise',progress:0,hand:-1,side:0,seed:.12,time:1,bank:0,dive:0,hit:0,speed:.34,knot,belt}
 const pose=(mode,progress,hand=-1,extra={})=>rig.write(near,0,{...base,mode,progress,hand,...extra},grip,tip,palm)
 // One body atlas for both index streams, one instance matrix and one
 // dissolve attribute. Fit the minimum WebGL 2 desktop attribute budget.
 assert(Object.keys(near.attributes).length+4+1<=16)
 assert(data.every(Number.isFinite))
 assert(near.attributes.position===far.attributes.position)
 assert(Math.max(...far.index.array)<n)
 for(let k=0;k<3;k++)assert(cut.array.some((x,i)=>i%4===k&&x>.25),id+' missing hair/skirt/sleeve mask '+k)

 // Test real mesh edges, including UV seams and hollow hanging sleeves.
 // Every rider keeps both boots planted until the fall clip starts.
 const A=V(),B=V(),C=V(),D=V(),idx=near.index.array
 let maxEdge=0
 for(let layer=0;layer<height;layer+=layers){
  for(let j=0;j<idx.length;j++){
   const a=idx[j],b=idx[j%3===2?j-2:j+1]
   const length=vertex(layer,a,A).distanceTo(vertex(layer,b,B))
   const birth=C.fromBufferAttribute(position,a).distanceTo(D.fromBufferAttribute(position,b))
   if(layer<height-4*layers&&C.y<.074)assert(A.distanceTo(vertex(0,a,D))<1e-6,id+' floating foot')
   maxEdge=Math.max(maxEdge,length-birth)
  }
 }
 assert(maxEdge<.208,id+' overstretched cloth '+maxEdge)

 pose('cruise',0)
 const home=grip.clone(),rest=tip.clone()
 for(const hand of [-1,1]){
  for(const mode of ['dodge','slash','chase','seal','fall']){
   for(let p=0;p<=140;p++){
    pose(mode,p/140,hand)
    assert(Math.abs(grip.distanceTo(tip)-1.705)<1e-5)
    assert(knot.y>1.2&&belt.y>.76&&palm.y>.6)
    if(p>0)assert(C.distanceTo(tip)<.215,id+' discontinuous '+mode)
    if(p===0||p===140&&mode!=='fall')assert(tip.distanceTo(rest)<1e-6)
    C.copy(tip)
   }
  }
  pose('dodge',.49,hand)
  assert(hand*knot.x<-.15)
  pose('slash',.29,hand)
  if(hand===1)assert(tip.y>3)
  else assert(tip.x<-1.5)
  pose('slash',.56,hand)
  assert(tip.z>2.21)
 }
 // Reverse grip used to pass within 6–9 cm of the torso centre during
 // horizontal recovery. Sweep the whole blade against the torso axis.
 const sword=new T.Line3(grip,tip)
 let safe=Infinity
 for(let j=145;j<=200;j++){
  pose('slash',j/200,-1,{seed:.81})
  for(let i=0;i<=8;i++){
   A.lerpVectors(knot,belt,.35+.65*i/8);A.z+=.12
   safe=Math.min(safe,sword.closestPointToPoint(A,true,B).distanceTo(A))
  }
  if(j>145)assert(C.distanceTo(tip)<.205,id+' abrupt reverse grip recovery')
  C.copy(tip)
 }
 assert(safe>.285,id+' blade cutting through the robe '+safe)
 pose('seal',.41)
 assert(grip.x<palm.x&&grip.distanceTo(palm)<.09&&grip.distanceTo(palm)>.04)
 const gatherZ=palm.z
 pose('seal',.56)
 assert(grip.distanceTo(palm)<.09&&grip.distanceTo(palm)>.04&&palm.z>gatherZ+.25)
 pose('fall',.52,1,{hit:.93})
 assert(wind.getW(0)>.94&&grip.distanceTo(home)>.42)
 
 // Interrupt a real strike, switch LOD on the same tick, and reuse the
 // outgoing instance slot for an unrelated rider. No slot-local history.
 const f={...base,mode:'slash',progress:.5}
 rig.write(near,0,f,grip,tip,palm)
 const prev=tip.clone()
 f.mode='fall';f.progress=.013;f.time+=.016;f.hit=.96
 rig.write(far,1,f,grip,tip,palm)
 assert(far.attributes.motionCarry.getW(1)>.83&&tip.distanceTo(prev)<.24)
 f.time+=.185;f.progress=.21
 rig.write(far,1,f,grip,tip,palm)
 assert.equal(far.attributes.motionCarry.getW(1),0)
 f.time-=.01;f.mode='seal';f.progress=.56;f.fresh=true
 rig.write(near,1,f,grip,tip,palm)
 assert.equal(near.attributes.motionCarry.getW(1),0)
 
 pose('cruise',0,1,{seed:.42})
 assert(tip.y>2.45)
 pose('cruise',0,1,{seed:.84})
 assert(tip.z<-.88)
 const phases=new Set()
 for(let i=0;i<100;i++){
  const f={...base,mode:'chase',progress:.31,side:i%2,seed:(i+.286)/100}
  rig.write(near,i,f,grip,tip,palm)
  rig.write(far,i,f,grip,tip,palm)
  phases.add(wind.getX(i))
  assert.equal(row.getW(i),f.side)
 }
 assert.equal(phases.size,100)
 for(const attr of [row,wind,sway,near.attributes.motionCarry]){
  const key=Object.keys(near.attributes).find(k=>near.attributes[k]===attr)
  assert.deepEqual(attr.array,far.attributes[key].array,id+' '+key+' discontinuous LOD')
 }
 rig.flush(near);rig.flush(far)
 assert(row.version>0&&sway.version>0&&wind.version>0)
 let releases=0
 shader.uniforms.kataAtlas.value.addEventListener('dispose',()=>releases++)
 near.dispose();assert.equal(releases,0)
 far.dispose();assert.equal(releases,1)
 console.log(id,n,'vertices, maximum stretch',maxEdge.toFixed(3),'reverse guard clearance',safe.toFixed(3))
}
console.log('PASS 400 independent flight tracks, cloth, wrist contacts, interruption and LOD continuity')
