import * as T from 'three'

const {sin,cos,PI,max,min,sqrt,round,floor}=Math
const vector=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=vector(0,1,0),tau=2*PI
const polar=(a,r,y)=>vector(r*cos(a),y,r*sin(a))
const clamp=T.MathUtils.clamp

// A shoot starts at the bottom centre of each tile. Wind bends its tip
// around the twig attachment. Every leaf has a petiole and a midrib;
// pine fascicles instead grow out of the wood in short fans.
function foliage(broad,r){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const c=canvas.getContext('2d')!
 c.lineCap='round'
 function line(x,y,a,b,w,color){
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b)
  c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 function blade(x,y,a,length,width){
  c.save();c.translate(x,y);c.rotate(a)
  const curl=r(-.22,.22)*length
  const value=round(r(141,241))
  const grey=(v)=>'rgb('+v+','+v+','+v+')'
  line(0,0,0,-length*.21,1.85,'#857a62')
  c.beginPath();c.moveTo(0,-.18*length)
  const edge=(d)=>[d*width,-.26*length,curl+d*width*.85,-.6*length,curl,-length] as const
  c.bezierCurveTo(...edge(1));c.bezierCurveTo(curl-width*.85,-.6*length,-width,-.26*length,0,-.18*length)
  const tint=c.createLinearGradient(-width*.7,0,width*.76,0)
  tint.addColorStop(0,grey(value*.79));tint.addColorStop(.48,grey(value));tint.addColorStop(.52,grey(value*.84));tint.addColorStop(1,grey(value*.74))
  c.fillStyle=tint;c.fill()
  line(0,-.17*length,curl*.86,-length*.91,1.3,'rgba(245,252,185,.64)')
  for(let j=0;j<3;j++){
   const t=.34+j*.126
   for(const d of [-1,1])line(curl*(t-.2),-t*length,curl*(t-.09)+width*d*.46,-(t+.155)*length,.9,'rgba(232,253,191,.28)')
  }
  c.restore()
 }
 function shoot(x,y,a,len,w){
  const dx=sin(a)*len,dy=-cos(a)*len
  line(x,y,x+dx,y+dy,w,'#83735e')
  const n=broad?8:9
  for(let i=0;i<n;i++){
   const t=.11+i*.89/(n-1),u=x+t*dx,v=y+t*dy
   const angle=a+(i%2?1:-1)*(1.28-.65*t+r(-.34,.31))
   if(broad)blade(u,v,angle,r(58,100),r(15,32))
   else for(let j=0;j<9;j++){
    const k=angle+r(-.49,.49),L=r(44,99),l=round(r(122,247))
    line(u,v,u+L*sin(k),v-L*cos(k),r(1.35,3.1),'rgb('+l+','+l+','+l+')')
   }
  }
 }
 for(let tile=0;tile<4;tile++){
  c.save();c.translate(512*(tile%2),floor(tile/2)*512)
  c.beginPath();c.rect(4,4,504,504);c.clip()
  const tilt=r(-40,40)
  line(256,509,256+tilt,169,7,'#806e5d')
  for(let i=0;i<7;i++){
   const t=i/7
   shoot(256+tilt*t,475-t*294,(i%2?1:-1)*r(.73,1.19)*(1-.39*t),r(139,191),4.3-t)
  }
  shoot(256+tilt,169,r(-.26,.26),89,3)
  c.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.name=broad?'榆梢 · 叶脉':'松梢 · 针束'
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

// Wrapping bark strips follow the length of each fork. Split ridges,
// fine striations and dark furrows are at the scale of the branch.
function bark(r){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')!
 c.fillStyle='#665245';c.fillRect(0,0,512,512)
 c.lineCap='round'
 for(let i=0;i<1800;i++){
  const x=r(0,512),y=r(0,512),h=r(8,147),w=i<160?r(3,11):r(.5,2)
  const p=r(0,tau),a=r(2,8)
  const path=new Path2D()
  for(let j=0;j<=12;j++){
   const t=h*j/12
   path.lineTo(x+sin(p+t*.062)*a+sin((t+y)*tau/128)*3+r(-1,1),y+t)
  }
  for(const u of [0,x>256?-512:512])for(const v of y+h>=512?[0,-512]:[0]){
   c.save();c.translate(u,v);c.lineWidth=w;c.strokeStyle='rgba(32,25,26,.55)';c.stroke(path)
   c.translate(w*.68,-.8);c.lineWidth=.58*w;c.strokeStyle='rgba(193,159,127,.39)';c.stroke(path);c.restore()
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.name='树皮 · 纵裂';map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
 return map
}

function buffer(){
 const pos:number[]=[],uv:number[]=[],norm:number[]=[],colors:number[]=[],index:number[]=[]
 function vertex(p,n,u,v,c){
  pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);uv.push(u,v);colors.push(c.r,c.g,c.b)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  return g
 }
 return {pos,vertex,index,finish}
}

// Retain the original tree's root, lean and radial spread. The solid
// crown is only a growth envelope, never a visible shell.
export function branchwork(source:T.BufferGeometry,broad:number){
 let state=broad?4598:899
 const r=(a,b)=>a+(b-a)*((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
 const wood=buffer(),leaves=buffer()
 const p=source.getAttribute('position'),lean=vector(),limits=new Float32Array(12)
 let count=0
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  if(y>.1&&y<.22){lean.x+=x;lean.z+=z;count++}
  if(y<.26)continue
  const j=round(Math.atan2(z,x)*12/tau+12)%12
  limits[j]=max(limits[j],sqrt(x*x+z*z))
 }
 lean.multiplyScalar(3/max(1,count)).clampLength(0,.134)
 function tube(path:T.Vector3[],base:number,tip:number,sides:number,flare=0){
  let u=vector(1),v=vector(),uvY=r(0,1)
  const flutes=Array.from({length:sides},()=>r(.85,1.13))
  for(let i=0;i<path.length;i++){
   const point=path[i],t=i/(path.length-1)
   const axis=path[min(i+1,path.length-1)].clone().sub(path[max(0,i-1)]).normalize()
   if(i===0&&Math.abs(axis.x)>.84)u=vector(0,0,1)
   v.crossVectors(axis,u).normalize();u.crossVectors(v,axis).normalize()
   const radius=tip+(base-tip)*Math.pow(1-t,.85)+flare*max(0,1-t*6)**2
   const color=new T.Color().setScalar(.67+.32*t+.13*point.y)
   const row=wood.pos.length/3
   if(i)uvY+=point.distanceTo(path[i-1])/max(.087,base*tau)
   for(let j=0;j<=sides;j++){
    const a=j*tau/sides
    const normal=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a))
    wood.vertex(point.clone().addScaledVector(normal,radius*flutes[j%sides]),normal,j/sides,uvY,color)
    if(i&&j<sides){
     const k=row+j,b=k-sides-1
     wood.index.push(b,b+1,k,k,b+1,k+1)
    }
   }
  }
 }
 function spray(origin:T.Vector3,a:number,pitch:number,size:number,angle:number){
  const axis=polar(a,cos(pitch),sin(pitch))
  const across=polar(a+PI/2,1,0).applyAxisAngle(axis,angle)
  const normal=vector().crossVectors(across,axis)
  if(normal.y<0)normal.negate()
  normal.addScaledVector(up,.58).normalize()
  const tile=floor(r(0,4)),du=(tile%2)*.5,dv=floor(tile/2)*.5
  const index=leaves.pos.length/3
  const sag=broad?r(.08,.52):r(.15,.41),width=size*r(.32,.47)
  const light=.24+.53*origin.y+.99*Math.hypot(origin.x,origin.z)
  const hue=new T.Color(broad?0x96af58:0x427567).lerp(new T.Color(broad?0xe5e68b:0x9cab61),r(.01,.64))
  hue.multiplyScalar(light*r(.53,1.25))
  const bend=r(-.17,.17)
  for(let row=0;row<=2;row++){
   const t=row*.5
   const center=origin.clone().addScaledVector(axis,t*size).addScaledVector(up,-sag*t*t*size)
   const color=hue.clone().multiplyScalar(.58+.57*t)
   for(const k of [0,1]){
    const q=center.clone().addScaledVector(across,(2*k-1)*width).addScaledVector(normal,bend*(2*k-1)*t*size)
    leaves.vertex(q,normal,du+.003+.494*k,dv+.003+.494*t,color)
   }
   if(row){
    const k=index+row*2
    leaves.index.push(k-2,k-1,k,k,k-1,k+1)
   }
  }
 }
 const trunk:T.Vector3[]=[]
 const n=broad?15:17
 for(let i=0;i<=n;i++){
  const t=i/n
  const crook=(broad?.045:.064)*sin(t*9)*min(1,t*6)
  const twist=.037*sin(t*14)*min(1,t*4)
  trunk.push(lean.clone().multiplyScalar(t).add(vector(crook+r(-.011,.011)*t,.913*t-.012,twist)))
 }
 tube(trunk,broad?.032:.029,.003,12,.045)
 for(let i=0;i<7;i++){
  const a=i*tau/7+r(-.18,.18)
  tube([trunk[2],polar(a,.059,.047),polar(a+.12,.111,-.003),polar(a+.35,r(.13,.21),-.029)],.024,.003,6)
 }
 let a=1.14
 for(let i=0;i<n;i++){
  a+=2.4+r(-.51,.51)
  const t=i/(n-1),level=round((broad?.31:.35)*n+t*(broad?.69:.65)*n)
  const root=trunk[level]
  const spread=limits[round(a*12/tau)%12]
  const width=clamp(spread*.49+.178,.303,.442)*r(.78,1.13)
  const length=width*(broad?.79+.25*sin(t*5.83)-.52*t*t:1.14-.71*t*t)
  const height=(broad?.262:.076)*(1-t)+.026
  const twist=r(-.55,.55),lift=r(.51,1.29)
  const arm=[root]
  for(let j=1;j<=5;j++){
   const f=j/5
   const y=lift*height*f+(broad?.026:-.041)*sin(f*PI)+r(-.021,.021)
   arm.push(root.clone().add(polar(a+twist*f+r(-.108,.108),length*f,y)))
  }
  tube(arm,.017*(1-.6*t),.0026,6)
  for(let j=0;j<6;j++){
   const side=j%2?1:-1
   const start=arm[3+floor(j*.48)]
   const az=a+twist+side*r(.55,1.55)
   const reach=r(.076,.162)*(1-.41*t),rise=r(.009,broad?.127:.06)*(1-.23*t)
   const fork=[start,start.clone().add(polar(az,reach*.53,rise*.37)),start.clone().add(polar(az-.26*side,reach,rise))]
   tube(fork,.0051-.002*t,.0016,4)
   for(let k=0;k<2;k++){
    const u=az+(k?-.44:.69)*side
    const A=fork[1+k],B=A.clone().add(polar(u,r(.024,.067),r(-.008,.045)))
    tube([A,B],.002,.00065,3)
    const petals=broad?6:7
    for(let m=0;m<petals;m++){
     const b=u+2.4*m+r(-.48,.48)
     const size=r(.094,.146)*(broad?1.08:.93)
     spray(m===0?A:B,b,broad?r(-.63,1.26):r(-.03,.77),size,r(-1.59,1.59))
    }
   }
  }
  for(let j=0;j<3;j++)spray(arm[5],a+j*1.81,r(.1,1),r(.085,.143),j)
 }
 const g=wood.finish(),tips=leaves.finish()
 return {g,map:bark(r),tips:{g:tips,paint:{map:foliage(broad,r),vertexColors:true,alphaTest:broad?.29:.22,side:T.DoubleSide,alphaToCoverage:true}}}
}
