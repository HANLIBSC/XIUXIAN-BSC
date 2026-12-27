import * as T from 'three'
import {ease,Fighter} from './warMotion.ts'
const {sin,cos,min,max,abs,PI}=Math
const V=()=>new T.Vector3(),C=(x:number)=>new T.Color(x)
const colors=[C(0xffcb81),C(0x8eefff)],silk=[C(0xac2417),C(0x087799)],white=C(0xfff7dd)
const axis=V().set(0,0,1),up=V().set(0,1,0)

// A jian is built along local +Z, from the middle of the hilt to the point.
// Both flying and hand-held versions share one indexed troop batch.
function sword(){
 const xy:number[]=[],rgb:number[]=[]
 function face(a:number[],b:number[],c:number[],color:number){
  xy.push(...a,...b,...c)
  const k=C(color)
  for(let j=0;j<3;j++)rgb.push(k.r,k.g,k.b)
 }
 function join(a:number[][],b:number[][],tints:number[]){
  for(let j=0;j<a.length;j++){
   const n=(j+1)%a.length,t=tints[j%tints.length]
   face(a[j],b[j],a[n],t);face(b[j],b[n],a[n],t)
  }
 }
 const cut=(z:number,w:number,d:number,x=0)=>[[x-w,0,z],[x,d,z],[x+w,0,z],[x,-d,z]]
 const core=[0x99cdda,0xe8fbff,0x7494aa,0xc3ddeb],gilt=[0xf4b95c,0xffefae,0x93551e,0xecaa42]
 join(cut(-.125,.018,.015),cut(.075,.016,.013),[0x163447,0x426070])
 join(cut(-.16,0,0),cut(-.13,.034,.027),gilt);join(cut(-.13,.034,.027),cut(-.10,.017,.015),gilt)
 join(cut(.049,.048,.023),cut(.112,.042,.017),gilt)
 join(cut(.112,.042,.017),cut(.83,.027,.011),core)
 join(cut(.83,.027,.011),cut(1,0,0),core)
 for(const side of [-1,1]){
  join(cut(.037,.022,.016),cut(.068,.056,.015,.052*side),gilt)
  join(cut(.068,.056,.015,.052*side),cut(.126,0,0,.143*side),gilt)
  // Chased central spine, just proud of the fuller.
  for(const s of [-1,1])face([0,s*.018,.112],[.009*side,s*.016,.123],[0,s*.013,.691],0xffce6a)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xy,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals()
 return g
}

const history=9
function memory(){
 return {pts:Array.from({length:history},()=>({h:V(),tip:V(),foot:V(),t:-10})),head:0}
}

export function warSteel(group:T.Group){
 const blades=new T.InstancedMesh(sword(),new T.MeshLambertMaterial({
  vertexColors:true,side:T.DoubleSide,emissive:0x18232d
 }),1200)
 blades.name='佩剑与御剑';blades.frustumCulled=false
 blades.instanceMatrix.setUsage(T.DynamicDrawUsage)
 blades.count=0;group.add(blades)
 const item=new T.Object3D(),dir=V(),basis=V(),side=V(),shift=V(),a=V(),b=V(),c=V(),d=V()
 const turn=new T.Quaternion(),q=new T.Quaternion(),m=new T.Matrix4()
 const riding=[C(0xffe5c8),C(0xc3faff)],holding=[C(0xffe5b1),C(0x9dedff)]
 function add(color:T.Color){
  const n=blades.count++
  item.updateMatrix();blades.setMatrixAt(n,item.matrix);blades.setColorAt(n,color)
 }
 // Paired vertices of a fabric strip or a swept edge. Indices stop at
 // each strip boundary, so even a discontinuous camera cut cannot join two.
 const count=520*80,geo=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const rgb=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
 const idx=new T.BufferAttribute(new Uint16Array(count*3),1).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',xyz);geo.setAttribute('color',rgb);geo.setIndex(idx)
 const mat=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide})
 const stream=new T.Mesh(geo,mat);stream.frustumCulled=false;stream.renderOrder=4
 stream.name='剑光与衣带';mat.forceSinglePass=true;group.add(stream)
 let cursor=0,indices=0
 function strip(i:number,l:T.Vector3,r:T.Vector3,tint:T.Color,al:number,ar:number){
  const k=cursor
  if(k+2>count)return
  xyz.setXYZ(k,l.x,l.y,l.z);xyz.setXYZ(k+1,r.x,r.y,r.z)
  rgb.setXYZW(k,tint.r,tint.g,tint.b,al);rgb.setXYZW(k+1,tint.r,tint.g,tint.b,ar)
  if(i){
   idx.setXYZ(indices,k-2,k-1,k);idx.setXYZ(indices+3,k,k-1,k+1);indices+=6
  }
  cursor+=2
 }
 const pens=new WeakMap<Fighter,ReturnType<typeof memory>>()
 function sash(v:Fighter,root:T.Vector3,k:number,width:number){
  const spin=v.mode==='fall'?ease(0,.42,v.progress):0
  const lift=v.dive*.6+.15+v.speed*.42+spin*1.66
  basis.set(1,0,0).applyQuaternion(v.rotation);shift.set(0,1,0).applyQuaternion(v.rotation)
  dir.set(0,lift-.31,-1).applyQuaternion(v.rotation).addScaledVector(v.velocity,-.025)
  dir.y+=spin*1.8;dir.normalize()
  const len=(.74+v.seed*.32+.37*v.speed)*v.size*k
  const freq=5.7+v.seed*2.12
  a.copy(root)
  for(let i=0;i<=6;i++){
   const u=i/6,w=v.time*freq-u*5.3+v.seed*37+k*4
   if(i){
    d.copy(dir).addScaledVector(basis,-v.bank*u+.23*sin(w))
    d.y-=u*(.31+.92*(1-v.speed))+.31*cos(w*1.27)
    a.addScaledVector(d.normalize(),len/6)
   }
   const roll=w*.7+.33*sin(w)
   side.copy(basis).multiplyScalar(.39+.61*cos(roll)).addScaledVector(shift,sin(roll))
   side.addScaledVector(dir,-dir.dot(side)).normalize().multiplyScalar(width*v.size*(1-.51*u))
   b.copy(a).sub(side);c.copy(a).add(side)
   strip(i,b,c,silk[v.side],.97,.94)
  }
 }
 function rider(v:Fighter,dist:number,eye:T.Vector3,low:boolean){
  const {size,rotation,seed,mode,progress:t,hand}=v
  const fall=mode==='fall'?t:0,throwOff=ease(.08,.65,fall)
  const fade=1-ease(.64,.98,fall)
  const near=dist<(low?29:57)
  if(fade>0){
   item.quaternion.copy(rotation)
   if(throwOff)item.quaternion.multiply(turn.setFromEuler(rot.set(throwOff*3,0,throwOff*4*hand)))
   item.scale.set(2.5*size,1.69*size,2.35*size)
   item.scale.multiplyScalar(fade)
   item.position.set(0,-.047*size,-1.34*size).applyQuaternion(item.quaternion).add(v)
   item.position.x+=throwOff*hand*2.9;item.position.y+=throwOff*3.1
   add(riding[v.side])
   const hide=mode==='seal'?ease(.02,.23,t)*(1-ease(.76,1,t)):0
   const length=dir.subVectors(v.tip,v.grip).length()
   if(hide<.97&&length>.05){
    dir.multiplyScalar(1/length)
    basis.copy(up).applyQuaternion(rotation)
    side.crossVectors(basis,dir)
    if(side.lengthSq()<.002)side.set(1,0,0).applyQuaternion(rotation).cross(dir)
    side.normalize();basis.crossVectors(dir,side)
    item.quaternion.setFromRotationMatrix(m.makeBasis(side,basis,dir))
    item.position.copy(v.grip)
    const slip=ease(.18,.66,fall)
    if(slip){
     item.quaternion.multiply(q.setFromAxisAngle(axis,slip*6.4))
     item.quaternion.multiply(q.setFromAxisAngle(up,hand*slip*4.6))
     item.position.x-=hand*slip*2.4;item.position.y+=slip*2.4
    }
    item.scale.set(size*1.24,size*1.26,length).multiplyScalar((1-hide)*fade)
    add(holding[v.side])
   }
  }
  if(near&&fall<.72){
   sash(v,v.knot,1.15,.033)
   sash(v,v.belt,.83,.056)
  }
  let h=pens.get(v)
  if(!h){h=memory();pens.set(v,h)}
  const pts=h.pts
  if(v.fresh)for(const w of pts)w.t=-10
  if(v.time-pts[h.head].t>1/90)h.head=(h.head+1)%history
  const head=pts[h.head];head.t=v.time;head.tip.copy(v.tip);head.h.copy(v.grip)
  head.foot.set(0,-.045*size,-1.595*size).applyQuaternion(rotation).add(v)
  // Short, time-based sword wake. It is a history of hand and tip contacts,
  // not a camera-facing crescent at a guessed location.
  if(mode==='slash'&&t>.24&&t<.88){
   const alpha=ease(.24,.44,t)*(1-ease(.64,.88,t))
   for(let i=0;i<history;i++){
    const w=pts[(h.head-i+history)%history],u=(v.time-w.t)/.178
    if(u>1)break
    a.lerpVectors(w.h,w.tip,.22)
    strip(i,a,w.tip,colors[v.side],0,.72*(1-u)*alpha)
   }
   for(let i=0;i<history;i++){
    const w=pts[(h.head-i+history)%history],u=(v.time-w.t)/.16
    if(u>1)break
    a.lerpVectors(w.h,w.tip,.973)
    strip(i,a,w.tip,white,.98*(1-u)*alpha,.98*(1-u)*alpha)
   }
  }
  if(fall||v.speed<.12)return
  dir.set(0,0,-1).applyQuaternion(rotation)
  side.subVectors(eye,v).cross(dir).normalize()
  const power=v.mode==='dodge'?1.3:v.mode==='chase'?1:.59
  for(let i=0;i<min(7,history);i++){
   const w=pts[(h.head-i+history)%history]
   const u=(v.time-w.t)/.23
   if(u>1)break
   const width=.078*power*(1-u)
   c.copy(w.foot).addScaledVector(dir,u*(2.2+seed))
   strip(i,a.copy(c).addScaledVector(side,width),b.copy(c).addScaledVector(side,-width),colors[v.side],power*.72*(1-u),power*.36*(1-u))
  }
 }
 const rot=new T.Euler()
 return {
  begin(){blades.count=0;cursor=0;indices=0},
  rider,
  end(){
   geo.setDrawRange(0,indices)
   for(const [attr,n] of [[xyz,cursor*3],[rgb,cursor*4],[idx,indices]] as const){
    attr.clearUpdateRanges();if(n)attr.addUpdateRange(0,n)
    attr.needsUpdate=!!n
   }
   blades.visible=blades.count>0
   if(blades.visible){blades.instanceMatrix.needsUpdate=true;blades.instanceColor!.needsUpdate=true}
   stream.visible=indices>0
  }
 }
}
