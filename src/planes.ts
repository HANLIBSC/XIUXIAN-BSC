import * as T from 'three'
import {fieldSize,fieldStep,planeGrid,planeFloor,planeHit,planeCeiling,planeMonuments,planeSites,planeCrags,stalactites} from './planeGround.js'
const {PI,sin,cos,hypot,min,max,abs}=Math,tau=2*PI
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const axis=V(0,1,0)
const seed=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
const tint=[0x50ffe1,0xff832e,0xa5baff]
const mist=[0x064561,0x271922,0x15162c]

// The material grain follows rock coordinates, including the sides of the
// cliffs. The refracted bands also illuminate the moving schools and palace.
const currents=`
float ridges(vec2 p,float t){
 vec2 a=p+vec2(.45*sin(1.61*p.y+t),.53*sin(1.38*p.x-t));
 float c=sin(1.4*a.x+sin(.7*p.y)+t*.3)+cos(1.6*a.y+.7*sin(a.x-t));
 return 1.-smoothstep(.0,.24,abs(c+.49*sin(a.x*2.+a.y*2.)));
}
`
function surface(material,i,grain,clock,mode=''){
 material.customProgramCacheKey=()=>`realm-${i}-${mode}`
 material.onBeforeCompile=s=>{
  s.uniforms.grainRock={value:grain};s.uniforms.localTime=clock
  s.vertexShader='varying vec3 localStone;\n'+s.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   localStone=(modelMatrix*
    #ifdef USE_INSTANCING
     instanceMatrix*
    #endif
    vec4(transformed,1.)).xyz;
  `)
  s.fragmentShader='varying vec3 localStone;uniform sampler2D grainRock;uniform float localTime;\n'+currents+
   s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 P=localStone;
    vec2 rockUV=(P.xz+vec2(.487,.794)*P.y)*.047;
    ${mode?`vec3 grit=texture2D(grainRock,rockUV).rgb;
    float veins=texture2D(grainRock,rockUV*3.72).b;
    diffuseColor.rgb*=.24+1.11*grit.b+.41*veins;`:''}
    ${mode==='floor'?`
    float margin=abs(P.x);
    float lane=(1.-smoothstep(7.2,8.1,margin))*smoothstep(-69.,-59.,P.z)*(1.-smoothstep(129.,141.,P.z));
    vec2 uvBlock=P.xz/vec2(2.52,2.);
    uvBlock.y+=floor(uvBlock.x)*.5;
    vec2 joint=abs(fract(uvBlock)-.5);
    float aa=clamp(fwidth(P.x)+fwidth(P.z),.018,.5);
    float tile=1.-smoothstep(.45-aa*.22,.49+aa*.22,max(joint.x,joint.y));
    float inlay=1.-smoothstep(.07,.125+aa,abs(margin-6.94));
    float dash=1.-smoothstep(.06,.16+aa,abs(margin-6.24));
    inlay+=dash*smoothstep(.14,.63,abs(sin(.7854*P.z)));
    diffuseColor.rgb*=mix(1.,.43+.79*tile+.12*veins,lane);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.58,.32,.076)*(.53+.81*grit.b),lane*inlay);`:''}
    ${i===0?`float tide=localTime*.68;
    vec2 q=P.xz*.34+P.y*vec2(.11,.16);
    float stripes=ridges(q*.82,tide)+.55*ridges(q*1.31,tide*.7);
    diffuseColor.rgb*=vec3(.58,.95,1.05)+stripes*vec3(.54,.78,.84);`:''}
   `).replace('#include <opaque_fragment>',`
    ${i===0?`float shaft=sin(P.x*.123+P.y*.061+P.z*.028+.45*sin(tide));
    float shimmer=.8+.2*cos(P.x*.43+tide);
    outgoingLight+=vec3(.04,.27,.34)*(.06+.20*stripes+pow(abs(shaft),8.)*.64*shimmer);`:''}
    ${i===1&&mode==='floor'?`float f=grit.b+veins*.55;
    float liquid=1.-smoothstep(-3.4,-1.25,P.y+f*1.15);
    float flow=ridges(rockUV*7.+vec2(.0,localTime*.53+f*.56),localTime*.39);
    vec3 melt=mix(vec3(1.35,.104,.006),vec3(5.,1.6,.051),flow+f*.28);
    outgoingLight+=liquid*melt+vec3(.42,.046,.001)*(1.-smoothstep(-3.,3.,P.y+f));`:''}
    ${i===2&&mode==='floor'?`float rift=1.-smoothstep(-37.,-19.,P.y);
    outgoingLight+=rift*vec3(.085,.091,.27)*(.44+grit.b*.81+sin(P.z*.133+localTime*.31)*.13);`:''}
    #include <opaque_fragment>
   `)
 }
 return material
}
function heavens(group,i,clock,grain){
 const shell=new T.SphereGeometry(1300,40,24)
 const material=new T.ShaderMaterial({
  uniforms:{sands:{value:grain},epoch:clock},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 direction;
   void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:currents+`
   uniform sampler2D sands;uniform float epoch;varying vec3 direction;
   float salt(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
   void main(){
    vec3 ray=normalize(direction);
    ${i===0?`
    vec2 p=ray.xz/max(.08,ray.y)*2.;
    float t=epoch*.32;
    vec2 ux=p*.4+vec2(t*.026,t*.041);
    float v=texture2D(sands,ux).b+texture2D(sands,ux*3.41+vec2(.0,t*.11)).b*.58;
    float wave=ridges(p*7.+v,t)+ridges(p*13.,t*1.74)*.43;
    float sun=pow(max(0.,dot(ray,normalize(vec3(-.37,.78,-.58)))),7.);
    vec3 col=mix(vec3(.003,.045,.096),vec3(.039,.61,.65)*(.2+.68*v+.44*wave),
       smoothstep(.01,.89,ray.y));
    col+=sun*vec3(.57,.93,.86)*(.34+.64*v+.36*wave);`:i===1?`
    vec3 col=vec3(.008,.004,.015)+vec3(.28,.046,.008)*pow(1.-abs(ray.y),25.);`:`
    vec2 uv=vec2(atan(ray.x,-ray.z),asin(ray.y))*vec2(.159155,.31831);
    float t=epoch*.001;
    float a=texture2D(sands,uv*vec2(3.,2.)+t).b;
    float b=texture2D(sands,uv*vec2(13.,7.)+a*.08-t).b;
    float wisps=texture2D(sands,uv*vec2(38.,21.)+b*.055+t).b;
    float belt=pow(max(.0,1.-abs(.16+ray.y+.34*ray.x+.1*ray.z+a*.21)),6.);
    vec3 col=vec3(.002,.003,.019)+belt*(.17+a*b+wisps*.35)*mix(vec3(.22,.07,.37),vec3(.021,.25,.44),a);
    vec2 cell=uv*vec2(1770.,885.);
    float stars=salt(floor(cell)),s=length(fract(cell)-.5);
    col+=vec3(.72,.82,1.)*(1.-smoothstep(.02,.29,s))*smoothstep(.96,1.,stars)*(.45+.18*cos(stars*720.+epoch));
    // Lit edge of a fractured planet, with a displaced belt of debris.
    vec3 axis=normalize(vec3(-.45,.30,-1.)),right=normalize(cross(axis,vec3(.0,1.,.0)));
    vec2 xy=vec2(dot(ray,right),dot(ray,cross(right,axis)))/.272;
    float r=length(xy);
    if(dot(ray,axis)>0.){
     float k=texture2D(sands,xy*.74+t).b;
     float fractures=sin(xy.x*12.+xy.y*6.+k*.86)+.35*sin(14.*xy.y+1.11*k);
     float g=1.-smoothstep(.012,.058,abs(fractures));
     float light=max(.0,dot(vec3(xy,sqrt(max(.0,1.-r*r))),normalize(vec3(.94,.34,-.21))));
     vec3 moon=vec3(.023,.015,.045)+light*vec3(.54,.59,.77)*(.31+1.33*k)+g*vec3(.73,.21,.056)*.64;
     col=mix(moon,col,smoothstep(.987,1.006,r+.042*k));
     col+=vec3(.28,.58,1.)*(.24+light)*exp(-abs(r-1.)*22.);
     float orbit=length(vec2(xy.x,(xy.y-xy.x*.24)*4.8));
     if(xy.y<xy.x*.24||r>1.)col+=vec3(.48,.33,.18)*smoothstep(1.22,1.35,orbit)*(1.-smoothstep(1.47,1.63,orbit))*(.65+.35*sin(orbit*126.));
    }`}
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const sky=new T.Mesh(shell,material)
 sky.frustumCulled=false;sky.renderOrder=-10;group.add(sky)
 return sky
}
function nimbus(){
 const pixels=new Uint8Array(64*64*4)
 for(let j=0;j<64*64;j++){
  const r=hypot(j%64-31.5,Math.floor(j/64)-31.5)/32
  pixels.set([255,255,255,255*max(0,1-r)**3],j*4)
 }
 const map=new T.DataTexture(pixels,64,64)
 map.magFilter=T.LinearFilter;map.needsUpdate=true;return map
}
function realm(i,ensemble,stone,env,map){
 const root=new T.Group(),clock={value:0},random=seed(1191+83*i)
 const sky=heavens(root,i,clock,stone)
 const updates=[]
 const put=(o,x,y,z)=>{o.position.set(x,y,z);root.add(o);return o}
 const mesh=(g,m,x=0,y=0,z=0)=>put(new T.Mesh(g,m),x,y,z)
 const glow=(x,y,z,w,c,opacity=.77)=>{
  const mat=new T.SpriteMaterial({map,color:c,blending:T.AdditiveBlending,opacity,transparent:true,depthWrite:false,fog:false})
  const s=put(new T.Sprite(mat),x,y,z);s.scale.set(w,w,1);return s
 }
 const basic=c=>new T.MeshBasicMaterial({color:c})
 const gold=surface(new T.MeshStandardMaterial({color:0xe4b368,metalness:.74,roughness:.36,envMap:env,envMapIntensity:1.16}),i,stone,clock)
 const turquoise=surface(new T.MeshStandardMaterial({color:0x34606a,metalness:.35,roughness:.45,envMap:env}),i,stone,clock,'rock')
 const rock=surface(new T.MeshStandardMaterial({color:[0x699d9c,0x64596b,0x5a5268][i],roughness:.83}),i,stone,clock,'rock')
 const terrain=surface(new T.MeshStandardMaterial({color:[0x869e8f,0x675261,0x4c475f][i],roughness:.76}),i,stone,clock,'floor')
 put(new T.DirectionalLight([0xc0f7ff,0xffc394,0xffe4c4][i],[3.18,1.68,3.47][i]),-59,88,37)
 put(new T.HemisphereLight([0xb0e8ed,0x9996d8,0xbabaff][i],[0x135776,0xcd3a0f,0x513891][i],1.19),0,0,0)
 put(new T.DirectionalLight([0x3ddffb,0x8ac6ff,0x7b9fff][i],2.18),66,32,-79)
 const energy=put(new T.PointLight(tint[i],1250,76),0,17,-43)
 const field=new T.PlaneGeometry(fieldSize,fieldSize,fieldSize/fieldStep,fieldSize/fieldStep).rotateX(-PI/2)
 const heights=planeGrid(i),pos=field.attributes.position
 for(let j=0;j<pos.count;j++)pos.setY(j,heights[j])
 // Bake contact under the feet of monuments and rocks into the same
 // surface as the relief. It cannot drift or fight the depth buffer.
 const side=fieldSize/fieldStep+1,shade=new Float32Array(pos.count*3).fill(1)
 function occlude(x,z,rx,rz){
  const u=(x+fieldSize/2)/fieldStep,v=(z+fieldSize/2)/fieldStep
  for(let a=max(0,Math.floor(u-rx));a<min(side,u+rx+1);a++){
   for(let b=max(0,Math.floor(v-rz));b<min(side,v+rz+1);b++){
    const ds=((a-u)*fieldStep/rx)**2+((b-v)*fieldStep/rz)**2
    const id=(b*side+a)*3
    const c=min(shade[id],1-.75*max(0,1-ds*.61)**2)
    shade[id]=shade[id+1]=shade[id+2]=c
   }
  }
 }
 for(const [,x,z,w,,d] of planeMonuments[i])occlude(x,z,w*.75,d*.78)
 for(const [x,z,r] of planeCrags[i])occlude(x,z,r*1.39,r*1.44)
 field.setAttribute('color',new T.BufferAttribute(shade,3))
 terrain.vertexColors=true
 field.computeVertexNormals()
 mesh(field,terrain).name=['海底沙垄','熔脉','碎月台'][i]
 if(i===1){
  const roof=new T.PlaneGeometry(fieldSize,fieldSize,144,144).rotateX(PI/2),points=roof.attributes.position
  for(let j=0;j<points.count;j++)points.setY(j,planeCeiling(i,points.getX(j),points.getZ(j)))
  roof.computeVertexNormals();mesh(roof,rock)
 }
 // Group small shapes by material and geometry. No per-frame rebuilds.
 const groups=new Map(),dummy=new T.Object3D()
 function inst(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0,c=0xffffff){
  const key=g.id+'/'+m.id
  if(!groups.has(key))groups.set(key,{g,m,items:[]})
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix()
  groups.get(key).items.push([dummy.matrix.clone(),new T.Color(c)])
 }
 const block=new T.BoxGeometry(),disc=new T.CylinderGeometry(1,1,1,40),pebble=new T.IcosahedronGeometry(1,1)
 const shard=new T.CylinderGeometry(.43,1,1,6),glint=new T.OctahedronGeometry(1),branch=new T.CylinderGeometry(.41,1,1,5)
 const lit=basic(tint[i]),gleam=basic(0xffdb86)
 const crystals=new T.MeshStandardMaterial({color:0x60bed9,emissive:0x086d97,metalness:.41,roughness:.21,envMap:env,flatShading:true})
 for(let j=0;j<pebble.attributes.position.count;j++){
  const a=pebble.attributes.position,x=a.getX(j),y=a.getY(j),z=a.getZ(j),k=.92+.126*sin(7*x+4*z+1.96*y)
  a.setXYZ(j,x*k,y*k,z*k)
 }
 pebble.computeVertexNormals()
 for(const [x,z,r,h] of planeCrags[i]){
  const y=planeFloor(i,x,z)
  for(let n=0;n<7;n++){
   const a=n*tau/6,v=n===0?0:r*.54,w=r*(n===0?.58:.34),height=h*(n===0?1:.38+random()*.44)
   const X=x+v*sin(a),Z=z+v*cos(a)
   inst(pebble,rock,X,y+height*.28-3,Z,w,height*.65+4,w,.012,a,.025,random()<.5?0xb2b8b9:0xffffff)
   if(i===1&&n<3){
    const H=height*.74
    inst(shard,crystals,X+w*.45,y+height*.61,Z+w*.35,w*.32,H,w*.32,.033,a,-.02)
    inst(glint,crystals,X+w*.45,y+height*.98,Z+w*.35,w*.19,w*.53,w*.19)
    inst(glint,lit,X+w*.45,y+height*.86,Z+w*.35,w*.23,H*.17,w*.23)
   }
  }
  if(i===1&&hypot(x,z)>216){
   const h=16+random()*55
   inst(shard,rock,x,125-h*.42,z,r,h+22,r,PI)
  }
 }
 for(const [id,x,z,w,h,d,yaw] of planeMonuments[i]){
  const y=planeFloor(i,x,z)
  const low=id==='Pillar'||abs(x)>69
  const asset=(low&&ensemble.get(id+'Low'))||ensemble.get(id)
  if(!asset)continue
  const g=asset.geometry
  g.computeBoundingBox()
  const dim=g.boundingBox.getSize(V()),mid=g.boundingBox.getCenter(V())
  const mat=surface(asset.material.clone(),i,stone,clock)
  mat.envMap=env;mat.envMapIntensity=.78;mat.roughness=.83;mat.side=T.DoubleSide
  const base=put(new T.Group(),x,y-.1,z)
  base.name=id;base.rotation.y=yaw;base.scale.set(w/dim.x,h/dim.y,d/dim.z)
  const item=new T.Mesh(g,mat)
  item.position.set(-mid.x,-g.boundingBox.min.y,-mid.z);base.add(item)
  for(const [k,dy,material] of [[1,-.7,turquoise],[1.02,-.24,gold],[.96,-1.3,rock]]){
   inst(disc,material,x,y+dy,z,w*.52*k,dy===-.24?.17:1.04,d*.54*k,0,yaw)
  }
  // Coiled, tapering guardians on the four approaches to the water palace.
  if(!i&&id==='Pillar'){
   const s=x<0?1:-1
   const path=u=>V(x+s*(w*.38+1.56)*sin(u*12.96),y+h*(.078+.718*u),z+(w*.38+1.56)*cos(u*12.96))
   for(let j=0;j<=105;j++){
    const u=j/105,p=path(u),g=.19+1.13*Math.sqrt(u),a=u*12.96*s
    inst(pebble,turquoise,p.x,p.y,p.z,g*1.21,g*1.18,g,0,a)
    inst(glint,gold,p.x+sin(a)*g,p.y+g*.67,p.z+cos(a)*g,g*.48,g,g*.67,0,a,s*.51)
   }
   const p=path(1)
   inst(pebble,turquoise,p.x,p.y,p.z,2.16,1.89,1.65)
   inst(pebble,gold,p.x+s*1.23,p.y-.39,p.z+.93,1.92,.75,1.26)
   for(const j of [-1,1]){
    inst(glint,gold,p.x-s*.55,p.y+1.83,p.z+j, .32,2.39,.33,0,0,s*1.03)
    inst(pebble,lit,p.x+s*.94,p.y+.33,p.z+j*1.29,.49,.34,.4)
   }
  }
 }
 function ring(x,y,z,r,w,m,a=0,b=0,c=0,start=tau){
  const piece=mesh(new T.TorusGeometry(r,w,8,max(32,Math.round(112*start/tau)),start),m,x,y,z)
  piece.rotation.set(a,b,c,'YXZ');return piece
 }
 // Waymarks: open disks, inlaid copper ticks and a drifting bead. The
 // luminous central aperture is deliberately free for a sword pass.
 for(const [j,{x,y,z,name}] of planeSites(i).entries()){
  const r=j?4.9:7.9,turn=j===1?1.32:j===2?-1.11:0
  const emblem=ring(x,y,z,r,.18,gold,0,turn);emblem.name=name
  ring(x,y,z,r*.926,.043,lit,0,turn)
  const arc=ring(x,y,z,r*1.092,.063,gleam,0,turn,.19,tau*.64)
  const pearl=mesh(new T.IcosahedronGeometry(j?.78:1.14,2),lit,x,y,z)
  const aura=glow(x,y,z,r*2.51,tint[i])
  for(let n=0;n<48;n++){
   const a=n*tau/48,size=n%6?.145:.61,t=r+size*.67
   inst(block,n%6?gold:gleam,x+t*cos(a)*cos(turn),y+t*sin(a),z-t*cos(a)*sin(turn),size*1.88,.102+size*.27,.19,0,turn,a)
  }
  ring(x,.14,z,r*.91,.068,gold,PI*.5)
  ring(x,.13,z,r*.7,.054,lit,PI*.5)
  for(let n=0;n<12;n++){
   const a=n*tau/12
   inst(block,gold,x+r*.8*sin(a),.09,z+r*.8*cos(a),.35,.16,r*.12,0,a)
  }
  updates.push(t=>{
   aura.position.y=pearl.position.y=y+.41*sin(t*1.15+j)
   arc.rotation.z=t*.25+j
   aura.material.opacity=.71+.125*sin(t*1.74)
  })
 }

 if(i===0){
  const red=surface(new T.MeshStandardMaterial({roughness:.87}),i,stone,clock)
  // Staghorn coral branches share their joint positions. No billboard planes.
  function grow(p,angle,az,h,n,c){
   const tip=p.clone().add(V(cos(az)*sin(angle),cos(angle),sin(az)*sin(angle)).multiplyScalar(h))
   const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(axis,tip.clone().sub(p).normalize()),'YXZ')
   const mid=p.clone().lerp(tip,.5)
   inst(branch,red,mid.x,mid.y,mid.z,h*.127,h*1.17,h*.129,rot.x,rot.y,rot.z,c)
   if(n>0)for(const s of [-1,1])grow(tip,angle*.56+s*(.24+.57*random()),az+.47*(random()-.5),h*(.52+.28*random()),n-1,c)
  }
  for(let n=0;n<172;n++){
   const x=(n%2?1:-1)*(13+random()**1.89*137),z=random()*266-119
   const y=planeFloor(i,x,z)
   if(planeHit(i,x,y,z))continue
   const c=[0xfe663f,0xdc9d58,0x80d5b2,0xaf4152][n%4]
   grow(V(x,y-.14,z),random()-.5,random()*3,.54+random()*.97,4,c)
  }
  // School silhouettes have a lateral line, forked tail and dorsal fins.
  const fish=new T.SphereGeometry(1,12,6)
  const body=fish.attributes.position
  for(let j=0;j<body.count;j++){
   const x=body.getX(j),k=.78+.38*x
   body.setXYZ(j,x,.36*k*body.getY(j),.16*k*body.getZ(j))
  }
  fish.computeVertexNormals()
  const fin=new T.BufferGeometry()
  fin.setAttribute('position',new T.Float32BufferAttribute([
   -.59,.0,0,-1.27,.37,0,-1.17,.0,0, -.59,.0,0,-1.17,.0,0,-1.27,-.37,0,
   .23,.16,0,-.46,.46,0,-.45,.10,0,.13,-.05,0,-.49,-.11,.34,-.27,.08,0
  ],3));fin.computeVertexNormals()
  const fishMat=surface(new T.MeshStandardMaterial({roughness:.31,metalness:.56,envMap:env,side:T.DoubleSide}),i,stone,clock)
  fishMat.onBeforeCompile=((setup)=>s=>{
   setup(s)
   s.vertexShader='uniform float localTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed.z+=max(.0,-position.x)*.23*sin(localTime*6.24+position.x*2.+float(gl_InstanceID)*.6);`)
  })(fishMat.onBeforeCompile)
  fishMat.customProgramCacheKey=()=>'fins'
  const count=204
  const school=[fish,fin].map(g=>put(new T.InstancedMesh(g,fishMat,count),0,0,0))
  for(const [j,f] of school.entries()){
   f.frustumCulled=false
   for(let k=0;k<count;k++)f.setColorAt(k,new T.Color(j?0xffad55:[0x77cbd7,0xf1bd68,0x85afd8,0xc2e3ca][k%4]))
  }
  updates.push((t,p,low)=>{
   const size=low?108:count
   for(let k=0;k<size;k++){
    const s=k%3,v=t*.112+s*2.12+sin(k*7.81)*.32,r=[33,46,71][s]+8*sin(k*4.7)
    const z=[78,-28,29][s]+r*.62*cos(v),y=[15,26,33][s]+3.18*sin(k*1.51)+1.24*sin(v*7.+.38*k)
    dummy.position.set(r*sin(v),y,z)
    dummy.rotation.set(0,Math.atan2(.62*sin(v),cos(v)),.09*sin(k+v*7),'YXZ')
    dummy.scale.setScalar(.38+.32*(.5+.5*cos(k*2.4)));dummy.updateMatrix()
    for(const f of school)f.setMatrixAt(k,dummy.matrix)
   }
   for(const f of school){f.count=size;f.instanceMatrix.needsUpdate=true}
  })
  // Suspended shafts break up at the surface, fading out before the floor.
  const beam=new T.ShaderMaterial({uniforms:{now:clock},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;uniform float now;
    void main(){float a=pow(max(0.,sin(st.x*3.14159)),1.65)*smoothstep(.0,.75,st.y);
    a*=.55+.38*sin(st.x*22.+.34*now);
    gl_FragColor=vec4(.31,.89,.92,a*.18);}`})
  for(let n=0;n<12;n++){
   const b=mesh(new T.PlaneGeometry(7+random()*23,153),beam,(random()-.5)*216,68,100-244*random())
   b.rotation.z=.42
  }
 }
 if(i===1){
  // Furnace, torn mineral columns and distant curtains of stalactites.
  glow(0,60,-101,92,0xff6917,.78)
  put(new T.PointLight(0xff6b16,4680,103),0,63,-78)
  for(const [x,y,z,w,h] of stalactites)inst(shard,rock,x,y,z,w,h,w,PI,x)
  for(const s of [-1,1]){
   const x=s*48
   put(new T.PointLight(0xff6123,1483,64),x,5,43)
   for(let j=0;j<21;j++){
    const z=139-j*12,X=s*(42+12*cos(.044*z))-11*(cos(z*.057)+.51*sin(z*.119+x*.02))
    if(planeFloor(i,X,z)<-3)glow(X,-1,z,25,0xff692f,.71)
   }
  }
 }
 if(i===2){
  // A shattered armillary rises behind the mechanical orrery. Broken
  // masonry and counterweights orbit the planet beyond the playable rim.
  for(let k=0;k<3;k++){
   const r=134+k*8
   const line=ring(0,48,-337,r,k===0?.89:.26,k===1?lit:gold,.16,-.22,k*2.2,4.63)
   updates.push(t=>{line.rotation.z=k*2.2+t*.023*(k-1)})
  }
  for(let n=0;n<106;n++){
   const a=tau*n/106
   if(n%21>16||random()>.89)continue
   const r=138+random()*3,h=5+random()*8
   inst(block,rock,r*cos(a),51+r*sin(a),-337+random()*7,7,h,11,0,.08,a)
   inst(block,gold,(r+3.7)*cos(a),51+(r+3.7)*sin(a),-337+random()*3,.67,h,13,0,0,a)
  }
  for(let n=0;n<280;n++){
   const angle=random()*tau,r=311+random()*170,w=1+17*random()**3
   inst(pebble,rock,r*cos(angle),-66+175*sin(angle*3.1)+random()*131,r*sin(angle),w,w*.74,w*1.9,angle,n)
  }
  // Thin light lattices give the edge a visible boundary against the void.
  for(const y of [1,4,38,101])ring(0,y,0,246,.16,lit,PI*.5)
 }
 for(const {g,m,items} of groups.values()){
  const set=put(new T.InstancedMesh(g,m,items.length),0,0,0)
  items.forEach(([matrix,col],j)=>{set.setMatrixAt(j,matrix);set.setColorAt(j,col)})
 }
 const motes=new T.BufferGeometry(),dust=new Float32Array(3*(i===2?7200:2200))
 for(let j=0;j<dust.length;j+=3){
  const x=(random()-.5)*384,z=(random()-.5)*384
  dust[j]=x;dust[j+1]=random()*106;dust[j+2]=z
 }
 motes.setAttribute('position',new T.BufferAttribute(dust,3))
 const sparks=new T.PointsMaterial({map,color:tint[i],transparent:true,size:i===2?.46:.61,
  blending:T.AdditiveBlending,depthWrite:false,opacity:.84})
 sparks.onBeforeCompile=s=>{
  s.uniforms.seconds=clock
  s.vertexShader='uniform float seconds;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed.y=mod(position.y+seconds*${i===1?'3.29':'1.02'},110.);
   transformed.x+=sin(seconds*.39+position.z)*1.77;
  `)
 }
 root.add(new T.Points(motes,sparks))
 return {root,update(t,p,camera,low){
  clock.value=t;sky.position.copy(camera.position)
  energy.intensity=1150+145*sin(t*1.37)
  for(const step of updates)step(t,p,low)
 }}
}

export function createPlanes(ensemble,stone,env){
 const scene=new T.Scene(),zones=[],map=nimbus()
 scene.name='三境'
 let previous=-1
 return {scene,update(index,t,p,camera,low=false){
  if(index!==previous){
   if(previous>=0)zones[previous].root.visible=false
   if(!zones[index]){
    zones[index]=realm(index,ensemble,stone,env,map)
    scene.add(zones[index].root)
   }
   zones[index].root.visible=true
   scene.background=new T.Color(mist[index])
   scene.fog=new T.FogExp2(mist[index],[.0092,.006,.0011][index])
   previous=index
  }
  zones[index].update(t,p,camera,low)
 }}
}
