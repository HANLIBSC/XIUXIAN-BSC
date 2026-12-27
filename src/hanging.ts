import * as T from 'three'
import {rim,ledge,cuts} from './crag.js'
const {sin,cos,PI,max,min,hypot}=Math

// Indexed, hard-edged ledges. A single shared quarry and one shared cut
// limestone course are instanced for the whole province.
export function hewn(outline,sections){
 const p=[],faces=[],n=outline.length
 for(const [h,r,x,z] of sections)for(const [u,v] of outline)p.push(u*r+x,-h,v*r+z)
 const top=p.length/3,last=(sections.length-1)*n,[h,,x,z]=sections.at(-1)
 p.push(0,0,0,x,-h,z)
 for(let i=0;i<n;i++){
  const j=(i+1)%n
  faces.push(top,j,i,top+1,last+i,last+j)
  for(let k=0;k<last;k+=n)faces.push(k+i,k+j,k+j+n,k+i,k+j+n,k+i+n)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setIndex(faces)
 const m=g.toNonIndexed()
 m.computeVertexNormals()
 return m
}
// Suspended strands carry little opposing leaf sprays. Their anchors never
// move. The loose ends have more travel and the same prevailing wind.
function tendril(clock){
 const p=[]
 function quad(a,b,c,d){p.push(...a,...b,...c,...a,...c,...d)}
 for(let j=0;j<4;j++){
  const v=t=>[.47*sin(j*5)+.061*sin(11*t+j),-t*(.61+.13*j),.12*cos(j*7)+.04*sin(21*t+j)]
  for(let k=0;k<13;k++){
   const a=v(k/13),b=v((k+1)/13)
   quad(a,b,[b[0]+.017,b[1],b[2]+.012],[a[0]+.017,a[1],a[2]+.012])
   const s=(k+j)%2?1:-1,w=.132*(1-k*.038)
   quad(a,[a[0]+w*s*.58,a[1]-.006,a[2]-.052],[a[0]+s*w,a[1]-.071,a[2]+.058],[a[0]+s*w*.43,a[1]-.06,a[2]+.04])
  }
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(p,3));mesh.computeVertexNormals()
 const leaf=new T.MeshLambertMaterial({side:T.DoubleSide})
 leaf.onBeforeCompile=s=>{
  s.uniforms.drift=clock
  s.vertexShader='uniform float drift;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.x+=position.y*position.y*.23*sin(position.y*5.+drift*1.6+instanceMatrix[3].x);`)
 }
 return {mesh,leaf}
}
export function mountainWorks({batch,brick,soil,clock},cliff){
 const rock=hewn(ledge,cuts),paving=hewn(rim,[[0,.986,0,0],[.24,1,0,0],[.78,1,0,0],[1,.97,0,0]])
 const ivy=tendril(clock)
 return function build(root,trim,pads,style,plantings,lanterns,water){
  const {kind,gold,stone,wood,roof}=style
  const bed=[],masonry=[],vines=[],falls=[]
  const moss=[0x436752,0x588142,0x5e6c39,0x476452,0x436b4a,0x555938][kind]
  const tree=[0x335e57,0x699444,0x9d5324,0xb9658a,0x42875f,0x943820][kind]
  const rockColor=[0x607682,0x7b8776,0xa48059,0x776c85,0x527679,0x655960][kind]
  for(const p of pads){
   const {x,y,z,w,d,roots,threshold}=p
   for(let j=0;j<roots.length;j++){
    const b=roots[j]
    bed.push([b.x,y-2,b.z,b.rx,b.h,b.rz,b.a,rockColor,.84+.23*cos(j*11.7+x)])
    if(!j||threshold||j>=roots.length-2)continue
    const u=x+(b.x-x)*1.12,v=z+(b.z-z)*1.12
    const f=.5+.5*sin(j*4.21+x-z)
    // Moss covers the chipped shoulders and drapes over the crag.
    if(f>[.5,.06,.61,.32,.21,.67][kind]){
     const a=x+(u-x)*1.18,c=z+(v-z)*1.18
     bed.push([u,y-1.61,v,b.rx*.96,2.16,b.rz*.96,b.a,moss,.83+.23*f])
     vines.push([a,y-2.04,c,1.6+b.rx*.36,5+(kind===1?38:22)*f,2.77,b.a,moss,1.28])
    }
   }
   for(const [drop,h,size,color] of [[0,1.12,1,stone],[1.08,.29,.99,gold],[1.34,1.33,.963,roof]])
    masonry.push([x,y-drop,z,w*.5*size,h,d*.5*size,0,color,1])
   if(threshold)continue
   for(const s of [-1,1]){
    const garden=kind===1||kind===3||kind===4
    // Gardens sit on planted shoulders, framing the roofs without
    // intruding on the straight procession or the side bridgeheads.
    if(w>=40)for(const side of [-1,1]){
     const u=x+w*.386*s,v=z+d*.397*side
     const size=(garden?10.4:5.2)+w*.031+sin(u*.4+v)*2
     if(garden||side<0){
      bed.push([u,y+.59,v,4.65,4.12,4.88,s*.77,moss,.93])
      plantings.push([u,y+.17,v,size*.87,size,size*.93,sin(u)*PI,tree,1.18])
      if(kind===1||w>100)plantings.push([u-s*3.1,y+.15,v+side*1.5,size*.58,size*.61,size*.57,s*.94,moss,1.13])
     }
     const q=x+w*.42*s,t=z+d*.342*side
     lanterns.push([q,y-1.46,t,.86,.98,.86,.72,0xffc861,1])
    }
    if((kind===1||kind===4||w>90)&&w>=39){
     const h=51+w*.31+sin(x+z+s)*23
     const u=x+s*w*.245
     falls.push([u,y-h*.5-.2,z+d*.5+.21,2+w*(kind===1?.14:.078),h,5,0,0xffffff,1])
     if(kind===1||w>100)falls.push([u-s*(2+w*.10),y-.58*h-.2,z+d*.5+.13,w*.025,h*1.16,3,0,0xffffff,1])
    }
   }
  }
  batch(root,rock,cliff,bed)
  batch(root,paving,soil,masonry)
  batch(trim,ivy.mesh,ivy.leaf,vines)
  batch(trim,water.plane,water.stream,falls)
 }
}
// Join arbitrary pairs of points by timber beams without allocating separate
// geometries, keeping rails continuous around turns and over inclined paths.
export function joinery(group,batch,brick,soil,links){
 if(!links.length)return
 const mesh=batch(group,brick,soil,links.map(([a,b,w,h,c])=>[0,0,0,w,h,1,0,c,1]))
 const o=new T.Object3D(),u=new T.Vector3(),v=new T.Vector3()
 links.forEach(([a,b,w,h],i)=>{
  u.fromArray(a);v.fromArray(b)
  o.position.lerpVectors(u,v,.5)
  o.lookAt(v)
  o.scale.set(w,h,u.distanceTo(v)+.08)
  o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
 })
 mesh.computeBoundingSphere()
}
