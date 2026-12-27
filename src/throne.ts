import * as T from 'three'
import {sanctum,bell,monasteries,outline} from './throneground.js'
const {min,max,abs,PI,cos,sin,hypot}=Math,TAU=PI*2
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
// Snow collects above the eaves and in the carving. A thin rain film changes
// roughness separately from diffuse colour. Keep character and sky materials dry.
export function weatherSurfaces(scene){
 const moisture={value:new T.Vector3()},seen=new Set()
 for(const name of ['太微宫','白玉天衢','承天阙','太初道场','镇山神剑']){
  scene.getObjectByName(name)?.traverse(o=>{
   const m=o.material
   if(!m?.isMeshStandardMaterial||seen.has(m)||m.transparent)return
   seen.add(m)
   const before=m.onBeforeCompile,variant=m.customProgramCacheKey()
   m.customProgramCacheKey=()=>variant+'-patina'
   m.onBeforeCompile=function(sh,r){
    before.call(this,sh,r)
    sh.uniforms.moisture=moisture
    sh.fragmentShader='uniform vec3 moisture;\n'+sh.fragmentShader.replace('#include <lights_physical_fragment>',`
     vec3 upperNormal=normal*mat3(viewMatrix);
     float settle=smoothstep(.37,.918,upperNormal.y)*moisture.y;
     float film=moisture.x*smoothstep(-.62,.85,upperNormal.y);
     diffuseColor.rgb=mix(diffuseColor.rgb*(1.-film*.293),vec3(.823,.903,.962),.84*settle);
     roughnessFactor=mix(max(.182,roughnessFactor-film*.326),.876,settle);
     metalnessFactor*=1.-settle;
     #include <lights_physical_fragment>`)
   }
  })
 }
 return w=>moisture.value.set(w.rain,w.snow,w.flash)
}

export function throne(scene,ensemble,part,glow,stone,environment){
 const root=new T.Group();root.name='太初道场';scene.add(root)
 const models=[],batches=new Map(),sun=new T.Group(),chainWheel=new T.Group()
 root.add(sun,chainWheel);sun.name='莲华背光';chainWheel.name='云篆'
 sun.position.set(309,541,-1204);chainWheel.position.copy(sun.position)
 const lit={value:0},damp={value:0}
 const paint=(color,metalness=.24,roughness=.62)=>new T.MeshStandardMaterial({color,metalness,roughness,envMap:environment,envMapIntensity:.385})
 const gild=paint(0xb78339,.74,.32),lamp=new T.MeshBasicMaterial({color:0xffdd92})
 const granite=paint(0xffffff,.126,.737),bronze=paint(0xffffff,.72,.36)
 granite.onBeforeCompile=sh=>{
  sh.uniforms.rock={value:stone}
  sh.vertexShader='varying vec3 rockSample;\n'+sh.vertexShader.replace('#include <project_vertex>',`rockSample=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`)
  sh.fragmentShader='varying vec3 rockSample;uniform sampler2D rock;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 v=rockSample.xz*.123+vec2(.51,.84)*rockSample.y*.08;
    diffuseColor.rgb*=(.51+texture2D(rock,v).b*.93)*(.724+.545*texture2D(rock,v*.25).a);`)
 }
 const slab=new T.BoxGeometry(),column=new T.CylinderGeometry(.5,.5,1,18),round=new T.CylinderGeometry(.5,.501,1,128)
 const drop=new T.OctahedronGeometry(.5),disk=new T.SphereGeometry(.5,12,9)
 const link=new T.TorusGeometry(.5,.093,6,20),trim=new T.TorusGeometry(.5,.029,6,24)
 const sea=0x25414b,slate=0x48636a,silver=0xabb5ad,pearl=0xddd5c2,red=0x8f3323,gold=0xd3a148,bright=0xfce3a2
 function add(geo,c,x,y,z,w,h,d,ry=0,rx=0,rz=0,group=root,material=c===bright?lamp:c===gold?bronze:granite){
  const key=group.id+'-'+geo.id+'-'+material.id
  if(!batches.has(key))batches.set(key,{geo,material,group,m:[]})
  batches.get(key).m.push([new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(w,h,d)),new T.Color(c)])
 }
 function tube(r,d,m,parent,z=0){
  const o=new T.Mesh(new T.TorusGeometry(r,d,9,204),m)
  o.position.z=z;parent.add(o);return o
 }
 function body(id,x,y,z,size,asHeight=false,rotation=0){
  if(!ensemble.get(id))return null
  const mount=new T.Group(),base=new T.Group()
  mount.name=id+'-Seat';root.add(mount);mount.add(base);mount.position.set(x,y,z);mount.rotation.y=rotation
  const m=ensemble.get(id).clone(),lo=ensemble.get(id+'Low').clone()
  const g=m.geometry;g.computeBoundingBox()
  const dimensions=g.boundingBox.getSize(V()),center=g.boundingBox.getCenter(V())
  const k=size/(asHeight?dimensions.y:dimensions.x)
  center.y=g.boundingBox.min.y
  if(id==='Sovereign')outline(g.attributes.position,center,k)
  base.scale.setScalar(k)
  base.add(m,lo);m.position.copy(center).negate();lo.position.copy(m.position)
  for(const mesh of [m,lo]){
   if(!['Sovereign','Monastery','Belfry'].includes(id))continue
   const mat=mesh.material
   if(mat.userData.strata)continue
   mat.userData.strata=true
   mat.map.anisotropy=8;mat.envMap=environment;mat.envMapIntensity=id==='Sovereign'?.23:.48
   mat.roughness=id==='Belfry'?.47:.74;mat.metalness=id==='Belfry'?.494:.162
   mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{rock:{value:stone},lit,damp,limestone:{value:id==='Sovereign'?1:0},bells:{value:id==='Belfry'?1:0}})
    sh.vertexShader='varying vec3 loc;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nloc=position;')
    sh.fragmentShader='varying vec3 loc;uniform sampler2D rock;uniform float lit,damp,limestone,bells;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     vec2 v=(loc.xy+loc.z*vec2(.55,.34))*6.4;
     float grain=texture2D(rock,v*6.7).b-.47;
     float weather=texture2D(rock,v*vec2(1.74,.41)).a-.48;
     diffuseColor.rgb*=1.+grain*.576+weather*.49;
     vec3 patina=vec3(.28,.466,.423);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*patina,clamp(.202-.33*weather,0.,.412)*limestone);
     vec3 tex=diffuseColor.rgb;
     float gilt=smoothstep(.068,.303,tex.r-tex.b)*smoothstep(.03,.31,tex.g);
     float lantern=smoothstep(.31,.72,tex.r)*smoothstep(.05,.31,tex.r-tex.b);
     totalEmissiveRadiance+=vec3(1.,.427,.104)*(gilt*(.095+lit*.216)+lantern*lit*.442);
     totalEmissiveRadiance+=tex*(limestone*.117+bells*.073);
     `)
   }
  }
  models.push({mount,m,lo,size,id})
  return {mount,base,k,h:k*dimensions.y}
 }
 const statue=body('Sovereign',...sanctum,true)
 const bellMount=body('Belfry',...bell,true)
 if(bellMount){
  bellMount.mount.position.y+=bellMount.h
  bellMount.base.position.y=-bellMount.h
 }
 // Independent radiating metalwork. The visible disc has gaps down to the sky.
 for(const [r,d]of [[102,.84],[109,1.42],[120,.71],[147,.54],[151,1.65],[164,.46]])tube(r,d,gild,sun)
 for(const r of [105,144,158])tube(r,.296,lamp,sun,.66)
 for(let i=0;i<108;i++){
  const a=i*TAU/108,ux=sin(a),uy=cos(a),major=i%9===0
  add(drop,gold,ux*135,uy*135,-.5,major?7.42:3.42,major?78:35,2.18,0,0,-a,sun)
  add(drop,bright,ux*153,uy*153,1.52,1.22,i%3?4.5:14,1.36,0,0,-a,sun)
  if(i%3===0){
   add(trim,gold,ux*131,uy*131,3,15.24,43,9,0,0,-a,chainWheel)
   add(disk,bright,ux*128,uy*128,4.08,3.12,3.12,3.12,0,0,0,chainWheel)
   add(trim,gold,ux*175,uy*175,-1,11,46+8*sin(i*.69),7,0,0,-a,sun)
  }
 }
 const nimbus=glow(V(309,557,-1218),511,0xffba62,.53,root)
 // Basalt circumambulatory terrace with 108 niches and two hand-height balustrades.
 function plinth(x,y,z,r,n=72){
  for(const [dy,h,s,c]of [[-34,66,.91,sea],[-58,14,.96,slate],[-57,1,.97,gold],[-43,4,.956,silver],[-39,1,.97,gold],[-18,32,.98,slate],[-9,4,1,sea],[-6,1.6,1,gold],[-3,3,.99,silver],[-.82,1.64,1,pearl]])
   add(round,c,x,y+dy,z,r*2*s,h,r*2*s)
  for(let i=0;i<n;i++){
   let a=i*TAU/n,s=sin(a),c=cos(a),w=TAU*r/n
   const place=(g,k,h,v,X,Y,Z)=>add(g,k,x+s*(r-v),y+h,z+c*(r-v),X,Y,Z,a)
   place(column,pearl,-22,r*.019,2.79,29,2.79)
   for(const h of [-35,-10])place(column,gold,h,r*.019,3.3,1.6,3.3)
   place(slab,sea,-23,.012*r,w*.61,18,.89)
   place(trim,gold,-21,.008*r,w*.52,14,4)
   place(drop,bright,-21,.004*r,1.63,6,1.5)
   if(Math.abs(s)*r>26){
    place(slab,slate,.71,.95,w*1.04,1.42,.62)
    place(slab,pearl,1.46,.94,w*1.05,.33,.85)
    place(column,gold,1.2,1,1.24,2.4,1.24)
    place(disk,bright,2.64,.95,.8,.83,.8)
   }
  }
 }
 plinth(309,169,-1120,198,108);plinth(662,164,-860,116)
 for(const [x,y,z,w,a] of monasteries){
  plinth(x,y,z,w*.614,32)
  body('Monastery',x,y,z,w,false,a)
  for(const side of [-1,1]){
   const X=x+side*w*.329*cos(a)+sin(a)*w*.374,Z=z-side*w*.329*sin(a)+cos(a)*w*.374
   body('Pillar',X,y,Z,w*.054)
  }
 }
 // 72-step descent from the gate, with an axial ceremonial road.
 for(let i=0;i<72;i++){
  const u=i/71,y=189-23*u,z=-784-149*u
  add(slab,pearl,309,y-2.84,z,41,5.68,2.15)
  add(slab,slate,309,y+.051,z,9,.11,2.16)
  for(const s of [-1,1]){
   add(slab,gold,309+s*4.53,y+.163,z,.24,.22,2.2)
   add(slab,silver,309+s*19,y+.67,z,.91,1.34,2.26)
   if(!(i%3)){
    add(column,sea,309+s*19,y+1.69,z,1.35,3.38,1.35)
    add(disk,bright,309+s*19,y+3.6,z,1.17,1.17,1.17)
   }
  }
 }
 for(const s of [-1,1]){
  for(let j=0;j<4;j++){
   const z=-808-j*32
   add(round,sea,309+s*38,129,z,34,94,34)
   body('Tower',309+s*38,176,z,26)
  }
 }
 // The bell is suspended from a cross-beam. Each loop is a mesh, not a line.
 const span=(a,b,k,c)=>{
  const q=b.clone().sub(a),mid=a.clone().lerp(b,.5)
  add(slab,c,mid.x,mid.y,mid.z,k,k,q.length(),Math.atan2(q.x,q.z),-Math.asin(q.y/q.length()))
 }
 for(const side of [-1,1]){
  const x=662+side*79
  add(column,sea,x,286,-860,20,244,20)
  add(column,red,x,287,-846,5,246,5)
  for(let j=0;j<14;j++){
   let h=180+j*16
   add(column,gold,x,h,-860,22,1.92,22)
   add(column,silver,x,h-2.9,-860,21,3.5,21)
  }
  span(V(x,333,-860),V(662+side*22,419,-860),7.8,gold)
  add(slab,slate,x,416,-860,32,17,34)
  body('Tower',x,424,-860,26)
  for(const s of [-1,1]){
   for(let j=0;j<38;j++){
    let u=j/37
    add(link,sea,662+side*(18+61*u),390+u*18-54*sin(PI*u),-860+31*s*sin(u*PI),4.3,6.9,4.3,j%2?1.57:0,0,side*(1.5-Math.atan2(11-153*cos(PI*u),61)))
   }
  }
 }
 add(slab,red,662,414,-860,216,11,26)
 for(let h of [408,421])add(slab,gold,662,h,-860,223,2.45,31)
 for(let j=0;j<6;j++)add(link,gold,662,385+j*4.57,-860,9,11,9,j%2?1.57:0)
 body('Monastery',662,422,-860,108)
 // Nine bays of lacquered trusses. The short red joists sit on blue cloud
 // corbels, while two carved dragon heads carry the ceremonial bells.
 const chimes=[]
 const dark=0x162b37,turquoise=0x317572,brass=0xbc7a32
 for(const s of [-1,1]){
  const x=662+79*s
  for(const [dy,width,h,c] of [[0,32,6,slate],[6,29,4,pearl],[10,26,4,sea],[14,24,1,gold],[15,24,2,red]]){
   add(column,c,x,164+dy+h*.5,-860,width,h,width)
  }
  for(let i=0;i<12;i++){
   const a=i*TAU/12,S=sin(a),C=cos(a),X=x+10.08*S,Z=-860+10.08*C
   add(column,i%2?turquoise:brass,X,283,Z,.49,203,.49)
   for(let j=0;j<13;j++){
    const y=186.3+j*16
    add(slab,dark,X,y,Z,4.49,10,.54,a)
    add(trim,i%2?turquoise:gold,X+.35*S,y,Z+.35*C,3.56,8.25,2.9,a)
    add(drop,i%2?brass:turquoise,X+.32*S,y,Z+.32*C,2.26,6,1.67,a)
   }
  }
  for(let j=0;j<14;j++){
   let y=181+16*j
   add(column,red,x,y+.6,-860,22.3,.81,22.3)
   add(column,gold,x,y+1.29,-860,22.86,.61,22.86)
   add(column,gold,x,y-5.87,-860,22.86,.56,22.86)
  }
  for(const dir of [-1,1]){
   for(let j=0;j<5;j++){
    add(slab,j===4?gold:j%2?red:turquoise,x,388.2+3.55*j,-860+dir*(7.7+j*1.38),23+3.11*j,3.4,16)
    for(let k=-1-j;k<2+j;k++){
     add(slab,k%2?sea:red,x+3.28*k,388.8+j*3.55,-860+dir*(14.5+j*1.73),2.47,2.14,4.84)
     add(slab,gold,x+3.28*k,388.8+j*3.55,-860+dir*(17+j*1.73),1.56,1.29,.61)
    }
   }
   body('Head',x,377,-860+dir*22.6,12.4,false,dir>0?0:PI)
  }
  // Suspended ornaments are pivoted at the bottom of the lintel.
  for(const dir of [-1,1]){
   const group=new T.Group()
   group.position.set(662+s*104,407,-860+dir*12)
   group.name='垂铃'+chimes.length;root.add(group);chimes.push(group)
   for(let k=0;k<11;k++)add(link,gold,0,-1-k*1.37,0,1.42,2.11,1.42,k%2?PI/2:0,0,0,group)
   add(disk,red,0,-19.24,0,6.13,8.28,6.13,0,0,0,group)
   for(let k=0;k<12;k++){
    const a=k*PI/6
    add(trim,gold,0,-19.26,0,5.88,7.51,2.6,a,0,0,group)
   }
   for(let k of [-1,1])add(column,gold,0,-19.24+k*3.39,0,4.4,1.1,4.4,0,0,0,group)
   add(drop,bright,0,-24.4,0,2.32,3.53,2.32,0,0,0,group)
   for(let k=-3;k<4;k++)add(column,red,k*.28,-29.6,0,.27,10-abs(k)*.73,.27,0,0,0,group)
  }
  for(let i=0;i<4;i++){
   let X=662+s*24,z=-768-19*i
   body('Pillar',X,164,z,4.89)
   add(slab,silver,X,164.86,z-9,1.4,1.72,18)
   add(slab,pearl,X,165.86,z-9,1.86,.37,18.8)
  }
  body('Lion',662+s*19,164,-767,5.72,false,-s*.21)
  body('Gate',662+s*79,164,-895,24,false,-s*.67)
 }
 body('Gate',662,164,-780,45.5)
 for(let j=-10;j<=10;j++){
  const x=662+j*10
  for(let s of [-1,1]){
   add(slab,dark,x,414.46,-860+13*s,9.55,9.04,1.2)
   add(slab,turquoise,x,414.42,-860+13.51*s,8.73,8.58,.64)
   add(trim,gold,x,414.34,-860+s*13.96,6.25,6.25,5.47)
   add(slab,red,x,414.34,-860+14*s,4.36,4.36,.96,0,0,PI/4)
   add(disk,gold,x,414.34,-860+14.89*s,2.32,2.32,2.24)
   add(slab,brass,x,405.84,-860+10*s,8,2.2,12)
   add(slab,sea,x,403.84,-860+10*s,6,1.82,8)
  }
 }
 for(const [dy,w,h,d,c] of [[3.8,222,1.36,33,red],[4.81,224,.91,35,gold],[5.88,216,1.43,29,turquoise],[-6.4,223,1,32,red],[-7.4,226,.97,34,gold]]){
  add(slab,c,662,414+dy,-860,w,h,d)
 }
 for(let i=-2;i<=2;i++){
  for(let j=-3;j<=3;j++){
   add(slab,j===0?slate:silver,662+j*4.85,164.13,-812+20*i,4.78,.29,19.87)
  }
 }
 for(const {geo,material,group,m} of batches.values()){
  const mesh=new T.InstancedMesh(geo,material,m.length)
  m.forEach(([mx,col],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,col)})
  mesh.computeBoundingSphere();group.add(mesh)
 }
 return (t,s,p,low,w={})=>{
  root.visible=p.y>(root.visible?41:45)&&p.z<394
  if(!root.visible)return
  lit.value=.5-.5*cos((s.time||0)/69)
  damp.value=w.rain||0
  sun.rotation.z=.011*t;chainWheel.rotation.z=-.037*t
  gild.emissive.set(0xffa02a);gild.emissiveIntensity=.156+.577*lit.value+.11*sin(t*.79)
  nimbus.material.opacity=.41+.06*cos(t*.74)
  for(let i=0;i<chimes.length;i++){
   const a=(.089+.19*(w.wind||0))
   chimes[i].rotation.z=a*sin(t*1.29+.54*i)
   chimes[i].rotation.x=.58*a*cos(t*1.54+.83*i)
  }
  if(bellMount)bellMount.mount.rotation.z=(.046+.093*(w.storm||0))*sin(t*.87)
  for(const {mount,m,lo,size,id} of models){
   const d=mount.position.distanceTo(p),giant=size>=140
   mount.visible=d<(giant?2040:id==='Monastery'?2100:id==='Tower'?1440:Math.min(1240,334+size*12))
   m.visible=d<(low?size*1.48:Math.max(120,size*3.94))*(m.visible?1.055:.945)
   lo.visible=!m.visible
  }
 }
}

