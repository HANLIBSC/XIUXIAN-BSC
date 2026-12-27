import * as T from 'three'
import {wings,bridgeLevel,districts,outerCourts,courtyards,courtTrees} from './citadel.js'
import {clamp} from './land.js'
import {seeded} from './valley'
import {menagerie,pulsePose} from './kun'
const {PI,sin,cos,abs,pow,hypot}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),TAU=PI*2
export function palace(scene,ensemble,part,glow,stone,environment){
 const capital=new T.Group(),regalia=new T.Group(),lighting=new T.Group()
 capital.name='太微宫';scene.add(capital);capital.add(regalia,lighting)
 const rng=seeded(12876)
 const lods=[],pools=new Map(),fires=[],chimes=[],floaters=[],standards=[],touches=[],texture=[]
 const dusk={value:0},bells={value:0},time={value:0}
 const geometry=[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,12),new T.SphereGeometry(.5,12,8),new T.CylinderGeometry(.32,.5,1,8)]
 const M=new T.MeshStandardMaterial({roughness:.768,metalness:.146,envMap:environment,envMapIntensity:.095})
 M.onBeforeCompile=s=>{
  s.uniforms.marble={value:stone}
  s.vertexShader='varying vec3 worldSurface;\n'+s.vertexShader.replace('#include <project_vertex>','worldSurface=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
  s.fragmentShader='uniform sampler2D marble; varying vec3 worldSurface;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=worldSurface.xz+vec2(.132,.893)*worldSurface.y;
    vec3 s=texture2D(marble,p*.162).rgb;
    diffuseColor.rgb*=.64+.75*s.b;`)
 }
 const G=new T.MeshStandardMaterial({metalness:.73,roughness:.307,envMap:environment,envMapIntensity:.633})
 const L=new T.MeshBasicMaterial({color:0xffda9d})
 const gold=0xcf993e,leaf=0xf7d693,ink=0x27434b,slate=0x627575,clay=0x821f10,milk=0xe1dac8,stoneC=0x949f9c
 function unit(i,x,y,z,w,h,d,c,rot=0,tilt=0,roll=0,m=M){
  const id=i*4+(m===M?0:m===G?1:2)
  if(!pools.has(id))pools.set(id,{geo:geometry[i],material:m,items:[]})
  pools.get(id).items.push([new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(tilt,rot,roll,'YXZ')),V(w,h,d)),new T.Color(c)])
 }
 const box=(x,y,z,w,h,d,c,rot=0,tilt=0,roll=0)=>unit(0,x,y,z,w,h,d,c,rot,tilt,roll,c===gold||c===leaf?G:M)
 const col=(x,y,z,r,h,c)=>unit(1,x,y,z,2*r,h,2*r,c,0,0,0,c===gold||c===leaf?G:M)
 const orb=(x,y,z,r,c=leaf)=>unit(2,x,y,z,2*r,2.1*r,2*r,c,0,0,0,c===leaf?L:G)
 const names=['Hall','Tower','Pillar','Bell','Lion','Gate','Head','Ship','Vault']
 // Ambient occlusion painted in the original textures, with light for red lattice panels at dusk.
 for(const name of names)for(const tail of ['','Low']){
  const o=ensemble.get(name+tail);if(!o)continue
  const m=o.material
  if(texture.includes(m))continue
  texture.push(m);m.envMap=environment;m.envMapIntensity=name==='Head'||name==='Lion'?.61:.24
  m.map.anisotropy=4;m.side=T.DoubleSide;m.forceSinglePass=true
  m.onBeforeCompile=s=>{
   s.uniforms.night=dusk;s.uniforms.bells=bells
   s.fragmentShader='uniform float night,bells;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    vec3 t=diffuseColor.rgb;
    float warm=smoothstep(.027,.184,t.r-t.b)*smoothstep(.07,.3,t.g)*smoothstep(.058,.26,t.r);
    totalEmissiveRadiance+=vec3(1.,.429,.084)*warm*(.033+.63*night+.132*bells);
   `)
  }
 }
 // A footprint shadow also anchors the outlying courts to the cloud rim.
 const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=96
 const ctx=shadeCanvas.getContext('2d'),r=ctx.createRadialGradient(48,48,2,48,48,48)
 r.addColorStop(0,'rgba(8,16,26,.92)');r.addColorStop(.48,'rgba(6,20,30,.7)');r.addColorStop(1,'rgba(1,10,25,0)')
 ctx.fillStyle=r;ctx.fillRect(0,0,96,96)
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
 const baseG=new T.PlaneGeometry(1,1).rotateX(-PI/2)
 function shadow(x,y,z,w,d){
  const o=new T.Mesh(baseG,shade);o.position.set(x+.04*w,y+.055,z+.073*d);o.scale.set(w*1.64,1,d*1.59);o.renderOrder=-8;capital.add(o)
 }
 function house(id,x,y,z,w,rot=0,vertical=1,depth=1,rich=true){
  const ref=ensemble.get(id)
  if(!ref)return new T.Group()
  const g=ref.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  let size=g.boundingBox.getSize(V()),k=w/size.x
  const root=new T.Group(),pivot=new T.Group()
  root.position.set(x,y,z);root.rotation.y=rot;root.name=id+'-'+lods.length
  capital.add(root);root.add(pivot)
  pivot.scale.set(k,k*vertical,k*depth)
  const mid=g.boundingBox.getCenter(V())
  let hi=ref.clone(),lo=ensemble.get(id+'Low').clone()
  hi.position.set(-mid.x,-g.boundingBox.min.y,-mid.z);lo.position.copy(hi.position)
  hi.userData.managedShadow=true
  pivot.add(hi,lo);lods.push({root,hi,lo,w,rich,id})
  if(id!=='Head'&&id!=='Ship')shadow(x,y,z,w,Math.min(w,size.z*k*depth))
  if(id==='Head')touches.push([root,k])
  if(['Pillar','Tower','Bell','Vault','Gate'].includes(id)){
   const h=size.y*k*vertical
   const halo=glow(V(0,h+.25,0),Math.min(w*.68,9),0xffbc54,.41,root)
   fires.push(halo)
  }
  if(['Hall','Tower','Pillar','Gate','Vault'].includes(id)&&rich){
   const frame=new T.Group();root.add(frame)
   frame.name='宫灯'
   for(const side of [-1,1]){
    const chain=new T.Group();frame.add(chain)
    const H=size.y*k*vertical
    const dimensions=({Pillar:[.392,.161,.837],Hall:[.404,.382,.451],Tower:[.338,.296,.164],Gate:[.31,.329,.486],Vault:[.393,.405,.516]})[id]
    chain.position.set(side*w*dimensions[0],H*dimensions[2],size.z*k*depth*dimensions[1])
    const sf=clamp(w*.033,.198,1.06)
    const lantern=new T.Mesh(new T.SphereGeometry(.328,12,7),new T.MeshStandardMaterial({color:0xa20c04,emissive:0xfa4306,emissiveIntensity:.72}))
    lantern.scale.y=1.53;lantern.position.y=-1.06;chain.add(lantern)
    const pendant=new T.Mesh(new T.CylinderGeometry(.017,.042,2.24,6),new T.MeshStandardMaterial({color:0xb54716}))
    pendant.position.y=-1.02;chain.add(pendant)
    chain.scale.setScalar(sf);chimes.push({chain,root,lantern})
   }
  }
  return root
 }
 function rail(x,y,z,n,spacing,dir=0){
  for(let k=0;k<=n;k++){
   const a=x+k*spacing*cos(dir),b=z-k*spacing*sin(dir)
   box(a,y+.59,b,.31,1.18,.31,stoneC,dir)
   box(a,y+1.17,b,.43,.16,.43,milk,dir)
   col(a,y+1.31,b,.145,.185,gold);orb(a,y+1.456,b,.124,leaf)
   if(k===n)break
   const X=a+spacing*.5*cos(dir),Z=b-spacing*.5*sin(dir)
   for(const h of [.185,.974])box(X,y+h,Z,spacing,.155,.205,milk,dir)
   box(X,y+.58,Z,spacing-.25,.63,.097,slate,dir)
   box(X,y+.598,Z,.311,.311,.136,gold,dir,0,.785)
   box(X,y+.598,Z,.21,.21,.142,ink,dir,0,.785)
  }
 }
 function floor(x,y,z,w,d,h,high=false){
  // Only the paving reaches walk height y. End the dark support at the
  // underside of the slab, keeping the bottom at y-h and the rim intact.
  const slab=.36
  box(x,y-(h+slab)*.5,z,w-.92,h-slab,d-.92,ink)
  box(x,y-slab*.5,z,w,slab,d,milk)
  for(const [v,e,sz,c] of [[-.46,.21,.21,gold],[-.884,.69,-.27,slate],[-1.32,.246,-.51,stoneC],[-1.56,.179,-.41,gold],[-h+.21,.4,-.657,stoneC],[-h+.54,.114,-.63,gold]])box(x,y+v,z,w+sz,e,d+sz,c)
  const num=Math.round(w/3.11),space=(w-1.72)/num
  for(let k=0;k<=num;k++){
   const px=x+k*space-(w-1.72)*.5
   col(px,y-h*.5,z+d*.5-.36,.242,h-.34,high?milk:stoneC)
   for(const a of [1.76,h-.61])col(px,y-a,z+d*.5-.36,.323,.317,gold)
   if(high&&k<num){
    box(px+space*.5,y-h*.55,z+d*.5-.457,space-.39,h*.48,.146,clay)
    for(let j=0;j<5;j++)box(px+space*(.21+.144*j),y-h*.553,z+d*.5-.345,.094,h*.464,.096,gold)
   }
  }
 }
 function torch(x,y,z,k=1){
  col(x,y+1.64*k,z,.103*k,3.28*k,ink)
  for(const [h,r,c]of [[.26,.32,stoneC],[.57,.21,gold],[3.2,.25,gold],[3.31,.337,slate],[4.16,.415,gold]])col(x,y+h*k,z,r*k,.166*k,c)
  unit(1,x,y+3.759*k,z,.577*k,.794*k,.577*k,0xff8641,0,0,0,L)
  unit(3,x,y+4.32*k,z,1.29*k,.28*k,1.29*k,ink)
  orb(x,y+4.57*k,z,.119*k,gold)
 }
 // The drum is in five rising courts, looking down the 156-metre imperial way.
 floor(309,142,-389,93,77,10.1,true)
 floor(309,145,-397,79,62,4.1)
 floor(309,148,-406,74,55,4.3)
 for(let i=0;i<30;i++){
  const j=i%15,z=-357.62-j*.61-Math.floor(i/15)*12.5,y=142+i*.2
  for(const s of [-1,1]){
   box(309+s*5.74,y+.084,z,7.25,.235,.69,i%2?0xacb9b8:0xc6ceca)
   box(309+s*5.74,y+.148,z+.323,7.31,.067,.068,milk)
   box(309+s*9.47,y+.31,z,.39,.60,.689,milk)
   if(j%3===0){col(309+s*9.47,y+.89,z,.19,1.04,stoneC);orb(309+s*9.47,y+1.48,z,.176,leaf)}
  }
  box(309,y-.12,z,4.38,.563,.69,ink)
  box(309,y+.17,z,1.4,.05,.132,gold,0,0,0)
  for(let k of [-1,1])box(309+k*2.11,y+.226,z,.14,.118,.714,gold)
 }
 // Three terraces frame the great hall. Keep the open lantern altar at z=-354.
 house('Hall',309,147.91,-404.5,78,0,.93,.817)
 for(const s of [-1,1]){
  rail(s<0?263:321,142,-350.74,14,2.43)
  rail(309+45.94*s,142,-351,24,3.13,PI*.5)
  house('Lion',309+7.36*s,142,-354.3,2.89,-s*.11)
  house('Pillar',309+s*13,142,-355.7,5.83)
  rail(309+s*22,145,-366.23,5,s*3.13)
  for(let i=0;i<4;i++){
   torch(309+s*10.12,142+(i>1?3:0),-356.8-i*5.56,1.17)
   torch(309+s*(17.33+i*4.8),145,-367.67,.851)
  }
  for(let j=0;j<3;j++)torch(309+s*43.7,142,-384-15*j,.78)
 }
 for(let i=0;i<6;i++){
  const [x,y,z,w,d]=wings[i],s=x>309?1:-1
  if(i>=2){
   house(i<4?'Hall':'Bell',x,y+.04,z-(i<4?4.88:1.22),i<4?32:13.8,-s*.24)
   if(i<4)for(let j of [-1,1])house('Pillar',x+j*13.7,y+.035,z+9.4,5.31,-s*.14)
   else for(let j of [-1,1])house('Lion',x+j*6.1,y+.064,z+8.41,1.996,-s*.46)
  }
  const depth=i<2?23:i<4?26:16
  house('Head',x,y-4.72,z+depth-3.09,3.12,0,1,.89)
 }
 for(const s of [-1,1]){
  for(const z of [-203,-267,-309,-344]){
   const y=bridgeLevel(z)
   house('Pillar',309+s*5.07,y-.07,z,z===-203?3.46:2.51)
  }
  for(const z of [-251,-326])house('Lion',309+s*4,bridgeLevel(z),z,1.36,-.276*s)
 }
 // A high open gate and two smaller lateral courts. These supports are full 3D all the way around.
 function gate(z,w){
  let h=bridgeLevel(z)
  for(const s of [-1,1]){
   floor(309+s*w*.318,h-.142,z,w*.43,w*.293,6.55)
   torch(309+s*w*.502,h-.106,z,1.19)
  }
  house('Gate',309,h-.323,z,w,0,1,.97)
 }
 gate(-315,38)
 // The court plan is shared by doorways, ground clearance, mist and
 // drawing. Keep a single roof on each inhabited outlying terrace.
 for(const [x,y,z,w,d,k,r,dz,kind] of outerCourts){
  const s=Math.sign(x-309),south=z> -212,north=z< -520
  floor(x,y,z,w,d,south?12:north?27:19+(y-152)*.3077,!south&&!north)
  if(kind==='Garden')continue
  house(kind,x,y,z+dz,k,-s*(north?.17:.27),north?(kind==='Tower'?1.26:1):south?1.16:1,north?.918:south?.91:.884,!south&&!north)
  if(!north&&!south)for(const j of [-1,1])torch(x+14*j,y,z+13,1.24)
 }
 const vault=ensemble.has('Vault')
 floor(309,173,-487,111,50,26,true)
 house(vault?'Vault':'Hall',309,173,-487,84,0,.958,.876)
 // Shallow jade mirror courts. Inlaid rings and crossing stones are
 // below ankle height. A single surface carries the water and rings
 // so there are no stacked, near-coplanar disks at flying distance.
 const pond=new T.MeshStandardMaterial({color:0x225961,envMap:environment,envMapIntensity:.84,
  roughness:.165,metalness:.32})
 pond.onBeforeCompile=shader=>{
  shader.uniforms.jadeTime=time
  shader.vertexShader='varying vec3 basin;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n basin=position;')
  shader.fragmentShader='uniform float jadeTime;varying vec3 basin;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 d=basin.xz-vec2(-.14,.18);
   float swell=.036*cos(length(d)*48.-jadeTime*2.6)+.014*sin(d.y*107.+jadeTime*2.);
   float distToCenter=length(basin.xz);
   float aa=max(.001,fwidth(distToCenter)*.55);
   float rim=smoothstep(.44-aa,.44+aa,distToCenter);
   float gilt=smoothstep(.462-aa,.462+aa,distToCenter)-smoothstep(.476-aa,.476+aa,distToCenter);
   normal=normalize(normal+(1.-rim)*mat3(viewMatrix)*vec3(swell*d.x,0.,swell*d.y));
   diffuseColor.rgb*=.89+.23*smoothstep(.12,.43,distToCenter)+.9*swell;
   vec3 border=mix(vec3(.12,.18,.18),vec3(.02,.055,.07),smoothstep(.46,.48,distToCenter));
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(border,vec3(.63,.32,.05),gilt),rim);
   roughnessFactor=mix(roughnessFactor,.71-.4*gilt,rim);
   metalnessFactor=mix(metalnessFactor,.13+.60*gilt,rim);
  `)
 }
 const basins=new T.InstancedMesh(new T.CylinderGeometry(.5,.5,1,48),pond,courtyards.length)
 basins.name='照月池';capital.add(basins)
 for(const [i,[x,y,z,w,d]] of courtyards.entries()){
  const size=Math.min(w,d)*(.43+.068*sin(i*2.4))
  basins.setMatrixAt(i,new T.Matrix4().makeScale(size+.91,.154,size+.91).setPosition(x,y+.057,z))
  for(let j=-3;j<=3;j++){
   const t=j/3,a=i%2?.21:-.34
   box(x+t*(size*.56),y+.154,z+a*size*.26*cos(t*3),size*.131,.15,1.29,j%2?stoneC:milk,-a*sin(t*3))
  }
  for(let j=0;j<9;j++){
   const q=j*2.493+i*.81,dx=.29*size*sin(q),dz=.37*size*cos(q)
   if(abs(dz)<1.85)continue
   const r=.31+.16*cos(q*4)
   col(x+dx,y+.151,z+dz,r,.022,0x527e58)
   if(j%2)continue
   for(let t=0;t<6;t++){
    const a=t*PI/3
    unit(2,x+dx+.13*cos(a),y+.242,z+dz-.13*sin(a),.285,.135,.145,0xffd7c7,a,0,.61)
   }
   orb(x+dx,y+.273,z+dz,.081,leaf)
  }
 }
 for(const [x,y,z,H] of courtTrees){
  // Retain soil around the planted trunks and accentuate contact shadows.
  const r=H*.119
  col(x,y+.118,z,r+.21,.295,ink);col(x,y+.265,z,r+.24,.116,gold)
  col(x,y+.332,z,r,.064,0x4f633a)
  shadow(x,y,z,H*.63,H*.48)
 }
 for(const {x,y,z,w,d,houses} of districts){
  floor(x,y,z,w,d,21,true)
  for(const [id,a,b,c,width,rotation] of houses)house(id,a,b,c,width,rotation,1,1,false)
  for(const s of [-1,1]){
   rail(x+s*6,y,z+d*.5-.46,6,s*3.32)
   for(let j=0;j<4;j++)torch(x+s*5.6,y,z+d*.5-2-4.5*j,.846)
  }
  for(let j=0;j<8;j++)box(x,y+.032,z+d*.5-1.16-j*2.16,8,.075,2.113,j%2?stoneC:milk)
 }
 // Carved lunar court with a path of gilded stars.
 for(let s of [-1,1]){
  rail(309+s*7.84,173,-462.32,6,s*3.66)
  rail(309+s*41.4,173,-462.32,4,s*3.34)
  for(let j=0;j<4;j++){
   torch(309+s*6.96,173,-464.6-j*4.8,1.15)
   box(309+s*6.16,173.083,-464.6-j*4.8,.237,.13,4.8,gold)
  }
  house('Lion',309+12.8*s,173,-465.6,3.62,-s*.19)
  for(let j=0;j<2;j++)house('Pillar',309+s*(18+j*7.8),173,-466.3,j?2.84:3.85)
 }
 for(let j=0;j<10;j++){
  const z=-463.13-j*1.98
  box(309,173.031,z,12.26,.066,1.948,j%2?stoneC:milk)
  box(309,173.085,z,3.71,.062,1.949,ink)
  box(309,173.123,z,.97,.03,.97,gold,.785)
  box(309,173.145,z,.62,.03,.62,slate,.785)
 }
 const wheel=new T.Group();capital.add(wheel)
 wheel.position.set(309,186.51,-469.1)
 for(let j=0;j<2;j++){
  const band=new T.Mesh(new T.TorusGeometry(10.11+j*.48,.117,9,96),new T.MeshStandardMaterial({color:gold,metalness:.74,roughness:.283,emissive:0xe89928,emissiveIntensity:.22}))
  wheel.add(band)
 }
 for(let i=0;i<36;i++){
  const o=new T.Mesh(new T.OctahedronGeometry(i%3?.136:.467),G),a=i*TAU/36
  wheel.add(o);o.position.set(10.36*sin(a),10.36*cos(a),0);o.scale.y=1.67;o.rotation.z=-a
 }
 // Twenty-eight lunar mansions over the northern sanctum. A bronze band, 
 // separate hour markers and a thinner, inclined ecliptic rotate around the vault.
 const sphere=new T.Group(),arm=new T.Group()
 sphere.name='二十八宿浑仪';sphere.position.set(309,175,-519);capital.add(sphere)
 const gilt=new T.MeshStandardMaterial({color:0xd8a75a,metalness:.48,roughness:.52,emissive:0xe99831,emissiveIntensity:.18})
 const radiance=new T.MeshBasicMaterial({color:0xffdfa3})
 const trace=(parent,r,thick,material,angle=TAU)=>{
  const m=new T.Mesh(new T.TorusGeometry(r,thick,8,Math.max(23,Math.round(174*angle/TAU)),angle),material)
  parent.add(m);return m
 }
 trace(sphere,103.3,.458,radiance);trace(sphere,94,.266,radiance)
 sphere.add(arm)
 const band=new T.Group();sphere.add(band)
 band.rotation.set(.22,-.137,.63)
 trace(band,104.6,.474,gilt);trace(band,103.3,.25,radiance)
 for(let i=0;i<7;i++){
  const arc=trace(arm,99.5,1.37,gilt,TAU/7-.163);arc.rotation.z=i*TAU/7+.0815
 }
 const tick=new T.OctahedronGeometry(1),gem=new T.SphereGeometry(1,16,12)
 for(let i=0;i<112;i++){
  const a=TAU*i/112,main=i%4===0
  const o=new T.Mesh(tick,main?gilt:radiance)
  o.position.set(99.5*sin(a),99.5*cos(a),.82);o.rotation.z=-a
  o.scale.set(main?1.67:.31,main?4.1:1.15,main?1.3:.85);arm.add(o)
  if(main){
   const c=new T.Mesh(gem,radiance)
   c.position.copy(o.position);c.position.z+=1.48;c.scale.setScalar(.87);arm.add(c)
  }
 }
 for(let i=0;i<7;i++){
  const a=TAU*i/7
  const sun=new T.Mesh(gem,gilt);sun.scale.setScalar(i===0?4.4:2.67)
  sun.position.set(104.6*sin(a),104.6*cos(a),0)
  band.add(sun);glow(sun.position,24,0xffbb66,.77,band)
 }

 // Batched structural members and lamps.
 for(const {geo,material,items} of pools.values()){
  let m=new T.InstancedMesh(geo,material,items.length)
  items.forEach(([mx,color],i)=>{m.setMatrixAt(i,mx);m.setColorAt(i,color)})
  m.computeBoundingSphere();capital.add(m)
 }
 const customs=menagerie(scene,ensemble,glow,house)
 return (t,s,p,low)=>{
  const dist=hypot(p.x-309,p.z+342)
  const energy=s.beacons?.[13]?1:0
  const night=.5-.5*cos((s.time||0)/69)
  customs(t,s,p,low)
  capital.visible=dist<(capital.visible?1590:1550)&&p.y>(capital.visible?45:49)
  if(!capital.visible)return
  dusk.value=night;time.value=t;bells.value=energy
  arm.rotation.z=.135+t*(energy?.027:.009)
  band.rotation.z=.27-t*.015
  sphere.rotation.y=.063*sin(.061*t)
  gilt.emissiveIntensity=.204+night*.64+.116*energy
  wheel.rotation.z=t*(energy?.195:.044)
  for(let j=0;j<chimes.length;j++){
   const c=chimes[j]
   c.chain.visible=c.root.position.distanceTo(p)<118
   if(!c.chain.visible)continue
   c.chain.rotation.z=.255*sin(t*1.646+j*.56);c.chain.rotation.x=.121*sin(t*2+j*.97)
   c.lantern.material.emissiveIntensity=.479+night*.82+.236*energy+.042*sin(t*4.25+j)
  }
  for(let i=0;i<fires.length;i++)fires[i].material.opacity=(.06+night*.38+energy*.14)*(.87+.11*sin(2.3*t+i))
  for(const [o] of touches)o.rotation.x=-.106+.032*sin(t*.87+o.position.x)
  for(const {root,hi,lo,w,rich,id}of lods){
   const a=root.position,d=hypot(p.x-a.x,p.y-a.y,p.z-a.z)
   const ts=t*TAU/({Bell:3.8,Ship:8.2,Lion:6.1,Head:4.94}[id]||4.3)+a.x*.046
   pulsePose(hi,ts);pulsePose(lo,ts)
   root.visible=d<(['Hall','Tower','Gate'].includes(id)?1630:Math.min(1290,222+w*28))
   hi.visible=(rich||id==='Hall'||id==='Tower')&&d<Math.min(349,91+w*(low?3.11:10.7))*(hi.visible?1.055:.945)
   // On distant halls the low mesh still casts, on layer 7 only. Near a
   // doorway switch to the same silhouette seen by the player.
   hi.castShadow=hi.visible&&d<Math.max(36,w*1.68)*(hi.castShadow?1.11:.96)
   lo.visible=!hi.castShadow
   lo.layers.set(hi.visible?7:0)
  }
 }
}
