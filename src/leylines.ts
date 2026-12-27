import * as T from 'three'
import {flightPoses} from './flightCast.ts'
import {pulsePose} from './kun'
import compact from './wing-indices.json'
import {carve} from './wonders.js'

const {PI,cos,sin,abs,max,min,floor,atan2}=Math
const tau=2*PI,hash=i=>{const f=sin(i*7.2345+1.23)*27539.21;return f-floor(f)}
function flock(parent,geometry,material,n){
 const group=new T.InstancedMesh(geometry,material,n)
 group.frustumCulled=false // the local landmark is culled as a whole
 group.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parent.add(group)
 return group
}
function stamp(group,i,o){
 o.updateMatrix()
 group.setMatrixAt(i,o.matrix)
}
function upload(group,n){
 group.count=n
 group.instanceMatrix.needsUpdate=true
}
// Share the low-poly patrol geometry but sample each rider's glide separately.
function swordPatrol(parent,ensemble){
 const ref=ensemble.get('OracleLow')
 if(!ref)return ()=>{}
 const poses=flightPoses('Oracle',ref,false),geo=new T.BufferGeometry()
 for(const [name,attr] of Object.entries(poses))geo.setAttribute(name,attr)
 geo.setIndex(compact.Oracle)
 const n=15,o=new T.Object3D()
 const sweep=new T.InstancedBufferAttribute(new Float32Array(n*2),2).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('sweep',sweep)
 const coat=new T.MeshLambertMaterial({map:ref.material.map,side:T.DoubleSide})
 coat.onBeforeCompile=sh=>{
  sh.vertexShader='attribute vec3 glide,veer;attribute vec2 sweep;\n'+sh.vertexShader.replace('#include <begin_vertex>','vec3 transformed=mix(position,glide,sweep.x)+sweep.y*veer;')
 }
 const riders=flock(parent,geo,coat,n)
 const steel=flock(parent,new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xddfcff}),n)
 const silk=new T.PlaneGeometry(1,1,1,10)
 const wake=flock(parent,silk,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 st;void main(){
    st=uv;
    vec3 p=vec3(position.x*uv.y, .021*pow(1.-uv.y,2.), uv.y-1.);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
  }`,
  fragmentShader:`varying vec2 st;void main(){
    gl_FragColor=vec4(.47,.84,1.,.81*st.y*(1.-smoothstep(.02,.5,abs(st.x-.5))));
    #include <colorspace_fragment>
  }`}),n)
 wake.material.forceSinglePass=true
 for(let i=0;i<n;i++)riders.setColorAt(i,new T.Color([0xffcc94,0xc5e9fa,0x93cdea][i%3]))
 return (t,low)=>{
  const count=low?10:n
  for(let i=0;i<count;i++){
   const band=floor(i/5),row=floor((i%5+1)/2),flank=(i%2?1:-1)*row
   const q=t*(.114+.012*band)+band*2.12-row*.117
   const climb=cos(2*q+.48),arc=.13+.09*sin(q)
   sweep.setXY(i,.46-.31*climb+.19*sin(t*1.57+q+i*1.6),3.4*arc+.178*sin(t*.83+i))
   const rx=131+flank*11,rz=46+flank*8
   o.position.set(rx*sin(q),143+band*29+sin(q*2+.48)*31-row*3.1,220+rz*cos(q))
   o.rotation.set(-.21*climb,atan2(rx*cos(q),-rz*sin(q)),arc,'YXZ')
   o.scale.setScalar(row?1.89:2.03);stamp(riders,i,o)
   o.scale.set(.56,.149,4.26);stamp(steel,i,o)
   o.scale.set(1.18,1,22+5*cos(t+i));stamp(wake,i,o)
  }
  sweep.needsUpdate=true
  upload(riders,count);upload(steel,count);upload(wake,count)
 }
}
// A folded feather vane has two joints. Flight is phased independently
// down both arms of the formation, with extended glides between strokes.
function geese(parent){
 const points=[]
 const tri=(a,b,c)=>points.push(...a,...b,...c)
 for(const s of [-1,1]){
  const shoulder=[0,0,.2],elbow=[.53*s,.11,.16],tail=[.08*s,-.05,-.22]
  tri(shoulder,elbow,tail);tri(tail,elbow,[.51*s,.07,-.18])
  for(let i=0;i<5;i++){
   const tip=[s*(1.13-i*.041),.071,-.19+i*.099]
   tri([s*.44,.1,-.21+i*.076],[s*.53,.12,-.13+i*.076],tip)
  }
  tri([0,.08,.37],[.13*s,0,-.06],[0,-.03,-.53])
  tri([0,.08,.37],[s*.056,.039,.25],[0,.132,.68])
  tri([0,.132,.68],[s*.066,.081,.58],[0,.062,.79])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const mat=new T.MeshBasicMaterial({color:0x4b4440,side:T.DoubleSide}),clock={value:0}
 mat.onBeforeCompile=s=>{
  s.uniforms.flightTime=clock
  s.vertexShader='uniform float flightTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float beat=flightTime*4.37+instanceMatrix[3].x*.036;
   float arm=abs(position.x);
   float glide=.18+.82*smoothstep(-.64,.11,sin(beat*.18));
   float lift=.57*sin(beat-1.8*arm)*glide;
   transformed.y+=lift*arm;
   transformed.x*=1.-.32*lift*lift;`)
 }
 const birds=flock(parent,g,mat,17),o=new T.Object3D()
 // Smoke uncoils over the two bronze braziers, thinning into the wind.
 const smoke=new T.ShaderMaterial({
  uniforms:{clock},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`uniform float clock;varying vec2 st;
    void main(){
      st=uv; vec3 p=position;
      p.x*=.12+uv.y;
      p.x+=uv.y*(.37+.21*sin(11.*uv.y-clock*1.1+instanceMatrix[3].x));
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
    }`,
  fragmentShader:`varying vec2 st;uniform float clock;
    void main(){
     float x=st.x-.5+.1*sin(st.y*23.-clock*2.7);
     float a=.34*exp(-31.*x*x)*pow(1.-st.y,1.6)*smoothstep(0.,.06,st.y);
     gl_FragColor=vec4(.93,.85,.69,a);
    }`})
 smoke.forceSinglePass=true
 const wisps=flock(parent,new T.PlaneGeometry(1,1,4,18),smoke,2)
 const fire=flock(parent,new T.SphereGeometry(1,10,7),new T.MeshBasicMaterial({color:0xffad43}),2)
 const bowl=flock(parent,new T.CylinderGeometry(3,1.36,4,12),new T.MeshLambertMaterial({color:0x654933}),2)
 for(let i=0;i<2;i++){
  o.position.set(i?68:-68,2,126);o.scale.setScalar(1);stamp(bowl,i,o)
  o.position.y=4.22;o.scale.set(2.64,.84,2.64);stamp(fire,i,o)
  o.position.y=43;o.scale.set(22,78,1);stamp(wisps,i,o)
 }
 return (t,low)=>{
  clock.value=t
  const n=low?11:17
  for(let i=0;i<n;i++){
   const j=floor((i+1)/2),side=i%2?1:-1,q=.065*t-.043*j
   const radius=157+side*j*6
   o.position.set(sin(q)*radius,195+sin(q*2)*32+j*1.5+1.1*sin(t*.88+i),166+radius*.27*cos(q))
   o.rotation.set(-.12*cos(q*2),atan2(cos(q),-.27*sin(q)),.07,'YXZ')
   o.scale.setScalar(2.11+hash(i)*.69);stamp(birds,i,o)
  }
  upload(birds,n)
 }
}
function migration(parent,ensemble,k){
 const kun=k===5,ref=ensemble.get(kun?'KunLow':'ShipLow'),fleet=[]
 if(!ref)return ()=>{}
 for(const size of (kun?[30,15,9]:[22,15,11])){
  const m=ref.clone()
  m.scale.setScalar(size);parent.add(m);fleet.push(m)
 }
 return (t,low)=>{
  for(let i=0;i<fleet.length;i++){
   const m=fleet[i];m.visible=!low||i<2
   if(!m.visible)continue
   const a=(kun?.092:.054)*t-(kun?.42:2.13)*i+.19
   const x=kun?112+8*i:111+12*i,z=kun?71:149
   m.position.set(x*sin(a),(kun?139:91)-i*9+(kun?27:9)*cos(a*2)+2.1*sin(t+i),z*cos(a)+(kun?158:20))
   const yaw=atan2(x*cos(a),-z*sin(a))-(kun?0:PI/2)
   m.rotation.set(kun?.19*sin(a*2):.014*sin(t*.47+i),yaw,kun?.16*cos(a):.039*cos(t*.63+i),'YXZ')
   pulsePose(m,t*(kun?1.44:.91)+i*1.41)
  }
 }
}

// A scalloped bud has shaded petals around a warm stamen and two
// broad basal leaves. Roots reach below the sampled terrace.
function blossom(){
 const p=[],colors=[]
 const tri=(a,b,c,hex)=>{p.push(...a,...b,...c);const rgb=new T.Color(hex);for(let j=0;j<3;j++)colors.push(rgb.r,rgb.g,rgb.b)}
 for(let i=0;i<6;i++){
  const a=i*tau/6,s=sin(a),c=cos(a)
  const pt=(x,y,z)=>[c*x+s*z,y,-s*x+c*z]
  const u=pt(-.37,.29,.58),v=pt(.37,.29,.58),base=[0,0,0],tip=pt(0,.72,1.1)
  tri(base,u,v,0xffad67);tri(tip,v,u,0xffebe2)
  tri(base,pt(.26,0,.21),[0,.54,0],0xffde6b)
  if(i%2)continue
  tri(base,pt(.06,0,0),pt(.05,-5,0),0x466329)
  tri([0,-1,0],pt(-.35,-.84,.72),pt(.39,-.8,.65),0x679642)
  tri(pt(0,-.53,1.35),pt(-.35,-.84,.72),pt(.39,-.8,.65),0x507837)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 return g
}
function garden(parent){
 const clock={value:0}
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
  s.uniforms.breeze=clock
  s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.x+=smoothstep(-2.,.5,position.y)*.19*sin(.63*instanceMatrix[3].x+breeze*1.41+.11*instanceMatrix[3].z);
    transformed.z+=smoothstep(-2.,.5,position.y)*.11*sin(.17*instanceMatrix[3].x+breeze);`)
 }
 const count=336,roots=flock(parent,blossom(),m,count),o=new T.Object3D()
 const site={x:0,y:0,z:0,k:3}
 for(let i=0;i<count;i++){
  const j=i%16,s=i%2?1:-1
  const x=s*(17+j*2.52+11*hash(i+5)),z=61+hash(j)*86+27*(hash(i+47)-.5)
  const size=.57+hash(77+i)*1.21
  o.position.set(x,carve(site,x,z,0)+size*1.33,z)
  o.rotation.set(.1*sin(i),tau*hash(i),.23*cos(i));o.scale.setScalar(size)
  stamp(roots,i,o)
  roots.setColorAt(i,new T.Color([0xffa5a3,0xff916a,0xffebe7,0xc6d1fe][i%4]))
 }
 return (t,low)=>{clock.value=t;roots.count=low?160:count}
}
function fallingLeaves(parent){
 const g=new T.BufferGeometry()
 const p=[0,.09,1.41,-.49,.19,.12,0,0,0,.44,.17,.2,0,-.14,-1.18]
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setIndex([0,1,2,2,1,4,2,4,3,0,2,3]);g.computeVertexNormals()
 const n=196,leaves=flock(parent,g,new T.MeshLambertMaterial({side:T.DoubleSide}),n)
 const o=new T.Object3D()
 for(let i=0;i<n;i++)leaves.setColorAt(i,new T.Color([0x879742,0xd29b32,0xcab551,0xdc733a][i%4]))
 return (t,low)=>{
  const count=low?54:n
  for(let i=0;i<count;i++){
   const a=t*(.023+.012*hash(i))+hash(i+29),v=a-floor(a),phase=i*2.399
   const r=106+hash(i+754)*104
   const turn=phase*2+t*1.37
   o.position.set(r*sin(phase)+29*v+8*sin(turn),343*(1-v)+4*sin(turn),r*cos(phase)-45+7*cos(turn*.73))
   o.rotation.set(.59*sin(turn),turn*.65,t*.99+phase)
   o.scale.setScalar((.61+.77*hash(i))*min(1,v*8,16*(1-v)))
   stamp(leaves,i,o)
  }
  upload(leaves,count)
 }
}
// Localised sparks climb the rim of the hollow. Above the observatory
// they move in three inclined bands around the rotating astrolabe.
function fireflies(parent,astral){
 const n=astral?60:96,o=new T.Object3D()
 const mat=new T.ShaderMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 st;varying vec3 hue;
    void main(){
     hue=instanceColor;st=uv-.5;
     vec4 p=modelViewMatrix*instanceMatrix[3];
     p.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
     gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`varying vec2 st;varying vec3 hue;
    void main(){
     float r=dot(st,st);
     gl_FragColor=vec4(hue*(.6+.9*exp(-78.*r)),.32*exp(-14.*r)+.94*exp(-138.*r));
     #include <colorspace_fragment>
    }`})
 const sparks=flock(parent,new T.PlaneGeometry(),mat,n)
 for(let i=0;i<n;i++){
  const c=astral?(i%4?0x96cbff:0xffedaf):(i%6?0xff772d:0xffd576)
  sparks.setColorAt(i,new T.Color(c))
 }
 return (t,low)=>{
  const count=low?n/2:n
  for(let i=0;i<count;i++){
   const h=hash(i+13),q=i*2.399
   if(astral){
    const band=i%3,r=91+31*band+9*h,a=q+t*(.13-.024*band)
    o.position.set(sin(a)*r,217+cos(a)*r*(.41+.21*band),cos(a)*r*(.93-.27*band))
    o.scale.setScalar(4.2+3.1*sin(q+t*1.84))
   }else{
    const a=h+t*(.071+.036*hash(i)),u=a-floor(a),r=110-42*u+13*sin(q)
    const angle=q+u*.68
    o.position.set(r*sin(angle),-22+u*164,r*cos(angle)+34)
    const size=(1.4+2*hash(i+41))*sin(PI*u)
    o.scale.set(size,size*2.03,1)
   }
   stamp(sparks,i,o)
  }
  upload(sparks,count)
 }
}
export function lifeAt(parent,ensemble,k){
 const root=new T.Group()
 root.name=['巡山剑队','归雁香火','归墟余烬','药圃','星萤','鲲群','扶桑落叶','云帆'][k]
 parent.add(root)
 const update=k===0?swordPatrol(root,ensemble):k===1?geese(root):
  k===2||k===4?fireflies(root,k===4):k===3?garden(root):k===6?fallingLeaves(root):migration(root,ensemble,k)
 update(0,false)
 return (t,low=false)=>update(t,low)
}
