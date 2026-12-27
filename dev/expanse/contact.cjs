// Test the actual vertex shader with WebGL2 transform feedback. The app
// doesn't expose its buffers or install a debug hotkey to support this test.
// Optional FROZEN reads only the original rider source for paired evidence.
const {chromium}=require(process.env.N?process.env.N+'/playwright':'playwright')
const fs=require('node:fs'),path=require('node:path'),es=require('esbuild')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
async function run(){
 const {NodeIO}=await import('@gltf-transform/core')
 const io=new NodeIO(),doc=await io.read('art/jade.glb')
 const geometry=doc.getRoot().listNodes()[0].getMesh().listPrimitives()[0]
 const bytes=attr=>Buffer.from(attr.getArray().buffer,attr.getArray().byteOffset,attr.getArray().byteLength).toString('base64')
 const src=bytes(geometry.getAttribute('POSITION')),idx=geometry.getIndices()
 const frozen=process.env.FROZEN
 const former=frozen?execFileSync('unzip',['-p',path.join(frozen,'game.zip'),'src/rider.ts'],{encoding:'utf8'}):''
 const ts=`
 import * as T from 'three'
 import { MeshBVH } from 'three-mesh-bvh'
 import {bindRider} from './src/rider.ts'
 import {clothContact} from './src/silkContact.ts'
 ${former?"import {bindRider as previous} from 'baseline'":'const previous=null'}
 function init(payload){
  const gl=document.createElement('canvas').getContext('webgl2')
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes(payload.src)),3))
  mesh.setIndex(new T.BufferAttribute(new (payload.wide?Uint32Array:Uint16Array)(bytes(payload.idx)),1))
  const mat=new T.MeshBasicMaterial(),current=bindRider(mesh,mat)
  const old=previous?previous(mesh,mat):null
  const {position,drapeMask,lining}=current.mesh.geometry.attributes
  const N=position.count,buf=new Float32Array(N*3)
  const prog=gl.createProgram()
  function add(type,txt){
   const s=gl.createShader(type)
   gl.shaderSource(s,'#version 300 es\\nprecision highp float;\\n'+txt)
   gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
   gl.attachShader(prog,s)
  }
  add(gl.VERTEX_SHADER,clothContact.replace('attribute vec4 drapeMask;','layout(location=3) in vec4 drapeMask;').replace('attribute float lining;','layout(location=4) in float lining;')+
   'layout(location=0) in vec3 p;layout(location=1) in vec4 bone;layout(location=2) in vec4 influence;uniform mat4 bones[37];uniform bool contact;out vec3 result;void main(){vec3 v=vec3(0.);for(int j=0;j<4;j++)v+=influence[j]*(bones[int(bone[j])]*vec4(p,1.)).xyz;result=contact?guardSilk(v,p.x,p.y):v;gl_Position=vec4(result,1.);}')
  add(gl.FRAGMENT_SHADER,'out vec4 rgb; void main(){rgb=vec4(1.);}')
  gl.transformFeedbackVaryings(prog,['result'],gl.INTERLEAVED_ATTRIBS)
  gl.linkProgram(prog)
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
  gl.useProgram(prog)
  const loc=n=>gl.getUniformLocation(prog,n)
  const out=gl.createBuffer()
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,out)
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,buf.byteLength,gl.DYNAMIC_READ)
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,out)
  gl.enable(gl.RASTERIZER_DISCARD)
  function vao(r){
   const a=gl.createVertexArray();gl.bindVertexArray(a)
   const {skinIndex,skinWeight}=r.mesh.geometry.attributes
   ;[position,skinIndex,skinWeight,drapeMask,lining].forEach((attr,i)=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(attr.array),gl.STATIC_DRAW)
    gl.vertexAttribPointer(i,attr.itemSize,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(i)
   })
   return a
  }
  const live=vao(current),base=old?vao(old):live
  const p=new T.Vector3(),d=new T.Vector3(),q=new T.Vector3(),a=Array.from({length:16},()=>new T.Vector3())
  const probe=[]
  for(let i=0;i<N;i++){
   const k=drapeMask.getX(i)>.985?0:drapeMask.getY(i)>.985?1:drapeMask.getZ(i)>.985?2:-1
   if(k>=0)probe.push([i,k])
  }
  // A capsule can sit inside a hidden seam. Independently measure actual
  // overlap of trouser triangles and the outside of the flowing panels.
  const suit=current.mesh,weight=suit.geometry.attributes.skinWeight
  const indices=suit.geometry.attributes.skinIndex
  const boots=new Uint8Array(N)
  for(let i=0;i<N;i++){
   let leg=0
   for(let k=i*4;k<i*4+4;k++)if(/^(Boot|Shin|Thigh)/.test(suit.skeleton.bones[indices.array[k]].name))leg+=weight.array[k]
   boots[i]=leg>.88?1:0
  }
  const index=mesh.index.array,triangles=[]
  for(let j=0;j<index.length;j+=3)if(boots[index[j]]&&boots[index[j+1]]&&boots[index[j+2]])triangles.push(index[j],index[j+1],index[j+2])
  const pants=new T.BufferGeometry()
  pants.setAttribute('position',new T.BufferAttribute(buf,3));pants.setIndex(triangles)
  buf.set(position.array)
  const tree=new MeshBVH(pants)
  const outer=new T.BufferGeometry()
  outer.setAttribute('position',pants.attributes.position)
  const outside=[]
  for(let j=0;j<index.length;j+=3)if(drapeMask.getZ(index[j])>.985&&drapeMask.getZ(index[j+1])>.985&&drapeMask.getZ(index[j+2])>.985)outside.push(index[j],index[j+1],index[j+2])
  outer.setIndex(outside)
  const cloth=new MeshBVH(outer),identity=new T.Matrix4()
  const counts=()=>({clashes:0,frames:0,checks:0,back:0,sleeve:0,legs:0,guard:0,ground:0,bad:0,maxGap:0})
  const before=counts(),after=counts(),edges=mesh.index.array
  const zone=[0,0,0,0];let maxEdge=0,verifications=0,who,frameAt
  const {landing,bodies,sword}=current.dynamics
  function inside(x,y,r,s=r){
   q.subVectors(a[y],a[x]);d.subVectors(p,a[x])
   const t=Math.min(1,Math.max(0,d.dot(q)/q.lengthSq()))
   return d.addScaledVector(q,-t).length()<r+t*(s-r)-.002
  }
  function scan(r,active,totals){
   const sk=r.mesh.skeleton
   sk.update()
   gl.bindVertexArray(active?live:base)
   gl.uniform1i(loc('contact'),active?1:0)
   gl.uniformMatrix4fv(loc('bones[0]'),false,sk.boneMatrices)
   gl.uniform3fv(loc('limb[0]'),bodies)
   gl.uniform4fv(loc('groundPlane'),landing.toArray())
   gl.uniform3fv(loc('bladeSize'),sword.toArray())
   gl.beginTransformFeedback(gl.POINTS);gl.drawArrays(gl.POINTS,0,N);gl.endTransformFeedback()
   gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf)
   if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL feedback error')
   tree.refit();cloth.refit()
   let count=0,first
   tree.bvhcast(cloth,identity,{intersectsTriangles:(a,b)=>{if(a.intersectsTriangle(b)){count++;if(active&&!first)first=[a.a.toArray(),b.a.toArray()]};return false}})
   if(active&&count)console.log(JSON.stringify([frameAt,count,first]))
   totals.clashes+=count
   if(count)totals.frames++
   for(let i=0;i<bodies.length;i+=3)a[i/3].fromArray(bodies,i)
   for(const [i,k] of probe){
    p.fromArray(buf,3*i)
    totals.checks++
    if(!Number.isFinite(p.lengthSq()))totals.bad++
    if(k===0){
     if(inside(1,2,.145,.164)||inside(2,3,.164,.108)||inside(4,5,.094,.086)||inside(7,8,.094,.086))totals.back++
    }else if(k===1){
     if(inside(0,1,.19,.148)||inside(1,2,.148,.177)||inside(2,3,.177,.11)||inside(10,11,.14,.117)||inside(13,14,.14,.117))totals.sleeve++
    }else{
     if(inside(10,11,.121,.119)||inside(11,12,.119,.083)||inside(13,14,.121,.119)||inside(14,15,.119,.083))totals.legs++
     const h=p.y+landing.w
     const z=-p.z/Math.max(.01,sword.x)
     // Separate conservative gauges measured on the blade and its guard.
     const cap=z>.50&&z<.83?.212:z>.36&&z<.50?.155:z>=.20&&z<.36?.103:.047
     if(sword.x>.08&&z>-.31&&z<.87&&Math.abs(p.x)<sword.x*(z>.21?.48:.236)&&h<sword.x*cap)totals.guard++
     if(landing.z>.995&&h<p.x*landing.x+p.z*landing.y-.001)totals.ground++
    }
   }
   // Compare a sample of the GPU skin against the independent CPU
   // skinning path. The non-cloth result must stay identical.
   for(let i=0;i<N;i+=1133){
    if(lining.getX(i)||drapeMask.getX(i)||drapeMask.getY(i)||drapeMask.getZ(i))continue
    p.fromBufferAttribute(position,i);r.mesh.applyBoneTransform(i,p)
    totals.maxGap=Math.max(totals.maxGap,p.distanceTo(d.fromArray(buf,i*3)))
   }
   if(active){
    verifications++
    for(let i=0;i<edges.length;i++){
     const x=3*edges[i],y=3*edges[i%3===2?i-2:i+1]
     const size=((buf[x]-buf[y])**2+(buf[x+1]-buf[y+1])**2+(buf[x+2]-buf[y+2])**2)
     const tag=drapeMask.getX(x/3)>.05?0:drapeMask.getY(x/3)>.05?1:drapeMask.getZ(x/3)>.05?2:3
     zone[tag]=Math.max(zone[tag],size)
     if(size>maxEdge){
      maxEdge=size
      const pt=k=>[k/3, ...Array.from(position.array.slice(k,k+3)),...Array.from(buf.slice(k,k+3)),...Array.from(drapeMask.array.slice(k/3*4,k/3*4+4))]
      who=[frameAt,pt(x),pt(y)]
     }
    }
   }
  }
  // The second group approaches the opposite slope at a slower pace and
  // reverses the banks. A single stride sample rate can miss heel contact.
  for(const fps of [14,60,24,30,48]){
   const alt=fps!==14&&fps!==60
   const slope=alt?(x,z)=>-.12*x+.1*z:(x,z)=>.21*x-.16*z
   for(let f=0;f<7*fps;f++){
    const t=f/fps,v=t<2.8?1:0,b=alt?(t<1?-.95:t<1.75?.92:0):(t<1?.9:t<1.75?-.97:0),c=t>=1.9&&t<2.85?-1:0
    const mode=t<2.9?'sword':t<5?'walk':t<6?'hover':'sword'
    const args=[t,1/fps,v,b,c,mode,t>=3.6&&t<4.6?(alt?3.6:6.45):0,0,b/fps,t>=3.5?slope:undefined,!f]
    current.update(...args);current.mesh.updateMatrixWorld()
    if(old){old.update(...args);old.mesh.updateMatrixWorld()}
    if(f%Math.ceil(fps/5)===0||Math.abs(t-2.9)<.26){
     frameAt=[fps,t];scan(old||current,false,before)
     scan(current,true,after)
    }
   }
  }
  return {before,after,verifications,zone:zone.map(Math.sqrt),who,maxEdge:Math.sqrt(maxEdge)}
 }
 window.check=init
 `
 const code=(await es.build({stdin:{contents:ts,resolveDir:process.cwd(),loader:'ts'},plugins:[{name:'original',setup(build){
  build.onResolve({filter:/^baseline$/},()=>({path:'old',namespace:'old'}))
  build.onLoad({filter:/.*/,namespace:'old'},()=>({contents:former,loader:'ts',resolveDir:process.cwd()}))
 }}],bundle:true,write:false})).outputFiles[0].text
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle='+(process.env.GPU||'metal')]})
 try{
  const p=await b.newPage({viewport:{width:1440,height:864}})
  if(process.env.TRACE)p.on('console',m=>console.log(m.text()))
  await p.addScriptTag({content:code})
  const ans=await p.evaluate(input=>window.check(input),{src,idx:bytes(idx),wide:idx.getArray().BYTES_PER_ELEMENT===4})
  console.log(JSON.stringify(ans))
  const {before,after,maxEdge}=ans
  assert.ok(ans.verifications>=250&&after.checks>11000000&&after.bad===0&&after.maxGap<.00005)
  assert.ok(maxEdge<.22)
  for(const k of ['back','sleeve','legs','guard','ground'])assert.ok(after[k]<=before[k],k)
  assert.equal(after.ground+after.guard,0,'blade or floor contact')
  assert.equal(after.back+after.sleeve,0,'hair or sleeve contact')
  assert.equal(after.clashes,0,'outer garment intersected the inner trouser mesh')
  console.log('PASS GPU skin contacts, changes of direction, dive, slope, landing and remount')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

