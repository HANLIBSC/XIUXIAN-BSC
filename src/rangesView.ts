import {finishStone} from './stoneface'
import * as T from 'three'
import {ridgeGrid,topAt} from './ranges.js'
import {carve,obstruction} from './wonders.js'
import {crown,groveMap} from './sylvan'
import {enterCanopy} from './canopy'

const {cos,sin,min,max,PI}=Math
const saturate=t=>min(1,max(0,t))
const palettes=[
 // stratum / high faces / foliage / weathering
 [0x34465a,0x728598,0x1d3c3f,0x516268],
 [0x444441,0x8a8881,0x4b5135,0x626449],
 [0x271d28,0x59414a,0x322225,0x68402e],
 [0x4b5552,0x9b907b,0x244e33,0x537441],
 [0x384057,0x847e94,0x243c4a,0x515875],
 [0x30484a,0x8b9385,0x254f40,0x497162],
 [0x374140,0x858580,0x445235,0x4c5f3e],
 [0x4f5a61,0x9b9988,0x355343,0x61794f]
]
// New shoots, dry trees and changing foliage cluster by moisture.
const leafLight=[0x677774,0x6b7245,0x6e483e,0x7c9848,0x54725e,0x5e8768,0x69773f,0x868555]
const autumn=[0x806847,0xb97938,0x713727,0xc88989,0x875941,0xa78646,0xe04b17,0xb97e49]
let timber
function grove(root,list){
 if(!list.length||enterCanopy(root,list))return
 if(!timber){
  timber=new T.MeshLambertMaterial({map:groveMap(),alphaTest:.29,side:T.DoubleSide,alphaToCoverage:true})
  timber.onBeforeCompile=s=>{
   s.vertexShader='attribute vec2 slot;\n'+s.vertexShader
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      vMapUv=(vMapUv+slot)*.5;
      float leafRise=position.y;
      vColor.rgb*=mix(vec3(.61,.68,.55),vec3(2.59,2.37,1.96),leafRise);`)
    .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
      transformedNormal=mat3(viewMatrix)*normalize(vec3(position.x,1.+uv.y,position.z));`)
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      // Recover light carried through the small, backlit leaf clusters.
      diffuseColor.rgb=.09+.91*sqrt(diffuseColor.rgb);`).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      normal*=faceDirection;`).replace('#include <opaque_fragment>',`
      #if NUM_HEMI_LIGHTS > 0
       outgoingLight+=diffuseColor.rgb*.18*hemisphereLights[0].skyColor;
      #endif
      #include <opaque_fragment>`)
  }
 }
 const tree=crown(),types=new Float32Array(list.length*2)
 tree.setAttribute('slot',new T.InstancedBufferAttribute(types,2))
 const trees=new T.InstancedMesh(tree,timber,list.length)
 const o=new T.Object3D()
 list.forEach(({x,y,z,w,h,rotation,shade,type},i)=>{
  o.position.set(x,y-h*.12,z);o.scale.set(w,h,w);o.rotation.y=rotation
  o.updateMatrix();trees.setMatrixAt(i,o.matrix);trees.setColorAt(i,shade)
  types[2*i]=type%2;types[2*i+1]=type>>1
 })
 trees.name='崖柏 · 石隙林'
 trees.computeBoundingSphere();root.add(trees)
}
function rockFace(stone,env,k,moss){
 const m=new T.MeshStandardMaterial({vertexColors:true,envMap:env,envMapIntensity:.23,roughness:.93})
 m.shadowSide=T.FrontSide
 m.onBeforeCompile=s=>{
  s.uniforms.rockStrata={value:stone}
  s.uniforms.iceField={value:k===0?1:0}
  s.uniforms.mossTint={value:moss}
  const vary='varying vec3 slopeP,rockAxis;varying vec4 geoExposure;\n'
  s.vertexShader=vary+'attribute vec4 exposurePair;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    slopeP=position;rockAxis=normal;geoExposure=exposurePair;`)
  s.fragmentShader=vary+`
    uniform sampler2D rockStrata;
    uniform vec3 mossTint;
    uniform float iceField;

    // Packed stratum relief: tangent slopes in RG, cavity height in B,
    // unrelated erosion field in A. Project onto all three rock faces.
    vec2 geoRock(vec3 p,vec3 w,out vec3 slope){
      vec4 a=texture2D(rockStrata,p.zy);
      vec4 b=texture2D(rockStrata,p.xz);
      vec4 c=texture2D(rockStrata,p.xy);
      slope=vec3(0.,a.g-.5,a.r-.5)*w.x
        +vec3(b.r-.5,0.,b.g-.5)*w.y
        +vec3(c.r-.5,c.g-.5,0.)*w.z;
      return a.ba*w.x+b.ba*w.y+c.ba*w.z;
    }
  `+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 geoAxis=normalize(rockAxis);
    vec3 geoW=geoAxis*geoAxis;
    geoW*=geoW;
    geoW/=max(.0001,geoW.x+geoW.y+geoW.z);
    vec3 geoBed,geoGrit,geoSeep;
    vec2 geoBlock=geoRock(slopeP*vec3(.008,.0052,.007),geoW,geoBed);
    vec2 geoFine=geoRock(slopeP*.037+vec3(.71,.83,.31)+geoBlock.grg*.049,geoW,geoGrit);
    vec2 geoBeds=geoRock(slopeP*vec3(.003,.021,.005)+geoBlock.g*.013,geoW,geoSeep);
    vec2 geoSkew=slopeP.xz+slopeP.y*vec2(.12,.059);
    vec4 geoCut=texture2D(rockStrata,geoSkew*vec2(.012,.008));
    vec2 geoDust=vec2(.134*slopeP.x+.052*slopeP.z,.097*slopeP.y-.077*slopeP.z+.038*slopeP.x);
    vec4 geoGrain=texture2D(rockStrata,geoDust+.036*geoFine);

    // The inclined layers break off under rain channels instead of
    // continuing at the same frequency across the whole mountain.
    float geoSeam=1.-smoothstep(.09,.41,geoBeds.r*.74+geoBlock.g*.26);
    float geoJoint=1.-smoothstep(.174,.39,geoCut.b*.8+geoFine.r*.2);
    float geoUp=clamp(geoAxis.y,0.,1.);
    float geoSoil=smoothstep(.19,.72,geoUp+.36*geoFine.g+.21*geoExposure.y-.14)
      *smoothstep(.05,.84,geoExposure.w+.73*geoCut.a+.46*geoBlock.g-.54);
    vec3 geoTone=mix(diffuseColor.rgb,mossTint,.87*geoSoil);
    float geoToneGain=clamp(-.19+1.12*geoBlock.r+.67*geoFine.r+.39*geoGrain.b+.45*geoCut.a+.19*geoBeds.g,.21,1.73);
    float geoCrack=(1.-smoothstep(.22,.47,geoFine.r*.67+geoGrain.b*.33))*(1.-geoSoil);
    geoTone*=geoToneGain*(1.-.39*geoJoint-.31*geoSeam)*(1.-.42*geoCrack);
    geoTone*=.69+.62*geoGrain.a;
    geoTone*=mix(vec3(.77,.82,.88),vec3(1.17,1.11,1.06),geoBlock.g);

    // The snow mask lives on the same triangles as the exposed rock.
    float geoSnowBudget=geoUp*.85+geoExposure.y*.17+max(0.,geoAxis.z)*.12+
      (slopeP.y-155.)*.0029+geoGrain.b*.14+geoFine.r*.27+geoBlock.r*.38;
    float geoSnow=iceField*smoothstep(.79,.93,geoSnowBudget)*smoothstep(54.,148.,slopeP.y+28.*geoCut.a);
    vec3 geoIce=mix(vec3(.33,.46,.62),vec3(.84,.91,.98),smoothstep(.19,.8,geoUp));
    diffuseColor.rgb=mix(geoTone,geoIce*(.83+.34*geoFine.r),geoSnow)*geoExposure.x;
    #if NUM_SUN_LIGHTS > 0
      // A horizon beyond the shadow frustum blocks afternoon light,
      // attenuating smoothly as the sun moves toward the west.
      vec3 geoSun=sunLights[0].direction*mat3(viewMatrix);
      float geoShade=geoExposure.z*smoothstep(.02,.32,geoSun.z);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.68,.76),geoShade);
    #endif
   `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec3 geoBump=1.08*geoBed+.66*geoGrit+.45*geoSeep;
      geoBump+=.56*vec3(geoGrain.r-.5,geoGrain.g-.5,.68*(.5-geoGrain.g));
      geoBump-=geoAxis*dot(geoAxis,geoBump);
      vec3 geoFace=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      normal=normalize(mix(normal,geoFace,.18)+mat3(viewMatrix)*geoBump*(1.-.79*geoSnow));`)
  finishStone(s,'slopeP','geoSoil','geoSnow')
 }
 return m
}
export function raiseRidges({root,env,stone,k}){
 const grid=ridgeGrid(k),site={x:0,y:0,z:0,k}
 const {cols:n,rows,step,extent,heights:H,scale,sea}=grid
 const p=new Float32Array(H.length*3),faces=[]
 const light=new Float32Array(H.length*4),shade=new Float32Array(H.length*3)
 for(let j=0,i=0;j<rows;j++)for(let u=0;u<n;u++,i++){
  p[i*3]=u*step-extent;p[i*3+1]=H[i];p[i*3+2]=j*step-extent
  if(j===rows-1||u===n-1)continue
  if(max(H[i],H[i+1],H[i+n],H[i+n+1])<=sea)continue
  faces.push(i,i+n,i+1,i+1,i+n,i+n+1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(faces)
 g.setAttribute('exposurePair',new T.BufferAttribute(light,4))
 g.setAttribute('color',new T.BufferAttribute(shade,3));g.computeVertexNormals()
 const normal=g.attributes.normal
 const [rock,high,bark,moss]=palettes[k].map(c=>new T.Color(c))
 const mixed=new T.Color(),forest=[]
 const sunlight=new T.Color(leafLight[k]),rust=new T.Color(autumn[k])
 if(k===6)rust.multiplyScalar(1.26)
 const gain=[.13,.75,0,.86,.29,.61,.97,.62][k]
 let state=214169+k*1801
 const next=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 // Eight horizons sample both sides of the incisions. Use logarithmic
 // spacing to include the far skyline without scanning entire rows.
 const dirs=[[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1],[0,1],[1,1]]
 const sunSteps=[3,5,8,12,18,27,40,60,90]
 for(let j=0,i=0;j<rows;j++)for(let u=0;u<n;u++,i++){
  const x=p[i*3],y=H[i],z=p[i*3+2]
  if(y===sea){rock.toArray(shade,i*3);light[i*4]=.63;continue}
  let occlusion=0,umbra=0
  for(let d=0;d<dirs.length;d++){
   const dx=dirs[d][0],dz=dirs[d][1]
   let horizon=0
   for(let span=1;span<=32;span*=2){
    const a=u+dx*span,b=j+dz*span
    if(a<0||a>=n||b<0||b>=rows)break
    horizon=max(horizon,(H[a+b*n]-y)/span)
   }
   occlusion+=min(1,horizon*(d%2?.707:1)/(step*1.23))
  }
  for(const span of sunSteps){
   const b=j+Math.round(span*.57)
   if(u<span||b>=rows)break
   umbra=max(umbra,(H[u-span+b*n]-y)/(step*span))
  }
  const gradient=normal.getY(i)
  const wind=saturate(.42+.39*cos(x*.028+z*.064)+.39*sin(x*.062-y*.018)+.18*sin(x*.148-z*.094))
  const cavity=saturate(occlusion*.147)
  light[i*4]=1.1-.62*cavity
  light[i*4+1]=cavity
  light[i*4+2]=saturate((umbra-.79)*1.37)
  light[i*4+3]=wind
  mixed.copy(rock).lerp(high,saturate(.12+.46*y/scale+.33*wind+.15*gradient))
  mixed.toArray(shade,i*3)
  if(y<7||gradient<.26||k===0&&y>126||next()>gain*wind*wind*(.17+gradient*1.75))continue
  const groveAge=saturate(.5+.29*sin(.045*x+.12*z)+.24*cos(.074*x+.012*y)+.23*next())
  const deciduous=k===3?.43:k===6||k===7?.29:.09
  const shrub=next()<.59-.34*gradient-.18*groveAge
  const type=shrub?2:next()<deciduous+.17*wind?1:0
  const h=(2.5+2.67*groveAge+next()**2*4.86)*(.63+.44*gradient)*(shrub?.49:1)
  const w=h*(type===0?.73:type===1?1.08:1.44)
  const tint=bark.clone().lerp(sunlight,.48*next()+.37*wind)
  const dry=sin(.073*x+.061*z)+cos(.034*z-.057*y)
  if(dry+next()*.73>(k===6?1.04:1.48))tint.lerp(rust,.41+next()*.55)
  const X=x+step*(next()-.5)*.76,Z=z+step*(next()-.5)*.76,Y=topAt(grid,X,Z)
  if(Y<6||Math.abs(Y-y)>2.7)continue
  const rotation=next()*PI,leafTint=tint.multiplyScalar((.78+.77*next())*(1-.44*cavity))
  // Keep hidden crowns from consuming the close-up model budget. The
  // province height outside the common terrace depends on its location.
  const crownY=Y+h*.61
  if(X*X+Z*Z<247*247&&carve(site,X,Z,0)>crownY)continue
  if(obstruction(site,X,crownY,Z,min(.72,w*.16)))continue
  forest.push({i,x:X,y:Y,z:Z,w,h,type,rotation,shade:leafTint})
 }
 for(const {i} of forest){
  light[4*i]*=.71;light[4*i+4]*=.9;light[4*(i+n)]*=.93
 }
 const surface=new T.Mesh(g,rockFace(stone,env,k,moss))
 surface.name='连山 · 风化岩脊';root.add(surface)
 grove(root,forest)
}
