import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {towers,flocks,craneFlight,groves} from './acoustics.js'
import {randomAt} from './geography.js'
import {height} from './land.js'

const {sin,cos,PI,hypot}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=V(0,1,0)
function pigment(g,c){
 const rgb=new T.Color(c),n=g.attributes.position.count,cols=new Float32Array(n*3)
 for(let i=0;i<n;i++)rgb.toArray(cols,i*3)
 g.setAttribute('color',new T.BufferAttribute(cols,3))
 return g
}
function stem(a,b,w,r,c,n=6){
 const u=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(up,u.clone().normalize())
 return pigment(new T.CylinderGeometry(r,w,u.length(),n).applyQuaternion(q).translate((a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5),c)
}
function oval(x,y,z,w,h,d,color,slope=0){
 return pigment(new T.SphereGeometry(1,12,8).scale(w,h,d).rotateX(slope).translate(x,y,z),color)
}
function flock(root){
 const chalk=0xfff6df,ink=0x172839
 const feathers=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
 const body=[oval(0,0,0,.235,.244,.593,chalk),oval(0,.047,-.44,.185,.126,.35,ink,.07),
  stem(V(0,.025,.36),V(0,.107,.685),.136,.083,chalk,10),
  stem(V(0,.107,.677),V(0,.148,1.074),.085,.067,ink,10),
  oval(0,.163,1.11,.087,.093,.16,chalk),oval(0,.22,1.11,.078,.053,.097,0xba2517),
  stem(V(0,.175,1.2),V(0,.15,1.57),.054,.002,0x846443)]
 const wing=[oval(.42,.078,.01,.481,.078,.335,chalk),oval(.93,.068,.145,.556,.057,.236,chalk)]
 for(let sign of [-1,1]){
  body.push(stem(V(sign*.08,-.09,-.34),V(sign*.099,-.155,-1.22),.029,.012,ink),oval(sign*.079,.185,1.175,.012,.014,.016,ink))
 }
 for(let i=0;i<19;i++){
  const u=i/18
  wing.push(pigment(new T.SphereGeometry(1,8,5).scale(.095,.039,.41-u*.13)
   .rotateY(-u*u*1.15).translate(.29+u*1.1,.012+u*u*.032,-.207+u*u*.242),i<11?chalk:ink))
 }
 const torso=mergeGeometries(body),plume=mergeGeometries(wing)
 const birds=flocks.map((_,index)=>Array.from({length:4},(_,j)=>{
  const bird=new T.Mesh(torso,feathers),a=new T.Mesh(plume,feathers),b=a.clone()
  bird.name='丹顶鹤';b.scale.x=-1;bird.add(a,b);root.add(bird)
  bird.scale.setScalar((index===0?1.35:1.5)-j*.095)
  return {bird,a,b}
 }))
 return (t,p,low)=>{
  for(let index=0;index<flocks.length;index++){
   const [x,y,z]=flocks[index],near=hypot(p.x-x,p.z-z,p.y-y)<(low?191:301)
   birds[index].forEach(({bird,a,b},j)=>{
    bird.visible=near
    if(!near)return
    const w=craneFlight(index,t,j)
    bird.position.copy(w)
    bird.rotation.set(.044*cos(t*.78+j),w.yaw,w.bank,'YXZ')
    const flutter=.13+.64*Math.max(0,cos(t*1.03+j*.32))
    a.rotation.z=.14+flutter*sin(t*6.52+j*1.06);b.rotation.z=-a.rotation.z
   })
  }
 }
}
// One draw per grove. Stems share their terrain samples with the game and
// stay anchored at the base when the front crosses the valley.
function bamboo(root){
 const clock={value:0},wind={value:0}
 const silk=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide})
 silk.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{fluteTime:clock,fluteWind:wind})
  s.vertexShader='uniform float fluteTime,fluteWind;\n'+s.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n transformed.x+=pow(max(0.,position.y*.12),2.)*(.15+fluteWind*.56)*sin(fluteTime*1.53+position.z*.83+sin(fluteTime*2.1));')
 }
 const patches=groves.map(([x,z],i)=>{
  const parts=[],h=height(x,z)
  for(let n=0;n<19;n++){
   const r=k=>randomAt(n+1,i+84,k+8)
   const X=(r(1)-.5)*8,Z=(r(2)-.5)*6,bottom=height(x+X,z+Z)-h-.3,H=4+r(3)*5.7,lean=r(4)-.5
   const at=u=>V(X+u*lean,bottom+u*H,Z+.72*u*sin(n))
   parts.push(stem(at(0),at(1),.071,.028,0x53723b))
   for(let j=0;j<7;j++){
    const u=.35+j*.087,v=n+j*2.4
    const tip=at(u).add(V(sin(v),.58+r(j+7),cos(v)))
    parts.push(stem(at(u),tip,.023,.006,0x557031,4))
    for(let k=0;k<6;k++){
     const a=at(u).lerp(tip,.4+k*.12)
     const angle=v+sin(k*2.413)*1.02,vec=V(.56*sin(angle),.26-k*.095,.56*cos(angle))
     const leaf=new T.PlaneGeometry(.16,.68,1,2),pos=leaf.attributes.position
     for(const b of [0,1,4,5])pos.setX(b,pos.getX(b)*.025)
     leaf.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,vec.normalize())).translate(a.x,a.y,a.z)
     parts.push(pigment(leaf,[0x557d37,0x417049,0x96a94f,0x3c6442][(j+k+n)%4]))
    }
   }
  }
  const bush=new T.Mesh(mergeGeometries(parts),silk)
  bush.name='溪谷风篁';bush.position.set(x,h,z);bush.receiveShadow=true;root.add(bush);return bush
 })
 return (t,p,wx)=>{
  clock.value=t;wind.value=wx.wind
  for(const bush of patches)bush.visible=bush.position.distanceTo(p)<149
 }
}
export function skyWards(scene,ensemble,env,stoneMap){
 const root=new T.Group();root.name='星衡别阙';scene.add(root)
 const flight=flock(root),valley=bamboo(root)
 const fixed=[],gears=[]
 const glaze=new T.MeshStandardMaterial({vertexColors:true,envMap:env,envMapIntensity:.39,roughness:.53,metalness:.324})
 // Keep the marble grain at world scale on bases of very different sizes.
 glaze.onBeforeCompile=shader=>{
  shader.uniforms.grain={value:stoneMap}
  shader.vertexShader='varying vec3 stoneUV;\n'+shader.vertexShader.replace('#include <project_vertex>','stoneUV=position;\n#include <project_vertex>')
  shader.fragmentShader='uniform sampler2D grain;varying vec3 stoneUV;\n'+shader.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n vec2 uvStone=stoneUV.xz+vec2(.374,.895)*stoneUV.y;diffuseColor.rgb*=.48+.86*texture2D(grain,uvStone*.105).b+.21*texture2D(grain,uvStone*.42).b;')
 }
 const gilded=new T.MeshStandardMaterial({vertexColors:true,envMap:env,envMapIntensity:.95,roughness:.26,metalness:.79,emissive:0x4b2606})
 function ward(id,name,x,y,z,width,yaw){
  const src=ensemble.get('Cloud_'+id)
  const g=src.geometry
  g.computeBoundingBox()
  const size=g.boundingBox.getSize(V()),s=width/size.x,top=size.y*s
  const anchor=new T.Group()
  anchor.position.set(x,y,z);anchor.rotation.y=yaw;anchor.name=name;root.add(anchor)
  const piece=new T.Mesh(g,src.material)
  piece.name=name+'·正身';piece.scale.setScalar(s);piece.position.y=-g.boundingBox.min.y*s-.042
  piece.castShadow=piece.receiveShadow=piece.userData.fixed=true;anchor.add(piece)
  const small=id==='chime',r=width*(id==='guardian'?.493:.566)
  const jade=0x27434b,gold=0xb99353,ivory=0xc8bdaa,vermilion=0x903929
  const stone=[],n=id==='hall'?8:12
  function band(a,b,y,h,c){
   const g=new T.CylinderGeometry(a*r,b*r,h*r,n).rotateY(PI/n).translate(0,r*y,0)
   if(id==='hall')g.scale(1,1,.754)
   stone.push(pigment(g,c))
  }
  band(1,1,-.023,.046,ivory);band(1.007,1.007,-.055,.019,gold)
  band(.976,.817,-.114,.1,jade);band(.842,.835,-.177,.026,gold)
  band(.81,.663,-.249,.118,vermilion);band(.682,.605,-.32,.024,gold)
  band(.59,.33,-.407,.15,jade);band(.35,.26,-.494,.025,gold);band(.24,.045,-.558,.105,jade)
  for(let k=0;k<n;k++){
   const a=2*PI*k/n,dx=sin(a)*r,dz=cos(a)*r*(id==='hall'?.754:1)
   const pt=(w,h)=>V(w*dx,h*r,w*dz)
   stone.push(stem(pt(.648,-.305),pt(.933,-.064),.017*r,.031*r,gold,6))
   for(let j=-1;j<=1;j++){
    const v=a+j*.086
    stone.push(stem(V(.668*r*sin(v),-.30*r,.668*r*cos(v)*(id==='hall'?.754:1)),pt(.803,-.17),.009*r,.008*r,ivory,5))
   }
  }
  // Bracket clusters, ribbed eaves, a bronze finial and pendant lamps.
  // The islands keep a slender waist to clear the arcades beneath them.
  for(let j=0;j<n;j++){
   const a=2*PI*j/n
   const place=(angle,w,h)=>V(r*w*sin(angle),r*h,r*w*cos(angle)*(id==='hall'?.754:1))
   const foot=place(a,.92,-.065),edge=place(a+PI/n,.966,-.065)
   for(let k=0;k<8;k++){
    const u=foot.clone().lerp(edge,k/8)
    for(const side of [1,-1]){
     const q=u.clone().applyAxisAngle(up,-a);q.x*=side;q.applyAxisAngle(up,a)
     stone.push(stem(q.clone().multiplyScalar(.85).setY(-.139*r),q,.006*r,.007*r,ivory,4))
    }
   }
   const lamp=place(a,.883,-.194),w=.018*r
   stone.push(stem(place(a,.884,-.07),lamp,.0027*r,.0027*r,gold))
   stone.push(stem(lamp,place(a,.883,-.256),w*.77,w,vermilion,8))
   stone.push(stem(lamp,place(a,.883,-.206),w*1.25,w*.81,gold,8))
   stone.push(stem(place(a,.883,-.254),place(a,.883,-.274),w,.004*r,gold,6))
   const A=place(a,.53,-.409),B=place(a,.37,-.49)
   stone.push(stem(A,B,.014*r,.006*r,gold,5))
  }
  stone.push(stem(V(0,-.59*r,0),V(0,-.687*r,0),.064*r,.003*r,gold,8))
  const deck=new T.Mesh(mergeGeometries(stone),glaze)
  deck.name=name+'·须弥座';deck.receiveShadow=deck.castShadow=deck.userData.fixed=true;anchor.add(deck)
  if(!small){
   const jewel=id==='guardian'||id==='astrolabe'
   const r0=jewel?r*1.074:r*.78
   const ring=[pigment(new T.TorusGeometry(r0,.098,6,112),gold),pigment(new T.TorusGeometry(r0+.64,.046,5,112),ivory)]
   for(let j=0;j<24;j++){
    const a=j*PI/12,w=j%6?.232:.77
    ring.push(oval(sin(a)*r0,cos(a)*r0,0,w,w,w,j%6?gold:ivory))
   }
   const halo=new T.Mesh(mergeGeometries(ring),gilded)
   const pivot=new T.Group()
   pivot.rotation.y=id==='guardian'?.29-yaw:0
   anchor.add(pivot)
   halo.position.set(0,jewel?top*.66:top*.7,-r*.62)
   halo.rotation.x=-.29;pivot.add(halo);gears.push(halo)
  }
  fixed.push(anchor)
 }
 // Leave the original hall approaches and the main ascent unobstructed.
 ward('guardian','玄武负山',103,222,-412,102,2.26)
 ward('astrolabe','璇玑星楼',535,246,-467,98,-.32)
 for(const side of [-1,1])ward('hall',side<0?'西辰别宫':'东辰别宫',309+side*290,184,-270,77,-.52*side)
 for(const {x,y,z} of towers)ward('chime','迎仙钟楼',x,y-10,z,18,(309-x)*.006)
 return (t,p,low,wx)=>{
  gears.forEach((g,i)=>g.rotation.z=t*(i%2?.059:-.046))
  for(const group of fixed)group.visible=group.position.distanceTo(p)<(low?730:990)
  flight(t,p,low);valley(t,p,wx)
 }
}
