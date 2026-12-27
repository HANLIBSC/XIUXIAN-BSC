import {finishStone} from './stoneface'
import {watershed} from './valley'
import {mountStrata} from './crags'
import {mountWorks} from './worksView'
import {regionAt} from './wonders.js'
import {lotusPad,fusangPad} from './ranges.js'
import {sectStyle} from './sectstyle.js'
import {courtyard} from './courtyard'
import {courtMaker} from './temples'
import {fieldCast} from './fieldCast.ts'
import {street} from './choreography.ts'
import * as T from 'three'
import {pigment} from './sects.js'
import {wallParts,grid,span,side,spacing,cell,code,plan,noise,randomAt,plots,smooth,structures,outlying} from './geography.js'
import {firstState} from './society.js'
import {groveMap,crown} from './sylvan'
import {forest} from './canopy'
import {pulsePose} from './kun'

const {hypot,sin,cos,abs,floor,min,max,PI}=Math
const V=()=>new T.Vector3()
const make=(parent)=>{let o=new T.Group();parent.add(o);return o}
const color=(c)=>new T.Color(c)
const edge=span*.5,n=side+1
const halfSand=color(0xbea887),pale=color(0xe6f0fc)
// Ground cover, exposed stone and weathered shoulders. The distant
// provinces retain their climate without soaking an entire slope in dye.
const strata=[
 [0x687754,0x656b68,0x9a9c9a],[0x818d8c,0x555f6d,0xc8d5e5],
 [0x84583f,0x49404a,0x936859],[0x7c8958,0x736960,0xaaa18a],
 [0xa98c63,0x80634b,0xbf9e70],[0x7e7146,0x615653,0x968174]
].map(row=>row.map(color))
const sanctuary=[
 [0xc4d4e2,0x536378,0xd8e3e9],[0x857448,0x655746,0xbd9e7b],
 [0x472e34,0x30232d,0x523a3b],[0x778848,0x57605a,0x958573],
 [0x56576a,0x423f55,0x8d8e9e],[0x56766a,0x455257,0x8d8a7b],
 [0x556c3e,0x344343,0x8b8a74],[0x747d5e,0x555d5a,0x8f8675]
].map(row=>row.map(color))
// The canopy atlas is luminance only. Its naturally shadowed lower
// branches need a lighter tint than solid stone of the same species.
const timber=[
 [0x788957,0xa8a866],[0x698081,0xb5b9ab],[0x786744,0xad793c],
 [0x74895b,0xdfa28a],[0x918448,0xbc9148],[0x788450,0xc57034]
]
const templeWood=[0x77834d,0xa6a253],sacredWood=[0x688044,0xa89c47]
const valleyAxes=[1,n,n-1,n+1]
// East and west stairs are centred on four paired towers. Their ground
// contact and clearances follow the same offsets as the landmark.
const footRadius=[33,lotusPad.r,0,54,29,49,fusangPad.r,0]
const pads={1:lotusPad,6:fusangPad}
function towerRange(x,z){
 const level=min(3,max(0,Math.round((134-z)/55)))
 return hypot(abs(x)-207,z-134+level*55)
}
// Measure paired horizons so a uniformly tilted plane remains lit. Only
// curved hollows get the soft inter-reflection tint; sunrise and direct
// shadows remain under the same daylight rig as the buildings.
function hollow(g,k,y,edgeSteps){
 if(edgeSteps===0)return 0
 let trapped=0
 for(let i=0;i<4;i++){
  const v=valleyAxes[i],L=min(edgeSteps,4),h=min(edgeSteps,8)
  const short=(g[k-v]+g[k+v]-2*y)*.047
  const mid=(g[k-v*L]+g[k+v*L]-2*y)*.092/L
  const far=(g[k-v*h]+g[k+v*h]-2*y)*.128/h
  trapped+=min(1,max(short,mid,far,0))*(i>1?.19:.31)
 }
 return trapped*smooth(0,4,edgeSteps)
}
function terrainSheet(i,j,g){
 const c=plan(i,j),cl=c.climate
 const [grass,rock,peak]=strata[c.kind]
 const count=n*n,pts=new Float32Array(count*3),cols=new Float32Array(count*3),indices=[]
 const current=color(0),rgbEdge=color(0),slopeValue=new Float32Array(count*3)
 for(let b=0,k=0;b<n;b++)for(let a=0;a<n;a++,k++){
  const x=a*spacing-edge,z=b*spacing-edge,y=g[k],X=x+i*span,Z=z+j*span
  pts[k*3]=x;pts[k*3+1]=y;pts[k*3+2]=z
  const slope=hypot((g[k+(a<side?1:0)]-g[k-(a?1:0)]),(g[k+(b<side?n:0)]-g[k-(b?n:0)]))*.0625
  const border=min(a,b,side-a,side-b)
  const moss=noise(X*.037,Z*.037,392),stand=noise(X*.019,Z*.019,67)
  const hollowing=hollow(g,k,y,border)
  const open=smooth(.34,1.21,slope+.41*moss-.15)
  const crest=smooth(.47,1.24,y/cl.relief+.26*moss)*(1-.69*hollowing)
  current.copy(grass).lerp(rock,open).lerp(peak,crest*(1-.45*open))
  let snow=c.kind===1?smooth(21,88,y-11*slope)*smooth(0,7,border):0
  if(c.kind===1)current.lerp(pale,.12+.34*smooth(21,88,y-39*slope))
  current.lerp(halfSand,1-smooth(1,7,y))
  if(border<8){
   const neutral=rgbEdge.setHex(y<6?0xb79d78:y>94?0x828487:0x6a705e)
   current.lerp(neutral,1-smooth(0,8,border))
  }
  let canopy=1
  const q=regionAt(X,Z)
  if(q){
   const d=hypot(q.x-X,q.z-Z),[soil,cliff,top]=sanctuary[q.k]
   const bare=smooth(.30,1.15,slope+.49*moss-.19)
   const high=smooth(14,157,y-q.y+31*moss)
   const ink=rgbEdge.copy(soil).lerp(cliff,bare).lerp(top,high*(.82-.58*bare))
   const presence=1-smooth(213,314,d)
   snow+=(Number(q.k===0)*smooth(78,144,y-13*slope)-snow)*presence
   if(q.k===0)ink.lerp(pale,smooth(86,197,y-31*slope)*.36)
   const x=X-q.x,z=Z-q.z,r=footRadius[q.k],base=pads[q.k]
   const hub=base?hypot(x-base.x,z-base.z):d
   canopy=q.k===1||q.k===3||q.k===6?smooth(r-5,r+24,hub):smooth(224,276,d)
   // Contact shadows are on the ground itself. The rocky shelf stays
   // legible at altitude without depth-fighting decal planes.
   const pad=q.k===1?1-smooth(13,35,towerRange(x,z)):0
   const occlusion=max(pad*.59,r?(1-smooth(r*.73,r*1.24,hub))*.67:0)
   const apron=.32*(1-smooth(7,17,hypot(x,z-144)))
   const banks=q.k===7?(1-smooth(18,42,abs(abs(x)-90)))*(1-smooth(151,182,abs(z)))*.54:0
   ink.multiplyScalar(1-occlusion-apron-banks)
   current.lerp(ink,presence)
  }
  const exposure=smooth(0,3,border)
  const treeline=smooth(.28,.70,stand)*canopy*(1-open*.86)*exposure
  const growth=.18*treeline*(1-smooth(78,126,y)*(c.kind===1?1:0))
  const sun=.86+.27*moss+.073*randomAt(X,Z,71)
  current.multiplyScalar(sun*(1-growth)*(1-.51*hollowing))
  current.b*=1+.145*hollowing
  slopeValue[k*3]=hollowing
  slopeValue[k*3+1]=treeline
  slopeValue[k*3+2]=snow
  current.toArray(cols,k*3)
  if(a<side&&b<side&&max(y,g[k+1],g[k+n],g[k+n+1])>-.02)indices.push(k,k+n,k+1,k+1,k+n,k+n+1)
 }
 if(!indices.length)return null
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pts,3))
 geo.setAttribute('provinceTint',new T.BufferAttribute(cols,3))
 const grade=new Float32Array(count)
 for(let u=0;u<count;u++)grade[u]=.77+.26*randomAt(i*side+u%n,j*side+floor(u/n),17)+.15*smooth(0,68,g[u])
 geo.setAttribute('tint',new T.BufferAttribute(grade,1))
 geo.setAttribute('terrainCover',new T.BufferAttribute(slopeValue,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 return geo
}
// An irregular basal plate, offset fracture rim and weathered shoulder.
// The sampled foot is buried so an outcrop stays rooted on steep pitches.
function talusBlock(){
 const g=new T.BufferGeometry()
 const points=[
   -.55,-1.34,.81, .53,-1.49,.74, 1,-1.26,.12,
   .73,-1.3,-.88, -.67,-1.28,-.72, -.95,-1.32,.07,
   -.53,.19,.92, .41,.48,.78, .79,.31,.04,
   .50,.09,-.91, -.83,.37,-.54, -1,.04,.21,
   -.23,.87,.57, .14,.93,.49, .6,.63,-.05,
   .28,.44,-.63, -.54,.58,-.33, -.65,.66,.13
 ]
 const idx=[]
 for(let k=0;k<6;k++){
  const next=(k+1)%6
  for(let layer=0;layer<=6;layer+=6){
   const a=k+layer,b=next+layer
   idx.push(a,b,a+6,a+6,b,b+6)
  }
 }
 for(let k=1;k<5;k++)idx.push(12,k+12,k+13,0,k+1,k)
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx)
 const cut=g.toNonIndexed()
 cut.computeVertexNormals()
 return cut
}
// The terrain grid is authoritative. Every foot, trunk and rock samples
// the same triangle as the controller, including negative coordinates.
export function wilderness(scene,ensemble,stone,garden,environment,renderer){
 const clock={value:0},cache=new Map(),root=make(scene)
 const nursery=forest(scene,ensemble,renderer,clock)
 root.name='四海诸洲'
 const hour={value:0},earth=watershed(stone,hour,true)
 const attachStrata=mountStrata(ensemble,environment,earth,nursery)
 let trees
 const foliage=()=>{
  if(trees)return trees
  trees=new T.MeshLambertMaterial({map:groveMap(),alphaTest:.33,side:T.DoubleSide,alphaToCoverage:true})
  trees.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <defaultnormal_vertex>',`
     #include <defaultnormal_vertex>
     transformedNormal=mat3(viewMatrix)*normalize(vec3(position.x*1.42,.68+uv.y*.35,position.z*1.42));`)
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    normal*=faceDirection;`)
   s.uniforms.treeClock=clock
   s.vertexShader='uniform float treeClock;attribute vec2 slot;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vMapUv=(vMapUv+slot)*.5;
    vec3 home=instanceMatrix[3].xyz;
    float breeze=sin(dot(home.xz,vec2(.13,.071))+treeClock*1.69);
    transformed.x+=.034*position.y*position.y*breeze;
    transformed.z+=.013*position.y*breeze;
    float near=length((modelViewMatrix*vec4(home,1.)).xyz);
    transformed*=1.-smoothstep(505.,782.,near);
    vColor.rgb*=.67+1.43*position.y;`)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`#ifdef USE_FOG
    // A thin leaf transmits diffuse light through its backlit side.
     outgoingLight+=diffuseColor.rgb*vec3(.243,.229,.18)*(.32+.68*smoothstep(.19,.68,fogColor.r));
    #endif
    #include <opaque_fragment>`)
  }
  return trees
 }
 const stoneShape=talusBlock(),rock=new T.MeshLambertMaterial(),brick=new T.BoxGeometry(),soil=new T.MeshStandardMaterial({roughness:.68,metalness:.13,envMap:environment,envMapIntensity:.27})
 rock.onBeforeCompile=s=>{
  s.uniforms.basalt={value:stone}
  const link='varying vec3 crag;varying float toe;\n'
  s.vertexShader=link+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   crag=(instanceMatrix*vec4(position,1.)).xyz;
   toe=position.y;`)
  s.fragmentShader='uniform sampler2D basalt;'+link+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec4 flakes=texture2D(basalt,(crag.xz+vec2(.41,.83)*crag.y)*.32);
   float weathering=texture2D(basalt,(crag.xz+vec2(.81,-.46)*crag.y)*.083).a;
   diffuseColor.rgb*=(.32+weathering*.45+flakes.b*.91)*mix(.42,1.08,smoothstep(-.18,.84,toe));
  `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+mat3(viewMatrix)*vec3(flakes.r-.5,.32*(flakes.g-.5),flakes.g-.5)*.76);`)
  finishStone(s,'crag','weathering','0.')
 }
 // Work in local stone courses. Project their physical dimensions through
 // each box instance so wall joints and paving retain a consistent scale.
 soil.onBeforeCompile=s=>{
  s.uniforms.ashlar={value:stone}
  s.uniforms.paver={value:garden.get('Mr')}
  s.uniforms.damp=yard.damp
  s.vertexShader='varying vec2 blockUV;varying float masonry;varying vec3 locationBlock;varying vec2 taskUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 sides=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec3 localStone=position*sides;
   locationBlock=(instanceMatrix*vec4(position,1.)).xyz;
   taskUV=vec2(sides.y,step(16.,sides.x)*step(1.,sides.z));
   float course=step(.5,abs(normal.y));
   blockUV=mix(vec2(abs(normal.x)>.5?localStone.z:localStone.x,localStone.y),localStone.xz,course);
   float tread=step(24.9,sides.x)*step(.6,sides.z)*(1.-step(.72,sides.z));
   if(tread>.5)blockUV=vec2(localStone.x,instanceMatrix[3].z+localStone.z+localStone.y-1.60);
   masonry=max(tread,step(1.45,sides.x)*step(1.3,sides.z)*mix(step(2.,sides.y),1.,course));`)
  s.fragmentShader='uniform sampler2D ashlar,paver; uniform float damp;varying vec2 blockUV;varying float masonry;varying vec3 locationBlock;varying vec2 taskUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 stoneUV=blockUV*vec2(.68,1.52);
   vec2 aa=max(vec2(.003),fwidth(stoneUV));
   stoneUV.x+=.5*mod(floor(stoneUV.y),2.);
   vec2 d=abs(fract(stoneUV)-.5);
   vec2 line=smoothstep(vec2(.486)-aa*.5,vec2(.486)+aa*.5,d);
   float joint=max(line.x,line.y)*(1.-smoothstep(.18,.7,max(aa.x,aa.y)));
   float grain=texture2D(ashlar,blockUV*.145).b;
   float variation=texture2D(ashlar,(floor(stoneUV)+.5)*.027).b;
   vec2 uvPave=vec2(locationBlock.x+locationBlock.y*.42,locationBlock.z-locationBlock.y*.61);
   vec3 patina=texture2D(paver,uvPave*vec2(.1,.115)).rgb;
   vec3 detail=texture2D(ashlar,uvPave*.72).rgb;
   float isWay=(1.-step(.46,taskUV.x))*masonry;
   float isStair=step(3.15,taskUV.x)*(1.-step(3.25,taskUV.x))*masonry;
   float value=clamp(.42+.8*grain+.29*variation-.39*joint,.43,1.32);
   vec3 tiles=clamp(.44+2.31*patina+.22*(detail.b-.46),vec3(.34),vec3(1.42));
   float linework=1.-.23*isStair*pow(abs(cos((locationBlock.z-6.)*4.7473)),8.);
   diffuseColor.rgb*=mix(vec3(1.),tiles*value*linework,masonry);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.61,.71,.85),isWay);
   diffuseColor.rgb*=1.-damp*.215*masonry;
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=mix(.59,.191,damp)+.23*(grain-.33);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    normal=normalize(normal+vec3(detail.rg-.49,0.)*.26*masonry);
   `)
 }
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=96
 const ctx=shadowCanvas.getContext('2d'),fade=ctx.createRadialGradient(48,48,9,48,48,48)
 fade.addColorStop(0,'#14140cbb');fade.addColorStop(.5,'#120e1188');fade.addColorStop(1,'#0a071000')
 ctx.fillStyle=fade;ctx.fillRect(0,0,96,96)
 const wash=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),depthWrite:false,transparent:true})
 const shade=new T.PlaneGeometry(1,1);shade.rotateX(-PI/2)
 const silk=new T.MeshBasicMaterial({color:0xff773b}),bulb=new T.SphereGeometry(1,8,6)
 const o=new T.Object3D(),rgb=color(0)
 function batch(parent,g,m,group){
  if(!group.length)return null
  const mesh=new T.InstancedMesh(g,m,group.length)
  group.forEach(([x,y,z,w,h,d,a,c,v],k)=>{
   o.position.set(x,y,z);o.rotation.set(0,a,0);o.scale.set(w,h,d);o.updateMatrix()
   mesh.setMatrixAt(k,o.matrix);mesh.setColorAt(k,rgb.setHex(c).multiplyScalar(v))
  })
  mesh.computeBoundingSphere();parent.add(mesh)
  return mesh
 }
 function orchard(root,list,kind){
  return nursery.plant(root,list.length,i=>{
   const [x,y,z,w,h,,a,tint,gain]=list[i]
   return [x,y,z,w,h,a,kind(i,tint),rgb.setHex(tint).multiplyScalar(gain)]
  })
 }
 function woodland(tile){
  const {p,root}=tile,cl=p.climate,list=[],forms=[],stones=[],x0=root.position.x,z0=root.position.z
  let q=0
  const r=()=>randomAt(p.i,p.j,++q+3092)
  const ground=grid(p.i,p.j),wood=timber[p.kind]
  let pitch=0,site
  // Reuse the four local heights to evaluate both elevation and the
  // slope of the actual triangle. A distant province never needs to be
  // visited to plant a tree along this tile's boundary.
  function foot(x,z){
   if(abs(x)>=edge||abs(z)>=edge)return -1
   const u=(x+edge)/spacing,v=(z+edge)/spacing,i=floor(u),j=floor(v)
   const k=j*n+i,s=u-i,t=v-j,first=s+t<=1
   const y=first?ground[k]*(1-s-t)+ground[k+1]*s+ground[k+n]*t:
    ground[k+1]*(1-t)+ground[k+n]*(1-s)+ground[k+n+1]*(s+t-1)
   const X=x+x0,Z=z+z0
   if(y<.5||outlying(X,Z)<20)return -1
   const dx=abs(X-p.x),dz=abs(Z-p.z)
   if(p.active&&(dx*dx+dz*dz<3364||dx<104&&dz<17||abs(dx-72)<12&&abs(dz-18)<10))return -1
   site=regionAt(X,Z)
   if(site){
    const u=X-site.x,v=Z-site.z,d=u*u+v*v
    if(site.k===1||site.k===6){
     const base=pads[site.k],radius=base.r+5,u0=u-base.x,v0=v-base.z
     if(u0*u0+v0*v0<radius*radius||abs(u)<39&&d<256*256||site.k===1&&towerRange(u,v)<25)return -1
    }else if(d<256*256&&(site.k!==3||d<93*93||abs(u)<39))return -1
   }
   const gx=first?ground[k+1]-ground[k]:ground[k+n+1]-ground[k+n]
   const gz=first?ground[k+n]-ground[k]:ground[k+n+1]-ground[k+1]
   pitch=Math.sqrt(gx*gx+gz*gz)/spacing
   return y
  }
  const temperate=p.kind===0||p.kind===3||p.kind===5
  for(let a=0;a<4270;a++){
   const x=(r()-.5)*span,z=(r()-.5)*span,y=foot(x,z)
   if(y<0)continue
   const t=noise((x+x0)*.019,(z+z0)*.019,67)
   // Shed detritus into the apron. Large boulders stuck on the
   // nearly vertical faces would interrupt the exposed granite.
   if(pitch>1.27)continue
   const onSlope=pitch>.94
   if(onSlope||r()<.046||t<.17){
    if(stones.length>=124||r()>(onSlope?.28:.19))continue
    const w=onSlope?.78+r()*1.26:.6+r()*1.31
    const size=2+floor(r()*3.4),angle=r()*2*PI
    for(let l=0;l<size;l++){
     const a=angle+(r()-.5)*1.3,b=l*w*.76
     const u=x+cos(a)*b,v=z+sin(a)*b,h=l?foot(u,v):y
     if(h<0||pitch>1.27)continue
     const stone=site?sanctuary[site.k]:strata[p.kind]
     const wide=l?w*(.21+r()*.48):w,tall=min(pitch>1.08?1.16:.96,wide*(.51+r()*.47))
     stones.push([u,h-tall*.24,v,wide,tall,wide*(.62+.48*r()),angle+.9*r(),stone[r()<.31?2:1].getHex(),.99+.34*r()])
    }
    continue
   }
   const grove=site?.k===1?templeWood:site?.k===6?sacredWood:wood
   const high=grove===wood?smooth(cl.relief*.45,cl.relief*.91,y):smooth(site.y+46,site.y+118,y)
   if(t<.255+r()*.31+.16*high||grove===wood&&(p.kind===1&&y>109||p.kind===4&&r()<.65))continue
   const size=2+floor(r()*(1+2.65*t)),age=5.1+8.8*r()**1.56
   const broad=r()<(grove!==wood?.10:temperate?.29:.13)
   const kind=grove===wood&&p.kind===1?0:broad?2:r()>.62?1:0
   const warm=broad&&(p.kind===3||p.kind===5||r()>.56)
   for(let l=0;l<size;l++){
    const angle=r()*2*PI,rad=l?2.5+r()*9.5:0
    const u=x+cos(angle)*rad,v=z+sin(angle)*rad,h=l?foot(u,v):y
    if(h<0||pitch>1.05-high*.173||grove===wood&&p.kind===1&&h>111)continue
    const juvenile=l&&r()<.14,form=juvenile?3:l&&r()>.69?0:kind
    const height=juvenile?1.4+r()*1.48:age*(l?.43+r()*.52:1)*(.86+.34*t)*(1-.18*pitch)*(1-.35*high)
    const width=height*(form===2?1.16:form===3?1.58:form===1?.72:.84)*(.88+r()*.35)
    const tint=grove[form===2&&warm?1:0]
    list.push([u,h-height*(.061+.093*pitch),v,width,height,width,r()*PI,tint,.81+r()*.41])
    forms.push(form%2,form<2?0:1)
   }
  }
  // These shade trees and hedgerows frame the main thoroughfare.
  if(p.active)for(let k=0;k<89;k++){
   const a=k*.72,b=54+r()*6,dx=cos(a)*b,dz=sin(a)*b
   if(abs(dz)<7||abs(dx)>47&&abs(dz)<26||abs(dx)<37&&abs(dz)>39)continue
   const h=5+8*r(),w=h*(p.kind===1?.61:.92)
   list.push([p.x+dx-x0,p.base-.48,p.z+dz-z0,w,h,w,r()*PI,r()>.32?cl.leaf:cl.tree,.66+.45*r()])
   forms.push(0,p.kind===1?0:1)
  }
  batch(root,stoneShape,rock,stones)
  if(list.length&&nursery){
   tile.treeCount=list.length
   tile.trees=orchard(root,list,i=>forms[2*i+1])
  }else if(list.length){
   const g=crown();g.setAttribute('slot',new T.InstancedBufferAttribute(new Float32Array(forms),2))
   tile.trees=batch(root,g,foliage(),list);tile.treeCount=list.length
  }
  tile.planted=true
 }
 // Share the artist's normal, metallic and colour maps. Tint the ceramic,
 // lacquer, carved stone and gilt separately so relief and wear survive.
 function livery(parent,src,style,id){
  if(!style||!style.id)return src.material
  let owner=parent
  while(owner&&!owner.userData.livery)owner=owner.parent
  if(!owner)return src.material
  const book=owner.userData.livery
  if(book.has(src))return book.get(src)
  const original=src.material,m=original.clone()
  const previous=original.onBeforeCompile,key=original.customProgramCacheKey()
  const facade=['Tower','Hall','Monastery','GrandHall','Vault','Spire','Bell','Belfry','Gate','TitanArch'].includes(id)
  const tone={tileColor:{value:color(style.roof)},woodColor:{value:color(style.wood)},limeColor:{value:color(style.stone)},guildGold:{value:color(style.gold)},enamel:{value:facade?1:.38}}
  m.customProgramCacheKey=()=>key+'-lineage-v1'
  m.onBeforeCompile=(sh,gl)=>{
   previous.call(m,sh,gl)
   Object.assign(sh.uniforms,tone)
   sh.fragmentShader='uniform vec3 tileColor,woodColor,limeColor,guildGold;uniform float enamel;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 oldPigment=diffuseColor.rgb;
    float lum=dot(oldPigment,vec3(.24,.64,.12));
    float vermilion=smoothstep(.03,.32,(oldPigment.r-oldPigment.g)/(lum+.04));
    float leaf=smoothstep(.055,.27,oldPigment.g-oldPigment.b)*smoothstep(.10,.29,lum);
    vec3 glazes=mix(tileColor,woodColor,vermilion);
    glazes=mix(glazes,limeColor,smoothstep(.24,.62,lum)*(1.-vermilion));
    glazes=mix(glazes,guildGold,leaf);
    float lightness=dot(glazes,vec3(.24,.64,.12));
    diffuseColor.rgb=mix(oldPigment,glazes*(lum+.012)/max(.048,lightness)*(.87+.41*sqrt(lightness)),.65*enamel);
   `)
  }
  book.set(src,m)
  return m
 }
 const bindActor=fieldCast(ensemble)
 function model(parent,id,x,y,z,w,h,rot=0,style=null){
  const ref=ensemble.get(id+'Low')||ensemble.get(id)
  if(!ref)return
  const g=ref.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  const size=g.boundingBox.getSize(V()),mid=g.boundingBox.getCenter(V())
  const pivot=make(parent),mesh=ref.clone()
  const k=w?w/size.x:h/size.y
  pivot.rotation.y=rot;pivot.position.set(x,y,z)
  pivot.scale.set(k,min(h/size.y,k*1.27),w?min(k,w*(id==='Tower'?1:.816)/size.z):k)
  mesh.position.set(-mid.x,-g.boundingBox.min.y,-mid.z);pivot.add(mesh)
  const setDetail=on=>{
   const src=ensemble.get(id+(on?'':'Low'))||ref
   mesh.geometry=src.geometry;mesh.material=livery(parent,src,style,id)
  }
  pivot.userData={id,mesh,setDetail}
  if(w===0)bindActor(pivot,id,h)
  if(style)setDetail(false)
  return pivot
 }
 // Roofed bastions, merlons and cloth are batched independently of homes.
 const flag=new T.PlaneGeometry(1,1,6,10)
 const pennant=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.86})
 pennant.onBeforeCompile=s=>{
  s.uniforms.windTime=clock
  s.vertexShader='uniform float windTime;varying vec2 clothUv;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   clothUv=uv;
   transformed.z+=.145*(1.-uv.y)*sin(windTime*3.9+uv.y*6.+instanceMatrix[3].x*.5+uv.x*.9);
   transformed.x+=.13*pow(1.-uv.y,2.)*sin(windTime*1.8+instanceMatrix[3].z*.23);
   transformed.y-=.14*abs(uv.x-.5)*pow(1.-uv.y,4.);`)
  s.fragmentShader='varying vec2 clothUv;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 d=abs(clothUv-.5);
    float hem=step(.416,d.x)+step(.46,d.y);
    diffuseColor.rgb*=.47+.13*cos(22.*clothUv.x)+.045*sin(31.*clothUv.y);
    float diamond=abs(d.x+1.7*abs(d.y-.17)-.105);
    float ribbon=abs(d.x-.323-.028*sin(clothUv.y*37.));
    if(ribbon<.008||diamond<.012||abs(d.y-.426)<.006)diffuseColor.rgb=vec3(.84,.43,.098);
   float mark=abs(d.x+2.4*d.y-.25);
   if(hem>0.||mark<.031||d.x+2.4*d.y<.085)diffuseColor.rgb=vec3(.87,.52,.145);`)
 }
 const gem=new T.OctahedronGeometry(1),crystal=new T.MeshBasicMaterial({transparent:true,opacity:.93,depthWrite:false})
 const well=new T.TorusGeometry(2.56,.061,5,48)
 function fort(tile,center,r,land,lamps,homes){
  const style=r.owner?sectStyle(r):null
  const level=r.city||0,dye=style?.accent||parseInt(pigment(r.owner).slice(1),16),flags=[]
  const named=level>0||r.owner
  const slab=(x,y,z,w,h,d,a,c)=>land.push([x,y,z,w,h,d,a,c,1])
  const mast=(x,z,h,a)=>{
   slab(x,h*.5,z,.111,h,.111,a,0x412719)
   slab(x,h,z,1.85,.099,.11,a,0xe0b14e)
   flags.push([x,h-1.85,z,1.64,3.74,1.35,a,dye,1.05])
   lamps.push([x,h+.19,z,.14,.21,.14,0,0xffe0aa,1.3])
  }
  if(named)for(let side of [-1,1])mast(side*14,-8,8+level,-.26)
  for(const b of wallParts(level,r.raising)){
   const {x,z,w,h,d,a,C,S}=b
   if(b.kind==='tower'){
    const foot=b.h>16?6.77:5.33
    slab(x,foot*.5,z,w*.86,foot,w*.86,a,0x404550)
    slab(x,foot-.19,z,w*.94,.44,w*.94,a,0xc6ae85)
    slab(x,foot-.63,z,w*.92,.28,w*.92,a,0x373338)
    const bastion=style?['Tower','Bell','GrandHall','Spire','Monastery','Tower','Bell','Belfry'][style.kind]:level===2?'Bell':'Tower'
    const crown=model(center,bastion,x,foot,z,w,h-foot,a,style)
    if(crown)homes.push(crown)
    continue
   }
   slab(x,h*.5,z,w,h,d,a,style?.roof||(level===1?0x726252:0x4b565d))
   slab(x,h-.53,z,w+.06,.21,d+.23,a,0x242f3b)
   slab(x,h,z,w+.15,.26,d+.3,a,style?.stone||0xbaaa85)
   slab(x,.38,z,w+.08,.76,d+.46,a,0x696961)
   for(let j=-w*.5+.7;j<w*.5;j+=2.24){
    slab(x+j*C+S,h+.49,z-j*S+C,1.21,.77,.63,a,0x87918f)
   }
   if(w>17){
    for(const sign of [-1,1]){
     const u=sign*13.6
     slab(x+u*C,h*.5,z-u*S,1.14,h,d+.52,a,0x696b64)
     mast(x+u*C,z-u*S,h+5.6,a)
    }
   }
  }
  batch(center,flag,pennant,flags)
  tile.spring=make(center);tile.spring.position.set(7,.56,-7)
  const tone=parseInt(pigment(r.keeper).slice(1),16)
  const points=[]
  for(let j=0;j<9;j++){
   const f=j*2.399,rad=j===0?0:1.9
   const h=j===0?2.2+(r.vein||2)*.37:.6+.38*cos(j*4.78)
   points.push([cos(f)*rad,h,sin(f)*rad,h*.19,h,h*.19,f,tone,1.35])
  }
  const cluster=batch(tile.spring,gem,crystal,points)
  if(cluster)cluster.renderOrder=3
  const halo=new T.Mesh(well,silk)
  halo.rotation.x=PI*.5;tile.spring.add(halo)
  tile.followers=[]
  const count=min(5,Math.ceil((r.guard||0)/4))
  for(let k=0;k<count;k++){
   const watch=model(center,k%2?'General':'Oracle',0,.09,0,0,1.94)
   if(watch)tile.followers.push(watch)
  }
 }


 const yard=courtyard({scene,batch,garden,clock,stone,environment})
 function arbor(parent,points){
  if(!points.length)return
  if(nursery)return orchard(parent,points,i=>i%3?0:1)
  const g=crown()
  g.setAttribute('slot',new T.InstancedBufferAttribute(new Float32Array(points.flatMap((_,i)=>[i%2,1])),2))
  batch(parent,g,foliage(),points)
 }
 const culture=courtMaker({yard,model,clock,batch,brick,soil,flag,pennant,stone,arbor})
 function village(tile,r){
  const {p}=tile
  const center=make(tile.root);center.position.set(p.x-tile.root.position.x,p.base,p.z-tile.root.position.z)
  tile.garden=null;tile.town=center
  center.userData.livery=new Map()
  const style=r.owner?sectStyle(r):null
  const roster=plots(p,r).slice(0,structures(p,r))
  const land=[],lanterns=[],homes=[],locals=[],shadows=[],edgeTrees=[],forms=[]
  const road=(x,z,w,d,col,top=.05)=>land.push([x,top-.18,z,w,.36,d,0,col,1])
  const standards=[]
  culture.aerial(tile,center,r)
  culture.villagers(tile,center,r,homes,shadows,standards,land,lanterns)
  mountWorks({center,r,model,land,homes,shadows,lanterns,standards})
  batch(center,flag,pennant,standards)
  if(r.houses||r.people){
   road(0,0,117,7,0xbda389)
   for(let i=-14;i<=14;i++)road(i*3.85,0,3.81,5.7,i%2?0xb7ac94:0xc9b798,.087)
   for(let side of [-1,1]){
    road(0,side*23,4,39,0xc3ae8b,.064)
    for(let x of [-52,-32,-12,12,32,52]){
     land.push([x,1.37,side*4,.14,2.74,.14,0,0x592a1b,1])
     lanterns.push([x,2.58,side*4,.33,.47,.33,0,0xffffff,1])
    }
   }
   for(let i=0;i<r.fields;i++){
    const x=(i%3-1)*16,z=(i<3?1:-1)*52
    road(x,z,15.45,10.32,0x68563f,.12)
    for(let j=-4;j<=4;j++)road(x,z+j,14.4,.82,j%2?0x9d9b41:0xc7b74b,.3)
   }
   for(let i=0;i<r.works;i++)road(-28+14*i,0,1.1,89,0x508c9a,.144)
   for(const h of roster){
    const x=h.x-p.x,z=h.z-p.z
    shadows.push([x+h.w*.07,.20,z+h.w*.06,h.w*1.72,1,h.w*1.32,0,0xffffff,1])
    land.push([x,-.095,z,h.w*1.034,.38,h.depth*1.048,h.rot,style?.stone||0x605956,1])
    if(abs(z)<29)road(x,z*.39,h.w*.22,abs(z)*.76,style?.stone||0xa3947c,.069)
    else if(abs(x)>5)road(x*.5,z,abs(x),1.84,style?.stone||0xb0a088,.077)
    for(const sign of [-1,1]){
     const front=h.depth*.52
     const dx=x+sign*h.w*.47*cos(h.rot)+front*sin(h.rot),dz=z+front*cos(h.rot)-sign*h.w*.47*sin(h.rot)
     lanterns.push([dx,2.25,dz,.29,.48,.29,0,0xffffff,1])
     land.push([dx,1.16,dz,.13,2.32,.13,0,0x712e12,1])
    }
    const a=model(center,h.name,x,.096,z,h.w,h.h,h.rot,style)
    if(a)homes.push(a)
   }
   for(let i=0;i<min(8,Math.ceil(r.people/7));i++){
    const a=model(center,['Elder','General','Oracle','Dancer'][i%4],0,.1,0,0,1.84)
    if(a)locals.push(a)
   }

  }
  for(let k=0;k<46;k++){
   const next=j=>randomAt(p.i,p.j,k*53+812+j)
   const x=next(1)*102-51,z=next(2)*78-39
   if(abs(z)<(r.owner?10:7)||abs(x)<4||(r.people||r.houses)&&roster.some(a=>abs(a.x-p.x-x)<a.w*.62&&abs(a.z-p.z-z)<a.w*.56+2))continue
   const h=4+next(3)*6,w=h*(p.kind===1?.59:.95)
   edgeTrees.push([x,-.19,z,w,h,w,next(4)*PI,next(0)>.61?p.climate.tree:p.climate.leaf,.76+.27*next(5)])
   forms.push(0,p.kind===1?0:1)
   shadows.push([x+.77,.175,z+.3,w*1.26,1,w,0,0xffffff,.82])
  }
  if(edgeTrees.length&&nursery){
   orchard(center,edgeTrees,(i,tint)=>p.kind!==1&&tint===p.climate.leaf?1:0)
  }else if(edgeTrees.length){
   const g=crown();g.setAttribute('slot',new T.InstancedBufferAttribute(new Float32Array(forms),2))
   batch(center,g,foliage(),edgeTrees)
  }
  fort(tile,center,r,land,lanterns,homes)
  if(r.owner)yard.gardenPath(center,tile,lanterns,land,shadows)
  batch(center,shade,wash,shadows)
  batch(center,brick,soil,land);yard.lamps(center,lanterns)
  tile.homes=homes;tile.locals=locals
  tile.people=[]
  center.traverse(o=>{if(o.userData.animate)tile.people.push(o)})
 }
 function release(group,terrain=false){
  group.traverse(o=>{
   o.userData.disposeActor?.()
   if(o.userData.livery){for(const m of o.userData.livery.values())m.dispose();o.userData.livery.clear()}
   if(o.userData.board){o.material.map.dispose();o.material.dispose()}
   if(o.isInstancedMesh){nursery?.release(o);o.dispose()}
   if(o.geometry&&(o.material===trees||terrain&&o.material===earth&&!o.isInstancedMesh))o.geometry.dispose()
  })
  group.removeFromParent()
 }
 function create(p){
  const group=make(root)
  group.name=p.name;group.position.set(p.i*span,0,p.j*span)
  const geo=terrainSheet(p.i,p.j,grid(p.i,p.j))
  if(geo){const land=new T.Mesh(geo,earth);land.castShadow=land.receiveShadow=true;group.add(land)}
  const tile={root:group,p,crags:geo?attachStrata(group,p):[],default:firstState(p),land:!!geo}
  cache.set(p.id,tile)
  return tile
 }
 function animate(tile,r,d,t,tick,low,player){
  const {p}=tile
  const key=[tile.schoolName,r.buildRev,r.palace,r.isSeat,r.owner,r.sectStyle,r.keeper,r.city,r.raising?.stage,Math.ceil((r.guard||0)/4),r.houses,r.fields,r.works,Math.ceil(r.people/7)].join('|')
  if(tile.key!==key){
   if(tile.town)release(tile.town)
   village(tile,r);tile.key=key
  }
  tile.town.visible=d<720
  if(tile.garden)tile.garden.visible=d<(low?102:184)&&player.y<p.base+133
  culture.move(tile,t,d,low,player,pulsePose)
  tile.spring.rotation.y=t*.43
  tile.spring.position.y=.53+.16*sin(t*1.97)
  tile.followers.forEach((guard,k)=>{
   const a=t*.225+k*2*PI/tile.followers.length
   guard.position.set(7+3.29*cos(a),.095,-7+3.29*sin(a))
   guard.userData.travel=a*3.29/guard.userData.scale
   guard.rotation.y=-a
  })
  const detail=!low&&d<(tile.detail?99:84)
  if(detail!==tile.detail||tile.lastTown!==tile.town){
   tile.detail=detail;tile.lastTown=tile.town
   for(const a of tile.homes)a.userData.setDetail(detail)
  }
  if(!tile.animals){
   tile.animals=[]
   for(let k=0;k<3;k++){
    const a=ensemble.get('KunLow')?.clone()
    if(a){tile.town.parent.add(a);tile.animals.push(a)}
   }
  }
  tile.animals.forEach((a,i)=>{
   a.visible=d<602&&r.herd>i*14
   if(!a.visible)return
   const phase=t*.083+i*.34+p.angle,w=t*1.61+i*2
   a.position.set(tile.town.position.x+cos(phase)*44,p.base+37+i*3.8+sin(w)*1.32,tile.town.position.z+sin(phase)*33)
   a.rotation.set(.053*sin(w),-phase,.14*cos(w),'YXZ')
   a.scale.setScalar(i===0?7.1:4.5);pulsePose(a,w)
  })
  tile.locals.forEach((a,i)=>{
   street(a,t,i,a.userData.scale)
  })
  if(tile.town.visible||tile.awake){
   const cameraLocal={x:player.x-p.x,y:player.y-p.base,z:player.z-p.z}
   for(let j=0;j<tile.people.length;j++){
    const a=tile.people[j]
    a.userData.animate(cameraLocal,t,j*2.399+p.angle,low,tile.retinue?.attendants.includes(a))
   }
   tile.awake=tile.town.visible
  }

 }
 return (t,player,atlas,low,wx,cycle)=>{
  hour.value=cycle
  yard.tick(player,wx,cycle,cache)
  const {x,y,z}=player,fromEdge=outlying(x,z)
  clock.value=t
  root.visible=fromEdge> -230&&y<2200
  if(!root.visible){
   nursery?.tick(player,low)
   if(cache.size&&fromEdge< -320){for(const tile of cache.values())release(tile.root,true);cache.clear()}
   return
  }
  const i=cell(x),j=cell(z),wanted=[]
  for(const [id,a] of cache)if(abs(a.p.i-i)>2||abs(a.p.j-j)>2){release(a.root,true);cache.delete(id)}
  for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++){
   const d=hypot(a*span-x,b*span-z)
   if(d<1560&&!cache.has(code(a,b)))wanted.push([d,a,b])
  }
  wanted.sort((a,b)=>a[0]-b[0])
  if(wanted.length)create(plan(wanted[0][1],wanted[0][2]))
  let budget=1
  for(const tile of cache.values()){
   const {p}=tile
   const d=hypot(p.x-x,p.z-z)
   for(const layer of tile.crags)layer.visible=d<(low?833:1088)
   if(tile.land&&!tile.planted&&d<1000&&budget>0){woodland(tile);budget--}
   const r=atlas?.cells[p.id]||tile.default
   if(tile.trees){
    tile.trees.visible=d<1080
    tile.trees.count=floor(tile.treeCount*min(1,.31+r.wood*.0093))
   }
   tile.schoolName=atlas?.names?.[r.owner]
   if(p.active&&(d<790||tile.town))animate(tile,r,d,t,atlas?.tick??0,low,player)
   if(tile.animals&&atlas?.battle?.site===p.id)for(const a of tile.animals)a.visible=false
  }
  nursery?.tick(player,low)
 }
}

