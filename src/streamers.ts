import * as T from 'three'

const {cos,exp,max,min,sin,sqrt}=Math
const V=()=>new T.Vector3()
const clip=(x:number)=>max(0,min(1,x))
const count=20
const widthAt=(u:number,side:number)=>(.039+side*.004)*(.25+.75*clip(6*u))*(1-.76*clip((u-.66)/.34))

// All coordinates are in the detached skeleton's rest frame. A fixed-length
// chain is integrated in tangent space: the mass of each link can turn it,
// never pull it longer. This keeps a large landing impulse out of the knot.
export function streamers(figure:T.Object3D,skeleton:T.Skeleton){
 const frames=new Map<string,{bone:T.Bone,a:T.Vector3,b:T.Vector3,p:T.Vector3}>()
 function sample(name:string){
  if(!frames.has(name)){
   const bone=skeleton.getBoneByName(name)
   if(!bone)throw new Error('Missing ribbon contact '+name)
   frames.set(name,{bone,a:V(),b:V(),p:V()})
  }
  return frames.get(name)!.p
 }
 const head=skeleton.getBoneByName('Head')!
 const body=(a:string,b:string,r:number)=>({a:sample(a),b:sample(b),r,axis:V(),inv:0})
 const contacts=[
  body('Head','Neck',.15),body('Neck','Chest',.211),body('Chest','Pelvis',.223),
  body('HairRoot','HairTails',.152),body('HairTails','LooseHair',.124),
  ...['L','R'].flatMap(s=>[
   body('Shoulder_'+s,'Elbow_'+s,.145),body('Elbow_'+s,'Hand_'+s,.108),
   body('Elbow_'+s,'Sleeve_'+s,.156),body('Sleeve_'+s,'SleeveTip_'+s,.175),
   body('Pelvis','Hem_'+s,.222)
  ])
 ]
 const centre=V(),axis=V(),normal=V(),sideways=V()
 // Contact on a sphere of fixed link length around parent. Project onto
 // the tangent circle of the collider instead of stretching the strip.
 function collide(parent:T.Vector3,point:T.Vector3,dir:T.Vector3,len:number,pad:number){
  for(let pass=0;pass<3;pass++){
   let hit=false
   for(const c of contacts){
    const r=c.r+pad
    if(point.z<min(c.a.z,c.b.z)-r||point.y<min(c.a.y,c.b.y)-r||point.y>max(c.a.y,c.b.y)+r)continue
    const f=clip(axis.copy(point).sub(c.a).dot(c.axis)*c.inv)
    centre.copy(c.a).addScaledVector(c.axis,f)
    if(centre.distanceToSquared(point)>=r*r-1e-8)continue
    const d=max(.0001,normal.copy(parent).sub(centre).length())
    normal.multiplyScalar(1/d)
    const q=max(-1,min(1,(r*r-d*d-len*len)/(2*len*d)))
    sideways.copy(dir).addScaledVector(normal,-dir.dot(normal))
    if(sideways.lengthSq()<1e-9)sideways.set(0,0,-1).addScaledVector(normal,normal.z)
    dir.copy(sideways.normalize()).multiplyScalar(sqrt(1-q*q)).addScaledVector(normal,q)
    point.copy(parent).addScaledVector(dir,len)
    hit=true
   }
   if(!hit)break
  }
 }
 const request=V(),prior=V(),force=V(),cross=V(),tangent=V()
 function strip(side:number){
  const length=(side>0?1.49:1.32)/count
  const geom=new T.PlaneGeometry(1,1,4,count)
  const pos=geom.attributes.position as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  const shades=new Float32Array(pos.count*3)
  for(let k=0;k<pos.count;k++){
   const w=[.57,.97,1.08,.89,.51][k%5]
   shades.set([w,w,w],k*3)
  }
  geom.setAttribute('color',new T.BufferAttribute(shades,3))
  const model=new T.Mesh(geom,new T.MeshStandardMaterial({
   color:side>0?0xc32113:0xa00f0c,emissive:0x240200,side:T.DoubleSide,roughness:.49,vertexColors:true
  }))
  model.name=side>0?'Silk_L':'Silk_R'
  model.frustumCulled=false
  figure.add(model)
  const root=V(),next=V(),last=V()
  const chain=Array.from({length:count+1},()=>({p:V(),d:V(),v:V()}))
  function prepare(reset:boolean){
   last.copy(next)
   next.set(side*.016,.192,-.072).applyMatrix4(head.matrixWorld)
   if(reset)last.copy(next)
  }
  function advance(f:number,t:number,h:number,wind:number,bank:number,climb:number,touch:number,reset:boolean){
   root.copy(last).lerp(next,f)
   chain[0].p.copy(root)
   for(let i=1;i<=count;i++){
    const u=i/count,{d,v,p}=chain[i],upper=chain[i-1]
    const ripple=7.24*u-t*4.05+.38*sin(1.6*t)+side*1.24
    const edge=sin(ripple),wave=cos(.67*ripple+side*.33)
    // Wind, gravity and flutter apply a torque on the free links. Tail
    // inertia delays the lateral sweep and the upward flick during a dive.
    request.set(
     side*(.306+.048*wave)-.173-.935*bank+(.188+.223*u)*wave,
     -.802+.688*wind-.21*climb+(.272+.328*u)*edge+.27*max(0,1-4*u)
      +side*(.118*u+.115*wind)+.207*cos(10.6*u-6.41*t)-touch*(.15+.3*u),
     -.745-.754*wind-.107*wave-.354*max(0,1-u*4)
    ).normalize()
    prior.copy(d)
    if(reset)d.copy(request)
    else{
     const frequency=24-14*u
     force.copy(request).sub(d).multiplyScalar(frequency*frequency)
     if(i>1)force.addScaledVector(upper.d,360).addScaledVector(d,-360)
     v.addScaledVector(force,h).multiplyScalar(exp(-1.41*frequency*h))
     v.addScaledVector(d,-v.dot(d)).clampLength(0,9)
     d.addScaledVector(v,h).normalize()
    }
    p.copy(upper.p).addScaledVector(d,length)
    collide(upper.p,p,d,length,widthAt(u,side)+.009)
    if(reset)v.setScalar(0)
    else v.copy(d).sub(prior).multiplyScalar(1/h).clampLength(0,9)
   }
  }
  function draw(t:number){
   for(let i=0;i<=count;i++){
    const u=i/count,p=chain[i].p
    const roll=.822+.277*sin(u*6.41-t*3.29+side)+.126*cos(u*5.1-t*2.38)
    tangent.copy(chain[min(i+1,count)].p).sub(chain[max(i-1,0)].p).normalize()
    cross.set(-sin(roll),cos(roll),0)
    cross.addScaledVector(tangent,-cross.dot(tangent)).normalize()
    normal.crossVectors(tangent,cross)
    const width=widthAt(u,side)
    for(let j=-2;j<=2;j++){
     const x=j*.5,r=x*width,z=x*x*.29*width
     pos.setXYZ(i*5+2+j,p.x+r*cross.x+z*normal.x,p.y+r*cross.y+z*normal.y,p.z+r*cross.z+z*normal.z)
    }
   }
   pos.needsUpdate=true
   geom.computeVertexNormals()
  }
  return {prepare,advance,draw}
 }
 const strips=[strip(1),strip(-1)]
 let first=true,wasGround=0,impact=0
 return function tick(t:number,dt:number,wind:number,bank:number,climb:number,ground:number,jump=false){
  const reset=first||jump||dt>.24
  first=false
  if(!reset&&dt<=0)return
  for(const {a,b,bone} of frames.values()){
   a.copy(b)
   b.setFromMatrixPosition(bone.matrixWorld)
   if(reset)a.copy(b)
  }
  for(const s of strips)s.prepare(reset)
  if(reset)impact=0
  else impact=min(1,impact+max(0,ground-wasGround)*1.7)
  wasGround=ground
  const steps=reset?1:max(1,Math.ceil(dt*120)),h=dt/steps
  for(let j=1;j<=steps;j++){
   for(const {a,b,p} of frames.values())p.copy(a).lerp(b,j/steps)
   for(const c of contacts)c.inv=1/max(.000001,c.axis.copy(c.b).sub(c.a).lengthSq())
   for(const s of strips)s.advance(j/steps,t-h*(steps-j),h,wind,bank,climb,impact,reset)
   impact*=exp(-h*8)
  }
  for(const s of strips)s.draw(t)
 }
}
