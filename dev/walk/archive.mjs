// Bake the exact runtime avatar rig, including the sword, flying tassels,
// and paired head ribbons, into standard skin/animation channels in a GLB.
import {NodeIO} from '@gltf-transform/core'
import {KHRMaterialsEmissiveStrength} from '@gltf-transform/extensions'
import {copyToDocument,prune,dedup,unpartition,unweld,tangents,weld} from '@gltf-transform/functions'
import {mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import * as T from 'three'
import {generateTangents} from 'three/addons/libs/mikktspace.module.js'
import {bindRider} from '../../src/rider.ts'

const io=new NodeIO().registerExtensions([KHRMaterialsEmissiveStrength])
const dst=process.argv[2]||'dev/walk/沈鹤-行止十七式.glb'
const doc=await io.read('art/jade.glb'),source=await io.read('art/life.glb')
const root=doc.getRoot(),scene=root.listScenes()[0],buffer=root.listBuffers()[0]
const node=root.listNodes()[0],p=node.getMesh().listPrimitives()[0]
const geometry=new T.BufferGeometry()
geometry.setAttribute('position',new T.BufferAttribute(p.getAttribute('POSITION').getArray(),3))
geometry.setIndex(new T.BufferAttribute(p.getIndices().getArray(),1))
const rig=bindRider(geometry,new T.MeshBasicMaterial())
const attr=(type,array)=>doc.createAccessor('',buffer).setType(type).setArray(array)
const vec=(n,v)=>n.setTranslation(v.toArray())
const mat=t=>new T.Matrix4().makeTranslation(...t).invert().toArray()

scene.setName('问山 · 沈鹤行止')
root.listNodes()[1].dispose()
node.setName('Shen')
p.getMaterial().setDoubleSided(true)
p.setAttribute('JOINTS_0',attr('VEC4',rig.mesh.geometry.attributes.skinIndex.array))
p.setAttribute('WEIGHTS_0',attr('VEC4',rig.mesh.geometry.attributes.skinWeight.array))
await doc.transform(prune(),unweld(),tangents({generateTangents}),weld())
// At degenerate UVs there is no unique tangent. Give these isolated vertices
// an orthonormal basis instead of leaving zero-length normal-map vectors.
const normals=p.getAttribute('NORMAL').getArray(),tan=p.getAttribute('TANGENT').getArray()
const N=new T.Vector3(),A=new T.Vector3()
for(let k=0;k<tan.length;k+=4){
 if(A.fromArray(tan,k).lengthSq()<.1){
  N.fromArray(normals,k*.75)
  if(Math.abs(N.y)<.89)A.set(0,1,0);else A.set(1,0,0)
  A.cross(N).normalize().toArray(tan,k)
 }
}
const od=doc.createNode('Rider'),skeleton=rig.mesh.skeleton
const skin=doc.createSkin('Shen').setSkeleton(od)
node.setSkin(skin)
scene.addChild(od)
const bones=skeleton.bones.map(b=>vec(doc.createNode(b.name),b.position))
const inverse=skeleton.boneInverses.flatMap(m=>m.toArray())
for(let i=0;i<bones.length;i++){
 const b=skeleton.bones[i]
 skin.addJoint(bones[i])
 ;(b.parent.isBone?bones[b.parent.userData.j]:od).addChild(bones[i])
}
skin.setInverseBindMatrices(attr('MAT4',new Float32Array(inverse)))
const sword=doc.createNode('Sword').setTranslation([0,-.043,0]).setRotation([0,1,0,0])
od.addChild(sword)
const parts=source.getRoot().listNodes().filter(n=>n.getName().startsWith('Keel__'))
const copied=copyToDocument(doc,source,parts)
for(const part of parts){
 const obj=copied.get(part)
 sword.addChild(obj)
 for(const prim of obj.getMesh().listPrimitives()){
  const m=prim.getMaterial().setDoubleSided(true)
  if(m.getName()==='Jade')m.setEmissiveFactor([.01,.11,.078])
  if(m.getName()==='Fire')m.setEmissiveFactor([.18,.9,.75])
 }
}
const {sin,cos,PI}=Math,pt=new T.Vector3(),quat=new T.Quaternion(),euler=new T.Euler()
const ribbons=[],count=16
const bandSkin=doc.createSkin('Silk').setSkeleton(od)
const band=doc.createMesh('Ribbons'),bandNode=doc.createNode('Ribbons').setMesh(band).setSkin(bandSkin)
scene.addChild(bandNode)
const coef=[]
for(const side of [-1,1]){
 const pos=[],ind=[],joints=[],weights=[],norm=[]
 const m=doc.createMaterial('Vermilion_'+side).setBaseColorFactor([side>0?.52:.305,.007,.003,1]).setDoubleSided(true).setRoughnessFactor(.49).setMetallicFactor(.15).setEmissiveFactor([.062,.002,.002])
 for(let j=0;j<=count;j++){
  const q=j/count,x=.043-side*.033-.4*q,y=1.935-q*.87,z=-.117-q*1.2
  const b=doc.createNode('Silk_'+(side>0?'L':'R')+'_'+String(j).padStart(2,'0')).setTranslation([x,y,z])
  od.addChild(b);bandSkin.addJoint(b);coef.push(...mat([x,y,z]))
  for(let k of [-1,1]){
   const r=k*(.046+.009*side)*Math.pow(1-q*.96,.34)
   pos.push(x,y+r,z-r*.39);norm.push(1,0,0)
   joints.push(ribbons.length,0,0,0);weights.push(1,0,0,0)
  }
  if(j<count){let k=2*j;ind.push(k,k+2,k+1,k+1,k+2,k+3)}
  ribbons.push({node:b,q,side})
 }
 band.addPrimitive(doc.createPrimitive().setMaterial(m)
  .setAttribute('POSITION',attr('VEC3',new Float32Array(pos)))
  .setAttribute('NORMAL',attr('VEC3',new Float32Array(norm)))
  .setAttribute('JOINTS_0',attr('VEC4',new Uint16Array(joints)))
  .setAttribute('WEIGHTS_0',attr('VEC4',new Float32Array(weights)))
  .setIndices(attr('SCALAR',new Uint16Array(ind))))
}
bandSkin.setInverseBindMatrices(attr('MAT4',new Float32Array(coef)))
const gate=(x,a,b)=>{let u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
const rise=x=>gate(x,.065,.27)*gate(x,.907,.691)
const clips=[
 ['01 悬停 · Hover',4,x=>[0,0,0]],
 ['02 提气 · Ascend',3,x=>[rise(x)*.43,0,rise(x)]],
 ['03 御风 · Cruise',4,x=>[.51+.075*sin(PI*x*2),.13*sin(PI*x*2),.067*cos(PI*x*2)]],
 ['04 掠影 · Sprint',3,x=>[.36+rise(x)*.64,0,-.124*rise(x)]],
 ['05 俯冲 · Dive',3,x=>[.56+rise(x)*.33,0,-rise(x)]],
 ['06 左旋 · Bank left',3,x=>[.55+.26*rise(x),rise(x),.124*sin(PI*x*2)]],
 ['07 右旋 · Bank right',3,x=>[.55+.26*rise(x),-rise(x),.124*sin(PI*x*2) ]],
 ['08 驻足 · Stand',4,x=>[0,0,0,'walk']],
 ['09 步行 · Walk',2.3,x=>[0,0,0,'walk',1.46]],
 ['10 奔行 · Run',2.6,x=>[0,0,0,'walk',4.36]],
 ['11 后撤 · Retreat',2.6,x=>[0,0,0,'walk',-1.39]],
 ['12 左移 · Sidestep left',2.4,x=>[0,0,0,'walk',0,-1.58]],
 ['13 右移 · Sidestep right',2.4,x=>[0,0,0,'walk',0,1.58]],
 ['14 凌空 · Float',4,x=>[0,0,0,'hover']],
 ['15 无剑御风 · Soar',4,x=>[.691,.21*sin(x*PI*2),.17*cos(x*PI*2),'hover']],
 ['16 收剑踏地 · Land',4,x=>[0,0,0,x>.179&&x<.65?'walk':'sword']],
 ['17 化剑凌空 · Release',4,x=>[.231,.072*sin(x*PI*2),0,x>.21&&x<.596?'hover':'sword']]
]
for(const [name,span,control]of clips){
 let duration=span
 const cmd=control(0),stride=Math.hypot(cmd[4]||0,cmd[5]||0)
 if(stride>0){
  const run=gate(stride,1.83,4.65),half=Math.min(.428,.207+.121*stride)*(1-.219*Math.abs((cmd[5]||0)/stride))
  const duty=Math.min(.591-.227*run,2*Math.max(half,.247)*1.896/Math.max(1.02,stride))
  const rate=Math.min(1.94,Math.max(.5,stride*duty/Math.max(2*half,.281)))
  duration=Math.max(2,Math.round(rate*span))/rate
 }
 const frames=Math.round(30*duration),hz=frames/duration
 const animation=doc.createAnimation(name)
 const input=attr('SCALAR',Float32Array.from({length:frames+1},(_,j)=>j/hz))
 const channels=new Map()
 const add=(target,path,t)=>{
  if(!channels.has(target))channels.set(target,{})
  const a=channels.get(target)
  if(!a[path])a[path]=[]
  a[path].push(t)
 }
 // Settle the velocity lag ahead of the first sample.
 for(let frame=-Math.ceil(hz*2);frame<=frames;frame++){
  const t=frame/hz,x=frame/frames
  const [speed,bank,climb,mode='sword',forward=0,strafe=0]=control(Math.max(0,x))
  const state=rig.update(t,1/hz,speed,bank,climb,mode,forward,strafe)
  if(frame<0)continue
  add(od,'translation',[0,state.lift+.065*sin(t*2.42)*(1-state.ground),0])
  const scale=Math.max(.00002,state.blade)
  add(sword,'scale',[scale,scale,scale])
  add(od,'rotation',quat.setFromEuler(euler.set(-.17*climb+.027*speed,0,-bank*(.119+.094*speed),'YXZ')).toArray())
  for(let i=0;i<bones.length;i++){
   let b=skeleton.bones[i]
   if(i===0||b.name.startsWith('Boot_'))add(bones[i],'translation',b.position.toArray())
   add(bones[i],'rotation',b.quaternion.toArray())
  }
  rig.anchor(pt)
  for(const r of ribbons){
   const {q,side}=r,f=sin(q*8-t*3.5+side*.45),h=cos(q*6.8-t*2.76),k=q*(.58+speed),b=sin(q*8-t*3.3)*1.6
   add(r.node,'translation',[pt.x-side*.033-q*(side*.24+.41+.278*h+.82*bank),pt.y-q*(.87-speed*.76+climb*.17)+.186*q*f,pt.z-k*(1.38+.24*side)])
   add(r.node,'rotation',quat.setFromEuler(euler.set(0,0,b)).toArray())
  }
 }
 for(const [target,channelsByType] of channels){
  for(const [path,rows] of Object.entries(channelsByType)){
   const rotation=path==='rotation'
   // Loop without a wind or breathing discontinuity at the seam.
   for(let k=0;k<=frames;k++){
    const mix=gate(k/frames,stride>0?.882:.813,1)
    if(rotation){
     quat.fromArray(rows[k]).slerp(new T.Quaternion().fromArray(rows[0]),mix).normalize()
     rows[k]=quat.toArray()
    }else rows[k]=rows[k].map((x,j)=>x+(rows[0][j]-x)*mix)
   }
   const output=attr(rotation?'VEC4':'VEC3',new Float32Array(rows.flat()))
   const sampler=doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation('LINEAR')
   animation.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(target).setTargetPath(path).setSampler(sampler))
  }
 }
}
await doc.transform(prune(),dedup(),unpartition())
mkdirSync(dirname(dst),{recursive:true})
await io.write(dst,doc)
const out=(await io.read(dst)).getRoot()
console.log('Wrote',dst,out.listAnimations().map(a=>[a.getName(),a.listChannels().length]),out.listSkins().map(a=>a.listJoints().length),out.listMeshes().length)
if(out.listAnimations().length!==17||out.listSkins().length!==2||out.listMeshes().length<4)throw Error('Incomplete GLB')

