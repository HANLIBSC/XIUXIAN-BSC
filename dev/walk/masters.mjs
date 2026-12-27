// Each court costume is exported as a separate rig for offline editing. Node 24.
import fs from 'node:fs'
import {NodeIO} from '@gltf-transform/core'
import {prune,dedup,unpartition} from '@gltf-transform/functions'
import * as T from 'three'
import {composed} from '../../src/walker.ts'
import {unweld,weld,tangents} from '@gltf-transform/functions'
import {generateTangents} from 'three/addons/libs/mikktspace.module.js'
const guests=process.argv.includes('--cloud')
const io=new NodeIO(),outdir=guests?process.env.OUT||'dev/expanse/models':'dev/walk'
fs.mkdirSync(outdir,{recursive:true})
const jobs=guests?{Cloud_healer:'容青禾',Cloud_sentinel:'燕行霜',Cloud_elder:'陆燃'}:{Regent:'太微帝君',Scribe:'沈见微',Herbalist:'容青禾',Vanguard:'燕行霜',Seer:'许照夜',Tide:'敖清漪'}
const step=(a,b,x)=>{let t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
for(let [id,name] of Object.entries(jobs)){
 const path=guests?'art/expanse/'+id.slice(6)+'.glb':'art/imperial/'+id+'.glb'
 if(!fs.existsSync(path)){console.log('Missing',path);continue}
 const doc=await io.read(path),root=doc.getRoot(),scene=root.listScenes()[0]
 const node=root.listNodes().find(n=>guests?n.getMesh():n.getName()===id)
 root.listNodes().find(n=>n.getName()===id+'Low')?.dispose()
 const p=node.getMesh().listPrimitives()[0],g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p.getAttribute('POSITION').getArray(),3))
 g.setIndex(new T.BufferAttribute(p.getIndices().getArray(),1))
 if(!guests&&process.argv.length>2&&!process.argv.slice(2).includes(id))continue
 const actor=composed(id,new T.Mesh(g,new T.MeshStandardMaterial()))()
 const {mesh}=actor,armor=mesh.geometry
 const buffer=root.listBuffers()[0]
 const acc=(type,array)=>doc.createAccessor('',buffer).setType(type).setArray(array)
 const mean=actor.height*.5
 const scale=(array)=>Array.from(array,x=>x*mean)
 const pos=new Float32Array(scale(armor.attributes.position.array))
 p.setAttribute('POSITION',acc('VEC3',pos))
 p.setAttribute('JOINTS_0',acc('VEC4',armor.attributes.skinIndex.array))
 p.setAttribute('WEIGHTS_0',acc('VEC4',armor.attributes.skinWeight.array))
 p.getMaterial().setDoubleSided(true).setMetallicFactor(.116).setRoughnessFactor(.668)
 if(p.getMaterial().getNormalTexture()&&!p.getAttribute('TANGENT')){
  await doc.transform(prune(),unweld(),tangents({generateTangents}),weld())
  const normals=p.getAttribute('NORMAL').getArray(),tan=p.getAttribute('TANGENT').getArray()
  const N=new T.Vector3(),A=new T.Vector3()
  for(let k=0;k<tan.length;k+=4){
   if(!(A.fromArray(tan,k).lengthSq()>=.1)){
    N.fromArray(normals,k*.75)
    if(Math.abs(N.y)<.89)A.set(0,1,0);else A.set(1,0,0)
    A.cross(N).normalize().toArray(tan,k);tan[k+3]=1
   }
  }
 }
 node.setTranslation([0,0,0]).setRotation([0,0,0,1]).setScale([1,1,1])
 scene.setName('问山 · '+name)
 const rootNode=doc.createNode(id+'_Rig')
 scene.addChild(rootNode)
 const skin=doc.createSkin(name).setSkeleton(rootNode)
 node.setSkin(skin)
 const bones=mesh.skeleton.bones
 const controls=bones.map(b=>doc.createNode(b.name).setTranslation(scale(b.position.toArray())))
 const inverses=[]
 bones.forEach((b,i)=>{
  skin.addJoint(controls[i])
  const parent=b.parent.isBone?controls[bones.indexOf(b.parent)]:rootNode
  parent.addChild(controls[i])
  const inv=mesh.skeleton.boneInverses[i].toArray()
  for(const k of [12,13,14])inv[k]*=mean
  inverses.push(...inv)
 })
 skin.setInverseBindMatrices(acc('MAT4',new Float32Array(inverses)))
 for(let [title,seconds,fly,salute] of [['01 侍立 · Attend',5,0,0],['02 迎客 · Greet',4,0,1],['03 顾盼 · Observe',5,1,.23]]){
  const clip=doc.createAnimation(title),n=30*seconds
  const input=acc('SCALAR',Float32Array.from({length:n+1},(_,i)=>i/30))
  const keys=controls.map(()=>[]),translations=[]
  const layer=new T.Quaternion()
  for(let i=0;i<=n;i++){
   let x=i/n,t=seconds*x,amount=step(.135,.43,x)*step(.857,.523,x)
   const flyBy=fly*Math.sin(x*Math.PI*2)
   actor.pose(t,1.9,amount*salute,(salute*.29+fly*.84)*Math.sin(x*Math.PI*2),0)
   const top=bones.find(b=>b.name.endsWith('_Head')),clasp=bones.find(b=>b.name.endsWith('_Clasp'))
   top.rotation.x+=amount*salute*.063+flyBy*.081
   let xyz=scale(clasp.position.toArray())
   if(i>=n*.823)xyz=xyz.map((v,j)=>v+(translations[j]-v)*step(.823,1,x))
   translations.push(...xyz)
   for(let j=0;j<bones.length;j++){
    let q=layer.copy(bones[j].quaternion)
    if(i>=n*.823)q.slerp(new T.Quaternion().fromArray(keys[j],0),step(.823,1,x))
    keys[j].push(...q.normalize().toArray())
   }
  }
  const channel=(node,path,values,type='VEC4')=>{
   const sample=doc.createAnimationSampler().setInput(input).setOutput(acc(type,new Float32Array(values))).setInterpolation('LINEAR')
   clip.addSampler(sample)
   clip.addChannel(doc.createAnimationChannel().setSampler(sample).setTargetNode(node).setTargetPath(path))
  }
  for(let j=1;j<bones.length;j++)channel(controls[j],'rotation',keys[j])
  channel(controls[3],'translation',translations,'VEC3')
 }
 await doc.transform(prune(),dedup(),unpartition())
 const dst=outdir+'/'+name+'-三式.glb'
 await io.write(dst,doc)
 const r=(await io.read(dst)).getRoot()
 if(r.listAccessors().some(a=>!a.getArray().every(Number.isFinite)))throw Error('Nonfinite attribute '+name)
 if(r.listMeshes().length!==1||r.listSkins().length!==1||r.listAnimations().length!==3)throw Error('Unexpected court rig variant')
 console.log(id,name,r.listSkins()[0].listJoints().length,'joints',fs.statSync(dst).size,'bytes')
}
