import {NodeIO} from '@gltf-transform/core'
import {generateTangents} from 'three/addons/libs/mikktspace.module.js'
import {prune,unweld,weld,tangents} from '@gltf-transform/functions'
import fs from 'node:fs'
import * as T from 'three'
const io=new NodeIO()
const {sin,cos,PI,max,min,abs,exp}=Math
const sat=v=>min(1,max(0,v)),step=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)}
const variants={Kun:['游鲲逐浪',5.66],Head:['螭首吐水',4.94],Bell:['风起钟鸣',3.8],Lion:['狻猊顾盼',6.1],Ship:['楼船乘风',8.2],Tower:['七重星灯',4.5],Pillar:['金龙吐珠',4.16],Gate:['凤阙风铃',4.32],Hall:['太微宫灯',5.3],Vault:['璇玑天轮',14]}
fs.mkdirSync('dev/jade/animated',{recursive:true})
const ids=process.argv.slice(2)
for(let id of ids.length?ids:Object.keys(variants)){
 if(!fs.existsSync('art/imperial/'+id+'.glb'))continue
 let doc=await io.read('art/imperial/'+id+'.glb'),root=doc.getRoot(),buf=root.listBuffers()[0],high=root.listNodes().find(x=>x.getName()===id),prim=high.getMesh().listPrimitives()[0]
 const p=prim.getAttribute('POSITION'),hi=p.getMax([]),lo=p.getMin([]),width=hi[0]-lo[0],depth=hi[2]-lo[2],ht=hi[1]-lo[1]
 const [name,period]=variants[id],clip=doc.createAnimation(name),K=64,frames=Array.from({length:K+1},(_,i)=>i/K)
 const acc=(type,array)=>doc.createAccessor().setBuffer(buf).setType(type).setArray(new Float32Array(array))
 let input=acc('SCALAR',frames.map(t=>period*t))
 const track=(node,key,fn)=>{
  const output=acc(({weights:'SCALAR',rotation:'VEC4',translation:'VEC3',scale:'VEC3'})[key],frames.flatMap(q=>fn(2*PI*q)))
  const sample=doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation('LINEAR')
  clip.addSampler(sample).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(key).setSampler(sample))
 }
 const quat=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z)).toArray()
 const original=root.listNodes().slice()
 if(['Kun','Head','Bell','Lion','Ship'].includes(id)){
  for(let obj of original){
   const m=obj.getMesh(),piece=m.listPrimitives()[0],attr=piece.getAttribute('POSITION').getArray()
   const fields=[new Float32Array(attr.length),new Float32Array(attr.length)]
   for(let j=0;j<attr.length;j+=3){
    let x=attr[j],y=attr[j+1],z=attr[j+2]
    for(let r=0;r<2;r++){
     let t=PI*.5*r,a=0,b=0,c=0
     if(id==='Kun'){
      // Leading edge rotates first. A wave travels down the caudal peduncle.
      const flipper=step(.194,.36,abs(x))*step(-.28,.006,z)*(1-step(.35,.44,z))
      const fin=sin(t+.36-z*2-abs(x)*1.78)*.414*flipper
      const tail=step(.13,-.96,z),osc=sin(t+z*3.43-1.13)*tail
      b=osc*.286+fin*(abs(x)-.21)+sin(t)*.027*step(-.1,.74,z)
      c=osc*.094*(y-.133)*3.+tail*.041*cos(t+z*2.)
      a=-.046*osc+fin*(.022-y)*.71*Math.sign(x)
     }
     if(id==='Head'){
      const jaw=step(-.019,-.363,y)*step(-.25,.683,z)
      b=-.071*jaw*sin(t);c=-.024*jaw*sin(t);a=.022*cos(t)*step(-.69,.81,z)
     }
     if(id==='Lion'){
      const q=.093*sin(t)*step(-.031,.394,y)
      a=q*(z-.077);c=-q*x;b=.01*cos(t)*step(-.21,.57,y)
     }
     if(id==='Bell'){
      const hanging=(1-step(.22,.388,Math.hypot(x,z)))*step(-.633,-.442,y)*(1-step(.167,.29,y))
      a=.181*sin(t)*hanging*(.193-y)
      b=.007*cos(t)*hanging
     }
     if(id==='Ship'){
      let s=step(.028,.376,y)*(1-step(.29,.52,abs(x)));a=s*.042*sin(t+4.9*z);c=s*.021*cos(t-2.6*y)
     }
     fields[r][j]=a;fields[r][j+1]=b;fields[r][j+2]=c
    }
   }
   for(const field of fields)piece.addTarget(doc.createPrimitiveTarget().setAttribute('POSITION',acc('VEC3',field)))
   m.setWeights([0,0]);track(obj,'weights',t=>[sin(t),cos(t)])
   if(id==='Kun'||id==='Ship'){
    track(obj,'translation',t=>[0,.045*sin(t),0])
    track(obj,'rotation',t=>quat(.051*sin(t+.21),.051*sin(t),.026*cos(t)))
   }
  }
  fs.writeFileSync('art/imperial/'+id+'.motion',await io.writeBinary(doc))
 }
 const far=root.listNodes().find(n=>n.getName()===id+'Low')
 if(far)far.dispose()
 if(!clip.listChannels().length){
  const gilt=doc.createMaterial('Brass').setBaseColorFactor([.807,.454,.088,1]).setMetallicFactor(.59).setRoughnessFactor(.367)
  const silk=doc.createMaterial('Vermilion').setBaseColorFactor([.76,.056,.012,1]).setRoughnessFactor(.61).setEmissiveFactor([.369,.053,.009])
  function shape(tag,geometry,mat,node,xyz){
   const p=doc.createPrimitive().setMaterial(mat)
   for(let [type,src] of [['POSITION','position'],['NORMAL','normal']])p.setAttribute(type,acc('VEC3',geometry.attributes[src].array))
   p.setIndices(doc.createAccessor().setType('SCALAR').setArray(geometry.index.array).setBuffer(buf))
   const child=doc.createNode(tag).setMesh(doc.createMesh(tag).addPrimitive(p)).setTranslation(xyz)
   node.addChild(child);return child
  }
  if(id==='Vault'){
   const ring=shape('Astrolabe',new T.TorusGeometry(width*.124,.009,8,64),gilt,high,[0,lo[1]+ht*.23,hi[2]*.93])
   for(let i=0;i<12;i++)shape('Dial',new T.SphereGeometry(.019,8,6),gilt,ring,[.124*width*cos(i*PI/6),.124*width*sin(i*PI/6),0])
   track(ring,'rotation',t=>quat(0,0,t))
  }else{
   const structure=id==='Tower'?[.142,.267,.386,.511,.624,.735,.857]:id==='Hall'?[.491,.69]:id==='Pillar'?[.841]:[.525]
   for(const [i,v] of structure.entries())for(const s of [-1,1]){
    const k=(id==='Pillar'||id==='Tower'?.63:1)
    const mount=doc.createNode('EaveSalvo').setTranslation([width*(id==='Pillar'?.39:.412)*s,lo[1]+ht*v,depth*.385])
    high.addChild(mount)
    shape('Cable',new T.CylinderGeometry(.002,.002,.087*k,8),gilt,mount,[0,-.038*k,0])
    shape('Lamp',new T.SphereGeometry(.024*k,14,10),silk,mount,[0,-.09*k,0]).setScale([1,1.42,1])
    shape('Tassel',new T.CylinderGeometry(.0021*k,.004*k,.064*k,10),gilt,mount,[0,-.146*k,0])
    track(mount,'rotation',t=>quat(.17*sin(t+i),0,.24*sin(t+s+i)))
   }
  }
 }
 await doc.transform(prune())
 if(prim.getMaterial().getNormalTexture()){
  // Keep the shared real-time files compact. Bake the tangent frame for DCC imports.
  await doc.transform(unweld(),tangents({generateTangents}),weld())
  const basis=prim.getAttribute('TANGENT').getArray(),norm=prim.getAttribute('NORMAL').getArray()
  const a=new T.Vector3(),n=new T.Vector3()
  for(let k=0;k<basis.length;k+=4){
   if(!(a.fromArray(basis,k).lengthSq()>.1)){
    n.fromArray(norm,k*.75)
    if(abs(n.y)<.9)a.set(0,1,0);else a.set(1,0,0)
    a.cross(n).normalize().toArray(basis,k)
   }
  }
 }
 const bytes=await io.writeBinary(doc)
 let check=await io.readBinary(bytes)
 if(!check.getRoot().listAnimations().length)throw Error(id)
 fs.writeFileSync('dev/jade/animated/'+id+'.glb',bytes)
 console.log(id,name,bytes.length,clip.listChannels().length)
}
