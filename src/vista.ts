import {geology} from './titans'
import {canals} from './canals'
import {raiseRidges} from './rangesView'
import {lifeAt} from './leylines'
import {sacredTree} from './fusang'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {nearby} from './wonders.js'
import {carving} from './lotus'
const {sin,cos,PI,max,min,hypot,abs,pow,sqrt}=Math
const V=(...args)=>new T.Vector3(...args), tau=2*PI
export function sanctums(scene,ensemble,stone,env){
 const vault=new Map(),ball=new T.SphereGeometry(1,18,13),box=new T.BoxGeometry(),hoop=new T.TorusGeometry(1,.24,6,16)
 const round=new T.CylinderGeometry(1,1,1,72),teardrop=new T.SphereGeometry(1,13,11)
 const gp=teardrop.attributes.position
 for(let i=0;i<gp.count;i++){
  const y=gp.getY(i)
  gp.setXYZ(i,gp.getX(i)*(1-.58*y),y,gp.getZ(i)+y*.39+y*y*.47)
 }
 teardrop.computeVertexNormals()
 const weathered=new T.MeshStandardMaterial({roughness:.64,metalness:.27,envMap:env,envMapIntensity:.39,side:T.DoubleSide})
 weathered.onBeforeCompile=s=>{
  s.uniforms.faults={value:stone}
  s.vertexShader='varying vec3 ledge;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
    ledge=(instanceMatrix*vec4(position,1.)).xyz;
   #else
    ledge=position;
   #endif`)
  s.fragmentShader='uniform sampler2D faults;varying vec3 ledge;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 q=ledge.xy+ledge.z*vec2(.46,.24);
    float leaf=texture2D(faults,q*.19).b;
    float g=texture2D(faults,q*vec2(.039,.019)).r;
    float crack=texture2D(faults,ledge.zy*vec2(.245,.07)).b;
    float grit=texture2D(faults,q*1.06).r;
    diffuseColor.rgb*=clamp(.64+.56*leaf+.69*g+.26*grit+.34*crack,.55,1.52);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.095,.085),.13*smoothstep(.44,.78,g+.37*crack));`)
 }
 const worn=weathered.clone();worn.vertexColors=true;worn.onBeforeCompile=weathered.onBeforeCompile
 const glint=new T.MeshBasicMaterial({color:0xffd47b})
 const oldBlade=scene.getObjectByName('镇岳 · 剑身')
 function install(site){
  const k=site.k,root=new T.Group()
  root.name=site.name;scene.add(root)
  const instances=new Map(),pieces=[],pivots=[],spins=[],animate=[]
  function emit(g,x,y,z,sx,sy,sz,color,rx=0,ry=0,rz=0,quat=null){
   const matrix=new T.Matrix4().compose(V(x,y,z),quat||new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(sx,sy,sz))
   if(!instances.has(g))instances.set(g,[])
   instances.get(g).push([matrix,new T.Color(color)])
  }
  const ell=(...args)=>emit(ball,...args),drum=(x,y,z,w,h,c)=>emit(round,x,y,z,w,h,w,c)
  const leaf=(x,y,z,w,h,d,a,c)=>emit(teardrop,x,y,z,w,h,d,c,0,a)
  function add(g,col){
   const c=new T.Color(col),n=g.attributes.position.count,colors=new Float32Array(n*3)
   for(let i=0;i<n;i++)c.toArray(colors,i*3)
   g.deleteAttribute('uv');g.setAttribute('color',new T.BufferAttribute(colors,3))
   pieces.push(g)
  }
  function shell(n,m,col,point){
   const p=[],idx=[]
   for(let i=0;i<=m;i++)for(let j=0;j<n;j++){
    p.push(...point(j*tau/n,i/m))
    if(i<m){const q=i*n+j,r=i*n+(j+1)%n;idx.push(q,r,q+n,r,r+n,q+n)}
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();add(g,col)
  }
  const line=(points,r,c)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),max(10,points.length*2),r,8),c)
  const ring=(x,y,z,r,u,c)=>add(new T.TorusGeometry(r,u,7,120).translate(x,y,z),c)
  function halo(x,y,z,r,pattern=0){
   const pivot=new T.Group();root.add(pivot);pivot.position.set(x,y,z)
   for(const [s,w] of [[1,.004],[.982,.009],[.9,.003],[.77,.005]]){
    const loop=new T.Mesh(new T.TorusGeometry(r*s,r*w,6,180),glint)
    pivot.add(loop)
   }
   for(let i=0;i<108;i++){
    const a=i*tau/108,l=i%9===0?.033:.008
    emit(box,x+r*.938*sin(a),y+r*.938*cos(a),z,r*.007,r*l,r*.006,0xf3ba6c,0,0,-a)
    if(i%9===0)ell(x+r*.987*sin(a),y+r*.987*cos(a),z,r*.018,r*.018,r*.018,0xc69246)
   }
   if(pattern===1){pivot.rotation.x=.26;spins.push(pivot)}
   return pivot
  }
  function mesh(id,x,y,z,w,ang=0,tilt=0,high=false){
   const ref=ensemble.get(id+(high?'':'Low'))||ensemble.get(id)
   if(!ref)return
   const obj=ref.clone(),g=obj.geometry;g.computeBoundingBox()
   const sz=g.boundingBox.getSize(V()),mid=g.boundingBox.getCenter(V())
   const p=new T.Group();root.add(p);p.position.set(x,y,z);p.scale.setScalar(w/sz.x)
   p.rotation.set(0,ang,tilt,'YXZ');obj.position.set(-mid.x,-g.boundingBox.min.y,-mid.z);p.add(obj)
   pivots.push(p)
   return p
  }
  function tether(start,end,r,sag){
   const a=V(...start),b=V(...end),mid=a.clone().lerp(b,.5)
   mid.y-=2*sag
   const path=new T.QuadraticBezierCurve3(a,mid,b),n=Math.ceil(path.getLength()/(r*2.6))
   for(let j=0;j<=n;j++){
    const p=path.getPointAt(j/n),rotation=new T.Quaternion().setFromUnitVectors(V(0,1,0),path.getTangentAt(j/n))
    rotation.multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),j*PI*.5))
    emit(hoop,p.x,p.y,p.z,r,r*1.72,r,j%11?0x534030:0xc29a55,0,0,0,rotation)
   }
  }
  const bronze=0x785038,dark=0x273747,gold=0xd39744
  raiseRidges({root,env,stone,k})
  const titan=geology(root,ensemble,stone,env,k)
  function plinth(x,z,y,r,c){
   // Skirt of broken bedrock, stepped cornice and a stone-paved top.
   shell(62,22,c,(a,t)=>{
    const w=r*(1.015+.68*(1-t)+(.18*sin(a*6+x)+.195*cos(a*13+t+x)+.13*cos(a*21+t*3)+.084*sin(t*41+2*x+a*6))*(1-.69*t))
    return [x+w*sin(a),y-3-(1-t)*(y+33)+2.1*cos(4*a+x)*(1-t),z+w*cos(a)]
   })
   for(let n=0;n<22;n++){
    const a=n*tau/22,h=y+20
    const r0=r*(1.04+.096*sin(n*23+x))
    const big=k===4
    if(big){
     const z0=z+r0*cos(a),x0=x+r0*sin(a)
     const s=.31+.16*cos(7*n+x)**2
     ell(x0,y-(1-s)*h-6,z0,r*.138,s*h,r*.13,n%3?0x364942:0x637062,.056,a,.025*cos(a))
    }
   }
   for(const [v,w,h,tint] of [[.54,1,1,0xa19177],[1.7,.956,1.41,0x484239],[2.74,.99,.72,0xc1964c],[3.8,.93,1.75,c]])drum(x,y-v,z,w*r,h,tint)
  }
  if(k===0){
   const blade=oldBlade.clone(true);root.add(blade)
   blade.scale.setScalar(1.45);blade.position.y=-21;blade.rotation.z=.108
   for(let i=0;i<33;i++){
    const a=i*2.4,r=66+22*(i%6),s=1.14+.026*(i*19%40)
    const x=r*sin(a),z=cos(a)*r,y=56+1.94*i+19*sin(i*6.5)
    if(z>66&&abs(x)<29)continue
    const turn=sin(a)*.237
    const part=(l,w,h,b,c)=>emit(box,x-l*cos(a)*sin(turn),y+l*cos(turn),z+l*sin(a)*sin(turn),w*s,h*s,b*s,c,0,a,turn)
    part(0,1.6,35,.32,0xc8ebfe);part(0,.19,35,.45,0x457585)
    part(17.9*s,6.38,1.31,1.2,gold);part(21.4*s,.82,6.2,.9,dark);part(24.73*s,1.52,.8,1,gold)
   }
   for(const f of [-1,1]){
    plinth(f*77,77,8,14,0x53697c);plinth(f*168,-69,92,17,0x53697c)
    mesh('Tower',f*77,8,77,18);mesh('Spire',f*168,92,-69,25);mesh('Hall',f*36,1,99,28,-f*.56)
    tether([f*141,126,-72],[-32,283,0],1.97,57)
   }
  }else if(k===1){
   carving({root,mesh,plinth,animate,emit,box,drum,stone,env})
  }else if(k===2){
   const palace=mesh('GrandHall',0,279,0,193,0,PI,true)
   mesh('Vault',0,285,0,107,0,0,true)
   for(let j=0;j<4;j++)drum(0,277+j*2.32,0,106-j*3,2.4,j%2?dark:gold)
   for(let j=0;j<12;j++){
    const a=j*tau/12,x=sin(a),z=cos(a)
    if(j%3!==0){
     mesh('Spire',x*90,271,z*90,26,a,PI)
     mesh('Bell',x*90,286,z*90,18,a)
    }
    const r=204+24*cos(j*3)
    const h=247+71*sin(22.7*j)+j*9
    if(j===0)continue
    tether([x*98,280,z*98],[x*r,h-11,z*r],3.2,39)
    if(j%2===1)tether([x*63,209,z*63],[x*r,h-33,z*r],1.82,71)
   }
   const pupil=halo(0,123,1,42,1);pupil.rotation.x=1.41
   for(let j=0;j<6;j++)ring(0,80+j*3,0,8+j,.67,gold)
   const whirl=new T.Mesh(new T.CircleGeometry(85,128),new T.ShaderMaterial({
    uniforms:{time:{value:0}},vertexShader:'varying vec2 v;void main(){v=position.xy/85.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float time;
    void main(){
      float r=length(v),a=atan(v.y,v.x),t=time*.68;
      float wave=cos(7.*a-14.*r+t)+.42*cos(16.*a-40.*r+t)+.25*sin(33.*a-87.*r+3.*t);
      float scar=pow(max(0.,sin(r*39.+wave+2.*t)),7.);
      vec3 col=mix(vec3(.008,.001,.006),vec3(.34,.012,.002),smoothstep(.07,.8,r))+
       vec3(1.,.23,.042)*scar*max(.0,.55+.29*wave)*smoothstep(.09,.45,r);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
   }))
   whirl.rotation.x=-PI/2;whirl.position.y=-28;root.add(whirl)
   animate.push(t=>whirl.material.uniforms.time.value=t)
  }else if(k===3){
   mesh('Cauldron',0,2,0,105,0,0,true)
   for(let j=0;j<17;j++){
    const a=j*2.399,r=79+j*4.4,x=r*sin(a),z=r*cos(a)
    if(z>61&&abs(x)<36)continue
    const y=max(2,abs(x)-66)*.56
    plinth(x,z,y,18,0x4e604b)
    mesh(j%3===0?'Monastery':'Bell',x,y,z,29,-a+PI)
   }
  }else if(k===4){
   mesh('Spire',0,1,0,76,0,0,true)
   const sphere=mesh('Cloud_astrolabe',0,189,0,132)
   animate.push(t=>sphere.rotation.y=t*.11)
   for(let j=0;j<3;j++)halo(0,225,0,119+31*j,1).rotation.set(.3+j*.52,j*.9,.8*j)
   for(let j=0;j<12;j++){
    const a=j*tau/12,x=156*sin(a),z=156*cos(a)
    if(!j)continue
    const y=22+32*(1-cos(a))
    plinth(x,z,y,13,0x45445f)
    mesh('Pillar',x,y,z,14,a)
   }
  }else if(k===5){
   mesh('Dragon',0,-12,0,104,0,0,true)
   for(let j=0;j<7;j++){
    const a=j*PI*2/7
    if(j)mesh('Pillar',sin(a)*112,-10,cos(a)*122,22,a)
   }
   for(let s of [-1,1]){plinth(s*133,74,83,30,0x2f5250);mesh('Monastery',s*133,83,74,49,-s*.55)}
  }else if(k===6){
   sacredTree({root,mesh,stone,env,animate,titan,plinth})
  }else{
   canals({root,mesh,emit,box,ell,drum,line,animate})
  }
  // A lit, walkable destination in front of the monument.
  const beam=new T.Mesh(new T.CylinderGeometry(3.63,.51,59,22,1,true),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 tex;void main(){float t=1.-tex.y;gl_FragColor=vec4(1.,.78,.28,t*t*(.26+.14*cos(37.6991*tex.x)));}'
  }))
  beam.position.set(0,34,144);root.add(beam)
  const orb=mesh('Orrery',0,2.7,144,4.4)
  animate.push(t=>orb.rotation.y=t*.67)
  drum(0,.06,144,10,.111,0x88795a)
  drum(0,.146,144,8,.09,0x324e55)
  drum(0,1.39,144,1.68,2.61,gold)
  for(let i=0;i<3;i++){
   const g=new T.Mesh(new T.TorusGeometry(3+i*2,.084,7,68),glint)
   g.position.set(0,.256,144);g.rotation.x=-PI/2;root.add(g)
  }
  for(const [g,entries] of instances){
   const o=new T.InstancedMesh(g,weathered,entries.length)
   entries.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)})
   o.computeBoundingSphere();root.add(o)
  }
  const surface=pieces.length?mergeGeometries(pieces):null;pieces.forEach(g=>g.dispose())
  if(surface)root.add(new T.Mesh(surface,worn))
  animate.push(lifeAt(root,ensemble,k))
  const entry={root,animate,spins}
  vault.set(k,entry)
  return entry
 }
 let current=null
 return (t,p,low)=>{
  const site=nearby(p.x,p.z,1370)
  if(current)current.root.visible=false
  if(!site||p.y>2380)return
  current=vault.get(site.k)||install(site)
  current.root.visible=true;current.root.position.set(site.x,site.y,site.z)
  for(const o of current.spins)o.rotation.z=t*.136
  for(const f of current.animate)f(t,low)
 }
}
