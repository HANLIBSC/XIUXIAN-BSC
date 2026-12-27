import * as T from 'three'
import {society} from './retinue'
import {pulsePose} from './kun'
import {shipPose,workPose} from './cargo.js'
const {PI,atan2,hypot,sin,cos,abs}=Math
const cedar=0x80492e,red=0xa53724,dark=0x46302b,brass=0xe7b154,slate=0x444858,stone=0xb9afa0
const group=(p)=>{const o=new T.Group();p.add(o);return o}
const cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(.5,.5,1,9)
const surface=new T.MeshStandardMaterial({roughness:.79})
const lamp=new T.MeshBasicMaterial()
function workshop(root){
 const items=[[],[],[]] as any[][],stamp=new T.Object3D()
 function add(x,y,z,w,h,d,c,angle=0,k=0){
  stamp.position.set(x,y,z);stamp.rotation.set(0,0,angle);stamp.scale.set(w,h,d);stamp.updateMatrix()
  items[k].push([stamp.matrix.clone(),new T.Color(c)])
 }
 function timber(x,y,z,width,length,color,angle=0){add(x,y,z,width,length,width,color,angle,1)}
 function light(x,y,z,w,h,c=0xffcc74){add(x,y,z,w,h,w,c,0,2)}
 function bake(){
  items.forEach((list,k)=>{
   if(!list.length)return
   const m=new T.InstancedMesh(k?rod:cube,k===2?lamp:surface,list.length)
   list.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)})
   m.castShadow=m.receiveShadow=k!==2
   root.add(m)
  })
 }
 function pack(x,y,z,w,tone){
  add(x,y,z,w,w*.72,w*.85,tone)
  for(const h of [-1,1]){
   add(x+h*w*.33,y,z,.095*w,w*.75,w*.89,dark)
   add(x,y+h*w*.28,z,w*1.02,.08*w,w*.88,brass)
  }
 }
 return {add,timber,light,bake,pack}
}
function monument(parent,source,x,y,z,w,angle=0){
 if(!source)return
 const p=group(parent),o=source.clone()
 p.position.set(x,y,z);p.rotation.y=angle
 const g=o.geometry
 if(!g.boundingBox)g.computeBoundingBox()
 const a=g.boundingBox.min,b=g.boundingBox.max
 o.position.set(-(a.x+b.x)/2,-a.y,-(a.z+b.z)/2)
 o.scale.setScalar(1);p.scale.setScalar(w/(b.x-a.x))
 o.castShadow=o.receiveShadow=true;p.add(o)
 return o
}
// A single shipment can comprise a flagship and two accompanying junks.
// Only the lead ship carries salable stores.
function convoy(root,s,ensemble,detail){
 const lead=monument(root,ensemble.get(detail?'Ship':'ShipLow'),0,0,0,27,PI)
 const {add,timber,light,bake,pack}=workshop(root)
 for(const side of [-1,1]){
  for(const x of [-5,5]){
   timber(x,-.56,side*1.88,.123,5.65,brass)
   add(x,-3.25,side*1.9,.25,.62,.26,red)
   light(x,-3.51,side*1.9,.4,.51)
  }
  add(0,-3.12,side*1.87,12,.36,.33,brass)
 }
 add(0,-3.22,0,12,.31,3.75,cedar)
 for(let j=-2;j<=2;j++)for(const side of [-1,1]){
  if(s.load.wood&&j<=0){
   for(let i=0;i<3;i++)timber(-2.8,-2.75+i*.62,side*(.39+(j+2)*.6),.61,6.24,i===1?cedar:0xb07345,PI/2)
  }else pack(j*2.05,-2.23,side*.88,1.92,j===2&&s.load.ore?slate:0xc18a49)
 }
 for(const x of [-4.8,-.8])if(s.load.wood)add(x,-2.12,0,.19,2.01,3.8,dark)
 bake()
 const escorts=[]
 if(detail)for(const side of [-1,1]){
  const frame=group(root)
  monument(frame,ensemble.get('ShipLow'),0,0,0,12,PI)
  escorts.push({frame,side})
 }
 return t=>{
  root.rotation.x=.038*sin(t*.91+s.start)
  root.rotation.z=.018*sin(t*.65+s.start)
  if(lead)pulsePose(lead,t)
  for(const {frame,side} of escorts)frame.position.set(-23+side*6+2*sin(t*.32),1+side*4+1.2*cos(t*.81),side*13)
 }
}
function deck(root,b,ensemble,detail){
 const {add,timber,light,bake}=workshop(root)
 const l=b.len/8
 // One continuous top surface terminates exactly at the collision edge.
 const len=b.stage*l
 add(len*.5,-.55,0,len+10,1.1,10.4,stone)
 add(len*.5,-1.63,0,len+9,1.08,9.84,slate)
 for(const sign of [-1,1]){
  add(len*.5,-.28,5.23*sign,len+10,.26,.23,brass)
  add(len*.5,-1.77,4.97*sign,len+9,.17,.16,brass)
  add(len*.5,.02,3.75*sign,len+9,.066,.15,brass)
 }
 const openings=b.done?[0,8]:[0]
 for(const i of openings)monument(root,ensemble.get('GateLow'),l*i,0,0,13,PI/2)
 for(let j=0;j<=b.stage;j++){
  const x=j*l
  add(x,-3,0,8,2.5,11,slate)
  add(x,-4.22,0,7.6,.45,10.48,brass)
  add(x,-6.1,0,6.38,3.4,9.61,stone)
  for(const sign of [-1,1]){
   timber(x,-10,sign*2.92,3.46,6.34,slate)
   timber(x,-12.96,sign*2.92,3.85,.5,brass)
   light(x,-13.71,sign*2.92,1.3,1.14)
   if(detail){
    add(x,1.96,sign*4.97,.56,3.92,.56,red)
    add(x,4.02,sign*4.97,2,.26,1,slate)
    for(const s of [-.67,.67])light(x+s,3.45,sign*4.97,.46,.83)
   }
   if(j===b.stage)continue
   add(x+l/2,.84,sign*4.98,l,.18,.22,cedar)
   add(x+l/2,1.11,sign*4.98,l,.09,.2,brass)
   const n=detail?16:6
   for(let i=0;i<n;i++){
    const angle=(i+.5)*PI/n
    add(x+l*.5-l*.48*cos(angle),-11.8+9.3*sin(angle),sign*4,
     hypot(l*.48*sin(angle),9.3*cos(angle))*PI/n+.36,1.36,1.59,slate,atan2(9.3*cos(angle),l*.48*sin(angle)))
    add(x+i*l/n,.55,sign*4.98,.28,1.35,.28,stone)
    if(detail)add(x+(i+.5)*l/n,-.91,sign*5.2,.23,.22,.12,brass)
   }
  }
  if(detail&&j<b.stage){
   for(let i=0;i<24;i++){
    add(x+l/24*i,.008,0,.032,.024,7.37,0x756962)
    for(const sign of [-1,1])add(x+l/24*i+l/48,.029,3.14*sign,l/24-.05,.058,.84,i%3===0?0xc7a277:0x736957)
   }
   for(const z of [-2,-.86,.86,2])add(x+l*.5,.009,z,l-.03,.024,.04,0x706864)
  }
 }
 bake()
}
function scaffold(root,city){
 const {add,timber,light,bake,pack}=workshop(root)
 for(const sign of [-1,1]){
  const z=sign*4.4
  for(const x of [-4,0,4]){
   timber(x,3.37,z,.27,9,cedar)
   for(let j=0;j<3;j++)timber(x,.62+2.5*j,z,.35,.34,brass)
   add(x,5.8,z,.73,.28,.46,red)
  }
  for(let j=0;j<3;j++){
   timber(0,.52+j*2.52,z,.21,10.51,cedar,PI/2)
   for(const x of [-2,2])timber(x,1.75+j*2.52,z,.16,4.67,cedar,(x>0?-1:1)*1.02)
  }
  for(let i=0;i<4;i++)add(0,2.8,z-sign*i*.35,9.8,.19,.338,0xb97446)
  light(4,4.58,z,.62,.91)
  add(4,5.08,z,.66,.14,.67,red)
  for(let j=0;j<3;j++)pack(-2.6+j*1.4,.55,z*.53,1.33,j===1?slate:cedar)
 }
 add(0,.08,0,9.56,.16,8.95,0x8f603f)
 for(let i=0;i<16;i++)add(0,.177,-4.12+i*.55,9.38,.04,.50,i%2?0xba8351:0xae754b)
 timber(1.28,5.76,0,.76,11.8,red)
 timber(1.28,10.33,0,.9,.64,brass)
 add(2.85,9.57,0,11,.46,.52,cedar,.18)
 timber(4,7.52,0,.26,6.72,cedar,-.82)
 add(-1.22,8.58,0,2.18,1,1.26,slate)
 add(1.31,11.7,0,1.47,.31,1.47,slate)
 light(1.31,12.02,0,.5,.42)
 bake()
 const hook=group(root),lift=workshop(hook)
 lift.pack(0,0,0,2.03,city?slate:0xc18a49)
 lift.add(0,-.93,0,2.51,.21,2.38,cedar)
 for(const v of [-1,1])lift.timber(v*.61,.6,0,.078,3.16,dark,v*.42)
 lift.bake()
 const rope=group(root),line=workshop(rope)
 line.timber(0,-.5,0,.073,1,brass);line.bake()
 return (t,rest)=>{
  const h=rest?4.52:4.66+3.52*sin(t*1.12)
  hook.position.set(7.96,h,0)
  rope.position.set(7.96,10.52,0);rope.scale.y=10.52-h-1.92
 }
}


export function cargoScene(scene,ensemble,part,stoneMap){
 surface.onBeforeCompile=shader=>{
  shader.uniforms.grain={value:stoneMap}
  shader.vertexShader='varying vec3 grainPos;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n grainPos=(instanceMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='uniform sampler2D grain; varying vec3 grainPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uvStone=grainPos.xz+grainPos.y*vec2(.34,.89);
    vec3 rock=texture2D(grain,uvStone*.085).rgb;
    diffuseColor.rgb*=.65+.68*rock;
  `)
 }
 const root=group(scene),live=new Map(),people=[],casts=new Map()
 root.name='山海漕运'
 let used=0
 function actor(at,role,t,phase,x,y,z,yaw,flying=false,work=false){
  const id=role?'General':'Elder'
  const key=id+(flying?'F':'W')
  if(!ensemble.has(id))return
  if(!casts.has(key))casts.set(key,society(id,ensemble.get(id),ensemble.get(id+'Low')))
  let model=people.find(o=>!o.on&&o.key===key)
  if(!model){
   const root=new T.Group(),a=casts.get(key)(role?0xffedca:0xffdcbb)
   a.mesh.scale.setScalar(a.height*.52);root.add(a.mesh)
   if(flying){const m=part('Keel');m.rotation.y=PI;m.scale.setScalar(.81);root.add(m)}
   model={root,a,key};people.push(model)
  }
  used++;model.on=true
  const {root:r,a}=model
  if(r.parent!==at)at.add(r)
  r.visible=true;r.position.set(x,y,z);r.rotation.y=yaw
  const lift=work?.49+.48*sin(phase+t*3):0
  a.pose(t,phase,lift,.17*sin(t+phase),+flying,true,flying||work?undefined:3.4*sin(.76*t+phase),lift*.65,0,lift*.44)
 }
 return (t,player,atlas,low)=>{
  for(const o of live.values())o.on=false
  for(const a of people)a.on=false
  used=0
  const g=atlas?.guild
  const build=(key,rev,v,make)=>{
   let o=live.get(key)
   if(o&&o.rev!==rev){dispose(o);o=null}
   if(!o){
    const base=group(root)
    base.name=key
    o={base,rev,step:make(base)};live.set(key,o)
   }
   o.on=true;o.base.position.set(v.x,v.y,v.z)
   o.base.rotation.y=atan2(-v.dz,v.dx)
   return o
  }
  if(g){
   for(const s of g.ships){
    const v=shipPose(s,atlas.motion??atlas.time),range=player.distanceTo(v)
    if(range>(low?420:780))continue
    const hi=range<(low?95:175)
    const {base,step}=build(s.id,hi,v,o=>convoy(o,s,ensemble,hi))
    step(t)
    if(range<87&&used<12)for(const sign of [-1,1])
     actor(base,1,t,sign*1.8,-10+sin(t+sign),.53+.67*sin(t+sign),sign*6,PI/2,true)
   }
   for(const b of [...g.roads,...g.cities]){
    const city=b.kind==='city'
    if(!city&&player.distanceTo(b)<(low?880:1430)){
     const detail=player.distanceTo(b)<700
     build('road'+b.id,b.stage+'-'+detail,b,o=>deck(o,b,ensemble,detail))
    }
    if(b.done||b.closed)continue
    const v=workPose(b),range=player.distanceTo(v)
    if(range>(low?240:580))continue
    const {base,step}=build('work'+b.id,b.stage,v,o=>scaffold(o,city))
    step(t,!!b.hold?.startsWith('停工'))
    if(range<(low?55:102)&&used<15){
     const phase=city?1:2
     actor(base,0,t,phase,.34,.2,-1.14,1.24,false,true)
     actor(base,1,t,phase+2,3.18,2.915,3.64,PI/2,false,true)
     actor(base,1,t,phase+5,-2.46,2.915,-3.87,1.48,false,true)
     const u=sin(.76*t+phase)
     actor(base,0,t,phase+1,3.4*u,.2,1.04,cos(.76*t+phase)>0?1.57:-1.57)
    }
   }
  }
  for(const a of people)if(!a.on){a.root.visible=false;a.root.removeFromParent()}
  for(const [key,o] of live)if(!o.on){dispose(o);live.delete(key)}
 }
 function dispose(o){
  o.base.removeFromParent()
  o.base.traverse(m=>{if(m.isInstancedMesh)m.dispose()})
 }
}

