import {courtTrees} from './citadel.js'
import {waterside} from './bracken'
import {woodland} from './sylvan'
import * as T from 'three'
import {seeded} from './valley'
const {sin,cos,PI}=Math,TAU=PI*2,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
function needles(kind){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d'),rand=seeded(900+kind),r=(a,b)=>a+rand()*(b-a)
 ctx.lineCap='round'
 function shoot(x,y,dir,size,n){
  const a=x+cos(dir)*size,b=y+sin(dir)*size
  ctx.strokeStyle='#443e37';ctx.lineWidth=n*1.22+.7
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+(a-x)*.7,y+(b-y)*.36,a,b);ctx.stroke()
  if(n){
   const count=n>1?4:3
   for(let j=0;j<count;j++)shoot(a,b,dir+.63*(j-(count-1)/2)+r(-.4,.4),size*r(.53,.847),n-1)
  }else{
   const l=r(.62,1)
   for(let j=0;j<(kind?15:19);j++){
    const t=r(0,TAU),len=r(3,26),dx=a+cos(t)*len,dy=b+sin(t)*len
    const m=Math.floor(Math.min(255,255*l*r(.62,1.44)))
    ctx.fillStyle=ctx.strokeStyle='rgb('+m+','+m+','+m+')'
    if(!kind){
     const p=dir+r(-1.27,1.27)
     ctx.lineWidth=r(1.1,3.1);ctx.beginPath();ctx.moveTo(dx,dy);ctx.lineTo(dx+cos(p)*r(7,32),dy+sin(p)*r(7,24));ctx.stroke()
    }else{
     const rad=r(2.2,7.5)
     ctx.beginPath()
     for(let k=0;k<12;k++){
      const u=k*PI/6+t,v=k%2===0?rad*r(.62,1.31):rad*(kind===2?.64:.35)
      ctx.lineTo(dx+v*cos(u),dy+v*sin(u)*.73)
     }
     ctx.fill()
    }
   }
  }
 }
 for(let i=0;i<6;i++)shoot(256,273,TAU*i/6-.46,r(49,83),3)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
export function forest(scene,trees,stone){
 const rnd=seeded(4736),r=(a,b)=>a+rnd()*(b-a)
 const clock={value:0},branches=[],colors=[],indices=[],pads=[[],[],[]]
 const dummy=new T.Object3D(),u=V(),v=V(),Y=V(0,1,0)
 const trunks=new T.MeshLambertMaterial({vertexColors:true})
 trunks.onBeforeCompile=s=>{
  s.uniforms.grain={value:stone}
  s.vertexShader='varying vec3 trunk;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrunk=position;')
  s.fragmentShader='varying vec3 trunk;uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 uv0=vec2(trunk.x+trunk.z*.73,trunk.y*.4+trunk.x*.24);
  diffuseColor.rgb*=.14+2.21*texture2D(grain,uv0*.63).b*texture2D(grain,uv0*.199).b;`)
 }
 const color=new T.Color()
 function limb(a,b,rad,w,hi){
  let d=V().subVectors(b,a).normalize(),count=hi?8:5
  u.crossVectors(d,Y)
  if(u.lengthSq()<.0001)u.set(1,0,0)
  u.normalize();v.crossVectors(d,u).normalize()
  const start=branches.length/3
  for(let j=0;j<2;j++)for(let i=0;i<count;i++){
   let t=i*TAU/count,p=j?b:a,h=(j?w:rad)*r(.95,1.078),e=p.clone().addScaledVector(u,cos(t)*h).addScaledVector(v,sin(t)*h)
   e.addScaledVector(d,j?w*.291:-rad*.291)
   branches.push(e.x,e.y,e.z)
   color.setHex(i%2?0x41332b:0x47392e).multiplyScalar(r(.43,1.03))
   colors.push(color.r,color.g,color.b)
   if(!j){
    const k=start+i,next=start+(i+1)%count
    indices.push(k,next,next+count,k,next+count,k+count)
   }
  }
 }
 const palette=[[0x1a3937,0x113033,0x314a38,0x3f543e,0x465839],[0x931908,0xb3320c,0xa1200f,0x771405,0xd04e18],[0xe38c8d,0xffddd1,0xffb3b6,0xc65e69,0xf5b4a2]]
 function spray(point,radius,kind,br,detail){
  const list=pads[kind],rgb=palette[kind]
  let base=rgb[Math.floor(rnd()*rgb.length)]
  const count=detail===2?13:detail?8:5
  for(let j=0;j<count;j++){
   const a=r(-PI,PI),r0=radius*r(.08,.58),tilt=j%3?-.45:-1.03
   dummy.position.copy(point).add(V(cos(a)*r0,r(-.106,.2)*radius,sin(a)*r0*.78))
   dummy.rotation.set(tilt+r(-.51,.33),a,r(-.4,.4),'YXZ')
   const width=radius*r(1.119,1.969)
   dummy.scale.set(width,width*r(.377,.717),1)
   dummy.updateMatrix()
   color.setHex(j%4?base:rgb[Math.floor(rnd()*rgb.length)]).multiplyScalar(r(.45,1.71)*br)
   list.push([dummy.matrix.clone(),color.clone()])
  }
 }
 function tree(x,y,z,H,kind,detail,lean=0){
  const angle=r(-PI,PI),n=detail?10:6
  let pt=V(x,y-.68,z)
  for(let j=1;j<=n;j++){
   const t=j/n
   let q=V(x+H*(t*lean+.113*sin(t*4.1)*sin(angle)+.044*sin(t*13.8)),y+H*(t-.048*cos(7*t)),z+H*(.132*sin(t*3.8)*cos(angle)+.038*cos(14*t)))
   limb(pt,q,H*.054*(1.173-t),H*.047*(1.168-t),detail)
   if(j/n>.24){
    let a=angle+j*2.399,dist=H*(.61-t*.365)*r(.68,1.14)
    let last=pt
    const parts=detail?4:2
    for(let k=1;k<=parts;k++){
     const g=k/parts,fade=1-g
     let end=pt.clone().add(V(cos(a)*dist*g,H*(.169*g+.068*sin(g*6.1)+.085*g*g),sin(a)*dist*g))
     limb(last,end,dist*(.049*fade+.033),dist*(.046*fade+.014),detail)
     if(k===parts||detail&&k>1){
      for(let sign of detail?[-1,1]:[1]){
       const theta=a+sign*r(.51,1.51),L=r(.1,.23)*H
       let joint=end.clone().add(V(L*cos(theta),r(.045,.163)*H,L*sin(theta)))
       limb(end,joint,L*.086,L*.024,0)
       if(detail===2)for(let off of [-.6,.61]){
        let twig=joint.clone().add(V(L*.61*cos(theta+off),.044*H,L*.67*sin(theta+off)))
        limb(joint,twig,L*.042,L*.012,0);spray(twig,H*r(.097,.145),kind,.55+t*.56,1)
       }
       spray(joint,H*r(.123,.213)*(detail?1:1.69),kind,.61+t*.48,detail)
      }
     }
     last=end
    }
   }
   pt=q
  }
  spray(pt,H*.451,kind,1.24,detail)
 }
 for(let t of trees)tree(...t)
 const stands=[
 [-14.8,1.07,173.3,7.36,1,2,.559],[-13.42,.42,168.18,3.14,0,1,-.2],[.85,1.08,167.7,5.91,0,2,-.449],
 [4.2,1.78,161.26,4.72,1,1,.23],[-16.75,.73,151.4,6.5,0,1,.413],[-17.11,2.91,143,6.86,1,1,.19],
 [9.4,3.65,151.1,5.66,1,1,.32],[13.1,4.34,144.6,6.81,0,1,.32],[-17.45,3.41,102,7,0,1,.126],
 [-10.6,1.12,60.8,10.4,1,1,.4],[15,2.4,31,7.1,1,1,-.21],[-16.35,1.5,4.7,9.7,1,1,.15],[-16,3.5,-3.2,9,0,1,0],
 [6.6,1.3,-152,9,1,0,0],[-11,3.7,110,9,0,1,.3],[86.4,79.51,-134,5.23,1,1,.24],[104.5,79.18,-133,6.51,0,1,-.2],
 [294,141.6,-364,10.12,1,1,.28],[324,141.6,-364,10.24,0,1,-.24]]
 for(let q of stands)tree(...q)
 for(let j=0;j<28;j++){
  const a=j*2.399
  const [x,y,z]=[[359,3.1,74],[397,3.63,76],[418,6.94,62],[381,2.48,58]][j%4]
  tree(x+r(7,10)*cos(a),y,z+r(5.2,9)*sin(a),r(3.2,7),2,j%4?0:1,r(-.47,.47))
 }
 for(const t of courtTrees)tree(...t)
 let wood=new T.BufferGeometry()
 wood.setAttribute('position',new T.Float32BufferAttribute(branches,3));wood.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 wood.setIndex(indices);wood.computeVertexNormals()
 scene.add(new T.Mesh(wood,trunks))
 for(let i=0;i<3;i++){
  const m=new T.MeshLambertMaterial({map:needles(i),alphaTest:.237,side:T.DoubleSide,alphaToCoverage:true})
  m.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`#ifdef USE_FOG
     // A thin leaf transmits diffuse light through its backlit side.
     outgoingLight+=diffuseColor.rgb*vec3(.243,.229,.18)*(.32+.68*smoothstep(.19,.68,fogColor.r));
     #endif
     #include <opaque_fragment>`)
   s.vertexShader=s.vertexShader.replace('#include <defaultnormal_vertex>',`
     #include <defaultnormal_vertex>
     vec3 foliageNormal=vec3(position.x,.64,position.y);
     transformedNormal=mat3(viewMatrix)*normalize(foliageNormal+vec3(.31*sin(instanceMatrix[3].x*18.),0.,.27*cos(instanceMatrix[3].z*2.)));`)
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    normal*=faceDirection;`)
   s.uniforms.breeze=clock
   s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float t=instanceMatrix[3].x+instanceMatrix[3].z*2.+breeze*1.7;
   transformed.y+=.022*sin(t+position.x*5.2);
   transformed.z+=.056*sin(t*.91+position.y*3.7);`)
  }
  const foliage=new T.InstancedMesh(new T.PlaneGeometry(1,1),m,pads[i].length)
  pads[i].forEach(([mat,c],j)=>{foliage.setMatrixAt(j,mat);foliage.setColorAt(j,c)})
  scene.add(foliage)
 }
 woodland(scene,trees.scatter,clock)
 waterside(scene,trees.bank,clock)
 return t=>clock.value=t
}
