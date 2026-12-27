import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{sin,cos,PI}=Math
export function air(scene,glow,part){
 // A pair of linked spars carries each wing. Long feathers lag behind the shoulder.
 const birds=[]
 const bone=new T.SphereGeometry(1,10,6),ivory=new T.MeshLambertMaterial({color:0xffefd7}),black=new T.MeshLambertMaterial({color:0x192532}),red=new T.MeshLambertMaterial({color:0xb5140a})
 const leg=(obj,p,v,mat,angle=0)=>{
  let m=new T.Mesh(bone,mat);m.scale.copy(v);m.position.copy(p);m.rotation.z=angle;obj.add(m);return m
 }
 function bird(){
  let root=new T.Group();scene.add(root)
  leg(root,V(),V(.53,.133,.15),ivory)
  leg(root,V(.588,.029,0),V(.38,.049,.05),black,.1)
  leg(root,V(.964,.08,0),V(.127,.084,.076),ivory)
  leg(root,V(.97,.14,0),V(.064,.04,.056),red)
  leg(root,V(1.17,.07,0),V(.167,.025,.024),black,-.071)
  const wings=[]
  for(const side of [-1,1]){
   leg(root,V(-.68,-.044,.043*side),V(.43,.016,.017),black,.043)
   let joint=new T.Group(),tip=new T.Group()
   root.add(joint);joint.add(tip);tip.position.set(.028,0,side*.634)
   let w=leg(joint,V(0,0,side*.34),V(.318,.063,.441),ivory);w.rotation.y=.16*side
   leg(tip,V(-.033,0,side*.23),V(.263,.052,.37),ivory).rotation.y=-side*.33
   for(let n=0;n<6;n++){
    let q=leg(tip,V(-.28+.052*n,.007,.364*side+side*.055*n),V(.32,.024,.083),n>=2?black:ivory)
    q.rotation.y=side*(.12+.162*n)
   }
   wings.push((theta)=>{
    joint.rotation.x=side*.6*sin(theta);tip.rotation.x=side*(.52*sin(theta-.9)+.097)
   })
  }
  return {root,wings}
 }
 for(let j=0;j<6;j++){
  let c=bird();c.root.scale.setScalar(.98+(j%3)*.097);birds.push(c)
 }
 const wind=new T.Group();scene.add(wind)
 const leaf=new T.Shape();leaf.moveTo(-.1,-.006);leaf.quadraticCurveTo(-.045,.066,.076,0);leaf.quadraticCurveTo(-.041,-.061,-.1,-.006)
 const fall=new T.InstancedMesh(new T.ShapeGeometry(leaf,3),new T.MeshLambertMaterial({side:T.DoubleSide}),112)
 fall.frustumCulled=false;wind.add(fall)
 const dummy=new T.Object3D()
 for(let i=0;i<fall.count;i++)fall.setColorAt(i,new T.Color(i%3?0xd54c17:0xff9e31))
 const pulse=new T.Group(),streaks=new T.Group();scene.add(pulse,streaks)
 const corona=part('Hoop');corona.rotation.x=PI*.5;pulse.add(corona)
 const radiance=glow(V(0,1.44,0),8,0xffda47,.9,pulse)
 const boltMaterial=new T.LineBasicMaterial({color:0xf4fdff,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 for(let j=0;j<8;j++){
  let curve=[]
  for(let i=0;i<38;i++){
   const r=Math.pow(i/37,.54)
   curve.push(V(r*(sin(i*8+j*2)+sin(i*1.7+j)*.76+j*.56-1.5),i*.63,r*(cos(i*17+j)+.56*sin(j*8.4))))
  }
  streaks.add(new T.Line(new T.BufferGeometry().setFromPoints(curve),boltMaterial))
 }
 const light=new T.PointLight(0xffad39,0,15);scene.add(light)
 const aura=new T.Group();scene.add(aura)
 const drops=[]
 for(let j=0;j<56;j++){
  let shape=new T.Mesh(new T.OctahedronGeometry(.035),new T.MeshBasicMaterial({color:j%3?0xffb44c:0x73f3e6}))
  shape.scale.set(.61,3.6,.61);aura.add(shape);drops.push(shape)
 }
 let age=10,storm=false
 return {
  cast(blue=false){age=0;storm=blue},
  tick(dt,t,p,scale){
   let angle=t*.063+.029
   for(let i=0;i<birds.length;i++){
    let b=birds[i],a=angle-.049*i,d=49+(i%2?-1:1)*i*1.41
    b.root.position.set(36*sin(a)-8,6+.36*i+2.1*sin(a*3.2)+.22*sin(t*2+i),145-d*.66*cos(a))
    b.root.rotation.y=-a;b.root.rotation.z=.088*sin(a*2)
    b.wings.forEach(move=>move(t*3.72+i*.84))
   }
   for(let i=0;i<fall.count;i++){
    const f=t*(.72+sin(i*83)*.22)
    dummy.position.set(14*sin(16*i)+1.5*sin(t+i),10-((f+152.8*i)%10),180-75*(.5+.5*sin(7.4*i))+.8*cos(t*.62+i))
    dummy.rotation.set(t*.3+i*5,t*1.23+i,t*1.07+i*.33);dummy.scale.setScalar(.7+.38*sin(i))
    dummy.updateMatrix();fall.setMatrixAt(i,dummy.matrix)
   }
   fall.instanceMatrix.needsUpdate=true
   age+=dt
   const phase=Math.min(age/1.94,1)
   light.intensity=0
   aura.visible=pulse.visible=phase<1
   streaks.visible=storm&&age<.64
   if(phase>=1)return
   light.position.copy(p);light.position.y+=2.58;light.color.setHex(storm?0x71dbff:0xffbc53)
   light.intensity=(storm?31:13)*(1-phase)**3
   aura.position.copy(p);pulse.position.copy(p);streaks.position.copy(p)
   boltMaterial.opacity=(1-age/.64)*(.75+.25*sin(t*114))
   streaks.rotation.y=sin(age*48)*.8
   radiance.material.opacity=(1-phase)*.72
   corona.scale.setScalar((.81+2.7*phase)*(1-phase**10))
   pulse.rotation.y=phase*3.7;pulse.position.y+=.132+phase*1.47
   for(let i=0;i<drops.length;i++){
    let a=i*2.4+phase*3.86,l=.48+phase*3.1*(.67+.3*cos(i))
    drops[i].position.set(l*cos(a),phase*(1.3+4.8*(.5+.5*sin(i))),l*sin(a))
    drops[i].scale.y=3.6*(1-phase)
   }
  }
 }
}
