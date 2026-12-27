import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const {PI,sin,cos,hypot,abs,min,max,round}=Math
const TAU=2*PI,up=V(0,1,0)
const white=0xe8e1cd,alabaster=0xc4cdc9,ash=0x9baead,deep=0x384a50,jade=0x235052,
 ink=0x26373e,dusk=0x536269,blue=0x487271,gold=0xc28b46,gilt=0xf2cb7a,
 rusty=0x8f5430,crimson=0x912e23,burgundy=0x63281e
const wing=[-1,1]
import {outerLinks,wings as terraces} from './citadel.js'
// Patterns designed for narrow bands on the stone lintels and the imperial road.
function scrollwork(){
 const c=document.createElement('canvas');c.width=512;c.height=1024
 const q=c.getContext('2d'),line=(a,b,w,h,s)=>{q.fillStyle=s;q.fillRect(a,b,w,h)}
 const brass='#c59d58',bright='#fde4ad',dark='#283e40',patina='#4b7271'
 line(0,0,512,1024,dark)
 for(let i of [1,-1]){
  q.save();if(i<0){q.translate(512,1024);q.scale(-1,-1)}
  for(const [x,w,k] of [[0,18,brass],[5,5,bright],[28,52,patina],[86,5,brass],[98,2,bright]] as const)line(x,0,w,1024,k)
  for(let y=0;y<1024;y+=64){
   q.beginPath();q.moveTo(35,y);q.lineTo(35,y+36);q.lineTo(71,y+36);q.lineTo(71,y+8)
   q.lineTo(50,y+8);q.lineTo(50,y+20);q.lineTo(58,y+20)
   q.moveTo(35,y+64);q.lineTo(35,y+50);q.lineTo(77,y+50)
   q.strokeStyle=bright;q.lineWidth=4;q.stroke()
  }
  q.restore()
 }
 function lotus(x,y,r){
  q.save();q.translate(x,y)
  q.strokeStyle=brass
  for(let m=0;m<4;m++){
   q.beginPath();q.arc(0,0,r*(1-.074*m),0,TAU);q.lineWidth=m%2===0?2:5;q.stroke()
  }
  for(let i=0;i<12;i++){
   q.rotate(PI/6)
   q.fillStyle=i%3===0?brass:patina
   q.beginPath();q.moveTo(0,0)
   q.quadraticCurveTo(-.25*r,-.37*r,0,-.76*r);q.quadraticCurveTo(.25*r,-.37*r,0,0)
   q.fill();q.strokeStyle=bright;q.lineWidth=1.85;q.stroke()
  }
  for(let i=0;i<24;i++){
   q.rotate(PI/12);q.fillStyle=bright;q.beginPath();q.arc(.89*r,0,2.5,0,TAU);q.fill()
  }
  q.fillStyle=bright;q.beginPath();q.arc(0,0,r*.13,0,TAU);q.fill()
  q.restore()
 }
 for(let y=0;y<1024;y+=512){
  lotus(256,y+256,130)
  for(let sign of wing){
   q.save();q.translate(256,y+256*sign+256);q.scale(1,-sign)
   q.strokeStyle=brass
   for(let i=0;i<2;i++){
    q.beginPath();q.moveTo(0,0);q.bezierCurveTo(21,101,94,85,123,82)
    q.bezierCurveTo(143,81,150,20,91,30)
    q.bezierCurveTo(61,34,80,76,104,58)
    q.bezierCurveTo(110,53,100,43,93,47)
    q.moveTo(0,62);q.bezierCurveTo(14,128,124,96,139,201)
    q.moveTo(65,123);q.bezierCurveTo(25,84,143,122,132,151)
    q.lineWidth=4;q.stroke()
    q.scale(-1,1)
   }
   q.restore()
  }
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex
}
// The lower galleries are recessed within each of the wing arches.
function lanternWindow(){
 const c=document.createElement('canvas');c.width=c.height=512
 const q=c.getContext('2d'),field=q.createLinearGradient(0,0,0,479)
 const plane=(x,y,w,h,c)=>{q.fillStyle=c;q.fillRect(x,y,w,h)}
 const metal='#b68344',lip='#d9ae6c',timber='#432c21',red='#762f22',ash='#1f393c'
 field.addColorStop(.0,'#cd7f42');field.addColorStop(.44,'#ffdda5');field.addColorStop(.77,'#e8a252');field.addColorStop(1,'#c7793e')
 plane(0,0,512,512,field)
 const bars=(x,y,w,h)=>{
  plane(x,y,w,h,timber)
  plane(x+6,y+6,w-12,h-12,metal)
  plane(x+10,y+10,w-20,h-20,ash)
  plane(x+17,y+17,w-34,h-34,red)
  for(let j=0;j<4;j++){
   let n=Math.min(w,h)*(.23-.046*j)
   q.save();q.translate(x+w*.5,y+h*.5)
   q.rotate(PI*.25)
   plane(-n,-n,n*2,n*2,[lip,ash,metal,timber][j])
   q.restore()
  }
 }
 for(let x=0;x<512;x+=32)plane(x,0,4,512,timber)
 for(let y=0;y<384;y+=32)plane(0,y,512,4,timber)
 for(let j=0;j<4;j++){
  const x=j*128
  for(let m=0;m<2;m++){
   const h=m?288:160
   for(let k of [1,-1]){
    q.save();q.translate(x+64,h);q.rotate(k*PI*.25)
    plane(-46,-2.9,92,5.8,timber);q.restore()
   }
   plane(x+57,h-7,14,14,metal)
  }
  plane(x-7,0,16,512,red);plane(x-4,0,3,512,lip)
  bars(x,354,128,158)
 }
 for(let y of [96,219,346,480]){
  plane(0,y,512,12,timber);plane(0,y,512,4,metal)
 }
 for(let i=0;i<6;i++){
  const r=223-i*6
  q.strokeStyle=i%2===0?timber:lip;q.lineWidth=6
  q.beginPath();q.arc(256,229,r,0,TAU);q.stroke()
 }
 for(let j=0;j<3;j++){
  q.save();q.translate(256,223)
  q.rotate(j*.384);q.strokeStyle=timber;q.lineWidth=5
  q.beginPath();q.rect(-28,-28,56,56);q.stroke();q.restore()
 }
 const tex=new T.CanvasTexture(c)
 tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshStandardMaterial({map:tex,metalness:.09,roughness:.87})
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 cir=vec2((vMapUv.x-.5)*2.,(vMapUv.y-.34)*1.52);
   if(length(vec2(cir.x,max(0.,cir.y)))>1.) discard;
   diffuseColor.rgb*=1.-.52*smoothstep(.59,1.,length(cir));`).replace('#include <emissivemap_fragment>',`totalEmissiveRadiance=diffuseColor.rgb*.439*smoothstep(.06,.24,diffuseColor.g);`)
 }
 return mat
}

// Raised lotus bud set above the balustrade. Each petal is a separate folded surface.
function bud(){
 const p=[],idx=[]
 for(let tier=0;tier<2;tier++)for(let j=0;j<6;j++){
  const k=p.length/3
  for(let l=0;l<=3;l++)for(let i=0;i<=2;i++){
   const f=l/3,u=i-1,t=(j+tier*.5+u*(.43-.31*f*f))*TAU/6
   const r=(.21+.26*sin(PI*f)-.13*f-.066*u*u)*(tier?.66:1)
   p.push(cos(t)*r,f*(tier?.86:.65)+tier*.19-abs(u)*.12*f,sin(t)*r)
   let a=k+l*3+i
   if(l<3&&i<2)idx.push(a,a+3,a+1,a+1,a+3,a+4)
  }
 }
 const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();return g
}
function courses(){
 const pos=[],idx=[],color=[],shade=new T.Color()
 function slab(a,b,c,d,col){
  const i=pos.length/3
  shade.setHex(col)
  for(let v of [a,b,c,d]){pos.push(v.x,v.y,v.z);color.push(shade.r,shade.g,shade.b)}
  idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 return {slab,geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setIndex(idx);g.computeVertexNormals()
  return g
 }}
}
function lathe(points:number[][],n=12){return new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n)}
export function viaduct(scene,part,glow,stoneTex){
 const precinct=new T.Group();precinct.name='白玉天衢';scene.add(precinct)
 const clock={value:0},energy={value:0},night={value:0}
 const silkPins=[],springs=[],masonry=courses()
 const inlay=scrollwork(),windowMat=lanternWindow()
 const forms={
  stone:new T.BoxGeometry(),metal:new T.BoxGeometry(),detail:new T.BoxGeometry(),
  trim:new T.BoxGeometry(),lattice:new T.PlaneGeometry(),brocade:new T.PlaneGeometry(),flower:bud(),
  bell:lathe([[.13,-.49],[.27,-.43],[.32,-.31],[.35,0],[.32,.31],[.27,.43],[.13,.49]],10),
  globe:new T.SphereGeometry(.5,8,5),
  post:lathe([[.49,0],[.49,.073],[.34,.122],[.411,.217],[.264,.414],[.26,.674],[.394,.784],[.28,.889],[.47,.928],[.47,1]],6),
  band:new T.CylinderGeometry(.5,.5,1,8),
  shaft:new T.CylinderGeometry(.444,.5,1,8),
  finial:lathe([[.52,0],[.49,.15],[.37,.205],[.27,.27],[.27,.43],[.34,.51],[.32,.61],[.24,.71],[.17,.86],[0,1]],8),
  column:lathe([[.13,0],[.17,.055],[.31,.11],[.315,.135],[.32,.745],[.46,.822],[.44,.901],[.5,.92],[.5,1]],10)
 }
 let batch=new Map<string,any[]>()
 const q=new T.Quaternion(),euler=new T.Euler()
 function put(k:string,p,w,h,d,c,rot=0,pitch=0,roll=0){
  q.setFromEuler(euler.set(pitch,rot,roll,'YXZ'))
  const m=new T.Matrix4().compose(p,q,V(w,h,d))
  if(!batch.has(k))batch.set(k,[])
  batch.get(k).push([m,c])
 }
 function beam(v,w,width,height,c,k='stone'){
  const f=w.clone().sub(v),d=f.length()
  if(d<1e-5)return
  put(k,v.clone().lerp(w,.5),width,height,d+.008,c,Math.atan2(f.x,f.z),-Math.asin(f.y/d))
 }
 const at=(p,dy)=>V(p.x,p.y+dy,p.z)
 const fin=(p,scale=1)=>{
  put('post',p,.71*scale,1.38*scale,.71*scale,white)
  put('band',at(p,1.421*scale),.654*scale,.087*scale,.654*scale,gold)
  put('flower',at(p,1.47*scale),.61*scale,.51*scale,.61*scale,gilt)
 }
 // Sections of stone balustrade. Near camera, layers of jade and brass recess behind the fretwork.
 function rail(a,b,k=1){
  const u=(p,h)=>at(p,h*k)
  beam(u(a,.17),u(b,.17),.47*k,.34*k,alabaster)
  beam(u(a,.36),u(b,.36),.48*k,.055*k,gold,'metal')
  beam(u(a,.722),u(b,.722),.192*k,.649*k,jade)
  beam(u(a,1.061),u(b,1.061),.3*k,.197*k,white)
  beam(u(a,1.19),u(b,1.19),.332*k,.046*k,gold,'metal')
  const n=max(1,round(a.distanceTo(b)/(.65*k)))
  for(let i=0;i<n;i++){
   const pt=a.clone().lerp(b,(i+.5)/n)
   put('detail',u(pt,.693),k*.274,k*.681,k*.105,alabaster,Math.atan2(a.x-b.x,a.z-b.z))
   put('detail',u(pt,.695),k*.306,k*.217,k*.217,gilt,Math.atan2(a.x-b.x,a.z-b.z),0,PI*.25)
  }
 }
 function standard(p,az,k,side,flag=false){
  const w=V(cos(az),0,-sin(az)).multiplyScalar(side*k)
  const p0=(x,h)=>at(p,h*k).addScaledVector(w,x)
  const stone=(off,b,h,c)=>put('stone',p0(0,off),b*k,h*k,b*k,c,az)
  stone(.143,1,.286,alabaster);stone(.365,.87,.173,gold)
  stone(.92,.635,1.006,white);stone(1.41,.82,.153,jade)
  stone(1.566,.93,.16,gilt)
  let top=flag?7.74:4.66
  put('shaft',p0(0,(1.54+top)*.5),.213*k,(top-1.54)*k,.213*k,burgundy)
  for(let b of [1.75,2,top-.48,top-.13,top]){
   put('band',p0(0,b),.317*k,.114*k,.317*k,b===2?jade:gilt)
  }
  put('finial',p0(0,top),.466*k,.84*k,.466*k,gilt)
  put('flower',p0(0,top+.47),.53*k,.49*k,.53*k,gold)
  const reach=flag?2.4:1.24
  beam(p0(-.35,top-.29),p0(reach,top-.29),k*.139,k*.155,crimson,'metal')
  beam(p0(0,top-.77),p0(.72,top-.31),k*.103,k*.12,gold,'metal')
  put('globe',p0(reach,top-.29),.25*k,.25*k,.25*k,gilt)
  if(flag){
   silkPins.push([p0(1.37,top-.325),az,k])
  }
  const a=top-.29-(flag?2.11:0),m=flag?-.64:.896
  if(flag)beam(p0(.16,a),p0(-.84,a),k*.085,k*.11,gilt,'metal')
  beam(p0(m,a),p0(m,a-.638),k*.048,k*.048,gold,'detail')
  put('bell',p0(m,a-1.064),.862*k,1.085*k,.86*k,0xff7e29)
  for(let h of [.56,1.565])put('band',p0(m,a-h),.46*k,.146*k,.46*k,gold)
  put('band',p0(m,a-1.838),.119*k,.51*k,.119*k,crimson)
 }

 // The bridge path is the same continuous grade used by the flight floor.
 function bridge(a,b,width,arches,main=false,shift=0){
  const d=b.clone().sub(a);d.y=0
  const len=d.length();d.normalize()
  const n=V(-d.z,0,d.x)
  const rise=b.y-a.y
  const radius=width/2,scale=main?1:.78
  const curve=(u:number)=>{
   const f=u/len
   return {h:a.y+rise*f+(main?0:sin(PI*f)),x:shift*sin(PI*f)}
  }
  function sample(u:number,x=0,dy=0){
   const {h,x:v}=curve(u)
   let dx=shift*PI/len*cos(PI*u/len),k=x/hypot(1,dx)
   return V(a.x,h+dy,a.z).addScaledVector(d,u-k*dx).addScaledVector(n,v+k)
  }
  const az=offset=>Math.atan2(-d.x,-d.z)-Math.atan(shift*PI/len*cos(offset*PI/len))
  const steps=arches*(main?24:12),stride=len/steps
  for(let i=0;i<steps;i++){
   const u=(i+.5)*stride,t=az(u)
   
   // risers, top tread, divider, gilded raised center panel
   const w=main?1.84:1.062
   const top=i%24===0?alabaster:i%5===0?0x87928e:i%3===1?0x89928c:0x8a9291
   put('stone',sample(u,0,-.372),width,.744,stride+.016,top,t)
   put('trim',sample(u,0,-.078),width+.024,.075,stride+.023,i%12===0?gold:deep,t)
   put('stone',sample(u,0,-.952),width-.447,.52,stride+.026,dusk,t)
   for(let sign of wing){
    put('detail',sample(u,sign*w*.54,-.03),.073,.14,stride+.02,gilt,t)
    if(main){
     put('detail',sample(u,sign*(w*.54+1.64+(i%2)*.65),.007),.013,.013,stride,deep,t)
     put('detail',sample(u,sign*(w*.54+3.55-(i%2)*.47),.007),.011,.013,stride,deep,t)
    }
   }
   const start=u-stride*.5
   if(i%6===0){
    const c=sample(start+3*stride,0,.117)
    const slope=curve(start+6*stride).h-curve(start).h
    const size=hypot(6*stride,slope)
    put('brocade',c,w,size+.008,1,0xffffff,az(start+3*stride),-PI*.5+Math.atan2(slope,stride*6))
    for(let s of wing){
     const edge=radius*s
     beam(sample(start,edge,-.46),sample(start+6*stride,edge,-.46),.231,.37,alabaster)
     beam(sample(start,edge,-.199),sample(start+6*stride,edge,-.199),.271,.14,gilt,'metal')
     beam(sample(start,edge,-.784),sample(start+6*stride,edge,-.784),.157,.204,jade)
     beam(sample(start,edge,-.946),sample(start+6*stride,edge,-.946),.16,.106,gold,'metal')
    }
   }
  }
  const spacing=main?2.6:len/round(len/2.55),total=round(len/spacing)
  for(let side of wing){
   const z=side*(radius-.355)
   for(let j=0;j<=total;j++){
    let u=j*spacing
    const juncture=main&&(abs(u-78)<3.36||abs(u-36.35)<2.91)
    if(juncture)continue
    let p=sample(u,z)
    if(main&&j===0)standard(p,az(u),.744,side)
    else if(main&&j%10===0&&j>0&&j<total)standard(p,az(u),1,side,j%20===0)
    else if(!main&&j%8===0&&j>0&&j<total)standard(p,az(u),.74,side)
    else fin(p,scale)
    const v=u+spacing*.5
    if(j!==total&&!(main&&(abs(v-78)<4.99||abs(v-36.35)<4.42)))rail(p,sample(u+spacing,z),scale)
   }
  }
  const span=len/arches,depth=min(13,.49*span)
  for(let arc=0;arc<arches;arc++){
   const u=span*arc
   const steps=main?22:16
   const sideR=width*.5-.53
   const point=(i,extra,x)=>{
    const a=i*PI/steps
    const k=u+span*.5-(span*.5-.83+extra)*cos(a)
    return sample(k,x,-1.85-depth+(depth+extra)*sin(a))
   }
   const stoneRing=(i,side,v,z)=>masonry.slab(point(i,v,side),point(i,z,side),point(i+1,z,side),point(i+1,v,side),i%3?v>-.4?alabaster:ash:v>-.4?white:alabaster)
   for(let j=0;j<steps;j++){
    for(let sign of wing){
     const e=sideR*sign,c=point(j,.39,e),f=point(j+1,.39,e)
     c.y=curve(u+span*.5-(span*.5-.44)*cos(j*PI/steps)).h-.784
     f.y=curve(u+span*.5-(span*.5-.44)*cos((j+1)*PI/steps)).h-.784
     masonry.slab(point(j,.39,e),point(j+1,.39,e),f,c,j===1||j===steps-2?blue:dusk)
     stoneRing(j,(sideR+.024)*sign,-.45,.4)
     beam(point(j,-.41,(sideR+.029)*sign),point(j+1,-.41,(sideR+.029)*sign),.463,.281,white)
     beam(point(j,.345,(sideR+.041)*sign),point(j+1,.345,(sideR+.041)*sign),.46,.147,gold,'metal')
     if(j===steps/2)put('stone',point(j,-.127,(sideR+.11)*sign),.69,1.61,1.08,alabaster,az(u+span*.5))
    }
    masonry.slab(point(j,-.44,-sideR),point(j,-.44,sideR),point(j+1,-.44,sideR),point(j+1,-.44,-sideR),deep)
   }
  }
  // Arches spring from ribbed buttresses tapering to pendant bosses in the cloud.
  for(let i=0;i<=arches;i++){
   const u=i*span,angle=az(u),drop=main?39:32
   if(!main&&(i===0||i===arches))continue
   // A second vault crosses each pier at right angles below the stairway.
   // Ships and riders on the lower cloud route can pass through its centre.
   const gap=radius-1.586,high=main?6.84:4.2,level=main?-5.65:-4.26
   put('stone',sample(u,0,(level-.52)*.5),width-1.48,-level-.52,2.21,dusk,angle)
   for(let [h,w,a,c] of [[-1.69,.48,2.53,alabaster],[-1.99,.12,2.63,gold],[level+.49,.46,2.6,ash],[level+.13,.249,2.57,white]]){
    put('stone',sample(u,0,h),width-1.176,w,a,c,angle)
   }
   for(let side of wing){
    if(main){
     for(let j of [-1,1]){
      put('brocade',sample(u+side*1.111,j*2.3,-3.508),2.112,4.58,1,0xfbeabe,side>0?angle+PI:angle,0,j*PI*.5)
     }
     for(let j of [-1,0,1])put('metal',sample(u+side*1.169,j*4.64,-3.528),.094,2.5,.226,gold,angle)
    }else{
     put('brocade',sample(u+side*1.111,0,-2.829),1.313,width-2.09,1,0xeed2ab,side>0?angle+PI:angle,0,PI*.5)
    }
   }
   const tunnel=(j,v,k)=>{
    const t=j*PI/14
    return sample(u+v,-(gap+k)*cos(t),level-high+(high+k)*sin(t)-.24)
   }
   for(let j=0;j<14;j++){
    masonry.slab(tunnel(j,-1.11,0),tunnel(j,+1.11,0),tunnel(j+1,+1.11,0),tunnel(j+1,-1.11,0),ash)
    for(let sign of wing){
     let point=tunnel(j,sign*1.104,0),next=tunnel(j+1,sign*1.104,0)
     const ceiling=curve(u).h+level+.31
     const l=point.clone(),r=next.clone()
     l.y=ceiling;r.y=ceiling
     masonry.slab(point,l,r,next,deep)
     beam(point,next,.35,.34,alabaster)
     beam(tunnel(j,sign*1.187,.28),tunnel(j+1,sign*1.187,.28),.29,.132,gold,'metal')
    }
   }
   for(let sign of wing){
    const rise=level-high-.12
    const h=-drop+.067
    const x=(gap+.266)*sign
    put('stone',sample(u,x,.5*(rise+h)),.682,rise-h+.27,2.24,dusk,angle)
    for(let k of wing){
     put('stone',sample(u+k*1.11,x-.251*sign,.5*(rise+h)),.293,rise-h+.21,.369,alabaster,angle)
    }
    for(let [center,m] of [[rise,.3],[-drop+4,.344],[-drop+3.51,.14]]){
     put('stone',sample(u,x+.41*sign,center),1.994,m,2.61,center===rise?white:gold,angle)
    }
   }
   for(let s of wing){
    const x=s*(radius-.81)
    put('stone',sample(u,x,-.5*drop-.67),1.14,drop,2.44,alabaster,angle)
    put('stone',sample(u,x+.52*s,-.5*drop-.69),.34,drop,1.97,blue,angle)
    for(let k of [-1,1])put('shaft',sample(u+k*.791,x+.74*s,-.5*drop-.69),.34,drop,.34,white)
    for(const [v,y,w,h,c] of [[0,-.94,2.67,.36,gold],[0,-1.35,2.63,.43,ash],[0,-1.76,2.54,.291,white],[0,-2.18,2.54,.131,gold],[0,-depth-1,2.82,.413,ash],[0,-depth-1.537,2.72,.283,gold],[0,-depth-2.013,2.51,.439,alabaster]]){
     put('stone',sample(u+v,x,y),w*.68,h,w+.332,c,angle)
    }
    put('column',sample(u,x,-drop-4.5),2.401,4.351,2.401,white,angle)
    put('finial',sample(u,x,-drop-4.48),1.75,2.39,1.75,gold,angle,PI)
   }
  }
 }
 // Bridges meet the terraces at the actual parapet breaks.
 bridge(V(309,123,-198),V(309,142,-354),12.4,6,true)
 for(const s of wing){
  bridge(V(309+s*5.83,132.5,-276),V(309+s*41.4,137,-292),6.2,2)
  bridge(V(309+s*52.8,150,-365),V(309+s*33,142,-383),7.1,2)
  bridge(V(309+s*109,154,-286.19),V(309+s*79,150,-338.34),7.2,3,false,s*1.55)
 }

 // Keep inter-district bridges on the same winding, lit causeway network.
 for(const [[x,y,z],[a,b,c],w,n] of outerLinks)bridge(V(x,y,z),V(a,b,c),w,n)

 // The terrace perimeter is chamfered. Each elevation carries a second, integral row of blind arches.
 function terrace(x,y,z,w,d,id){
  const ks=id>3?.79:1,join=x>309?-1:1
  const p=(a,b,c)=>V(x+a,y+b,z+c)
  const hw=w*.5,hd=d*.5,crop=min(hw,hd)*.235
  function edge(h,inset){
   const a=hw-inset,b=hd-inset,c=crop-inset*.35
   return [[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c],[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c]].map(([i,j])=>p(i,h,j))
  }
  const terraceBands=[
   [0,0,white],[-.41,0,white],[-.47,.18,gilt],[-.74,.18,alabaster],[-.92,.46,blue],
   [-1.03,.46,gold],[-2.47,.51,dusk],[-2.61,.28,gilt],[-2.95,.28,white],[-3.28,.64,ash],
   [-3.54,.67,gold],[-3.8,1.08,deep],[-11.7,1.08,deep],[-12.22,.61,ash],[-12.61,.61,gold],
   [-12.84,1.05,white],[-13.6,1.78,ash],[-14.4,2.12,blue],[-14.61,2.45,gilt],
   [-15,2.81,deep],[-19.6,3.64,deep],[-20,4.06,gold],[-20.6,4.78,ash],[-24.6,5.08,blue],
   [-32.33,7.42,deep],[-34.13,8.04,ash],[-37,8.52,jade],[-40,9.26,ink]
  ]
  const border=edge(0,0),mid=V(x,y,z)
  for(let j=0;j<8;j++){
   const a=border[j],b=border[(j+1)%8]
   
   const inward=V(0,0,0).lerpVectors(a,b,.5).sub(mid).normalize().negate()
   const az=Math.atan2(inward.x,inward.z)
   masonry.slab(a,b,mid,mid,0xabaea2)
   let old=border
   for(let [h,k,col] of terraceBands.slice(1)){
    const next=edge(h*ks,k*ks)
    masonry.slab(old[j],old[(j+1)%8],next[(j+1)%8],next[j],col)
    old=next
   }
   masonry.slab(old[j],old[(j+1)%8],p(0,-47*ks,0),p(0,-47*ks,0),ink)
   const count=j%2?1:round(a.distanceTo(b)/2.68)
   const opening=(v)=>{
    const dx=join*(v.x-x),dz=v.z-z
    if(id<2)return dz<1-hd&&abs(dx-6)<4.1||dx>hw-1&&abs(dz+8)<5||dz>hd-1&&abs(dx+4)<5.13
    if(id<4)return dz>hd-1&&abs(dx)<4.14||dz<1-hd&&abs(dx-8)<5.17
    return dz>hd-1&&abs(dx)<3.68||dx>hw-1&&abs(dz)<4.27
   }
   const contact=f=>a.clone().lerp(b,f).addScaledVector(inward,.43)
   for(let i=0;i<count;i++){
    const s=contact(i/count),r=contact((i+1)/count)
    if(!opening(s))j%2===0&&i===0?standard(s,az,.75,-1):fin(s,.82)
    if(!opening(s.clone().lerp(r,.5)))rail(s,r,.776)
    beam(at(s,-1.69*ks),at(r,-1.69*ks),.217,.95*ks,jade)
    // Eight-petalled, gilt bosses in the carved outer fascia.
    const m=at(s.clone().lerp(r,.5),-1.711*ks)
    put('detail',m,.811*ks,.811*ks,.31,gold,az,0,PI*.25)
    put('detail',m,.65*ks,.65*ks,.337,blue,az,0,PI*.25)
    put('globe',m,.43*ks,.43*ks,.39,gilt)
   }
   const sections=j%2?1:round(a.distanceTo(b)/(8.27*ks))
   const atWall=(u,v,w)=>a.clone().lerp(b,u/sections).addScaledVector(inward,w*ks).addScaledVector(up,v*ks)
   for(let g=0;g<sections;g++){
    const shaft=atWall(g,-7.85,.653)
    put('stone',shaft,1.316*ks,8.44*ks,1.42*ks,alabaster,az)
    put('stone',atWall(g,-7.61,.133),.83*ks,8.51*ks,.5*ks,ash,az)
    for(let h of [-4.01,-11.41]){
     put('stone',atWall(g,h,.48),1.58*ks,.795*ks,1.62*ks,white,az)
     put('stone',atWall(g,h+.253,.48),1.66*ks,.149*ks,1.68*ks,gold,az)
    }
    if(j%2===0){
     const ww=a.distanceTo(b)*.789/sections
     put('lattice',atWall(g+.5,-8.14,1.067),ww,6.507*ks,1,0xe1bc88,az+PI)
     put('stone',atWall(g+.5,-10.64,.79),ww+.09,.131*ks,.63*ks,gold,az)
     put('stone',atWall(g+.5,-11.41,.79),ww+.15,.593*ks,.57*ks,ash,az)
     for(let j=1;j<7;j++)put('detail',atWall(g+j/7,-10.839,.793),.103*ks,.94*ks,.213*ks,white,az)
     const spring=f=>atWall(g+.5-.41*cos(f*PI),-8.77+4.214*sin(f*PI),.93)
     for(let i=0;i<10;i++){
      const u=spring(i/10),v=spring((i+1)/10)
      beam(u,v,.957*ks,.62*ks,alabaster)
      beam(at(u,.35*ks),at(v,.35*ks),1.04*ks,.139*ks,gold,'metal')
     }
     for(let f of [.09,.91])put('stone',atWall(g+f,-10.293,.935),.616*ks,3.04*ks,.91*ks,alabaster,az)
    }
    const depth=g%3===0?28:21
    put('column',atWall(g,-depth-12.63,4.56),3.403*ks,depth*ks,3.403*ks,ash)
    put('finial',atWall(g,-depth-12.63,4.56),1.67*ks,3.788*ks,1.67*ks,gold,0,PI)
   }
  }
  // Terrace paving is inset and has a processional lane on all four sides.
  for(let i of wing){
   for(let dx of [1.28,1.585,3.39]){
    put('detail',p(0,.008,i*(hd-dx)),w-2*crop,.018,.046,dx===1.585?gold:dusk)
    put('detail',p(i*(hw-dx),.008,0),.046,.018,d-2*crop,dx===1.585?gold:dusk)
   }
  }
  const mouth=id<2?-334:id<4?-238:-276
  for(let [i,c]of [[1.64,ash],[1.83,jade],[2.01,gold],[2.136,white]]){
   put('stone',p(0,-1.905,hd-.019),2*i,2*i,.686-(i-1.61)*.716,c,0,0,PI*.25)
  }
  put('stone',p(0,-1.96,hd+.61),2.37,1.68,1.53,jade)
  springs.push([x,y-2,mouth,1.45])
  // Smaller companion rills below the bays make the larger platforms read at a distance.
  if(id<=3)for(const sign of wing){
   const q=sign*(hw-crop)*.667
   put('stone',p(q,-2.05,hd+.28),1.97,1.24,1.85,gold)
   put('stone',p(q,-1.97,hd+.49),1.57,1.01,2.13,jade)
   put('stone',p(q,-1.96,hd+1.11),1.259,.82,1.02,deep)
   springs.push([x+q,y-2,hd+z+1.57,.77])
  }
 }
 terraces.forEach(([x,y,z,w,d],i)=>terrace(x,y,z,w,d,i))
 // Twin projecting observation pavilions, accessible from the first landing.
 for(let side of wing){
  const height=123+36.4*19/156
  const p=(a,b,c)=>V(309+12*side+a,height+b,-234.4+c)
  put('stone',p(-side*4.94,-.488,0),3.66,.99,6.92,alabaster)
  put('band',p(0,-.266,0),9.84,.532,9.84,white)
  put('band',p(0,-.694,0),9.78,.373,9.78,gold)
  put('column',p(0,-9,0),9.44,8.28,9.44,ash)
  put('finial',p(0,-8.9,0),3.68,8,3.68,gold,0,PI)
  for(let j=0;j<8;j++){
   const a=(j+.5)*TAU/8,b=(j+1.5)*TAU/8
   const pt=(t,l,h)=>p(sin(t)*l,h,cos(t)*l)
   const pos=pt(a,3.47,0),next=pt(b,3.47,0)
   put('band',at(pos,2.27),.372,4.51,.372,crimson)
   for(let [h,w,m,c] of [[.12,.77,.237,ash],[.317,.576,.26,white],[.489,.51,.133,gold],[3.67,.55,.311,jade],[3.922,.63,.184,gold],[4.17,.83,.21,crimson]])
    put('band',at(pos,h),w,m,w,c)
   if(abs(sin((a+b)/2)+side)>.18)rail(pos,next,.714)
   for(let [h,w,c] of [[4.36,.29,jade],[4.54,.16,gold],[4.76,.31,crimson],[4.98,.16,jade]]){
    beam(at(pos,h),at(next,h),.43,w,c)
   }
   for(let off of [-.094,0,.094]){
    beam(pt(a+off,3.04,4.29),pt(a+off,4.4,4.83),.16,.24,off===0?gilt:jade)
   }
   // Each slope is a warped fan. The corner ridges lift, the middle eaves dip.
   const roof=(u,v)=>{
    const f=u*u,L=(5.23-.389*sin(v*PI))*(1-f)+.36*f
    return pt(a+(b-a)*v,L,4.747+2.67*u**4+.776*(1-sin(v*PI))*(1-u)**3)
   }
   for(let row=0;row<8;row++){
    for(let tile=0;tile<9;tile++){
     const fr=tile/9,ne=(tile+1)/9,r=row/8,R=(row+1)/8
     masonry.slab(roof(r,fr),roof(r,ne),roof(R,ne),roof(R,fr),tile%2===0?ink:deep)
     if(tile%2===0)beam(roof(r,fr),roof(R,fr),tile===0?.173:.068,tile===0?.137:.061,tile===0?gilt:dusk,'detail')
     if(!row)beam(roof(r,fr),roof(r,ne),.14,.115,gilt,'metal')
    }
   }
   const tip=roof(0,0)
   put('finial',tip,.218,.627,.218,gilt)
   put('band',at(tip,-.242),.059,.59,.059,gold)
   put('bell',at(tip,-.73),.475,.673,.475,0xff8a37)
  }
  put('finial',p(0,7.343,0),1.36,2.71,1.36,gold)
 }

 // One repeated draw per profile, independent of the number of terrace bays.
 const rough=(instance=true)=>{
  const mat=new T.MeshStandardMaterial({roughness:.78,metalness:.03,side:instance?T.FrontSide:T.DoubleSide,vertexColors:!instance})
  mat.onBeforeCompile=s=>{
   s.uniforms.lime={value:stoneTex}
   s.vertexShader='varying vec3 qStone;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    #ifdef USE_INSTANCING
     qStone=(instanceMatrix*vec4(position,1.)).xyz;
    #else
     qStone=position;
    #endif`)
   s.fragmentShader='uniform sampler2D lime;varying vec3 qStone;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=qStone.xz+vec2(.27,.84)*qStone.y;
    vec2 parts=texture2D(lime,p*.113).ba;
    float grade=texture2D(lime,p*.54).b;
    float veins=smoothstep(.14,.32,abs(parts.y-.51));
    float stain=.72+.273*parts.x+.228*(grade-.5)-.124*veins;
    float k=smoothstep(.16,.41,parts.y)*smoothstep(.24,.74,parts.x);
    stain*=.77+.31*k;
    vec2 v=abs(fract((qStone.xz+vec2(.39,.42))*vec2(.316,.638))-.5);
    float slabs=smoothstep(.488,.5,max(v.x,v.y));
    float courtyard=smoothstep(9.,18.,abs(qStone.x-309.))*smoothstep(.42,.8,abs(dot(normalize(vNormal),viewMatrix[1].xyz)));
    stain*=1.+.13*courtyard-.33*slabs*courtyard;
    vec3 ft=vec3(.16,.14,.093)*(1.-smoothstep(.21,.397,parts.y));
    diffuseColor.rgb+=ft*grade*diffuseColor.rgb;
    diffuseColor.rgb*=stain*(.54+.46*smoothstep(111.,144.,qStone.y));`)
  }
  return mat
 }
 const R=rough(),M=new T.MeshStandardMaterial({roughness:.31,metalness:.35}),budMat=M.clone()
 budMat.side=T.DoubleSide
 const lamp=new T.MeshLambertMaterial()
 lamp.onBeforeCompile=s=>{
  s.uniforms.fire=clock;s.uniforms.illum=energy
  s.fragmentShader='uniform float fire,illum;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb*=.844+illum*.431+.124*sin(fire*3.23);
   totalEmissiveRadiance=diffuseColor.rgb*(.39+.49*illum);`)
 }
 const patterned=new T.MeshStandardMaterial({map:inlay,metalness:.16,roughness:.6})
 const shadow=new T.Mesh(masonry.geometry(),rough(false));precinct.add(shadow)
 const levels=[]
 // Gather repeating near ornaments by distance. A packed draw per profile keeps
 // the distant skyline inexpensive without breaking up the structural silhouette.
 const radius={detail:69,globe:72,flower:88,post:126,trim:104,band:148,finial:141}
 let lastEye=V(-1000,0,0)
 for(const [k,list] of batch){
  let mat=k==='lattice'?windowMat:k==='brocade'?patterned:k==='bell'?lamp:k==='flower'?budMat:(k==='metal'||k==='band'||k==='finial'||k==='globe')?M:R
  const m=new T.InstancedMesh(forms[k],mat,list.length)
  for(let i=0;i<list.length;i++){
   const [matrix,c]=list[i]
   m.setMatrixAt(i,matrix)
   m.setColorAt(i,new T.Color(c))
  }
  m.computeBoundingSphere()
  precinct.add(m)
  if(radius[k]){
   const src=m.instanceMatrix.array.slice(),colors=m.instanceColor.array.slice(),limit=radius[k]**2
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.instanceColor.setUsage(T.DynamicDrawUsage)
   levels.push(p=>{
    let count=0
    const dst=m.instanceMatrix.array,rgb=m.instanceColor.array
    for(let i=0,j=0;i<src.length;i+=16,j+=3){
     const r=src[i+12]-p.x,h=src[i+13]-p.y,f=src[i+14]-p.z
     if(r*r+h*h+f*f>limit)continue
     for(let k=0;k<16;k++)dst[count*16+k]=src[i+k]
     for(let k=0;k<3;k++)rgb[count*3+k]=colors[j+k]
     count++
    }
    m.count=count;m.visible=count>0
    m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
   })
  }
 }
 batch.clear()
 const silkMat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{flow:clock,contrast:night,jadePiping:{value:inlay}},vertexShader:`
   varying vec2 coord;uniform float flow;varying float spec;
   void main(){
    coord=uv;
    vec4 v=instanceMatrix*vec4(position,1.);
    float u=1.-uv.y,t=flow*2.84-u*7.31+v.x*.778;
    float h=sin(uv.x*9.17+u*2.81+t*.41);
    float w=sin(t*.731-u*4.89);
    v.xyz+=vec3(u*(.69+.196*h),u*u*(1.003+.156*h+.321*w),u*(-2.02+.278*h+.506*w));
    v.y-=.672*abs(uv.x-.5)*smoothstep(.88,1.,u);
    spec=.8+.274*cos(t)+.194*sin(h*1.7);
    gl_Position=projectionMatrix*viewMatrix*v;
   }`,fragmentShader:`
   varying vec2 coord;uniform float contrast;uniform sampler2D jadePiping;varying float spec;
   void main(){
    float m=texture2D(jadePiping,coord).r;
    vec3 col=mix(vec3(.617,.111,.067),vec3(.99,.641,.28),smoothstep(.171,.417,m));
    col*=spec*(1.-contrast*.55);
    gl_FragColor=vec4(col,1.);
   }`})
 const panels=new T.InstancedMesh(new T.PlaneGeometry(1.732,4.865,12,28).translate(0,-2.435,0),silkMat,silkPins.length)
 silkPins.forEach(([p,yaw,k],i)=>panels.setMatrixAt(i,new T.Matrix4().makeRotationY(yaw).scale(V(k,k,k)).setPosition(p)))
 precinct.add(panels)
 // Semi-transparent cascading ribbons follow the trajectory of water leaving a spout.
 const waterGeom=new T.PlaneGeometry(1,1,24,44)
 const waterMat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{clock,flowMap:{value:stoneTex},night},
  vertexShader:`
   uniform float clock;uniform sampler2D flowMap;
   varying vec2 tex;varying float speed,shade,dist;
   void main(){
    float seed=instanceMatrix[3].x*.713+instanceMatrix[3].z;
    float j=1.-uv.y,t=j*3.7;
    speed=t-clock*.661;tex=uv;
    vec2 c=vec2(uv.x*2.37+seed,speed*.27);
    float wave=texture2D(flowMap,c).a;
    float rip=sin(uv.x*43.7+seed+t*3.45);
    float r=wave-.5;
    vec3 a=vec3(position.x*(1.08+t*1.45)+r*t*.341,-4.89*t*t-r*j, t*4.25-.45*t*t+t*(r*.353+.07*rip));
    a.z-=2.4*position.x*position.x*(.19+j);
    vec4 v=instanceMatrix*vec4(a,1.);
    shade=seed;
    vec4 p=viewMatrix*v;dist=length(p.xyz);
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   uniform sampler2D flowMap;uniform float night;
   varying vec2 tex;varying float speed,shade,dist;
   void main(){
    float x=tex.x;
    float u=x*2.15+shade;
    float ripple=texture2D(flowMap,vec2(u,speed*.54)).b;
    float thread=texture2D(flowMap,vec2(u*.73,speed*.094)).a;
    float crest=texture2D(flowMap,vec2(u*2.54+thread*.03,speed*.94)).b;
    float l=clamp(.43*thread+.45*ripple+.26*crest+.07*sin(x*173.+speed*6.),0.,1.);
    float d=smoothstep(.0,.18,min(x,1.-x)+.085*(ripple-.5));
    vec3 c=mix(vec3(.403,.61,.723),vec3(1.),smoothstep(.25,.76,l));
    c=mix(c,vec3(.798,.898,.926),smoothstep(40.,235.,dist));
    c*=mix(vec3(1.),vec3(.25,.445,.683),night);
    gl_FragColor=vec4(c,d*(.262+.80*l)*smoothstep(.06,.52,tex.y));
   }`
 })
 const falls=new T.InstancedMesh(waterGeom,waterMat,springs.length)
 springs.forEach(([x,y,z,w],i)=>falls.setMatrixAt(i,new T.Matrix4().makeScale(w,1,1).setPosition(x,y,z)))
 falls.frustumCulled=false;falls.renderOrder=2;precinct.add(falls)
 const dustGeo=new T.BufferGeometry(),grain=[]
 for(let i=0;i<springs.length;i++)for(let j=0;j<112;j++){
  let [x,y,z,w]=springs[i],f=sin((j+i)*75.8)
  grain.push(x+f*w*.53,y,z+f*.11)
 }
 dustGeo.setAttribute('position',new T.Float32BufferAttribute(grain,3))
 const dust=new T.Points(dustGeo,new T.ShaderMaterial({uniforms:{clock,night},transparent:true,depthWrite:false,vertexShader:`
  uniform float clock;varying float alpha;
  void main(){
   float n=float(gl_VertexID);
   vec3 v=position;
   float t=fract(n*.225641+clock*.376),s=sin(n*325.234);
   v.y-=t*t*34.;v.x+=s*t*2.1;v.z+=t*(11.42-3.002*t+cos(n*23.)*3.1);
   vec4 view=viewMatrix*vec4(v,1.);
   gl_Position=projectionMatrix*view;
   gl_PointSize=clamp(127.*(.41+t)/max(1.,-view.z),1.,5.);
   alpha=.481*(1.-t)*(1.-smoothstep(80.,211.,-view.z));
  }`,fragmentShader:`
  varying float alpha;uniform float night;
  void main(){gl_FragColor=vec4(vec3(.91,.986,1.),alpha*(1.-night*.71)*(1.-smoothstep(.04,.5,length(gl_PointCoord-.5))));}
 `}))
 dust.frustumCulled=false;dust.renderOrder=3;precinct.add(dust)
 return (t,s,p)=>{
  const range=hypot(p.x-309,p.z+296)
  precinct.visible=range<478&&(range<255||p.y>43)
  if(!precinct.visible)return
  const dx=lastEye.x-p.x,dy=lastEye.y-p.y,dz=lastEye.z-p.z
  if(dx*dx+dy*dy+dz*dz>100){for(const update of levels)update(p);lastEye.copy(p)}
  falls.visible=range<361
  dust.visible=range<190
  clock.value=t;energy.value=s.beacons?.[13]?1:0;night.value=.5-.5*cos((s.time||0)/69)
 }
}

