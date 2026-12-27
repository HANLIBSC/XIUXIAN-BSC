// Each court costume is exported as a separate rig for offline editing. Node 24.
import fs from 'node:fs'
import {NodeIO} from '@gltf-transform/core'
import {prune,dedup,unpartition} from '@gltf-transform/functions'
import * as T from 'three'
import {society} from '../src/retinue.ts'
const io=new NodeIO(),outdir=process.argv[2]||'dev/rider'
fs.mkdirSync(outdir,{recursive:true})
const jobs={General:'天阙卫',Oracle:'司潮使',Elder:'观星真人',Dancer:'绯衣剑使'}
const step=(a,b,x)=>{let t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
for(let [id,name] of Object.entries(jobs)){
 const path='art/imperial/'+id+'.glb'
 if(!fs.existsSync(path)){console.log('Missing',path);continue}
 const doc=await io.read(path),root=doc.getRoot(),scene=root.listScenes()[0]
 const node=root.listNodes().find(n=>n.getName()===id)
 root.listNodes().find(n=>n.getName()===id+'Low')?.dispose()
 const p=node.getMesh().listPrimitives()[0],g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p.getAttribute('POSITION').getArray(),3))
 g.setIndex(new T.BufferAttribute(p.getIndices().getArray(),1))
 const actor=society(id,new T.Mesh(g,new T.MeshStandardMaterial()))()
 const {mesh}=actor,armor=mesh.geometry
 const buffer=root.listBuffers()[0]
 const acc=(type,array)=>doc.createAccessor('',buffer).setType(type).setArray(array)
 const mean=actor.height*.5
 const scale=(array)=>Array.from(array,x=>x*mean)
 const pos=new Float32Array(scale(armor.attributes.position.array))
 p.setAttribute('POSITION',acc('VEC3',pos))
 p.setAttribute('JOINTS_0',acc('VEC4',armor.attributes.skinIndex.array))
 p.setAttribute('WEIGHTS_0',acc('VEC4',armor.attributes.skinWeight.array))
 p.getMaterial().setDoubleSided(true).setMetallicFactor(mesh.material.metalness).setRoughnessFactor(mesh.material.roughness)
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
 for(let [title,seconds,fly,salute] of [['01 侍立 · Attend',5,0,0],['02 迎客 · Greet',4,0,1],['03 凌风 · Patrol',4,1,0]]){
  const clip=doc.createAnimation(title),n=30*seconds
  const input=acc('SCALAR',Float32Array.from({length:n+1},(_,i)=>i/30))
  const keys=controls.map(()=>[])
  const layer=new T.Quaternion()
  for(let i=0;i<=n;i++){
   let x=i/n,t=seconds*x,amount=step(.135,.43,x)*step(.857,.523,x)
   actor.pose(t,1.9,amount*salute,salute*.29*Math.sin(x*Math.PI*2),fly)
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
  if(fly){
   const altitude=[]
   for(let k=0;k<=n;k++)altitude.push(0,Math.sin(2*Math.PI*k/n)*.074+.095,0)
   channel(rootNode,'translation',altitude,'VEC3')
  }
 }
 await doc.transform(prune(),dedup(),unpartition())
 const dst=outdir+'/'+name+'-三式.glb'
 await io.write(dst,doc)
 const r=(await io.read(dst)).getRoot()
 if(r.listMeshes().length!==1||r.listSkins().length!==1||r.listAnimations().length!==3)throw Error('Unexpected court rig variant')
 console.log(id,name,r.listSkins()[0].listJoints().length,'joints',fs.statSync(dst).size,'bytes')
}
