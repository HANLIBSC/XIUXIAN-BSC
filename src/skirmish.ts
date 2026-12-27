import * as T from 'three'
import {combatRig} from './flightCast.ts'
import {battleMotion,Fighter,ease} from './warMotion.ts'
import {warLens} from './warLens.ts'
import {warSteel} from './warSteel.ts'
import indices from './wing-indices.json'
import {formation,elapsed,cohort,beat,releaseAt,incomingHits} from './battle.js'
import {randomAt,coastHeight,roofAt,highBlock} from './geography.js'

const {sin,cos,PI,max,min,abs,floor,hypot}=Math
const V=()=>new T.Vector3(),C=h=>new T.Color(h)
const ink=[C(0xff7647),C(0x36d9ff)],light=[C(0xffda87),C(0xa1fffa)]
const gold=C(0xffc45b),pearl=C(0xfffaeb)
const phase=(side,n)=>randomAt(n,side,213)
const full=PI*2
function sealMap(){
 const cv=document.createElement('canvas');cv.width=cv.height=1024
 const g=cv.getContext('2d')
 g.translate(512,512)
 g.strokeStyle=g.fillStyle='#fff'
 g.lineJoin='round'
 const line=(x,y,u,v,width=3)=>{
  g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 const circle=(r,w)=>{
  g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,full);g.stroke()
 }
 for(const [r,w] of [[482,3],[463,6],[426,2],[344,5],[325,2],[197,4],[185,2],[87,5],[53,2]])circle(r,w)
 for(let i=0;i<96;i++){
  g.rotate(full/96)
  line(433,0,449+i%3*5,0,i%3?3:7)
  if(i%12===0){
   g.save();g.translate(381,0)
   for(let j=0;j<3;j++){
    const x=j*17-17
    if((i/12)&(1<<j)){line(x,-38,x,38,9)}
    else{line(x,-38,x,-6,9);line(x,6,x,38,9)}
   }
   g.restore()
   g.save();g.rotate(PI/8)
   g.beginPath();g.moveTo(489,0);g.lineTo(380,13);g.lineTo(301,0);g.lineTo(380,-13);g.fill()
   g.restore()
   line(85,0,317,0)
   line(317,0,0,317)
   line(317,0,195,28,5);line(317,0,195,-28,5)
   line(87,0,129,128,4);line(87,0,129,-128,4)
  }
 }
 const m=new T.CanvasTexture(cv);m.anisotropy=4
 return m
}
function warfield(scene,ensemble,dot,lens){
 const root=new T.Group()
 root.name='诸宗交锋';scene.add(root)
 const item=new T.Object3D(),place=V()
 const batches=[]
 function batch(geometry,material,n,order=0){
  const mesh=new T.InstancedMesh(geometry,material,n);mesh.frustumCulled=false
  mesh.count=0;mesh.renderOrder=order;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(mesh);batches.push(mesh)
  return mesh
 }
 function add(m,c=null){
  const k=m.count
  if(k>=m.instanceMatrix.count)return
  item.updateMatrix();m.setMatrixAt(k,item.matrix)
  if(c)m.setColorAt(k,c)
  m.count++
 }
 const rigs=[],activeRigs=new Map()
 const people=['General','Oracle','Elder','Dancer'].map((id:any)=>{
  const ref=ensemble.get(id+'Low'),rig=combatRig(id,ref)
  rigs.push(rig)
  const cloth=new T.MeshLambertMaterial({map:ref.material.map,side:T.DoubleSide})
  cloth.onBeforeCompile=shader=>{
   rig.compile(shader)
   shader.vertexShader='attribute float dissolve; varying float vapor;\n'+shader.vertexShader.replace('#include <project_vertex>','vapor=dissolve;\n#include <project_vertex>')
   shader.fragmentShader='varying float dye,vapor;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    if(vapor>0. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))))<vapor)discard;
    float l=dot(diffuseColor.rgb,vec3(.26,.66,.08));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.81,.213,.091),vec3(.06,.524,.77),dye)*(.19+1.42*l),.42);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.81,.51),max(0.,-vapor));
   `)
  }
  const setup=near=>{
   const g=new T.BufferGeometry()
   rig.attach(g,240)
   activeRigs.set(g,rig)
   g.setIndex(near?ref.geometry.index:indices[id])
   g.setAttribute('dissolve',new T.InstancedBufferAttribute(new Float32Array(240),1).setUsage(T.DynamicDrawUsage))
   return batch(g,cloth,240)
  }
  return [setup(false),setup(true)]
 })
 const blade=new T.OctahedronGeometry(1)
 const flat=new T.MeshBasicMaterial({fog:true})
 const steel=batch(blade,flat,1000)
 const flare=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({transparent:true,map:dot,blending:T.AdditiveBlending,depthWrite:false,opacity:.84,fog:false}),3000,6)
 const sigil=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:sealMap(),transparent:true,opacity:.69,depthWrite:false,side:T.DoubleSide,fog:false,blending:T.AdditiveBlending}),600,5)
 const ripple=batch(new T.TorusGeometry(1,.012,4,50),new T.MeshBasicMaterial({transparent:true,opacity:.87,depthWrite:false,fog:false,blending:T.AdditiveBlending}),600,5)
 const shield=new T.Mesh(new T.SphereGeometry(1,56,22,0,full,0,PI*.498),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{field:{value:ink[1]},t:{value:0},power:{value:.8}},
  vertexShader:`varying vec3 norm,toEye,pos;
   void main(){vec4 v=modelViewMatrix*vec4(position,1.);pos=position;
    norm=normalMatrix*normal;toEye=-v.xyz;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec3 norm,toEye,pos;uniform vec3 field;uniform float t,power;
   void main(){
    float rim=pow(1.-abs(dot(normalize(norm),normalize(toEye))),3.2);
    float ring=pow(.5+.5*cos(46.*pos.y-3.*t),32.);
    float f=atan(pos.x,pos.z);
    float rays=pow(.5+.5*cos(f*36.+pos.y*6.),48.);
    gl_FragColor=vec4(field,(.034+rim*.62+ring*.135+rays*.105)*power);
   }`
 }))
 shield.renderOrder=3;root.add(shield)
 const ribbons=new T.BufferGeometry(),count=44000
 const vertex=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const tint=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
 const idx=[]
 for(let i=0;i<count-2;i+=2)idx.push(i,i+1,i+2,i+2,i+1,i+3)
 ribbons.setAttribute('position',vertex);ribbons.setAttribute('color',tint)
 ribbons.setIndex(idx)
 const rays=new T.Mesh(ribbons,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,depthWrite:false,transparent:true,fog:false}))
 rays.frustumCulled=false;rays.material.forceSinglePass=true;rays.renderOrder=4;root.add(rays)
 let cursor=0,eye=null
 const dir=V(),axis=V(),last=V(),tmp=V()
 // A ribbon follows its actual parabolic flight path. Its ends taper in
 // world space and it remains visible edge-on, including an overhead camera.
 function arc(a,b,lift,bend,u0,u1,width,col,alpha,n=6){
  if(u0>=u1||cursor+2*(n+3)>count)return
  for(let i=0;i<=n;i++){
   const k=i/n,u=u0+(u1-u0)*k,curve=4*u*(1-u)
   tmp.lerpVectors(a,b,u);tmp.y+=lift*curve;tmp.z+=bend*curve
   dir.subVectors(b,a);dir.y+=lift*(4-8*u);dir.z+=bend*(4-8*u)
   axis.subVectors(eye,tmp).cross(dir).normalize().multiplyScalar(width*(.08+.92*k))
   if(!i){
    vertex.setXYZ(cursor,tmp.x,tmp.y,tmp.z);tint.setXYZW(cursor++,0,0,0,0)
    vertex.setXYZ(cursor,tmp.x,tmp.y,tmp.z);tint.setXYZW(cursor++,0,0,0,0)
   }
   for(let d=-1;d<=1;d+=2){
    vertex.setXYZ(cursor,tmp.x+axis.x*d,tmp.y+axis.y*d,tmp.z+axis.z*d)
    tint.setXYZW(cursor++,col.r,col.g,col.b,alpha*k)
   }
  }
  vertex.setXYZ(cursor,tmp.x,tmp.y,tmp.z);tint.setXYZW(cursor++,0,0,0,0)
  vertex.setXYZ(cursor,tmp.x,tmp.y,tmp.z);tint.setXYZW(cursor++,0,0,0,0)
  last.copy(tmp)
 }
 const screen=new T.Quaternion()
 function spark(p,r,c){
  if(eye.distanceToSquared(p)<7)return
  item.position.copy(p);item.scale.set(r,r,1);item.quaternion.copy(screen);add(flare,c)
 }
 function disc(p,r,a,x,y,c,obj=sigil){
  if(eye.distanceToSquared(p)<4.0||r>10&&eye.distanceTo(p)<r*.37)return
  item.position.copy(p);item.scale.set(r,r,r);item.rotation.set(x,y,a,'YXZ');add(obj,c)
 }
 const up=V().set(0,1,0),offset=V(),apex=V()
 function comet(a,b,stage,arcH,bend,side,f=1,miss=false){
  if(stage<0||stage>1.32)return
  if(stage<1||miss){
   const start=max(0,stage-.47)
   // Build the spell outwards from the palm. When the target slips
   // past, let it overshoot on its tangent instead of hitting empty air.
   f*=ease(0,.089,stage)*(miss?1-ease(.98,1.19,stage):1)
   if(f<.001)return
   arc(a,b,arcH,bend,start,stage,.29*f,ink[side],.43)
   arc(a,b,arcH,bend,start,stage,.082*f,light[side],1)
   spark(last,2.86*f,ink[side])
   dir.subVectors(b,a);dir.y+=arcH*(4-8*stage);dir.z+=bend*(4-8*stage)
   item.position.copy(last).addScaledVector(dir.normalize(),.6*f);item.quaternion.setFromUnitVectors(up,dir.normalize())
   item.scale.set(.067*f,.72*f,.067*f);add(steel,pearl)
  }else{
   const k=(stage-1)/.32
   spark(b,(1-k)*6.8*f,light[side])
   disc(b,f*(.3+2.1*k),k,-.45,.71*sin(b.z),ink[side],ripple)
   for(let i=0;i<6;i++){
    const phi=i*2.4,wx=k*3.4*f
    offset.set(b.x+cos(phi)*wx,b.y+wx*(sin(phi)-.35*k),b.z+wx*sin(i*7.2))
    spark(offset,(1-k)*.97*f,light[side])
   }
  }
 }
 const motion=battleMotion(),slots=motion.fighters,weapons=warSteel(root),escort:Fighter[]=[]
 root.userData.fighters=slots
 const target=V(),from=V(),pos=V()
 const finishes=[new Map<number,number>(),new Map<number,number>()]
 function world(pt:T.Vector3,a:Fighter){pt.multiplyScalar(a.size).applyQuaternion(a.rotation).add(a)}
 function rider(a:Fighter,low:boolean){
  if(!a.visible)return
  const dist=eye.distanceTo(a)
  if(dist<1.45)return
  const mesh=people[a.role][!low&&dist<24?1:0]
  const {mode,progress:u,side,size,time:t}=a
  item.position.copy(a);item.scale.setScalar(size);item.quaternion.copy(a.rotation)
  rigs[a.role].write(mesh.geometry,mesh.count,a,a.grip,a.tip,a.palm)
  mesh.geometry.attributes.dissolve.setX(mesh.count,mode==='fall'?ease(.74,.99,u)-.87*a.hit:0)
  add(mesh);a.drawn=true
  world(a.grip,a);world(a.tip,a);world(a.palm,a);world(a.knot,a);world(a.belt,a)
  weapons.rider(a,dist,eye,low)
  if(mode==='seal'){
   const scale=ease(.08,.48,u)*(1-ease(.56,.84,u))*size
   if(scale>.03){
    const r=(a.volley?1.55:.96)*scale
    disc(a.palm,r,t*a.hand*3,a.dive,a.yaw,light[side])
    disc(a.palm,r*.35,-t*4,a.dive,a.yaw,ink[side],ripple)
    spark(a.palm,scale*(a.volley?1.84:.92),ink[side])
    spark(a.palm,scale*.39,pearl)
   }
  }else if(mode==='fall'){
   if(a.hit>0){
    place.copy(a.start);place.y+=1
    spark(place,3.97*a.hit,light[1-side])
    disc(place,.25+1.42*(1-a.hit),t,.09,a.spin,light[1-side],ripple)
   }
   for(let k=0;k<7;k++){
    const h=a.seed*74+k*2.4,d=1+u*(3.1+cos(h))
    place.set(a.x+d*cos(h),a.y+.81+u*(k-2),a.z+d*sin(h))
    spark(place,.51*(1-u),light[side])
   }
  }
 }
 // Only a nearby pair of crossed blades creates sparks. A dodge is a miss.
 const left=new T.Line3(),right=new T.Line3(),cross=V()
 function clashes(t:number){
  for(const a of slots[0]){
   if(!a.drawn)continue
   const other=slots[1][a.mark]
   if(a.mode==='slash'&&a.progress>.39&&a.progress<.73&&t-a.slashAt>.48&&
      other?.drawn&&other.mode==='slash'&&other.mark===a.index&&a.distanceToSquared(other)<16){
    left.set(a.grip,a.tip);right.set(other.grip,other.tip)
    right.closestPointToPoint(a.tip,true,cross)
    left.closestPointToPoint(cross,true,place)
    right.closestPointToPoint(place,true,cross)
    if(place.distanceToSquared(cross)<.16){
     a.slashPoint.lerpVectors(place,cross,.5);a.slashAt=t
    }
   }
   const u=(t-a.slashAt)/.24
   if(u>=0&&u<1){
    spark(a.slashPoint,2.75*(1-u),gold)
    for(let k=0;k<6;k++){
     const h=a.seed*27+k*2.4,r=u*(1.28+.58*sin(5*h))
     place.set(r*cos(h),r*sin(h)-.36*u*u,r*sin(h*3)).add(a.slashPoint)
     spark(place,.47*(1-u),pearl)
    }
   }
  }
 }
 function commit(){
  weapons.end()
  for(const m of batches){
   m.visible=m.count>0
   if(!m.visible)continue
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
   if(m.geometry.attributes.dissolve){
    activeRigs.get(m.geometry).flush(m.geometry)
    m.geometry.attributes.dissolve.needsUpdate=true
   }
  }
  ribbons.setDrawRange(0,max(0,(cursor/2-1)*6))
  vertex.needsUpdate=tint.needsUpdate=true
  root.userData.disciples=people.flat().reduce((n,m)=>n+m.count,0)
 }
 let turn=0,old='',marchTime=0
 function parade(m,p,dt,atlas,low){
  const heading=p.yaw,delta=heading-turn
  if(old!==m.id){old=m.id;turn=heading;escort.length=0}
  else turn+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*4))
  const ca=cos(turn),sa=sin(turn),lean=sin(heading-turn)
  const t=marchTime+=dt,list=escort
  for(let j=0;j<m.n*cohort;j++){
   const a=list[j]||(list[j]=new Fighter(0,j,97))
   a.begin(t)
   const team=floor(j/cohort),lane=floor(team/2),sign=team%2?1:-1
   const u=j%cohort,k=phase(0,j),row=floor(u/4),col=u%4
   const sway=sin(t*1.12+k*11),depth=floor(lane/3),wing=lane%3
   const x=sign*(4.7+col*2.4+wing*7.8+depth*1.9+.75*sway+.73*row)
   const f=5+depth*16+7.4*wing+row*4.49+col*1.42+1.5*cos(t*.86+team*1.41)+k
   a.x=p.x+x*ca-f*sa;a.z=p.z-x*sa-f*ca
   const y=p.y-1.95+wing*3.6+row*.9+2.4*sin(2.1*lane)+1.55*sway-1.43*depth
   const floorY=max(coastHeight(a.x,a.z),roofAt(a.x,a.z,atlas))
   a.y=max(y,floorY+5+k*3)
   if(highBlock(a.x,a.y,a.z,atlas,1.7,3.1)){a.visible=false;continue}
   a.yaw=turn+PI+.07*sin(t*.84+team)+.045*sway
   a.bank=.58*lean+.09*sway
   a.dive=.06*cos(t*1.11+k*8)
   a.orient();rider(a,low)
  }
 }
 let prev='',now=0
 return function render(b,raw,dt,camera,low,atlas,p){
  const march=atlas?.march||atlas?.escort
  root.visible=!!b||!!march
  if(!b)lens.stop()
  if(!root.visible){old='';return}
  eye=camera.position;screen.copy(camera.quaternion)
  weapons.begin()
  shield.visible=!!b
  if(!b){
   for(const m of batches)m.count=0
   cursor=0
   parade(march,march.pilot||p,dt,atlas,low)
   commit()
   return
  }
  const diff=raw-now
  now=b.id!==prev||abs(diff)>.45?raw:now+dt+min(.035,max(-.035,(diff-dt)*.23))
  prev=b.id
  const t=max(beat*b.round,elapsed(b,now)),local=t-beat*b.round
  for(const m of batches)m.count=0
  cursor=0
  motion.frame(b,t,atlas)
  if(lens.active){
   lens.apply(b,slots,dt,camera)
   screen.copy(camera.quaternion)
  }
  old=''
  const siege=b.siege
  const cx=b.x+(siege?0:7),cz=b.z+(siege?0:-7)
  const mid=V().set(cx,b.y+1.3,cz)
  let advantage=b.points[0]-b.points[1]
  const winning=advantage>0?0:1
  const siegeStrength=max(.21,min(.9,.54-advantage*.001))
  const ward=b.teams[1].ward>b.round
  const attackerWard=b.teams[0].ward>b.round
  const barrier=shield.material.uniforms
  barrier.t.value=t;barrier.field.value=ink[ward?1:attackerWard?0:siege?1:winning]
  barrier.power.value=ward||attackerWard?.89:siege?siegeStrength:.72
  shield.scale.set(siege?52:15,siege?23:19,siege?52:15)
  shield.position.copy(mid)
  if(!siege){
   for(let i=0;i<3;i++){
    target.copy(mid);target.y+=5+i*5+.7*sin(t+i)
    disc(target,13+i*6,t*(i%2?-.64:.44),-1.57,0,i===1?gold:ink[winning])
   }
   target.copy(mid);target.y+=35
   arc(target,mid,0,0,0,1,1.5,light[winning],.74)
   spark(mid,19,ink[winning])
  }else{
   target.copy(mid);target.y+=22
   disc(target,29,t*.14,-1.57,.2,light[1])
   spark(target,17,ink[1])
  }
  for(let side=0;side<2;side++){
   const sign=side===0?-1:1,active=b.teams[side].ward>b.round
   pos.set(b.x+sign*(siege?37:32),b.y+40+2.18*sin(t*.58+side),b.z-13)
   const radius=active?30:23+2*sin(t*.57+side)
   disc(pos,radius,t*.22*sign,.15,-sign*.54,ink[side])
   disc(pos,radius*.64,-t*.57*sign,.15,-sign*.54,light[side])
   spark(pos,26,ink[side])
   if(active){
    const point=V().copy(pos);point.z+=16
    disc(point,36,t*.66,-1.35,.08,light[side]);spark(point,22,light[side])
   }
   for(const a of slots[side])rider(a,low)
  }
  clashes(t)
  const pending=incomingHits(b)
  for(const side of [0,1]){
   finishes[side].clear()
   for(const [victim,caster] of pending[1-side])finishes[side].set(caster,victim)
  }
  for(const [i,k,v] of b.salvos){
   const casualty=finishes[i].get(k),mark=casualty??v
   const a=slots[i][k],z=slots[1-i][mark],h=phase(i,k)
   const release=releaseAt(h),span=casualty==null?1.06:beat-release
   const u=(local-release)/span
   if(!a?.visible||!z?.visible||u<0||u>1.32||a.mode==='fall'||z.mode==='fall')continue
   // Freeze the origin once the spell has left the hand. A late observer
   // can still reconstruct the launch and the intended intercept.
   const fire=b.round*beat+release
   if(a.launchAt!==fire){
    if(a.drawn&&u<.095)a.launch.copy(a.palm)
    else{
     formation(b,i,k,fire,a.launch)
     a.launch.y+=1.08
    }
    a.launchAt=fire
   }
   from.copy(a.launch)
   formation(b,1-i,mark,fire+span,target,true)
   target.y+=1
   comet(from,target,u,2+h*10,7*sin(k*6.12+i),i,k%4===0?1.24:.9,casualty==null&&!!target.evading)
  }
  // Assault on the actual western wall, or on the vein itself.
  for(let i=0;i<8;i++){
   const side=siege?0:i%2,army=b.teams[side],slot=i%army.line.length
   if(!army.line[slot])continue
   // The siege battery fires from the central seal, independently of duels.
   from.set(b.x+(side?1:-1)*(siege?37:32),b.y+40+2.18*sin(t*.58+side),b.z-13)
   const u=((t+i*.42)%2.81)/1.85
   if(siege)target.set(b.x-58,b.y+5,b.z+(i%2?-1:1)*(15+(i*7)%10))
   else target.set(cx+sin(t+i)*3,b.y+5,cz+cos(t+i)*3)
   comet(from,target,u,6,5*sin(i),side,1.34)
  }
  for(const c of b.casts){
   const since=t-c.t
   if(since<0||since>2.85)continue
   const side=c.side
   from.set(c.x,c.y,c.z)
   if(c.move==='sword'){
    if(since>1.12)continue
    for(let n=0;n<max(1,c.hit);n++){
     const dest=slots[1-side][c.to-n]
     if(!dest)continue
     target.copy(dest.mode==='fall'?dest.start:dest);target.y+=1
     const count=c.hit>1?1:3
     for(let k=-count;k<=count;k++)comet(from,target,since/.71,.5+abs(k)*1.42,k*2.28,side,k===0?1.65:.81)
    }
    if(since<.8){
     from.y-=1.36
     disc(from,4.5+since*4,since*2,-1.57,0,gold)
    }
   }else{
    from.y-=1.35
    disc(from,min(8,since*13),t,-1.57,0,light[side])
    disc(from,min(7,since*11),-t,-1.57,0,ink[side])
    // Keep the wave below the rider and away from the chase camera.
    from.y+=min(1.4,since*.58)
    disc(from,min(3.5,.3+since*2),t,-1.57,0,ink[side],ripple)
   }
  }
  commit()
 }
}
export function skirmish(scene,ensemble,dot){
 const lens=warLens()
 let render
 function tick(b,t,dt,camera,low,atlas=null,p=null){
  if(!b&&!render&&!atlas?.march&&!atlas?.escort)return
  if(!render)render=warfield(scene,ensemble,dot,lens)
  render(b,t,dt,camera,low,atlas,p)
 }
 return Object.assign(tick,{lens})
}
