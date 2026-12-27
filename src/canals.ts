import * as T from 'three'
const {PI,sin,cos,abs,hypot,atan2,min,max}=Math
// Paired trading wards. The width of the island and the palace envelopes
// are fixed by the shared landing and collision map.
const radius=j=>89+17*cos(j*.85)
const timber=0x5c3829,red=0x8c3822,oak=0x886341,plank=0x926e52
const ashlar=0x706955,granite=0x525659,brass=0xcd974f,slate=0x253b41

// One fan of ceramic tiles with swept corners. It is instanced above
// windows, the jetty arcade and the smaller, uppermost lookout canopies.
function eave(){
 const p=[],faces=[]
 const rows=6,cols=12
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const x=i/rows*2-1,z=j/cols*2-1
  const y=(1-abs(x))**2+.64*z**6*(.37+.63*x*x)
  p.push(x*.5,y,z*.5)
  if(i===rows||j===cols)continue
  const k=i*(cols+1)+j
  faces.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(faces)
 g.computeVertexNormals()
 return g
}
export function canals({root,mesh,emit,box,line,animate}){
 const tile=eave(),teak=new T.CylinderGeometry(1,1.12,1,8)
 const lanterns=[],boats=[],flags=[]
 const block=(x,y,z,w,h,d,c,a=0)=>emit(box,x,y,z,w,h,d,c,0,a)
 const column=(x,z,base,top,r,c)=>emit(teak,x,(base+top)/2,z,r,top-base,r,c)
 function beam(a,b,w,d,c){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
  const length=hypot(dx,dy,dz)
  if(length<.001)return
  emit(box,a[0]+dx*.5,a[1]+dy*.5,a[2]+dz*.5,w,d,length+.04,c,-atan2(dy,hypot(dx,dz)),atan2(dx,dz))
 }
 function lamp(x,y,z,size,tonal){
  lanterns.push([x,y,z,size,tonal])
  for(const sign of [-1,1])block(x,y+sign*.68*size,z,.83*size,.18*size,.83*size,brass)
  column(x,z,y-1.36*size,y-.67*size,.063*size,red)
 }
 function awning(x,y,z,w,h,d,c){
  emit(tile,x,y,z,w,h,d,c)
  const e=d*.5
  beam([x,y+h,z-e],[x,y+h,z+e],.22,.21,brass)
  for(const s of [-1,1]){
   const X=x+s*w*.5
   block(X,y-.09,z,.23,.24,d*.72,timber)
   for(const f of [-1,1]){
    for(let i=0;i<3;i++){
     const t=i/3,r=(i+1)/3
     beam([X,y+h*.64*t**6,z+e*f*t],[X,y+h*.64*r**6,z+e*f*r],.124,.15,brass)
    }
   }
  }
  for(const f of [-1,1])block(x,y+h*1.32,z+e*f,.37,.34,.36,brass,.71)
 }
 for(const s of [-1,1]){
  for(let j=-4;j<=4;j++){
   const x=radius(j)*s,z=38*j,dock=x-s*20.34
   const local=t=>x-s*t,way=dock-s*2.44
   const tier=j===-1?'Tower':j%2?'Hall':'Monastery'
   // Carved foundation with a heavy cutwater, overhanging upper walk
   // and open cross-braced stilt bents at the tide line.
   const y=2.5
   block(x+s*.46,-6.42,z,37.2,15.6,37.93,granite)
   for(const [h,w,t,col] of [[-9.87,39,.94,ashlar],[-7.39,38,.38,oak],[-.77,38.7,.43,brass],[.34,40,1.51,ashlar],[1.71,41.5,1.54,timber]])
    block(x,h,z,w,t,37.91,col)
   for(let i=0;i<6;i++){
    const v=z-15.5+6.2*i
    for(let f=-1;f<=1;f+=2){
     block(x+f*18.98,-4.67,v,.73,10.7,1.54,timber)
     block(x+f*18.98,-2.14,v,1.12,.39,1.96,brass)
    }
    column(way,v,-16.2,3.45,.51,timber)
    column(way,v,2.97,3.61,.63,brass)
    beam([local(18),-3.7,v],[way,1.5,v],.62,.57,oak)
    if(i===5)continue
    beam([way,-8.5,v],[way,.72,v+6.2],.48,.44,timber)
    beam([way,-8.5,v+6.2],[way,.72,v],.44,.48,oak)
    for(let a=0;a<3;a++)block(local(18.27),-1.95,v+2.23+a*.81,.36,3.08,.18,red)
   }
   // Fit the existing buildings to their lots. Leave the tower on
   // the high wharf, with alternating low and tall merchant halls.
   const width=tier==='Tower'?34:tier==='Monastery'?30.5+(j===0?1.6:0):31+1.7*cos(j+2*s)
   mesh(tier,x,y,z,width,-s*PI*.5)
   const path=local(19.74)
   block(path,1.62,z,7.49,1.28,37.91,oak)
   for(let i=0;i<24;i++)block(path,2.36,z-18.21+1.583*i,7.53,.27,1.533,i%3===0?plank:oak)
   block(way,2.57,z,.38,.26,37.86,brass)
   for(let f=-1;f<=1;f+=2){
    const v=z+f*10.54
    // Railing bay, squared brackets and a smaller cornice up the mast.
    const length=13.8+(j%2?.8:-.33)
    const h=8.52+.48*cos(f+j)+.48*(j===-1?1:0)
    const px=local(19.24)
    awning(px,h,v,5.91,1.44,length,slate)
    for(const side of [-1,1]){
     const q=v+side*5.27
     column(way+s*.89,q,2.43,h,.22,red)
     block(way+s*.89,h-.29,q,1.82,.38,1.23,brass)
     block(way+s*.89,h-.68,q,1.12,.46,.77,red)
     lamp(way+s*.12,h-1.29,q,.94,side*f)
    }
    block(way,3.63,v,.24,.23,13.32,red)
    block(way,3.15,v,.14,.13,13.32,brass)
    if((j+f+s)%3===0){
     const px=local(17.42)
     column(px,v,2.38,15,.36,timber)
     awning(px,13.94,v,4.06,1.35,5.61,0x375858)
     for(const u of [-1,1])lamp(px-s*1.47,12.32,v+1.66*u,1.28,u)
     flags.push([px-s*.68,10.65,v,1.91,5.38,0x9e301c])
    }
   }
   // Where the shoreline changes width, a short oblique gallery keeps
   // the two levels of the boardwalk visually continuous.
   if(j<4){
    const nx=s*(radius(j+1)-19.74)
    const p=[path,2.09,z+16.8],q=[nx,2.09,z+21.21]
    beam(p,q,5.78,.73,timber)
    const a=[way,3.51,z+16.31],b=[nx-s*2.97,3.51,z+21.69]
    beam(a,b,.23,.24,red)
    const mid=(way+nx-s*2.97)/2
    column(mid,z+19,-15,4.46,.41,oak)
    if(j%2===0)lamp(mid,5.29,z+19,1.05,1)
   }
   const end=abs(j)===4
   if(end){
    const f=j>0?1:-1,front=z+f*18.85
    // End grain pier facade, where the pilings meet the open water.
    block(x,-4.63,front,40.08,11.04,.45,ashlar)
    for(let i=-3;i<=3;i++){
     const px=x+i*6.28
     column(px,front+f*.69,-15.41,4.21,.55,timber)
     column(px,front+f*.69,3.58,4.41,.66,brass)
     block(px,.8,front+f*.69,1.78,.44,1.77,oak)
     if(i<3){
      beam([px,-9,front+f*.61],[px+6.2,1,front+f*.61],.43,.48,oak)
      beam([px+6.2,-9,front+f*.61],[px,1,front+f*.61],.43,.48,timber)
     }
    }
    block(x,3.73,front+f*.68,37.67,.27,.27,red)
    for(const side of [-1,1]){
     const px=x+side*18.84
     column(px,front+f*.68,3.1,17.84,.27,red)
     block(px,17.52,front+f*.68,4.78,.21,.22,brass)
     flags.push([px,14.55,front+f*.7,2.65,5.54,side===1?0x8d231a:0x23646b])
     lamp(px,10.37,front+f*.67,1.35,1)
    }
   }
   // The berth and its steps sit parallel to the channel. Keep the
   // southernmost bay clear of the traveller's circular landing.
   const quay=way-s*3.48
   const reverse=j%2?-1:1
   for(let i=0;i<20;i++){
    const h=2.43-i*.579,v=z+reverse*(i*.81-10.14)
    block(quay,h-.56,v,4.31,1.08,.833,i%3===2?oak:plank)
   }
   for(const f of [-1,1]){
    const u=quay+f*1.89
    beam([u,1.39,z-reverse*10.5],[u,-10.31,z+reverse*5.84],.36,.71,timber)
    beam([u,3.46,z-reverse*10.5],[u,-8.06,z+reverse*5.84],.17,.18,red)
    for(let i=0;i<5;i++)column(u,z+reverse*(i*4.05-10.14),-15,3.56-i*2.895,.23,timber)
   }
   const berth=z+reverse*10.85
   block(quay,-9.64,berth,5.88,1.03,10.97,oak)
   for(const sign of [-1,1]){
    column(quay,berth+sign*4.28,-15.28,-7.96,.38,timber)
    block(quay,-7.9,berth+sign*4.28,.92,.26,.95,brass)
   }
   if(j>=0&&j<=3){
    const X=quay-s*8.36,Z=berth-reverse*3.48
    const boat=mesh('Ship',X,-12.81,Z,12.72,PI/2+.104*sin(j))
    if(boat)boats.push([boat,j*.53+s])
    line([[quay,-7.96,berth],[quay-s*4.14,-10,berth],[X,-9.6,Z]],.087,oak)
   }
  }
 }
 const brassGlow=new T.MeshBasicMaterial(),wind={value:0}
 const paper=new T.SphereGeometry(1,8,5)
 const lamps=new T.InstancedMesh(paper,brassGlow,lanterns.length)
 const o=new T.Object3D()
 lanterns.forEach(([x,y,z,r,tone],i)=>{
  o.position.set(x,y,z);o.scale.set(.5*r,.69*r,.5*r);o.updateMatrix()
  lamps.setMatrixAt(i,o.matrix);lamps.setColorAt(i,new T.Color(tone>0?0xffbe65:0xff8542))
 })
 lamps.computeBoundingSphere();root.add(lamps)
 const fabric=new T.MeshLambertMaterial({side:T.DoubleSide})
 fabric.onBeforeCompile=s=>{
  s.uniforms.estuary=wind
  s.vertexShader='uniform float estuary;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float w=uv.y*5.2+estuary*2.4+instanceMatrix[3].z;
    transformed.z+=(.47*sin(w)+.21*cos(uv.x*8.+estuary*3.))*(1.-uv.y);
    transformed.x+=.064*cos(w*1.46)*(1.-uv.y);`)
  s.fragmentShader='varying vec2 portSilk;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 a=abs(portSilk-.5);
    float border=step(.419,a.x)+step(.446,a.y);
    float emblem=abs(a.x+a.y*2.-.245);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.55,.18),.81*min(1.,border+1.-smoothstep(.016,.034,emblem)));`)
  s.vertexShader='varying vec2 portSilk;\n'+s.vertexShader.replace('float w=uv.y','portSilk=uv;float w=uv.y')
 }
 const cloth=new T.InstancedMesh(new T.PlaneGeometry(1,1,5,9),fabric,flags.length)
 flags.forEach(([x,y,z,w,h,c],i)=>{
  o.position.set(x,y,z);o.scale.set(w,h,1);o.rotation.y=abs(z)>170?0:PI*.5
  o.updateMatrix();cloth.setMatrixAt(i,o.matrix);cloth.setColorAt(i,new T.Color(c))
 })
 cloth.computeBoundingSphere();root.add(cloth)
 animate.push(t=>{
  wind.value=t
  brassGlow.color.setScalar(.96+.045*cos(t*3.31)+.022*sin(t*5.67))
  for(const [boat,q] of boats){
   boat.position.y=-12.81+.14*sin(t*.83+q)
   boat.rotation.z=.025*sin(t*.56+q)
   boat.rotation.x=.021*cos(t*.82+q)
  }
 })
}
