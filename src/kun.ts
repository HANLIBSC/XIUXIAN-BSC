import * as T from 'three'
const {sin,cos,PI,hypot}=Math,TAU=2*PI
// Motion fields are from the GLB clips. Evaluate them in world time so all
// Travellers in the same world see the same formation.
export function pulsePose(o,t){
 if(!o?.morphTargetInfluences?.length)return
 o.morphTargetInfluences[0]=sin(t);o.morphTargetInfluences[1]=cos(t)
}
export function menagerie(scene,ensemble,glow,house){
 const pod=new T.Group()
 scene.add(pod);pod.name='云海巡游'
 const whales=[]
 for(let k=0;k<5;k++){
  const m=ensemble.get(k===0?'Kun':'KunLow').clone()
  const base=m.material
  m.material=base.clone()
  // A passing fin should not occlude the entire chase camera at close range.
  m.material.transparent=true
  m.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float clearance=smoothstep(3.,19.,-vViewPosition.z);
    if(clearance<.001)discard;
    diffuseColor.a*=clearance;
    #include <opaque_fragment>`)
  }
  m.material.metalness=.25;m.material.roughness=.52
  m.material.color.set(k<=1?0xabcfe0:0xa3def3)
  m.material.emissiveMap=m.material.map;m.material.emissive.set(0x437983)
  m.frustumCulled=false;m.receiveShadow=true
  const scale=[22.7,10.4,13,18,10][k]
  m.scale.setScalar(scale)
  pod.add(m);whales.push(m)
 }
 const boats=[]
 for(let i=0;i<3;i++){
  let o=house('Ship',309,193,-260,[22,15,11][i],0,1,1,true)
  boats.push(o)
 }
 const N=500,points=new T.BufferGeometry()
 let data=new Float32Array(N*3)
 for(let i=0;i<N;i++){
  data[i*3]=sin(i*161.2)*.53;data[i*3+1]=cos(i*36.73)*.45;data[i*3+2]=(i+.5)/N
 }
 points.setAttribute('position',new T.BufferAttribute(data,3))
 const clock={value:0}
 const grains=new T.Points(points,new T.ShaderMaterial({uniforms:{clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`
  varying float a;
  uniform float clock;
  void main(){
   float u=fract(position.z+clock*.319);
   a=smoothstep(.0,.22,u)*(1.-smoothstep(.6,1.,u));
   vec3 p=vec3(position.xy*(.4+u),-.48-u*2.53);
   p.y+=.19*sin(clock*1.13+p.z*3.17)+.15;
   vec4 q=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*q;gl_PointSize=clamp(227./max(-q.z,2.),1.,5.);
  }`,fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.69,1.,1.,a*(1.-smoothstep(.13,.5,length(gl_PointCoord-.5))));}`}))
 grains.frustumCulled=false;whales[0].add(grains)
 return (t,s,p,low)=>{
  const a=s.time||0
  pod.visible=p.y>(pod.visible?42:46)
  if(!pod.visible)return
  clock.value=a
  whales.forEach((o,j)=>{
   const high=j<3,q=a*(high?.071:.052)+[.21,-.084,-.301,0,-.31][j],r=[110,114,96,98,102][j]
   const v=TAU*a/5.66+j*1.35
   if(high){
    o.position.set(301+sin(q)*r,186+(j===0?5:-10)+9*cos(q*2+.331*j)+1.42*sin(v*.64),-280+(j===1?62:77)*cos(q))
   }else{
    o.position.set(65+r*sin(q),99+11*sin(q*2.7)-7*(j-3)+2*sin(v*.67),-95+71*cos(q))
   }
   o.visible=o.position.distanceTo(p)<418&&(!low||j===0||j===3)
   o.rotation.set(-.142*cos(2*q+.7)+.061*sin(v),Math.atan2(r*cos(q),-76*sin(q)),.069*cos(v*.86)+.113,'YXZ')
   pulsePose(o,v)
  })
  for(let i=0;i<boats.length;i++){
   const o=boats[i],v=a*.026-i*2.39
   o.position.set(309+178*cos(v),168+9*i+6*sin(3*v),-318+155*sin(v))
   o.rotation.set(.013*sin(a*.74+i),1.57-v,.023*sin(a*.58+i),'YXZ')
  }
 }
}
