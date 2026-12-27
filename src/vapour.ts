import * as T from 'three'
import {seeded} from './valley'
import {hills} from './land.js'
const {cos,sin}=Math
export function vapour(scene,map){
 const clock={value:0},night={value:0}
 const random=seeded(23423),R=(a,b)=>a+random()*(b-a)
 const banks=[]
 const fog=(x,y,z,w,h,a)=>banks.push([x,y,z,w,h,a])
 for(let j=0;j<110;j++){
  const x=R(-145,145),z=R(-165,195)
  fog(x,R(.04,2.9),z,R(28,91),R(1.28,6.62),R(.13,.44))
 }
 for(let j=0;j<17;j++)fog(R(-8,9),R(.1,2.3),R(42,168),R(17,42),R(1.21,4.75),R(.09,.29))
 for(let j=0;j<58;j++){
  let a=j*2.39
  fog(cos(a)*R(12,74)+94,R(59.1,78),sin(a)*R(12,58)-141,R(49,120),R(8,26),R(.3,.72))
 }
 for(let j=0;j<372;j++){
  const x=R(-710,710),z=R(-705,695)
  fog(x,R(42,63),z,R(103,272),R(11,38),R(.54,.92))
 }
 for(const [x,z,w,d,h]of hills){
  if(h>31)fog(x,h*.54,z+d,w*4.3,h*.57,.485)
 }
 for(let j=0;j<74;j++){
  let a=j*2.39
  fog(cos(a)*R(46,137)+309,R(101,121),sin(a)*R(46,134)-381,R(87,182),R(11,29),R(.37,.84))
 }
 const falls=[
  [-34.2,39,-26,6.9,1.1],[25.3,20,-43,3.2,-1.2],[80.7,77,-128,4,-1.19],
  [-57,48,-432,18,0],[-82,34,-441,9,.51],[-27,29,-426,13,-.71],[-42,41,-440,7,-.34],[-91,28,-432,4,.13],
  [289,138,-352,11,.18],[337,137,-357,8,-.08],[310,136,-350,3.4,0],
  [25,37,112,4.51,-1.45],[401,7.7,68,4.6,-.81]]
 for(const [x,y,z,w,b]of falls){
  let g=new T.PlaneGeometry(w,y,32,37),pos=g.attributes.position
  for(let j=0;j<pos.count;j++){
   const f=pos.getY(j)/y+.5,u=pos.getX(j)/w
   pos.setZ(j,-(f**5)*w*.894+sin(u*34)*.23+cos(u*18)*.41+sin(u*61+f*21)*.133)
   pos.setX(j,w*u*(1+.39*(1-f)**4+.069*sin(f*3.68)))
  }
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{map0:{value:map},clock,night,stretch:{value:y/w}},
   vertexShader:`varying vec2 v;varying float dist;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);dist=-p.z;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec2 v;varying float dist;uniform sampler2D map0;uniform float clock,night,stretch;
   void main(){
    float u=v.x;
    float t=-sqrt(max(.11,1.21-v.y))*.53*stretch+clock*.72;
    vec2 p=vec2(u*.82,t*.31);
    float curl=texture2D(map0,p).a;
    p.x+=.021*curl;
    float streak=texture2D(map0,vec2(u*1.2,.051*t)).a;
    streak+=.26*(texture2D(map0,vec2(u*8.,t*.117)).b-.49);
    float wire=texture2D(map0,p*vec2(3.,.35)).b;
    float foam=texture2D(map0,p*vec2(2.91,2.4)).a;
    float f=smoothstep(.16,.983,.37*streak+.39*wire+.52*foam);
    f=clamp(f+.136*sin(u*213.+curl*4.+t*1.182)*smoothstep(.27,.87,foam),0.,1.);
    vec3 col=mix(vec3(.359,.548,.594),vec3(.966,.978,1.),f);
    float mask=smoothstep(.0,.14,min(u,1.-u)+.103*(curl-.65))*smoothstep(.0,.057,1.-v.y);
    col=mix(col,vec3(.7,.75,.77),smoothstep(40.,389.,dist));
    gl_FragColor=vec4(col*mix(vec3(1.),vec3(.29,.53,.671),night),mask*(.28+.64*f)*smoothstep(.0,.045,v.y)*(1.-smoothstep(231.,410.,dist)));
   }`})
  const m=new T.Mesh(g,mat);m.position.set(x,y*.5,z);m.rotation.y=b
  scene.add(m)
  for(let j=0;j<8;j++)fog(x+R(-w*.65,w*.65),R(.28,5),z+R(-1,3),R(w,3*w),R(2,10),R(.39,.72))
 }
 const mist=new T.ShaderMaterial({
  uniforms:{smoke:{value:map},clock,night},transparent:true,depthWrite:false,
  vertexShader:`uniform float clock;varying vec2 v;varying float alpha;varying float seed;varying float hi;
   void main(){
    vec3 world=instanceMatrix[3].xyz;seed=world.x*.161;
    v=uv;hi=smoothstep(27.,64.,world.y);
    vec4 q=viewMatrix*vec4(world,1.);
    q.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y)+vec2(sin(clock*.079+seed)*3.,0.);
    alpha=instanceMatrix[2].z*smoothstep(3.,mix(14.,48.,hi),-q.z)*(1.-smoothstep(205.,523.,-q.z));
    alpha*=mix(1.,smoothstep(11.,64.,cameraPosition.y)*(1.-smoothstep(60.,141.,cameraPosition.y)),hi);
    gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`uniform sampler2D smoke;uniform float clock,night;varying float alpha;varying float seed;varying vec2 v;varying float hi;
   void main(){
    vec2 uv=v-.5;
    float edge=1.-dot(uv,uv)*4.;if(edge<=.0||alpha<.01)discard;
    vec2 p=uv*vec2(1.27,.514)+vec2(-clock*.008+seed,seed);
    float l=texture2D(smoke,p).a;
    float shape=texture2D(smoke,p*.64+vec2(.04,clock*.004)).a*.61+.39*l;
    float d=smoothstep(.01,.7,shape-.447+.472*edge);
    vec3 c=mix(vec3(.573,.682,.739),vec3(1.,.95,.863),clamp(.5+uv.y*.97+(l-.5)*.71,.0,1.));
    c*=mix(vec3(1.),vec3(.316,.463,.619),night);
    gl_FragColor=vec4(c,d*alpha*smoothstep(.0,.5,edge));}`})
 const clouds=new T.InstancedMesh(new T.PlaneGeometry(1,1),mist,banks.length)
 banks.forEach(([x,y,z,w,h,a],i)=>clouds.setMatrixAt(i,new T.Matrix4().makeScale(w,h,a).setPosition(x,y,z)))
 clouds.frustumCulled=false;clouds.renderOrder=1;scene.add(clouds)
 return (t,c)=>{clock.value=t;night.value=c*.5}
}
export function spray(scene){
 const count=550
 const g=new T.BufferGeometry(),a=new Float32Array(3*count)
 const random=seeded(48)
 for(let i=0;i<a.length;i++)a[i]=random()
 g.setAttribute('position',new T.BufferAttribute(a,3))
 const uniforms={time:{value:0},velocity:{value:0},h:{value:880}}
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`uniform float time,velocity,h;varying float alpha;void main(){
   float life=fract(time*(1.42+position.y)+position.z);
   float side=mod(float(gl_VertexID),2.)<.5?-1.:1.;
   float u=.14+(.51+position.y*1.38)*life;
   float y=.039+position.x*position.x*life*(1.-life)*3.368*velocity;
   vec4 q=modelViewMatrix*vec4(side*u,y,-1.16+life*(2.73+velocity*3.)+position.y*.9,1.);
   alpha=(1.-life)*velocity;
   gl_PointSize=clamp(h*(.005+.022*position.y*position.x)/max(.06,-q.z),.5,10.);gl_Position=projectionMatrix*q;
  }`,
  fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.814,.975,1.,(1.-smoothstep(.12,.5,length(gl_PointCoord-.5)))*alpha);}`})
 const water=new T.Points(g,m);scene.add(water);water.frustumCulled=false;water.renderOrder=2
 return (p,t,speed,yaw)=>{
  water.position.set(p.x,0,p.z);water.rotation.y=yaw
  const v=Math.min(1,1.6*speed)*Math.exp(-Math.max(0,p.y-1.1)*1.177)
  water.visible=v>.063
  uniforms.time.value=t;uniforms.velocity.value=v;uniforms.h.value=innerHeight
 }
}
