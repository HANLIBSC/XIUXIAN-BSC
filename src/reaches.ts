import * as T from 'three'
import {sites} from './land.js'
import {seeded} from './valley'
const {sin,cos,PI}=Math,TAU=PI*2,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export function reaches(scene,part,glow){
 const random=seeded(1103),r=(a,b)=>a+(b-a)*random()
 const C=(color,metal=.3)=>new T.MeshStandardMaterial({color,metalness:metal,roughness:.44})
 const bronze=C(0xb1823b,.53),rim=C(0xd8bd79,.43),jade=C(0x284447,.19),stone=C(0x455458,.11)
 const fire=new T.MeshBasicMaterial({color:0xffca66})
 const add=(o,g,x,y,z)=>{g.add(o);o.position.set(x,y,z);return o}
 const mesh=(shape,m,...args)=>add(new T.Mesh(shape,m),...args)
 const base=(width,h,y,m,g)=>mesh(new T.CylinderGeometry(width,width*1.014,h,48),m,g,0,y,0)
 function pc(name,g,x,y,z,k){
  const o=add(part(name),g,x,y,z);o.scale.setScalar(k);return o
 }
 const rings=[],spires=[],beams=[],groups=[],bloom=[]
 let pets,may,flotilla,compass,lamps
 for(const s of sites.slice(9)){
  const i=s.i,a=add(new T.Group(),scene,s.x,i===13?142:0,s.z);groups.push(a)
  if(i!==13){
   for(const [w,h,y,m]of [[5.76,2,.01,stone],[5.8,.08,.94,rim],[5.62,.32,1.1,jade],[5.46,.15,1.28,stone],[4.99,.066,1.36,bronze],[4.88,.12,1.41,jade]])base(w,h,y,m,a)
   for(let j=0;j<8;j++){
    let t=TAU*j/8+PI/8
    let x=5.26*sin(t),z=5.26*cos(t)
    mesh(new T.CylinderGeometry(.189,.32,1.44,8),stone,a,x,1.98,z)
    mesh(new T.CylinderGeometry(.26,.26,.07,8),bronze,a,x,2.71,z)
    const lamp=mesh(new T.OctahedronGeometry(.197),fire,a,x,2.95,z)
    lamp.scale.y=1.57
    glow(V(x,2.96,z),1.89,0xff8e27,.61,a)
   }
  }
  const r0=pc('Hoop',a,0,i===13?.38:1.502,0,i===13?1.82:4.53);r0.rotation.x=PI*.5
  const flame=glow(V(0,2,0),11,0xffb630,.56,a)
  const wake=mesh(new T.CylinderGeometry(.029,.5,43,16),new T.MeshBasicMaterial({color:0xffcb5a,transparent:true,opacity:.43,depthWrite:false,blending:T.AdditiveBlending}),a,0,22.44,-2.8)
  bloom.push({r0,wake,flame})
  if(i===9){
   for(let j=-4;j<=4;j++){
    let t=j*.329
    const k=j===0?6.08:r(2.52,3.94)
    const sword=pc('Keel',a,21.6*sin(t),k*1.76,-28.75*cos(t)-3,k)
    sword.rotation.set(-PI*.5,t*.23+r(-.084,.084),-t*.248,'ZXY')
    spires.push({sword,k})
    const h=pc('Hoop',a,21.6*sin(t),.32,-28.75*cos(t)-3,k*.717)
    h.rotation.x=PI*.5
   }
  }
  if(i===10){
   pets=new T.InstancedMesh(new T.SphereGeometry(.076,6,3),new T.MeshBasicMaterial({color:0xffc4b5}),717)
   pets.frustumCulled=false;a.add(pets)
   may=Array.from({length:717},()=>[r(-36,36),r(0,17),r(-31,19),r(.3,.96)])
   const w=new T.CylinderGeometry(.204,.182,.307,10),lamp=new T.MeshBasicMaterial({color:0xffb34b})
   flotilla=new T.Group();a.add(flotilla)
   for(let j=0;j<98;j++){
    const v=j*2.4,d=r(5.7,30),x=d*sin(v),z=d*cos(v)
    mesh(w,lamp,flotilla,x,.171,z)
    glow(V(x,.271,z),2.1,0xff7b33,.66,flotilla)
   }
  }
  if(i===11){
   compass=pc('Scope',a,0,.74,-9.07,1.13)
   for(let j=0;j<7;j++){
    let t=TAU*j/7
    const beam=pc('Hoop',a,9*sin(t),1.6+j*.53,9*cos(t)-9,1.5)
    beam.rotation.x=PI*.5;beams.push(beam)
   }
  }
  if(i===12){
   for(let j=0;j<4;j++){
    const ring=pc('Hoop',a,0,15,-32,21-j*2.8)
    ring.rotation.y=.32*j
    rings.push(ring)
   }
   for(let j=-3;j<=3;j++){
    const ship=pc('Vessel',a,j*11.7,0,-31-abs(j)*5,j===0?1.37:r(.82,1.37))
    ship.rotation.y=.2+.16*j
   }
  }
  if(i===13){
   lamps=new T.InstancedMesh(new T.CylinderGeometry(.31,.249,.78,8),new T.MeshBasicMaterial(),96)
   a.add(lamps);lamps.frustumCulled=false
   for(let j=0;j<96;j++)lamps.setColorAt(j,new T.Color(j%3?0xff9341:0xffda77))

  }
 }
 const dummy=new T.Object3D()
 function abs(a){return Math.abs(a)}
 return (t,s,pos)=>{
  const lit=s.beacons||{}
  groups.forEach((g,i)=>{
   const range=g.position.distanceTo(pos)
   g.visible=range<288&&(i!==4||pos.y>64)
   if(!g.visible)return
   const a=!!lit[i+9],{r0,wake,flame}=bloom[i]
   r0.rotation.z=t*(a?.5:.083)
   wake.visible=range>21&&i!==4;wake.material.opacity=Math.min(1,Math.max(0,(range-21)/37))*((a?.317:.132)+.052*sin(t))
   flame.material.opacity=(a?.62:.14)+.09*cos(3*t)
   if(i===0)spires.forEach(({sword,k},j)=>{sword.position.y=k*(a?2.99:1.72)+.31*sin(t+j)})
   if(i===1){
    flotilla.visible=a
    for(let j=0;j<may.length;j++){
     const [x,y,z,k]=may[j]
     dummy.position.set(x+4.7*sin(.56*t+k*6+z),(y+17-t*k%17)%17,z+.96*cos(t+y))
     dummy.rotation.set(t+j,t*.83+y,x);dummy.scale.set(1,.21,.63);dummy.updateMatrix();pets.setMatrixAt(j,dummy.matrix)
    }
    pets.instanceMatrix.needsUpdate=true
   }
   if(i===2){
    compass.rotation.y=t*.13
    beams.forEach((b,j)=>{b.position.y=1.4+j*(a?4.23:.58)+sin(t*.83+j);b.rotation.z=t*.32})
   }
   if(i===3)rings.forEach((o,j)=>{o.rotation.z=(j%2?1:-1)*t*.1;o.rotation.y=.18*cos(t*.217+j)+j*(a?.78:.12)})
   if(i===4){
    lamps.visible=a
    if(a)for(let j=0;j<96;j++){
     let k=9.55+Math.abs(sin(j*147.53))*47.6
     dummy.position.set((j%2?-1:1)*k+1.62*sin(t*.17+j),3.71+((t*.912+j*9.63)%38),-24+23*sin(j*4.33+t*.021))
     dummy.rotation.set(sin(t+j)*.15,j,.081*cos(t+j));dummy.scale.set(.78,.91,.78)
     dummy.updateMatrix();lamps.setMatrixAt(j,dummy.matrix)
    }
    lamps.instanceMatrix.needsUpdate=true
   }
   if(i===4)g.children.forEach(c=>{if(c.name==='Hoop'&&c.position.y>12){c.rotation.z=t*c.scale.x*.011;c.visible=a}})
  })
 }
}
