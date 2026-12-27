import * as T from 'three'

const {sin,min,max,exp,sqrt,ceil,abs}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const Q=()=>new T.Quaternion()
const clamp=(a:number,limit=1)=>max(-limit,min(a,limit))
const hair=0,cuff=1,front=2,train=3

// All positions, including the sword and contact points, are in the rider's
// bind frame (+Z forward). Never integrate map coordinates in the solver.
export function drapery(skeleton:T.Skeleton){
 const lookup=(key:string)=>skeleton.getBoneByName(key)!
 const pelvis=lookup('Pelvis')
 const joints=['Pelvis','Spine','Chest','Neck','Shoulder_R','Elbow_R','Hand_R',
  'Shoulder_L','Elbow_L','Hand_L','Thigh_R','Shin_R','Boot_R','Thigh_L','Shin_L','Boot_L'].map(lookup)
 const centers=joints.map(()=>V())
 const bodies=new Float32Array(3*joints.length)
 const landing=new T.Vector4(),sword=new T.Vector3()
 const diff=V(),axis=V(),normal=V(),desired=V(),pivot=V(),local=V(),stepV=V()
 const q=Q(),qInv=Q(),rotate=Q()
 function strand(kind:number,names:string[],end:T.Vector3,side=0){
  const joints=names.map(lookup)
  const nodes=joints.map((bone,i)=>{
   const link=(joints[i+1]?.position||end).clone()
   return {bone,link,length:link.length(),pos:V(),prev:V(),vel:V(),goal:V(),prior:V(),
    base:Q(),twist:Q(),weight:(i+1)/joints.length}
  })
  return {nodes,kind,side,root:V(),prevRoot:V()}
 }
 const groups=[strand(hair,['HairRoot','HairTails','LooseHair'],V(-.061,-.164,.043))]
 for(const s of [-1,1]){
  const id=s>0?'L':'R'
  groups.push(strand(cuff,['Sleeve_'+id,'SleeveTip_'+id],s>0?V(-.016,-.088,-.016):V(-.031,-.193,.012),s))
  groups.push(strand(front,['Lapels_'+id,'FrontEdge_'+id],V(s*.104,-.248,.034),s))
  groups.push(strand(train,['Train_'+id,'Hem_'+id],V(s*.067,-.393,-.086),s))
 }

 function outside(point:T.Vector3,a:number,b:number,r:number){
  axis.subVectors(centers[b],centers[a])
  normal.subVectors(point,centers[a])
  const k=max(0,min(1,normal.dot(axis)/max(.00001,axis.lengthSq())))
  normal.addScaledVector(axis,-k)
  const d=normal.lengthSq()
  if(d<r*r&&d>1e-10)point.addScaledVector(normal,r/sqrt(d)-1)
 }
 function floorAt(x:number,z:number){
  // Broad guard and raised jade boss on the rear of the blade.
  const h=landing.z*(landing.x*x+landing.y*z+.014)
  if(sword.x<.01)return h
  const depth=-z/max(.003,sword.x*sword.y)
  if(depth<-.35||depth>1.25||abs(x)>.69*sword.x)return h
  return max(h,(depth<.08?.07:depth<.23?.13:depth<.51?.191:.24)*sword.x-landing.w)
 }
 function collide(p:T.Vector3,kind:number,s:number){
  const side=s>0?13:10
  if(kind===hair){
   outside(p,1,2,.211);outside(p,2,3,.169)
   outside(p,4,5,.129);outside(p,7,8,.129)
  }else if(kind===cuff){
   outside(p,0,1,.237);outside(p,1,2,.222)
   outside(p,side,side+1,.175)
  }else{
   outside(p,side,side+1,.16);outside(p,side+1,side+2,.133)
   p.y=max(p.y,floorAt(p.x,p.z))
  }
 }
 let wake=0,ready=false,lastDrive=0,lastClimb=0,lastBank=0,impact=0,wasWalking=false,time=0
 // Split long frames into short solves. Interpolate moving pins and targets
 // through each substep instead of applying one impulse per rendered frame.
 function update(dt:number,reset:boolean,drive:number,turn:number,rise:number,yawDelta:number,
                 walk:boolean,ground:number,blade:number,lift:number,floor?:((x:number,z:number)=>number)){
  const fresh=!ready||reset||dt>.21
  const duration=max(0,min(.12,dt)),steps=max(1,ceil(duration*100)),h=duration/steps
  const bank=clamp(.7*turn+.3*clamp(yawDelta/max(dt,.001)/1.5))
  if(fresh){lastDrive=drive;lastClimb=rise;lastBank=bank;wasWalking=walk;impact=0;time=0}
  if(walk&&!wasWalking)impact=min(1,.45+max(0,-lastClimb)*.72)
  wasWalking=walk
  const inv=1/max(.016,duration)
  const braking=clamp((lastDrive-drive)*inv*.26)
  const liftChange=clamp((rise-lastClimb)*inv*.15)
  const corner=clamp((bank-lastBank)*inv*.114)
  const air=1-ground
  lastDrive=drive;lastClimb=rise;lastBank=bank
  let slopeX=0,slopeZ=0
  if(floor&&ground>.005){
   slopeX=clamp((floor(.27,0)-floor(-.27,0))/.54,.58)
   slopeZ=clamp((floor(0,.27)-floor(0,-.27))/.54,.58)
  }
  landing.set(slopeX,slopeZ,ground,lift)
  const pace=min(1,drive/.64)*ground
  wake=fresh?pace:max(pace,wake*exp(-duration*4.6))
  sword.set(blade,1,wake*ground)
  pelvis.updateMatrixWorld(true)
  for(let k=0;k<joints.length;k++){
   centers[k].setFromMatrixPosition(joints[k].matrixWorld).toArray(bodies,k*3)
  }
  for(const group of groups){
   const {nodes,root,prevRoot}=group
   root.setFromMatrixPosition(nodes[0].bone.matrixWorld)
   if(fresh)prevRoot.copy(root)
   for(const node of nodes){
    node.goal.copy(node.link).applyMatrix4(node.bone.matrixWorld)
    node.base.setFromRotationMatrix(node.bone.matrixWorld)
    if(fresh){
     node.vel.set(0,0,0)
     node.pos.copy(node.goal);node.prior.copy(node.goal)
    }
   }
  }
  for(let j=0;j<steps;j++){
   const progress=(j+1)/steps
   time+=h
   const gust=sin(5.6*time+sin(time*2.9))*.52+sin(8.7*time+.56)*.28+sin(12.16*time)*.2
   for(const group of groups){
    const {kind,side,nodes}=group
    const stiffness=kind===hair?174:kind===cuff?199:kind===train?132:162
    const drag=kind===train?12.7:kind===hair?15:14.1
    const airLoad=kind===front?.38:kind===cuff?.79:1
    const mass=kind===cuff?.62:kind===hair?.86:1
    const drift=bank*(6+drive*24)+corner*11
    const upward=(-rise*(10+drive*21)-liftChange*10)*air
    const sway=sin(time*6.23-side*.86-kind*1.31)
    for(const n of nodes){
     const w=n.weight,free=mass*(.22+.78*w)
     n.prev.copy(n.pos)
     desired.lerpVectors(n.prior,n.goal,progress)
     stepV.subVectors(desired,n.pos).multiplyScalar(stiffness*(1.48-.48*w))
     stepV.x+=free*(-drift+gust*(1.5+4.5*drive)+side*(kind>=front?3.4*drive:1.18*sway))
     stepV.y+=free*(-5.3+upward*airLoad+drive*(3.7+4.4*sway)-impact*32)
     stepV.z+=free*(braking*15+airLoad*(-drive*(16+3.8*gust)-6.5*max(0,-rise)+1.44*sway))
     n.vel.addScaledVector(stepV,h).multiplyScalar(exp(-h*drag)).clampLength(0,4.6)
     n.pos.addScaledVector(n.vel,h)
    }
    pivot.lerpVectors(group.prevRoot,group.root,progress)
    for(let k=0;k<4;k++){
     for(let i=0;i<nodes.length;i++){
      const n=nodes[i],a=i?nodes[i-1].pos:pivot
      diff.subVectors(n.pos,a)
      const error=1-n.length/max(.000001,diff.length())
      if(i)a.addScaledVector(diff,.33*error)
      n.pos.addScaledVector(diff,(i?-.67:-1)*error)
      // The sculpt is a single closed garment. Limit bending relative to
      // the animated cut to keep the attached seams from folding inside out.
      desired.lerpVectors(n.prior,n.goal,progress)
      diff.subVectors(n.pos,desired).clampLength(0,(kind===hair?.184:kind===cuff?.141:.185)*n.weight)
      n.pos.copy(desired).add(diff)
      collide(n.pos,kind,side)
     }
    }
    for(const n of nodes){
     if(h>0)n.vel.subVectors(n.pos,n.prev).multiplyScalar(1/h).clampLength(0,4.6)
    }
   }
   impact*=exp(-h*8.6)
  }
  for(const {nodes,root,prevRoot,kind} of groups){
   prevRoot.copy(root)
   pivot.copy(root)
   q.setFromRotationMatrix(nodes[0].bone.parent!.matrixWorld)
   for(const n of nodes){
    axis.copy(n.link).normalize().applyQuaternion(n.base)
    normal.subVectors(n.pos,pivot).normalize()
    rotate.setFromUnitVectors(axis,normal)
    // Preserve the artist's axial twist. Limit angular travel at the seams
    // even when a fast turn immediately follows a hard landing.
    const angle=2*Math.acos(clamp(rotate.w))
    const bound=(kind===hair?.39:kind===cuff?.37:.34)*(.7+.3*n.weight)
    if(angle>bound)rotate.slerp(qInv.identity(),1-bound/angle)
    n.twist.copy(rotate).multiply(n.base)
    n.bone.quaternion.copy(qInv.copy(q).invert()).multiply(n.twist)
    q.copy(n.twist)
    pivot.add(local.copy(n.link).applyQuaternion(q))
    n.prior.copy(n.goal)
   }
  }
  ready=true
 }
 return {update,bodies,landing,sword}
}
