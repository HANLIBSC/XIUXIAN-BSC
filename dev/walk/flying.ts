import * as T from 'three'

const {sin,cos,sqrt,abs,min,max,exp,round}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const sat=(x:number)=>min(1,max(0,x))
function smooth(lo:number,hi:number,x:number){const t=sat((x-lo)/(hi-lo));return t*t*(3-2*t)}

// This Meshy sculpture is a closed garment, with UV splits. Weld coincident
// vertices for labelling only. A cut below the armpits separates flowing cuffs
// from the nearby belt and hair. A second cut identifies the boot shafts.
function sections(g:T.BufferGeometry){
 const attr=g.getAttribute('position'),n=attr.count,index=g.index.array,p=new Float32Array(n*3)
 // The runtime GLB uses an interleaved position/normal/UV stream; offline
 // transforms supply a packed buffer. Keep both layouts exactly equivalent.
 for(let i=0;i<n;i++){p[i*3]=attr.getX(i);p[i*3+1]=attr.getY(i);p[i*3+2]=attr.getZ(i)}
 const uf=new Int32Array(n),weld=new Int32Array(n),map=new Map<number,number>()
 const result=new Uint8Array(n)
 function root(i:number){
  while(i!==uf[i]){uf[i]=uf[uf[i]];i=uf[i]}
  return i
 }
 for(let i=0;i<n;i++){
  let k=3*i
  const key=(round(p[k]*40960)*131072+round(p[k+1]*40960))*65536+round(p[k+2]*40960)
  const id=map.get(key)
  if(id===undefined)map.set(key,i)
  weld[i]=id??i
 }
 for(const limit of [1.435,.488]){
  uf.set(weld)
  for(let q=0;q<index.length;q+=3){
   const a=index[q],b=index[q+1],c=index[q+2]
   if(p[3*a+1]>limit||p[3*b+1]>limit||p[3*c+1]>limit)continue
   const j=root(a)
   uf[root(b)]=j;uf[root(c)]=j
  }
  const side=new Uint8Array(n),lo=new Float32Array(n).fill(9),hi=new Float32Array(n).fill(-1),count=new Int32Array(n)
  for(let i=0;i<n;i++){
   let j=root(i),y=p[i*3+1]
   lo[j]=min(lo[j],y);hi[j]=max(hi[j],y);count[j]++;if(y<.09)side[j]=p[i*3]<0?3:4
  }
  for(let i=0;i<n;i++){
   if(p[i*3+1]>limit)continue
   let j=root(i)
   if(limit<1){
    if(lo[j]<.06)result[i]=side[j]
   }else if(count[j]>12&&hi[j]>1.33&&lo[j]>.5){
    result[i]=lo[j]<1.06?1:2
   }
  }
 }
 // Only a narrow band across the cut needs a smooth anatomical transition.
 // Relax the masks over mesh edges rather than across close layers of fabric.
 let sleeve=new Float32Array(n),hair=new Float32Array(n)
 const edges:number[]=[]
 for(let i=0;i<n;i++){
  const k=3*i,x=p[k],y=p[k+1],z=p[k+2],dx=abs(x-.042)
  if(y<1.404){
   sleeve[i]=result[i]===1?1:0;hair[i]=result[i]===2?1:0
  }else{
   const a=smooth(.11,.197,dx)*(1-smooth(1.496,1.697,y))
   const h=max(smooth(.108,.187,-z)*(1-smooth(.209,.32,dx)),smooth(.225,.285,-x)*smooth(.04,.111,-z))
   const w=smooth(1.411,1.439,y)
   sleeve[i]=(1-w)*(result[i]===1?1:0)+w*a*(1-h)
   hair[i]=(1-w)*(result[i]===2?1:0)+w*h
  }
 }
 for(let j=0;j<index.length;j+=3){
  for(let k=0;k<3;k++){
   const a=weld[index[j+k]],y=p[3*a+1]
   if(y>1.334&&y<1.686)edges.push(a,weld[index[j+(k+1)%3]],weld[index[j+(k+2)%3]])
  }
 }
 const acc=new Float32Array(n),deg=new Uint16Array(n)
 for(let j=0;j<edges.length;j+=3)deg[edges[j]]+=2
 for(const row of [sleeve,hair]){
  for(let step=0;step<17;step++){
   acc.fill(0)
   for(let j=0;j<edges.length;j+=3)acc[edges[j]]+=row[edges[j+1]]+row[edges[j+2]]
   for(let i=0;i<n;i++)if(deg[i])row[i]=.31*row[i]+.69*acc[i]/deg[i]
  }
  for(let i=0;i<n;i++)row[i]=row[weld[i]]
 }
 // Cloth has two distinct layers where trousers touch the robe. Diffuse
 // connectivity along each trouser independently through the hidden knee.
 const knee=new Float32Array(n),left=new Uint8Array(n)
 const legEdges:number[]=[]
 deg.fill(0)
 for(let i=0;i<n;i++)if(result[i]>=3){knee[i]=1;left[i]=result[i]===4?1:0}
 for(let j=0;j<index.length;j+=3){
  for(let k=0;k<3;k++){
   const i=weld[index[j+k]],y=p[3*i+1]
   if(y>.293&&y<.727){
    legEdges.push(i,weld[index[j+(k+1)%3]],weld[index[j+(k+2)%3]])
    deg[i]+=2
   }
  }
 }
 for(let step=0;step<44;step++){
  acc.fill(0)
  for(let j=0;j<legEdges.length;j+=3)acc[legEdges[j]]+=knee[legEdges[j+1]]+knee[legEdges[j+2]]
  for(let i=0;i<n;i++)if(deg[i])knee[i]=.22*knee[i]+.78*acc[i]/deg[i]
 }
 for(let i=0;i<n;i++)knee[i]=knee[weld[i]]
 return {sleeve,hair,result,knee,left}
}

export function bindRider(geometry:T.BufferGeometry,material:T.Material){
 const g=geometry.clone(),mesh=new T.SkinnedMesh(g,material)
 mesh.name='Shen_Rider'
 mesh.frustumCulled=false
 const bones:T.Bone[]=[],bind:T.Vector3[]=[]
 function joint(name:string,parent:T.Bone|null,x:number,y:number,z:number){
  let b=new T.Bone(),base=V(x,y,z)
  b.name=name;b.position.copy(base)
  if(parent)b.position.sub(bind[parent.userData.j])
  ;(parent||mesh).add(b)
  b.userData.j=bones.length;bind.push(base);bones.push(b)
  return b
 }
 const hips=joint('Pelvis',null,.023,.995,-.045)
 const waist=joint('Spine',hips,.034,1.173,-.038)
 const back=joint('Chest',waist,.042,1.367,-.04)
 const neck=joint('Neck',back,.043,1.648,-.042)
 const head=joint('Head',neck,.043,1.732,-.033)
 const braid=joint('HairRoot',head,.034,1.729,-.14)
 const tips=joint('HairTails',braid,-.023,1.425,-.211)
 const legs=[-1,1].map(sign=>{
  const plus=sign>0,name=plus?'L':'R'
  const thigh=joint('Thigh_'+name,hips,plus?.114:-.061,1.016,plus?-.081:-.002)
  const shin=joint('Shin_'+name,thigh,plus?.153:-.128,.55,plus?-.012:.112)
  const ankle=joint('Boot_'+name,shin,plus?.143:-.185,.119,plus?-.135:.014)
  const upper=joint('Shoulder_'+name,back,plus?.207:-.132,1.573,plus?-.089:.005)
  const elbow=joint('Elbow_'+name,upper,plus?.273:-.204,1.285,plus?-.141:.007)
  const wrist=joint('Hand_'+name,elbow,plus?.331:-.239,1.059,plus?-.052:.132)
  const cuff=joint('Sleeve_'+name,elbow,plus?.324:-.326,1.122,plus?-.109:-.034)
  const tail=joint('SleeveTip_'+name,cuff,plus?.369:-.445,plus?1.015:.866,plus?-.139:-.074)
  const front=joint('Lapels_'+name,hips,plus?.14:-.104,.993,.092)
  const skirt=joint('Train_'+name,hips,plus?.124:-.114,1.022,-.151)
  const hem=joint('Hem_'+name,skirt,plus?.23:-.22,.617,-.203)
  return {thigh,shin,ankle,upper,elbow,wrist,cuff,tail,front,skirt,hem,sign,
   a:shin.position.length(),b:ankle.position.length(),end:bind[ankle.userData.j],
   axis:shin.position.clone().normalize(),lower:ankle.position.clone().normalize()}
 })
 const masks=sections(g),P=g.getAttribute('position'),N=P.count
 const joints=new Uint16Array(4*N),weight=new Float32Array(4*N)
 let base=0
 function paint(b:T.Bone,w:number){
  if(w<.0001)return
  for(let j=base;j<base+4;j++){
   if(w>weight[j]){
    for(let k=base+3;k>j;k--){weight[k]=weight[k-1];joints[k]=joints[k-1]}
    weight[j]=w;joints[j]=b.userData.j
    return
   }
  }
 }
 for(let i=0;i<N;i++){
  const x=P.getX(i),y=P.getY(i),z=P.getZ(i),rel=x-.039,side=rel>0?1:0,L=legs[side]
  base=i*4
  const sleeve=masks.sleeve[i]
  const hair=masks.hair[i]*(1-smooth(1.592,1.834,y))
  const mid=max(0,1-sleeve-hair)
  if(sleeve>.0001){
   const nearHand=side?smooth(-.119,-.064,z):smooth(.031,.10,z)
   const hand=smooth(1.132,1.022,y)*nearHand
   const eff=side?smooth(.322,.392,x)*(1-nearHand):max(smooth(.29,.355,-x)*(1-nearHand),smooth(.956,.833,y))
   const up=smooth(1.184,1.386,y),tip=smooth(side?1.14:1.08,side?.984:.77,y)
   paint(L.upper,sleeve*up)
   paint(L.elbow,sleeve*(1-up)*(1-eff)*(1-hand))
   paint(L.wrist,sleeve*(1-up)*(1-eff)*hand)
   paint(L.cuff,sleeve*(1-up)*eff*(1-tip))
   paint(L.tail,sleeve*(1-up)*eff*tip)
  }
  if(hair>.0001){
   const q=smooth(1.534,1.281,y)
   paint(tips,hair*q);paint(braid,hair*(1-q))
  }
  if(y>=1.07){
   const top=smooth(1.651,1.793,y),n=smooth(1.548,1.691,y)
   const chest=smooth(1.253,1.474,y)
   const belt=smooth(1.112,1.253,y)
   paint(head,mid*top)
   paint(neck,mid*(1-top)*n)
   paint(back,mid*(1-top)*(1-n)*chest)
   paint(waist,mid*(1-chest)*belt)
   paint(hips,mid*(1-belt))
  }else{
   const robe=smooth(.999,.731,y)
   const knee=masks.knee[i]
   const bend=smooth(.323,.561,y),boot=smooth(.29,.171,y)
   const bootSide=masks.result[i]>=3?masks.left[i]:(x<-.012?0:1)
   const leg=legs[bootSide]
   paint(leg.ankle,mid*knee*boot);paint(leg.shin,mid*knee*(1-boot)*(1-bend));paint(leg.thigh,mid*knee*bend)
   paint(hips,mid*(1-knee)*(1-robe))
   let tail=smooth(.686,.316,y),left=smooth(-.13,.113,x)
   for(let k=0;k<2;k++){
    const bone=legs[k],f=smooth(-.318,.139,z+(k?.022:-.03))
    const f0=mid*(1-knee)*robe*(k?left:1-left)
    paint(bone.front,f0*f)
    paint(bone.skirt,f0*(1-f)*(1-tail))
    paint(bone.hem,f0*(1-f)*tail)
   }
  }
  const total=weight[base]+weight[base+1]+weight[base+2]+weight[base+3]
  if(total<.00001)throw new Error('Unbound rider vertex '+i)
  for(let j=base;j<base+4;j++)weight[j]/=total
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
 mesh.bind(new T.Skeleton(bones))
 const thighPos=V(),dir=V(),pole=V(),lowerDir=V(),inv=new T.Quaternion()
 // Two-link IK keeps both boot soles on the sword while the pelvis shifts.
 function plant(L:typeof legs[number]){
  const {thigh,shin,ankle,axis,lower,end,a,b,sign}=L
  thighPos.copy(thigh.position).applyQuaternion(hips.quaternion).add(hips.position)
  dir.copy(end).sub(thighPos)
  const d=dir.length()
  dir.normalize()
  pole.set(sign*.239,0,1).addScaledVector(dir,-pole.dot(dir)).normalize()
  const run=Math.min(a,(a*a-b*b+d*d)/(2*d))
  const kneeLift=sqrt(Math.max(0,a*a-run*run))
  pole.multiplyScalar(kneeLift).addScaledVector(dir,run)
  lowerDir.copy(dir).multiplyScalar(d).sub(pole)
  thigh.quaternion.setFromUnitVectors(axis,pole.normalize()).premultiply(inv.copy(hips.quaternion).invert())
  inv.copy(hips.quaternion).multiply(thigh.quaternion).invert()
  shin.quaternion.setFromUnitVectors(lower,lowerDir.normalize()).premultiply(inv)
  ankle.quaternion.copy(shin.quaternion).invert().multiply(inv)
  // At the very edge of reach retain foot contact instead of popping the heel.
  ankle.position.copy(end).sub(thighPos).applyQuaternion(inv).sub(shin.position).applyQuaternion(inv.copy(shin.quaternion).invert())
 }
 let v=0,b=0,c=0,wind=0,push=0,breath=0
 function update(t:number,dt:number,speed:number,bank:number,climb:number){
  // Drive with real velocity and turn rate. Wind in cloth lags the body.
  const lag=(x:number,to:number,rate:number)=>x+(to-x)*(1-exp(-max(0,dt)*rate))
  const raw=sat(speed),turn=max(-1,min(1,bank)),vert=max(-1,min(1,climb))
  push=lag(push,max(0,raw-v)*.75+max(0,vert-c),12)
  v=lag(v,raw,7.6);b=lag(b,turn,8.5);c=lag(c,vert,7)
  wind=lag(wind,v,4.1);breath=lag(breath,b,3.71)
  const load=abs(b),up=max(c,0),dive=max(-c,0),rush=smooth(.48,.97,v)
  const sway=sin(t*1.62),float=sin(t*2.08)
  const lean=.026+.116*v+.282*rush+.277*dive-.145*up+.094*push
  const drop=.008+.023*v+.041*rush+.031*load+.029*dive+.066*push-.005*float
  const banked=b*(.182+.089*v)
  hips.position.copy(bind[0]).add(thighPos.set(.071*b,-drop,-.052*v-.030*rush+.012*up))
  hips.rotation.set(.19*lean,b*.085+.019*sway,-.23*banked,'YXZ')
  waist.rotation.set(.419*lean,b*.164-.033*v,-.334*banked+.014*float,'YXZ')
  back.rotation.set(.391*lean+.013*float,.078*b-.078*v+.033*sway,-.436*banked,'YXZ')
  neck.rotation.set(-.35*lean-.11*up+.104*dive,.12*b-.037*sway,.173*banked,'YXZ')
  head.rotation.set(-.413*lean-.124*up+.096*dive+.019*cos(1.42*t),.282*b+.109*v+.075*sin(.712*t),.32*banked+.024*sin(.94*t),'YXZ')
  braid.rotation.set(.165+.284*wind+.16*dive+.077*sin(2.8*t),-.113*breath,.11*sway-.142*breath,'XYZ')
  tips.rotation.set(.049+.151*wind+.099*sin(3.93*t-1.2),.17*sin(t*3.1),.15*sin(t*2.89-1.2)-.29*breath)
  for(const leg of legs){
   const {sign,upper,elbow,wrist,cuff,tail,front,skirt,hem}=leg
   plant(leg)
   const s=sign,inside=s*b,lift=load*.488+.291*up+.139*dive
   const sweep=min(.936,.105+.103*v+.072*rush+.039*float+lift-.173*inside+.045*sway*s)
   const reach=(s<0?.078:.26)*v+(s<0?.06:.266)*rush+.113*dive-.12*up-.16*inside
   upper.rotation.set(reach+.041*sin(1.8*t+s),s*(.094*v+.081*load),s*sweep,'ZYX')
   elbow.rotation.set(-.079-(s<0?.226:.092)*v-.133*up-.077*inside+.044*cos(2.07*t+s),s*(.138*v+.07*cos(1.8*t+s)),s*(-.052+.024*float-.067*rush+.094*lift),'ZXY')
   wrist.rotation.set(.044*float-.209*load,-.1*s*wind,.053*s*sin(1.68*t+s))
   cuff.rotation.set(.079+.201*wind+.085*sin(t*3.11+s),.113*s*wind,s*(-.65*lift+.035*cos(2.66*t+s)))
   tail.rotation.set(.113+.245*wind+.147*cos(t*3.16+s),-.151*s*wind,s*(-.39*lift+.08*cos(t*3.52+s)))
   const wave=sin(t*3.45+s*1.54)
   front.rotation.set(-.039-.22*drop+.02*wave+.035*v,-.048*wind*s,s*(.028+.073*wind+.025*wave)+.12*banked)
   skirt.rotation.set(.079+.211*wind+.055*wave+.083*dive,-.083*s*wind-.113*breath,s*(.066+.078*wind+.05*wave)+.144*banked)
   hem.rotation.set(.067+.231*wind+.102*sin(t*3.88+s-1.2),.095*wave,.139*breath+s*.061*cos(t*3.91+s))
  }
 }
 function anchor(out:T.Vector3){
  out.set(0,.203,-.084)
  for(let j:T.Object3D=head;j&&j!==mesh;j=j.parent)out.applyQuaternion(j.quaternion).add(j.position)
  return out
 }
 return {mesh,update,anchor}
}
