import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {society} from './retinue.ts'
import {beat,reception} from './choreography.ts'
import type {Role} from './retinue.ts'

const {sin,cos,PI,abs,min,max,atan2,hypot,exp,floor}=Math
const turn=2*PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const smooth=(lo:number,hi:number,v:number)=>{
 const a=max(0,min(1,(v-lo)/(hi-lo)))
 return a*a*(3-2*a)
}
const tint=(x:number)=>new T.Color(x)
const roles=['Regent','Scribe','Herbalist','Vanguard','Seer','Tide']
const substitutes:Role[]=['General','Oracle','Elder','Dancer','Elder','Oracle']
const scale=[2.43,2.105,2.22,2.2,2.25,2.228]
const symbols=['九曜','金衡','残卷','双印','药葫芦','炼丹炉','雪刃','剑阵','浑仪','北斗','灵珠','水瓶']
const voices=[
 [0xfaac47,0x9e5c20,0x7b321d,0xfad9a3,0xb47440,0xfad773,0x663653,0xff9333],
 [0x70bfa8,0x73a3d4,0xe48494,0x398668,0xe8ede0,0xadd7e4,0xdbc58c,0x825199],
 [0xd53e1c,0xff8837,0xa1b65f,0x974735,0x9aa341,0x327386,0xb572a8,0x596ab3],
 [0xb32122,0x85527c,0xdd9331,0xc24b68,0x7a8395,0x3e7295,0xb4401e,0xe9c287],
 [0x8861bc,0x4c86bb,0xbf7199,0x735ca4,0x49609b,0x91bcca,0xe9c989,0xcc646f],
 [0x45bbbe,0x89dae3,0x4c87bb,0x5e69ba,0x93cba6,0xd78083,0x5679b1,0x469488]
]
type Chamber={id:number,type:number,name:string,npc:string,role?:string,game?:number}
type Motion=(t:number,wake:number,near:number)=>void
type Rig={mesh:T.SkinnedMesh,pose:(time:number,phase:number,ack:number,look:number,flight:number,detail?:boolean,travel?:number,bow?:number)=>void,height:number}

function circleMap(){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d')!,fade=g.createRadialGradient(64,64,0,64,64,64)
 for(const [p,v] of [[0,1],[.196,.836],[.37,.43],[.63,.155],[1,0]])fade.addColorStop(p,'rgba(255,255,255,'+v+')')
 g.fillStyle=fade;g.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
function group(parent:T.Object3D,name='',x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);g.name=name;return g
}
// One rigid draw per material, retaining separate joints for suspended weights,
// moving scale arms, the gourd stopper, and the nested bronze armillary rings.
function collapse(parent:T.Group){
 const store=new Map<T.Material,T.BufferGeometry[]>()
 for(const item of [...parent.children]){
  if(item instanceof T.Group)collapse(item)
  if(!(item instanceof T.Mesh)||item.material.map||item.userData.move)continue
  item.updateMatrix()
  const g=item.geometry.index?item.geometry.toNonIndexed():item.geometry.clone()
  g.deleteAttribute('uv');g.applyMatrix4(item.matrix)
  if(!store.has(item.material))store.set(item.material,[])
  store.get(item.material)!.push(g);parent.remove(item)
 }
 for(const [mat,list] of store){
  const geo=mergeGeometries(list)
  if(geo){
   const mesh=new T.Mesh(geo,mat)
   mesh.name=mat.name;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh)
  }
  for(const a of list)a.dispose()
 }
}

function ornaments(env,light:T.Texture){
 const ball=new T.SphereGeometry(1,18,12),box=new T.BoxGeometry(),shaft=new T.CylinderGeometry(1,1,1,20)
 const leaf=new T.OctahedronGeometry(1),pole=V(0,1,0)
 function surface(name:string,c:number,m=.51,r=.381,illumination=0){
  const a=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMap:env,envMapIntensity:.6+.38*m,emissive:c,emissiveIntensity:illumination})
  a.name=name;return a
 }
 const brass=surface('鎏金',0xd8a44c,.74,.302,.063),lacquer=surface('朱漆',0x8d190d,.29,.44)
 const wood=surface('乌木',0x42261b,.11,.627),wire=surface('金丝',0xf5d696,.69,.261,.12)
 const jade=surface('青玉',0x297061,.4,.123,.096),celadon=surface('青瓷',0x9ed6b5,.183,.163)
 const night=surface('玄铜',0x14303a,.53,.384),frost=surface('寒铁',0xafd3da,.766,.193,.08)
 const sun=surface('丹火',0xff9954,.159,.283,1.41),moon=surface('明珠',0x66e0ee,.314,.248,.965)
 function shape(parent,g,m,x,y,z,w,h,d){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 function bead(parent,m,x,y,z,r,h=r,d=r){return shape(parent,ball,m,x,y,z,r,h,d)}
 function block(parent,m,x,y,z,w,h,d){return shape(parent,box,m,x,y,z,w,h,d)}
 function cylinder(parent,m,x,y,z,r,h){return shape(parent,shaft,m,x,y,z,r,h,r)}
 function hoop(parent,m,x,y,z,r,w=.006,level=false){
  const a=shape(parent,new T.TorusGeometry(r,w,7,56),m,x,y,z,1,1,1)
  if(level)a.rotation.x=PI/2
  return a
 }
 function strand(parent,m,from,to,r){
  const a=V(...from),b=V(...to),v=b.clone().sub(a),mid=b.add(a).multiplyScalar(.5)
  const o=cylinder(parent,m,mid.x,mid.y,mid.z,r,v.length())
  o.quaternion.setFromUnitVectors(pole,v.normalize())
  return o
 }
 function aura(parent,x,y,z,r,c=0xffac55,opacity=.53){
  const mat=new T.SpriteMaterial({map:light,color:c,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false})
  const o=new T.Sprite(mat);o.position.set(x,y,z);o.scale.set(r,r,1);o.name='微光';parent.add(o)
  return o
 }
 function plume(parent,x,y,z,size=1){
  const g=group(parent,'流苏',x,y,z)
  strand(g,wire,[0,0,0],[0,-.13,0],.004)
  bead(g,jade,0,-.076,0,.019,.03);cylinder(g,brass,0,-.124,0,.016,.028)
  for(let i=0;i<9;i++){
   const a=i*turn/9;strand(g,lacquer,[0,-.13,0],[.026*sin(a),-.275+.014*sin(i*6.91),.026*cos(a)],.0062)
  }
  g.scale.setScalar(size);return g
 }
 function writing(){
  const c=document.createElement('canvas');c.width=1024;c.height=512
  const g=c.getContext('2d')!
  g.fillStyle='#d9bf8e';g.fillRect(0,0,1024,512)
  const columns=['觀其所由','察其所安','春生夏長','秋收冬藏','日月盈昃','辰宿列張','露結為霜','雲騰致雨']
  g.lineWidth=3;g.strokeStyle='#835332'
  g.strokeRect(30,31,964,450);g.strokeRect(38,39,948,434)
  g.font='72px "STKaiti","Kaiti SC","KaiTi",serif';g.textAlign='center';g.textBaseline='middle'
  columns.forEach((col,i)=>{
   const u=910-i*114
   g.fillStyle='#3b2b22'
   for(let j=0;j<4;j++)g.fillText(col[j],u,117+j*89,72)
  })
  g.strokeStyle=g.fillStyle='#9e2416';g.lineWidth=6;g.strokeRect(54,398,58,58)
  g.font='42px "Songti SC",serif';g.fillText('印',83,428)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mat=surface('竹纸',0xffffff,.02,.755)
  mat.map=map;mat.side=T.DoubleSide;return mat
 }
 function blade(parent,x,y,z,w=1){
  const g=group(parent,'剑光',x,y,z)
  const p=[[0,.663],[.049,.502],[.063,-.233],[.043,-.314],[-.043,-.314],[-.063,-.233],[-.049,.502]]
  const outline=new T.Shape(p.map(([x,y])=>new T.Vector2(x,y)))
  const geo=new T.ExtrudeGeometry(outline,{depth:.02,bevelSize:.011,bevelThickness:.013,bevelSegments:2})
  shape(g,geo,frost,0,0,-.01,1,1,1)
  shape(g,leaf,jade,0,.11,.026,.034,.484,.009)
  for(const s of [-1,1]){
   strand(g,wire,[s*.022,-.231,.022],[s*.011,.438,.022],.0033)
   block(g,brass,s*.096,-.292,0,.186,.048,.061).rotation.z=s*.38
   bead(g,jade,s*.183,-.26,0,.024)
  }
  cylinder(g,wood,0,-.446,0,.026,.293)
  for(let j=0;j<6;j++)cylinder(g,wire,0,-.32-.048*j,0,.028,.008)
  bead(g,brass,0,-.316,0,.062,.074,.057);bead(g,moon,0,-.317,.055,.031)
  bead(g,brass,0,-.615,0,.042,.036)
  g.scale.setScalar(w)
  return {g,tassel:plume(g,0,-.631,0,.762)}
 }
 function bottle(parent,x,y,z,h,color){
  const g=group(parent,'玉壶',x,y,z)
  const points=[[0,-.16],[.078,-.16],[.082,-.145],[.072,-.131],[.112,-.105],[.136,-.044],
   [.13,.01],[.098,.043],[.045,.078],[.034,.133],[.043,.163],[.061,.176],[.057,.194],[.039,.194],[.022,.125]]
  const vase=new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),32)
  shape(g,vase,color,0,0,0,1,1,1)
  for(const [w,height] of [[.075,-.14],[.136,-.042],[.134,-.017],[.038,.105],[.055,.183]])hoop(g,wire,0,height,0,w,.004,true)
  for(const k of [-1,1])hoop(g,brass,k*.094,.081,0,.046,.011)
  g.scale.setScalar(h)
  return g
 }
 function build(game:number){
  const base=new T.Group(),effects:Motion[]=[]
  base.name=symbols[game]
  const left=game===1||game===4||game===10
  const side=left?-1:1
  const height=game===6||game===7?1.31:1.434
  const x=(game===7||game===6)?0:side*.817
  base.position.set(x,height,.282)
  if(game===0){
   const disk=group(base,'天轮')
   for(const r of [.187,.222,.274])hoop(disk,r===.187?jade:brass,0,0,0,r,r===.222?.013:.006)
   for(let i=0;i<36;i++){
    const a=turn*i/36
    block(disk,wire,.231*sin(a),.231*cos(a),0,i%4?.004:.009,i%4?.024:.067,.009).rotation.z=-a
    if(i%4===0){
     bead(disk,lacquer,.199*sin(a),.199*cos(a),.026,.022)
     bead(disk,sun,.199*sin(a),.199*cos(a),.043,.016)
    }
   }
   shape(base,leaf,brass,0,0,0,.108,.157,.081)
   bead(base,jade,0,0,.053,.058,.074,.046)
   const tail=plume(base,0,-.26,0,.89)
   aura(base,0,0,.081,.52,0xff9018,.271)
   effects.push((t,w,n)=>{
    disk.rotation.z=t*.157+n*.841
    disk.rotation.x=.274*sin(t*.616)
    tail.rotation.z=.22*sin(t*1.65)
   })
  }else if(game===1){
   const beam=group(base,'衡')
   strand(beam,brass,[-.323,0,0],[.323,0,0],.015)
   shape(beam,leaf,jade,0,0,0,.043,.095,.061)
   hoop(beam,wire,0,.094,0,.034)
   for(const s of [-1,1]){
    const pan=group(beam,'金盘',s*.27,0,0)
    for(const i of [-1,1])strand(pan,wire,[0,0,0],[.102*i,-.26,0],.004)
    bead(pan,brass,0,-.26,0,.116,.027,.116);bead(pan,jade,0,-.202,0,.051)
    if(s>0)bead(pan,moon,.037,-.168,0,.032)
    effects.push((t,w,n)=>{pan.rotation.z=-beam.rotation.z})
   }
   effects.unshift((t,w,n)=>{beam.rotation.z=.276*cos(t*1.39)*(1-n*.78)})
  }else if(game===2){
   const notebook=group(base,'云笺')
   const tile=new T.PlaneGeometry(.686,.356,18,4)
   const a=tile.attributes.position
   for(let j=0;j<a.count;j++)a.setZ(j,.036*sin(2.9*PI*a.getX(j)))
   tile.computeVertexNormals()
   shape(notebook,tile,writing(),0,0,0,1,1,1)
   for(let k of [-1,1]){
    const d=k*.344
    cylinder(notebook,wood,d,0,0,.025,.459)
    cylinder(notebook,celadon,d,0,0,.033,.361)
    for(let j of [-1,1])cylinder(notebook,brass,d,.206*j,0,.033,.023)
   }
   const pen=group(base,'玉笔',.04,.06,.078)
   cylinder(pen,wood,0,.106,0,.009,.261)
   cylinder(pen,brass,0,-.017,0,.012,.047)
   shape(pen,leaf,night,0,-.064,0,.013,.051,.013)
   pen.rotation.z=.61
   effects.push((t,w,n)=>{
    notebook.rotation.set(-.135,-.225,.084*sin(t*1.56))
    pen.position.set(.191*cos(t*.72),.063+.146*sin(t*2.81),.106)
    pen.rotation.y=.26*sin(t*.79)
   })
  }else if(game===3){
   for(let i of [-1,1]){
    const obj=group(base,'印',i*.139,0,0)
    block(obj,lacquer,0,-.103,0,.221,.046,.221)
    block(obj,i===1?celadon:jade,0,-.021,0,.214,.131,.215)
    for(const y of [-.094,.047])block(obj,brass,0,y,0,.23,.022,.23)
    hoop(obj,brass,0,.103,0,.054,.023)
    const rope=plume(obj,i*.098,.063,.076,.71)
    effects.push((t,w,n)=>{
     obj.rotation.y=.416*sin(t*.74+i)
     obj.position.y=.087*i*sin(t*1.41)
     rope.rotation.z=sin(t*1.273)*.183+i*.298
    })
   }
  }else if(game===4){
   const pot=group(base,'丹葫芦')
   bead(pot,lacquer,0,-.069,0,.147,.147)
   bead(pot,brass,0,.118,0,.091,.101)
   for(const [y,r] of [[-.11,.14],[-.032,.139],[.049,.078],[.126,.093]])hoop(pot,wire,0,y,0,r,.007,true)
   cylinder(pot,jade,0,.226,0,.033,.077)
   cylinder(pot,wire,0,.26,0,.037,.02)
   const tail=plume(pot,-.064,.062,.05,.944)
   for(let i=0;i<7;i++){
    const pearl=group(pot,'丹')
    bead(pearl,i%2?sun:wire,0,0,0,.009+.003*(i%3))
    effects.push((t)=>{const u=(t*.36+i/7)%1;pearl.position.set(sin(u*9)*u*.11,.254+u*.31,cos(u*9)*u*.11);pearl.scale.setScalar(sin(PI*u))})
   }
   effects.push((t)=>{pot.rotation.z=.14*sin(t*1.51);tail.rotation.z=-.731+.174*sin(t*2.01)})
  }else if(game===5){
   bead(base,night,0,-.059,0,.183,.137)
   for(let j=0;j<3;j++){
    const a=j*turn/3
    strand(base,brass,[.134*sin(a),-.092,.134*cos(a)],[.176*sin(a),-.217,.176*cos(a)],.018)
   }
   for(const i of [-1,1])hoop(base,brass,.165*i,.04,0,.055,.013)
   cylinder(base,sun,0,.026,0,.132,.037)
   hoop(base,brass,0,.029,0,.154,.022,true)
   const lid=group(base,'炉盖')
   bead(lid,brass,0,.108,0,.162,.032)
   bead(lid,jade,0,.153,0,.035)
   const fire=aura(base,0,.064,.101,.442)
   effects.push((t,w,n)=>{
    lid.position.y=.02*sin(t*1.8)+.053*n
    fire.material.opacity=.34+.203*cos(t*3.1)
   })
  }else if(game===6||game===7){
   for(const i of [-1,1]){
    const {g,tassel}=blade(base,.822*i,0,-.05,game===6?.917:.773)
    effects.push((t,w,n)=>{
     g.rotation.set(-.12+.076*sin(.821*t),i*.382,-i*(.147+.264*n+.029*sin(t*1.641)))
     g.position.y=.086*sin(t*1.51+i)+w*.051
     tassel.rotation.z=-.76*g.rotation.z+.08*cos(t*2.3+i)
    })
    if(game===7){
     const {g}=blade(base,1.077*i,.091,-.196,.454)
     effects.push((t,w,n)=>{
      g.position.y=-.019+.101*cos(t*1.41-i)
      g.rotation.set(.12,i*.287,-i*(.396+n*.256))
     })
    }
   }
  }else if(game===8){
   bead(base,moon,0,0,0,.069)
   aura(base,0,0,0,.514,0xa3dcff,.521)
   for(let i=0;i<4;i++){
    const radius=.139+i*.042
    const band=group(base,'星轨')
    hoop(band,i===3?brass:wire,0,0,0,radius,.0064)
    bead(band,i===1?moon:jade,0,radius,0,.024)
    if(i===3)for(let j=0;j<42;j++){
     const a=turn*j/42
     block(band,wire,radius*sin(a),radius*cos(a),0,.004,j%3===0?.039:.016,.004).rotation.z=-a
    }
    effects.push((t,w,n)=>band.rotation.set(t*(.224+.052*i),.29*t+i*.889,.571*i+n*.476))
   }
  }else if(game===9){
   const points=[[-.34,.13,.09],[-.236,.076,0],[-.159,.013,-.06],[-.043,.059,-.03],[.063,-.11,.02],[.224,-.07,.024],[.179,.119,.039],[-.043,.059,-.03]]
   for(let i=0;i<7;i++){
    const [x,y,z]=points[i]
    bead(base,i%2?moon:sun,x,y,z,.023)
    strand(base,wire,points[i],points[i+1],.004)
    const spot=aura(base,x,y,z,.186,0xb7caff,.476)
    effects.push((t)=>spot.material.opacity=.472+.24*sin(t*2.34-i))
   }
   hoop(base,brass,-.068,.02,0,.342,.004).rotation.x=.89
  }else if(game===10){
   const lid=group(base,'贝阙')
   for(const side of [-1,1]){
    const half=side>0?lid:base
    for(let i=-5;i<=5;i++){
     const z=i*.153
     const o=bead(half,i%2?celadon:frost,.136*sin(z),-.143+.024*cos(z),.039+.14*cos(z),.038,.028,.142)
     o.rotation.y=z
    }
    hoop(half,wire,0,-.141,.123,.167,.005,true)
   }
   const pearl=group(base,'鲛珠')
   bead(pearl,moon,0,0,.174,.069)
   aura(pearl,0,0,.13,.52,0x46e8ff,.536)
   for(let j=0;j<9;j++){
    const bubble=group(base,'水泡')
    hoop(bubble,moon,0,0,0,.012+.008*(j%3),.0027)
    effects.push(t=>{const a=(j*.135+t*.263)%1;bubble.position.set(.217*sin(8*a),-.16+.62*a,.164+.092*cos(a*8));bubble.scale.setScalar(.3+.64*sin(PI*a))})
   }
   effects.push((t,w,n)=>{lid.rotation.x=-.856-.23*sin(t*.871)-n*.389;pearl.position.y=.037*sin(t*1.68)})
  }else{
   const small=bottle(base,-.141,.011,0,.752,celadon),tall=bottle(base,.141,0,0,1.067,jade)
   effects.push((t,w,n)=>{
    small.rotation.z=-.304+.159*sin(t*1.57)
    tall.rotation.z=.152+.204*n
    tall.position.y=.082*cos(t*1.39)+.177*n
   })
  }
  collapse(base)
  function move(t:number,w:number,n:number){
   base.position.y=height+.043*sin(t*1.67)+w*.091+n*.055
   base.rotation.y=(game===6||game===7?0:-side*.139)+.126*sin(t*.617)
   base.rotation.z=.016*sin(t*.893)
   base.position.x=x+side*.037*sin(t*.662)*(game===6||game===7?0:1)
   for(const f of effects)f(t,w,n)
  }
  return {base,move}
 }
 return build
}

// Meshy's statues are measured before binding. Broad ceremonial sleeves and
// fabric mantles use the same fitted, UV-seam-safe controls as the outer court.
const cuts:Role[]=['Elder','Oracle','Elder','General','Elder','Oracle']
function tailoring(role:Role,source:T.Mesh,far:T.Mesh|undefined){
 return society(role,source,far)
}


// The six masters were sculpted holding books, vessels and joined hands.
// Keep both hands and the rigid object in them in a single frame. Shoulder
// weighting is relaxed on either side, with separate controls for silk.
const appointments={8:'Cloud_elder',2:'Cloud_healer',3:'Cloud_sentinel'}
const guests=['Cloud_elder','Cloud_healer','Cloud_sentinel']
export function composed(id:string,source:T.Mesh,reduced?:T.Mesh){
 const visitor=guests.indexOf(id)+1
 const k=visitor||roles.indexOf(id)
 const neck=visitor?[0,1.602,1.59,1.577][visitor]:[1.568,1.61,1.566,1.566,1.525,1.452][k]
 const wrist=[1.054,1.26,1.183,1.166,1.113,1.16][k]
 const sword=id==='Vanguard'
 const bones=[
  ['Root',-1,0,0,0],['Cuirass',0,0,.938,-.021],['Neck',1,0,neck-.039,.016],
  ['Clasp',sword?0:1,0,wrist-.096,sword?.198:.113],['Sleeve_R',1,-.227,1.297,0],
  ['Sleeve_L',1,.227,1.297,0],['Hem',0,0,.862,-.081],['Hair',2,0,1.56,-.132],['Head',2,0,neck+.036,.022],
  ...(visitor?[['Forearm_R',4,-.262,1.226,.04],['Forearm_L',5,.262,1.226,.04]] as const:[])
 ] as const
 function fit(geometry:T.BufferGeometry){
  const g=geometry.clone()
  const pos=g.getAttribute('position')
  g.computeBoundingBox()
  const low=g.boundingBox.min.y,H=g.boundingBox.max.y-low
  const n=pos.count
  const joints=new Uint16Array(n*4),weights=new Float32Array(n*4),xyz=new Float32Array(n*3)
  for(let i=0;i<n;i++){
   const x=pos.getX(i)*2/H,y=(pos.getY(i)-low)*2/H,z=pos.getZ(i)*2/H
   xyz.set([x,y,z],i*3)
   const offset=i*4,side=x<0?4:5
   const hem=smooth(.108,.432,y)*smooth(.981,.518,y)*smooth(.094,.241,max(abs(x),-z))
   const head=smooth(neck-.042,neck+.089,y)
   // The captain rests the sword tip on the paving. Tie blade, guard and
   // wrists to the grounded frame. Her elbows flex as she bows over the hilt.
   const clasp=visitor?0:sword?smooth(.102,.179,z)*smooth(1.366,1.238,y)*smooth(.272,.096,abs(x)):
    smooth(wrist-.263,wrist-.092,y)*smooth(neck+.076,neck-.049,y)*smooth(.057,.192,z)
   const shoulders=visitor?smooth(.155,.25,abs(x))*smooth(.62,.87,y)*smooth(1.55,1.31,y):smooth(.182,.31,abs(x))*smooth(.424,.798,y)*smooth(1.493,1.086,y)
   const coat=smooth(.55,1.146,y)
   const sleeves=shoulders*(1-clasp)
   const chest=(1-clasp-sleeves)*coat
   const root=(1-clasp-sleeves)*(1-coat)
   const hair=k===5?smooth(.11,.167,-z)*smooth(.704,1.166,y)*smooth(neck+.121,neck-.181,y):0
   const jaw=smooth(neck+.014,neck+.093,y)
   const terms=[
    root*(1-hem)*(1-hair),chest*(1-head)*(1-hair),chest*head*(1-hair)*(1-jaw),
    clasp*(1-hair),0,0,root*hem*(1-hair),hair,chest*head*(1-hair)*jaw
   ]
   terms[side]=sleeves*(1-hair)
   if(visitor){
    // These three portraits stand open-handed. Bind their forearms to the
    // elbows, keeping the front of the robe and both boots stationary.
    terms.push(0,0)
    terms[side+5]=terms[side]*smooth(1.31,1.125,y)
    terms[side]-=terms[side+5]
   }
   const order=(visitor?[0,1,2,3,4,5,6,7,8,9,10]:[0,1,2,3,4,5,6,7,8]).sort((a,b)=>terms[b]-terms[a])
   const sum=terms[order[0]]+terms[order[1]]+terms[order[2]]+terms[order[3]]
   for(let j=0;j<4;j++){
    weights[offset+j]=terms[order[j]]/sum;joints[offset+j]=weights[offset+j]>0?order[j]:0
   }
  }
  g.setAttribute('position',new T.BufferAttribute(xyz,3))
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  g.setAttribute('skinIndex',new T.BufferAttribute(joints,4));g.computeBoundingBox();g.computeBoundingSphere()
  return g
 }
 const far=fit((reduced||source).geometry)
 let fine=reduced?null:far
 return function cast(){
  const mesh=new T.SkinnedMesh(far,(source.material as T.MeshStandardMaterial).clone())
  mesh.name=id
  const rig:T.Bone[]=[]
  for(const [label,parent,x,y,z] of bones){
   const b=new T.Bone();b.name=id+'_'+label
   b.position.set(x,y,z)
   if(parent<0)mesh.add(b)
   else{
    const p=bones[parent];b.position.sub(V(p[2],p[3],p[4]));rig[parent].add(b)
   }
   rig.push(b)
  }
  mesh.bind(new T.Skeleton(rig));mesh.boundingSphere=far.boundingSphere.clone();mesh.boundingSphere.radius*=1.25
  const strength=[.54,.81,1,.483,.62,.61][k]
  const pace=[.72,.95,1.02,1.11,.81,.78][k]
  const study=[.026,.143,.086,-.019,.069,.085][k]
  function pose(time,offset,ack,look,flight=0,detail=true,travel?:number,nod=ack,bank=0,dive=0){
   mesh.geometry=detail?(fine??=fit(source.geometry)):far
   const t=time*pace+offset,pulse=sin(1.68*t+.19*sin(t*.82)),wind=sin(t*1.22),shift=cos(t*.69)
   const pause=(t+120)%8.9
   const read=(1-ack)*(1-flight)*beat(pause,.07,1.1,3.84,5.2)
   const lift=beat(pause,.43,1.58,3.9,5.64)*(1-ack)
   const lean=flight*bank,speed=flight*dive
   const gust=flight*sin(2.31*t+.32*wind)
   const bow=nod*.259*strength
   const bend=.02+.015*pulse+bow+study*.37*read+.122*flight+.11*speed+.027*gust
   const yaw=look*(sword?.107:.212)+.052*shift-.052*lift
   // The sword tip is fixed. Its owner's bow is shallower, with the
   // transfer of weight at the waist, never a pivot around the feet.
   rig[1].position.set(.013*shift,.938+.005*pulse-.018*nod,-.021-.018*nod+.008*wind)
   rig[1].rotation.set(bend,yaw-.09*lean,.021*wind-.018*look+.112*lean,'YXZ')
   const pitch=study*read+.019*wind-bend*.49+.113*nod
   const gaze=.612*look-.04*shift+.063*sin(t*.763)-.24*lean
   rig[2].rotation.set(.47*pitch,.43*gaze,.014*shift,'YXZ')
   rig[8].rotation.set(.53*pitch,.57*gaze,.027*cos(t*1.142),'YXZ')
   const h=rig[3]
   if(!sword&&!visitor){
    h.position.y=wrist-.096-.938+.008*cos(1.61*t)+.049*ack+.032*lift
    h.position.z=.134+.009*wind+.039*ack+.016*lift
    h.rotation.set(-.044*wind-.119*ack-.093*lift,.056*sin(.842*t)-.049*look,.036*shift)
   }
   for(let j=4;j<=5;j++){
    const s=j===4?-1:1
    if(visitor){
     const guide=visitor===2?j===5:j===4
     const hand=(guide?[0,.65,.66,.45][visitor]:.165)*ack
     rig[j+5].rotation.set(-hand-.029*(1+sin(t*1.3+s)),s*.16*hand,-s*.09*hand)
     rig[j].rotation.set(-.022*shift-.081*ack,s*.049*ack,s*(.021*sin(t*1.426+s)+.077*ack))
     continue
    }
    rig[j].rotation.set(-.031*shift-.126*ack-.058*lift+.13*speed+.042*gust,
     .016*wind+s*.058*ack,s*(.026*sin(t*1.737+s)+.047*ack+.119*flight)+.091*lean)
   }
   rig[6].rotation.set(.022*sin(1.87*t-.3)+.118*flight+.158*speed+.071*gust,.048*wind-.049*look,.019*cos(1.32*t)-.23*lean)
   rig[7].rotation.set(.034*sin(1.76*t-.62)-.037*ack+.19*speed+.085*gust,-.142*look+.021*wind,.044*shift-.21*lean)
  }
  return {mesh,pose,height:scale[k]}
 }
}


function wardrobe(m:T.MeshStandardMaterial,env,isMaster:boolean){
 m.side=T.DoubleSide;m.envMap=env;m.envMapIntensity=.327
 m.roughness=.668;m.metalness=.116
 if(m.map)m.map.anisotropy=6
 const dye=tint(0xd8b286),mix={value:.38}
 m.onBeforeCompile=sh=>{
  sh.uniforms.silkDye={value:dye};sh.uniforms.recolor=mix
  sh.vertexShader='varying vec3 stitch;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstitch=position;')
  sh.fragmentShader='varying vec3 stitch;uniform vec3 silkDye;uniform float recolor;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 pigment=diffuseColor.rgb;
   float yBody=stitch.y;
   float cloth=smoothstep(.05,.28,yBody)*(1.-smoothstep(1.414,1.627,yBody));
   float luma=dot(pigment,vec3(.28,.57,.15));
   float skin=smoothstep(.044,.143,pigment.r-pigment.b)*smoothstep(.157,.38,pigment.g);
   float hand=smoothstep(.081,.164,stitch.z)*smoothstep(.889,.953,stitch.y)*(1.-smoothstep(1.391,1.493,stitch.y));
   cloth*=1.-max(hand,skin*smoothstep(.23,.34,abs(stitch.x)))*.99;
   float bright=smoothstep(.032,.172,luma);
   vec3 tone=silkDye/max(.065,dot(silkDye,vec3(.28,.57,.15)));
   vec3 silkColor=min(vec3(.99),tone*luma*(.842+.092*bright)+pigment*.113);
   diffuseColor.rgb=mix(pigment,silkColor,cloth*recolor*(.47+.48*bright));
   float against=smoothstep(1.52,1.73,stitch.y)*(1.-smoothstep(1.84,1.98,stitch.y));
   diffuseColor.rgb*=1.+.137*against;
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.24);
   totalEmissiveRadiance+=diffuseColor.rgb*(.116+.083*against);
   totalEmissiveRadiance+=(silkDye*.052+vec3(.024,.018,.012))*edge;
  `)
 }
 m.customProgramCacheKey=()=> 'WenshanRoyalSilk'
 return (color:number,change:number)=>{
  dye.setHex(color);mix.value=change
  m.envMapIntensity=isMaster?.426:.217
 }
}

export function residents(ensemble,environment){
 const root=new T.Group();root.name='守殿人'
 const light=circleMap(),build=ornaments(environment,light)
 const houses=new Map(),clothes=new Map(),items=new Map()
 const shade=new T.MeshBasicMaterial({color:0x100d15,map:light,transparent:true,opacity:.895,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})
 const disc=new T.PlaneGeometry(1.46,.966).rotateX(-PI*.5)
 function actor(type:number,side:number,guest?:string){
  const main=side===0
  const attendant:Role[][]=[['General','General'],['Elder','Dancer'],['Dancer','Oracle'],['General','Dancer'],['Oracle','Elder'],['Dancer','Oracle']]
  const custom=main&&!!ensemble.get(guest||roles[type])
  let id=main&&guest?guest:main?(custom?roles[type]:substitutes[type]):attendant[type][side<0?0:1]
  if(!ensemble.get(id))id=['Dancer','Oracle','Elder','General'].find(n=>ensemble.get(n))
  if(!id)return null
  if(!clothes.has(id)){
   const role=custom?cuts[type]:id as Role
   clothes.set(id,custom?composed(id,ensemble.get(id)):tailoring(role,ensemble.get(id),ensemble.get(id+'Low')))
  }
  const rig:Rig=clothes.get(id)()
  const mesh=rig.mesh
  const x=side*6,z=main?-9:-5,yaw=main?0:-side*.536
  const holder=new T.Group()
  holder.position.set(x,0,z);holder.rotation.y=yaw;holder.add(mesh)
  const shadow=new T.Mesh(disc,shade);shadow.position.set(.017,.014,.024);shadow.renderOrder=-1;holder.add(shadow)
  const adjust=wardrobe(mesh.material as T.MeshStandardMaterial,environment,main)
  mesh.castShadow=true;mesh.receiveShadow=true
  const response=reception()
  let phase=0,size=2
  function enter(room:Chamber){
   const variant=floor(room.id/6)%8
   const colors=voices[type]
   const dye=colors[(variant+(main?0:side<0?5:2))%8]
   adjust(dye,main&&guest ? .036 : main?(custom?(variant===0?.132:.647):.656):.56)
   size=(main?scale[type]:rig.height*.926)*(1+.018*sin(3.279*room.id+side))
   mesh.scale.setScalar(size/2)
   // The sea sovereign's original has a 6.6 cm round stand. Recess it
   // into the paving to keep the trailing silk exactly at floor level.
   mesh.position.y=id==='Tide'?-.034*size:0
   phase=room.id*1.866+type*.871+side*2.3999
   holder.name=main?room.npc:'侍者'+(side>0?'左':'右')
   response.reset()
  }
  function tick(dt:number,t:number,p){
   const dx=p.x-x,dz=p.z-z
   const d=hypot(dx,dz),a=atan2(dx,dz)-yaw,angle=atan2(sin(a),cos(a))
   const inFront=smooth(2.71,1.041,abs(angle))
   const near=smooth(main?8.57:5.56,main?2.7:1.72,d)*inFront
   const cue=response.update(dt,near,angle)
   const omega=.77+.071*((type+3)%5)
   const gesture=min(1,cue.clasp*(main?.82:1)+.104*cue.focus)
   rig.pose(t*omega,phase,gesture,cue.turn,0,main||d<14,undefined,cue.bow)
   return [cue.clasp,cue.focus]
  }
  return {holder,tick,enter}
 }
 function chamber(type:number,guest?:string){
  const key=guest||type
  if(houses.has(key))return houses.get(key)
  const group=new T.Group()
  const crew=[0,-1,1].map(i=>actor(type,i,guest)).filter(Boolean)
  for(const npc of crew)group.add(npc.holder)
  const hall={group,crew}
  houses.set(key,hall);return hall
 }
 let here=-1,hall,item
 function tick(dt:number,t:number,room:Chamber,p){
  root.visible=!!room
  if(!room){here=-1;return}
  const type=room.type
  if(here!==room.id){
   here=room.id
   root.clear()
   hall=chamber(type,ensemble.has(appointments[room.id])?appointments[room.id]:undefined)
   for(const npc of hall.crew)npc.enter(room)
   const game=room.game??(type*2+floor(room.id/6)%2)
   if(!items.has(game))items.set(game,build(game))
   item=items.get(game)
   root.add(hall.group,item.base)
   item.base.position.z=-8.718
  }
  let i=0
  for(const npc of hall.crew){
   const [w,n]=npc.tick(dt,t,p)
   if(!i++)item.move(t+room.id*1.639,w,n)
  }
 }
 return {root,tick}
}

