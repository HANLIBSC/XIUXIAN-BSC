import {enterValley} from './canopy'
import * as T from 'three'
import {seeded} from './valley'
import {spineHeight} from './spine.js'
import {buildings,sites} from './land.js'
const {cos,sin,abs,max,min,PI}=Math

// Four different silhouettes. One atlas carries alpha, branch and canopy lighting,
// adapting tufts to their local place in a grove instead of repeating a flat tint.
export function groveMap(){
 const tile=512, c=document.createElement('canvas')
 c.width=c.height=2*tile
 const g=c.getContext('2d'),rnd=seeded(7292),r=(a,b)=>a+(b-a)*rnd()
 g.lineCap='round'
 const tint=(k)=>'hsl(0,0%,'+min(100,max(1,k))+'%)'
 const line=(x,y,X,Y,m,w)=>{
  g.strokeStyle=tint(m);g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
 }
 for(let form=0;form<4;form++){
  g.save();g.translate(form%2*tile,form<2?512:0)
  g.beginPath();g.rect(4,4,504,504);g.clip()
  if(form===3){
   // Slender riverbank sedges, seed heads and ferns.
   for(let j=0;j<60;j++){
    const x=r(174,338),a=r(-1,1),b=510-r(165,480)*(1-a*a*.66),k=r(32,100)
    for(let i=0;i<18;i++){
     const f=i/18,u=(i+1)/18
     line(x+a*f**1.44*164,510+(b-510)*f,x+a*u**1.44*164,510+(b-510)*u,k*(.32+.74*f),12*(1-f)+1)
    }
    if(j%8===1)for(let i=0;i<39;i++){
     const f=i/39
     line(x+a*164+r(-5,5),b+f*91,x+a*164+r(-17,17),b+f*91-25,r(69,99),4)
    }
   }
   g.restore();continue
  }
  const stem=t=>256+sin(t*7.22+form*3)*t*(form===1?43:17)+sin(t*19.08)*t*4
  for(let j=0;j<50;j++){
   let f=j/49
   line(stem(f),510-f*467,stem(f+.021),500-f*467,r(35,41),max(2,(1-f)*(form===0?16:23)))
  }
  const bush=form===2
  for(let j=0;j<42;j++){
   const t=j/42,f=form===1?.32+t*.66:.228+t*.74
   const y=508-f*462,x=stem(f),dx=j%2?1:-1
   const L=(form===0?pow(1-t*.86,.8):Math.pow(max(.04,1-(t-.42)**2*2.62),.61))*r(93,206)*dx
   const up=bush?r(-81,117):(1-t)*r(11,52)-24
   const base=r(41,72)+t*22
   for(let n=1;n<=6;n++){
    let z=n/6,u=(n-1)/6
    const X=x+z*L,Y=y+z*up+sin(z*3.8)*12
    line(x+u*L,y+u*up+sin(u*3.8)*12,X,Y,33,5-z*3)
    if(form===1&&n<4||form===0&&n<2)continue
    for(let side of [-1,1]){
     const U=X+dx*(1-t*.529)*r(16,46),V=Y+side*r(6,32)
     line(X,Y,U,V,base*.712,3.2)
     let count=form===1?26:13
     for(let k=0;k<count;k++){
      const q=k/count,angle=r(0,PI*2),u=U*q+X*(1-q)+6*sin(angle),v=V*q+Y*(1-q)+7*cos(angle)
      const color=base*(.24+r(.073,.58)+.46*q)*(side>0?.57:1)
      if(bush){
       g.fillStyle=tint(color)
       for(let a=0;a<6;a++){
        g.fillStyle=tint(color*r(.59,1.32))
        g.beginPath();g.ellipse(u+r(-10,10),v+r(-6,7),r(1,6),r(1,3.9),r(-.7,.7),0,PI*2);g.fill()
       }
      }else{
       line(u,v,u+r(-7,18)*dx,v-r(-14,21),color,r(.9,3.14))
       line(u,v,u+r(-4,17)*dx,v+r(1,14),color*.79,3)
      }
     }
    }
   }
  }
  g.restore()
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=2
 return tex
}
const pow=Math.pow
export function crown(){
 const p=[],idx=[],uv=[]
 const add=(x,y,z,u,v)=>{p.push(x,y,z);uv.push(u,v)}
 for(let j=0;j<3;j++){
  const a=j*PI/3,k=p.length/3
  for(let l=0;l<2;l++){
   const h=l
   for(let i=-1;i<=1;i+=2)add(cos(a)*i*.5,h,sin(a)*i*.5,i*.5+.5,h)
   if(l){
    const q=k+l*2
    idx.push(q-2,q-1,q,q,q-1,q+1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 return g
}

export function woodland(scene,surface,clock){
 const rnd=seeded(9576),r=(a,b)=>a+(b-a)*rnd()
 const atlas=groveMap(), batches=new Map()
 const spruce=[0x192f2c,0x21382e,0x2c402e,0x334932,0x2c433e,0x253934,0x455b41,0x3d4930]
 const scarlet=[0x872511,0x822419,0x9f3716,0xb55c29,0x6c3518]
 const cherry=[0xd58a89,0xcf817f,0xe89a84,0xc5564c,0xedb69f]
 const oak=[0x3e512c,0x4d5c33,0x41572f,0x5d632e]
 const reed=[0x8f9057,0x81934b,0x667044,0x727747,0x9ca64b,0xad9954]
 function scatter(x,y,z,s,near=false,kind=-1,normal=null){
  if(y<.05||y>64||x<10&&x>-19&&z>110&&z<186&&abs(x+5.7)<7.88)return
  for(const [bx,by,bz,k,name] of buildings){
   if(by>72||abs(x-bx)>9)continue
   if(abs(x-bx)<k*(name==='Sanctum'?7.41:5.34)&&abs(z-bz)<k*(name==='Sanctum'?5.2:4.24))return
  }
  for(const b of sites){
   if(abs(x-b.x)<5.7&&abs(z-b.z)<6.8)return
  }
  let f=rnd(),a=kind>=0?kind:f<.56?0:f<.795?1:2
  let h=r(2.57,6.01)*s*(.96+.14*sin(x*.422+z*.231))
  let palm=a===2&&abs(x-383)<58&&abs(z-85)<60
  let col=a===2?(palm?cherry:(sin(x*.087-z*.066)+cos(z*.186+x*.211)>.83||near&&rnd()<.34?scarlet:oak)):a===3?reed:spruce
  let c=col[Math.floor(rnd()*col.length)]
  const id=Math.floor(x/162)+'/'+Math.floor(z/162)
  if(!batches.has(id))batches.set(id,[])
  const width=h*r(.69,1.03)*(a===0?.87:a===3?1.5:1.14)
  batches.get(id).push([x,y-min(.48,h*.09),z,h,width,r(0,PI),a,c,r(.68,1.13),normal])
 }
 // Populate a thin band just above each measured facet. Sampling in 3D avoids
 // floating crowns on slopes and preserves the rocky silhouettes of the cliffs.
 // Cliff seedlings came directly from the vertices of the original
 // mountain. Record those normals once, without querying terrain per frame.
 const planted=new Map(),slopes=new Map()
 for(const seed of surface){
  const x=Math.fround(seed[0])
  if(!planted.has(x))planted.set(x,[])
  planted.get(x).push(seed)
 }
 for(const o of scene.children){
  if(o.name!=='Watershed')continue
  const {position,normal}=o.geometry.attributes
  for(let i=0;i<position.count;i++){
   const matches=planted.get(position.getX(i))
   if(!matches)continue
   for(const seed of matches){
    if(Math.fround(seed[2])!==position.getZ(i)||Math.fround(seed[1])!==position.getY(i))continue
    slopes.set(seed,[normal.getX(i),normal.getZ(i)])
   }
  }
 }
 for(const seed of surface){
  const [x,y,z,s]=seed
  const near=abs(x)<131&&abs(z)<178
  if(near||rnd()<.56)scatter(x,y,z,s,near,-1,slopes.get(seed))
 }
 for(let i=0;i<62000;i++){
  const x=r(-542,542),z=r(-601,553),y=spineHeight(x,z)
  if(y<.12||y>45)continue
  const near=abs(x)<146&&abs(z)<200
  const bank=sin(.102*x+.134*z)+cos(.19*z-.062*x)+sin(.036*z-.17*x)
  if(bank<-.71&&!near&&rnd()<.81)continue
  let e=abs(spineHeight(x+1.28,z)-y)+abs(spineHeight(x,z-.98)-y)
  if(e>2.1&&rnd()<.78)continue
  scatter(x,y,z,r(.83,1.62),near)
 }
 // Accents among the banks. These clumps are outside the low water passage.
 for(let i=0;i<3100;i++){
  const x=r(-139,139),z=r(-164,188),y=spineHeight(x,z)
  if(y>.42)scatter(x,y,z,r(.44,1.03),true)
 }
 for(let i=0;i<230;i++){
  const x=r(-153,152),z=r(-166,188)
  for(let j=0;j<9;j++){
   let X=x+r(-2,2),Z=z+r(-2,2),y=spineHeight(X,Z)
   if(y>.09&&y<9)scatter(X,y,Z,r(.09,.235),true,3)
  }
 }
 const geo=crown(),color=new T.Color(),o=new T.Object3D()
 const m=new T.MeshLambertMaterial({map:atlas,vertexColors:false,alphaTest:.29,side:T.DoubleSide,alphaToCoverage:true})
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <defaultnormal_vertex>',`
    #include <defaultnormal_vertex>
    transformedNormal=mat3(viewMatrix)*normalize(vec3(position.x*1.3,.7+.42*uv.y,position.z*1.3));`)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
   #include <normal_fragment_begin>
   normal*=faceDirection;`)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', `#ifdef USE_FOG
    float sunshine=smoothstep(.36,.839,fogColor.r);
    // A thin leaf transmits diffuse light through its backlit side.
     outgoingLight+=diffuseColor.rgb*vec3(.243,.229,.18)*(.32+.68*smoothstep(.19,.68,fogColor.r));
    #endif
    #include <opaque_fragment>`)
  s.uniforms.treeClock=clock
  s.vertexShader='uniform float treeClock;attribute vec2 slot;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vMapUv=(vMapUv+slot)*.5;
    vec3 home=instanceMatrix[3].xyz;
    float wind=sin(dot(home.xz,vec2(.13,.041))+treeClock*1.58);
    transformed.x+=.024*pow(position.y,2.38)*wind;
    transformed.z+=.01*position.y*wind;
    float d=distance(home,cameraPosition);
    float limit=1.-smoothstep(185.,310.,d);
    float crownLight=.51+1.18*position.y;
    vColor.rgb*=1.46*crownLight;
    transformed*=limit;
  `)
 }
 for(const group of batches.values()){
  const attr=new Float32Array(group.length*2)
  const tile=new T.BufferGeometry()
  tile.setIndex(geo.index);tile.setAttribute('normal',geo.attributes.normal);tile.setAttribute('position',geo.attributes.position);tile.setAttribute('uv',geo.attributes.uv)
  tile.setAttribute('slot',new T.InstancedBufferAttribute(attr,2))
  const trees=new T.InstancedMesh(tile,m,group.length)
  group.forEach(([x,y,z,h,w,a,t,c,b],i)=>{
   o.position.set(x,y,z);o.rotation.set(.015*sin(z),a,.043*sin(x),'YXZ');o.scale.set(w,h,w)
   o.updateMatrix();trees.setMatrixAt(i,o.matrix);trees.setColorAt(i,color.setHex(c).multiplyScalar(b))
   attr[2*i]=t%2;attr[2*i+1]=t<2?0:1
  })
  trees.computeBoundingSphere()
  const bounds=trees.boundingSphere
  trees.onBeforeRender=(_,world,camera)=>{
   trees.count=bounds.distanceToPoint(camera.position)<312?group.length:0
  }
  trees.name='Pine and alder';scene.add(trees)
  enterValley(scene,group,trees)
 }
}

