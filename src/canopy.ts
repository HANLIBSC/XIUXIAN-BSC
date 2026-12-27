import * as T from 'three'
import {branchwork} from './branchwork'

const {sin,cos,min,max,sqrt,abs,PI}=Math
const nurseries=new WeakMap(),valleys=new WeakMap()
const names=['Cloud_pine','Cloud_broad']
const elevation=[-19,13,45,77]
const resolution=256
const views=8

// The hand-planted valley is built before the wilderness renderer. Defer
// only its old crossed cards, never the individually modelled roadside
// trees or reeds. If the model pack is unavailable they remain untouched.
export function enterValley(scene,group,fallback){
 if(!valleys.has(scene))valleys.set(scene,[])
 valleys.get(scene).push({group,fallback})
}
function valleyTrees(scene,nursery){
 const queue=valleys.get(scene)
 if(!queue)return
 const tint=new T.Color()
 for(const {group,fallback} of queue){
  const main=[],original=[]
  for(let i=0;i<group.length;i++){
   // Only the water reeds keep their original slender atlas.
   const type=group[i][6]
   if(type===3)original.push(i)
   else main.push(group[i])
  }
  if(!main.length)continue
  nursery.plant(scene,main.length,i=>{
   const [x,y,z,h,w,a,t,c,v,normal]=main[i]
   return [x,y,z,w,h,a,t===0?0:1,tint.setHex(c).multiplyScalar(v),normal]
  })
  if(!original.length){
   fallback.removeFromParent();fallback.dispose();fallback.geometry.dispose()
   continue
  }
  const matrix=new T.Matrix4(),slot=fallback.geometry.attributes.slot
  original.forEach((old,i)=>{
   fallback.getMatrixAt(old,matrix);fallback.getColorAt(old,tint)
   fallback.setMatrixAt(i,matrix);fallback.setColorAt(i,tint);slot.setXY(i,slot.getX(old),slot.getY(old))
  })
  fallback.count=original.length
  fallback.onBeforeRender=(_,world,camera)=>{
   fallback.count=fallback.boundingSphere.distanceToPoint(camera.position)<312?original.length:0
  }
  fallback.computeBoundingSphere()
 }
 valleys.delete(scene)
}

// The ridge mesh and the navigable terrain use different local origins.
// Share one set of trees, one view atlas and one per-frame geometry budget.
export function enterCanopy(root,list){
 const nursery=nurseries.get(root.parent)
 if(!nursery||!list.length)return false
 const patch=nursery.plant(root,list.length,(i)=>{
  const {x,y,z,w,h,rotation,type,shade}=list[i]
  return [x,y-h*.071,z,w,h,rotation,type===0?0:1,shade]
 })
 patch.name='山风 · 岩柏与古木'
 return true
}

// Work in tree heights. Anchoring a leaning tree to its trunk, not its
// canopy's centre, keeps the foot fixed during changes of detail.
function model(src,kind){
 const source=src.geometry.clone()
 src.updateWorldMatrix(true,false)
 source.applyMatrix4(src.matrixWorld)
 source.computeBoundingBox()
 const box=source.boundingBox,p=source.attributes.position,H=box.max.y-box.min.y
 if(H<1e-6)return null
 let x=0,z=0,weight=0
 for(let i=0;i<p.count;i++){
  if(p.getY(i)>box.min.y+H*.06)continue
  x+=p.getX(i);z+=p.getZ(i);weight++
 }
 source.translate(-x/weight,-box.min.y,-z/weight)
 source.scale(1/H,1/H,1/H)
 const {g,map,tips}=branchwork(source,kind)
 source.dispose()
 let radius=.5
 for(const v of [g.attributes.position,tips.g.attributes.position]){
  for(let i=0;i<v.count;i++){
   const y=v.getY(i)-.5
   radius=max(radius,sqrt(v.getX(i)**2+v.getZ(i)**2+y*y))
  }
 }
 const surface={map,vertexColors:true}
 const material=new T.MeshLambertMaterial(surface)
 material.defines={...material.defines,CANOPY_WOOD:1}
 const imprint=new T.MeshBasicMaterial({...surface,fog:false,toneMapped:false})
 imprint.onBeforeCompile=s=>{
  // Save local canopy occlusion and bark relief. The sun direction,
  // shadow maps and fog are evaluated later in the live scene.
  s.vertexShader='varying float skylight;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   skylight=.71+.23*normal.y+.41*position.y;`)
  s.fragmentShader='varying float skylight;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   diffuseColor.rgb*=skylight;`)
 }
 return {g,material,imprint,tips,diameter:radius*2.08,faces:(g.index.count+tips.g.index.count)/3}
}

// Eight azimuths at four inclinations, including a view from the clouds.
// A single render target is shared by every region. No GPU readback,
// secondary renderer or external image fetch is involved.
function bake(renderer,pair){
 const size=views*resolution
 const target=new T.WebGLRenderTarget(size,size,{
  minFilter:T.LinearMipmapLinearFilter,generateMipmaps:false,
  magFilter:T.LinearFilter,type:T.UnsignedByteType
 })
 target.texture.name='松林与古木 · 四时树影'
 const previous=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
 const auto=renderer.autoClear,scene=new T.Scene()
 try{
  renderer.autoClear=false
  renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear()
  pair.forEach(({g,imprint,tips,diameter},kind)=>{
   const tree=new T.Mesh(g,imprint),half=diameter*.5
   const camera=new T.OrthographicCamera(-half,half,half,-half,.1,diameter*5)
   const twigs=new T.Mesh(tips.g,new T.MeshBasicMaterial({...tips.paint,toneMapped:false}))
   scene.add(tree,twigs)
   for(let band=0;band<4;band++)for(let yaw=0;yaw<views;yaw++){
    const a=yaw*(2*PI/views),e=elevation[band]*PI/180,d=diameter*2
    camera.position.set(d*sin(a)*cos(e),.5+d*sin(e),d*cos(a)*cos(e))
    camera.lookAt(0,.5,0)
    target.viewport.set(yaw*resolution,(kind*4+band)*resolution,resolution,resolution)
    renderer.setRenderTarget(target)
    if(kind===1&&band===3&&yaw===views-1)target.texture.generateMipmaps=true
    renderer.render(scene,camera)
   }
   scene.remove(tree,twigs);imprint.dispose();twigs.material.dispose()
  })
 }finally{
  renderer.setRenderTarget(previous);renderer.setClearColor(clear,alpha);renderer.autoClear=auto
 }
 return target
}

const leafFade=`
 varying float share;
 float foliageSample(){
  return fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
 }
`
const sway=`
 uniform float breezeClock;
 attribute float fullDetail;
 varying float share;
 float crosswind(){
   return .097*sin(instanceMatrix[0].x*1.19+instanceMatrix[0].z*.81);
 }
 float leafBend(){
   vec3 root=instanceMatrix[0].xyz;
   return .0085*sin(breezeClock*1.41+root.x*.19+root.z*.136)
       +.004*sin(breezeClock*2.72-root.z*.25);
 }
`

// Separate warm leaves from brown bark in both the baked views and
// the full mesh. Seasonal tints are applied to the foliage only.
const seasonal=`
 #ifdef CANOPY_WOOD
   diffuseColor.rgb*=plantColor;
 #elif defined(USE_COLOR)
  #ifdef CANOPY_TIPS
   diffuseColor.rgb*=plantColor;
  #endif
  vec3 sourceColor=diffuseColor.rgb;
  float leafMask=smoothstep(-.23,.03,(sourceColor.g-sourceColor.r)/max(.015,sourceColor.g))
    *smoothstep(.08,.46,(sourceColor.g-sourceColor.b)/max(.015,sourceColor.g));
  float autumn=leafMask*smoothstep(.22,.55,vColor.r-vColor.g);
  float value=dot(sourceColor,vec3(.27,.62,.11));
  diffuseColor.rgb=mix(sourceColor,vec3(value),.84*autumn);
  diffuseColor.rgb*=mix(vec3(.81,.79,.74),vColor.rgb,leafMask);
 #else
  #include <color_fragment>
 #endif
`

function sprites(map,clock){
 const material=new T.MeshLambertMaterial({map,alphaTest:.31,side:T.DoubleSide,alphaToCoverage:true})
 material.onBeforeCompile=s=>{
  s.uniforms.breezeClock=clock
  const vary='varying vec4 angleCell;varying float treeRange;\n'
  s.vertexShader=sway+vary+'attribute vec2 silhouette;\n'+s.vertexShader
   .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
    transformedNormal=mat3(viewMatrix)*vec3(0.,1.,0.);
    transformedNormal+=vec3(position.x*.84,position.y*.72,.32);`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    share=fullDetail;
    vec4 aim=modelViewMatrix*instanceMatrix*vec4(0.,.5,0.,1.);
    treeRange=length(aim.xyz);
    vec3 eye=-aim.xyz*mat3(modelViewMatrix)*mat3(instanceMatrix);
    if(isOrthographic){
     eye=vec3(0.,0.,1.)*mat3(modelViewMatrix)*mat3(instanceMatrix);
     treeRange=384.;
    }
    eye=normalize(eye+vec3(.00001,0.,.00001));
    vec3 right=normalize(vec3(eye.z,0.,-eye.x));
    vec3 above=cross(eye,right);
    float bearing=atan(eye.x,eye.z)*1.27323954+8.;
    float altitude=clamp((asin(clamp(eye.y,-1.,1.))+.33161256)*1.7904931,0.,2.9999);
    angleCell=vec4(mod(floor(bearing),8.),silhouette.x*4.+floor(altitude),fract(bearing),fract(altitude));
    vec3 offset=(right*position.x+above*position.y)*silhouette.y;
    transformed=vec3(0.,.5,0.)+offset;
    transformed.x+=(crosswind()+leafBend())*max(0.,transformed.y);
    // Keep the same canopy shadow throughout the handoff. An orthographic
    // sun samples the full leaf silhouette even for the nearest boughs.
    #ifdef CANOPY_SHADOW
      share=0.;
    #endif
    if(share>=.9999||treeRange>=884.)transformed=vec3(0.);
   `)
  s.fragmentShader=leafFade+vary+s.fragmentShader
   .replace('#include <color_fragment>',seasonal)
   .replace('#include <map_fragment>',`
    #ifndef ALPHA_TO_COVERAGE
     if(share>.23+.77*foliageSample())discard;
    #endif
    vec2 uvTree=(vMapUv+angleCell.xy)*.125;
    vec2 stride=vec2(angleCell.x>6.5?-.875:.125,.125);
    vec2 blend=angleCell.zw;
    vec4 pigment=texture2D(map,uvTree);
    if(treeRange<354.){
     vec4 across=texture2D(map,uvTree+vec2(stride.x,0.));
     vec4 higher=texture2D(map,uvTree+vec2(0.,stride.y));
     vec4 nextView=texture2D(map,uvTree+stride);
     vec2 weights=smoothstep(vec2(.19),vec2(.81),blend);
     pigment=mix(mix(pigment,across,weights.x),mix(higher,nextView,weights.x),weights.y);
    }else{
     pigment=texture2D(map,uvTree+step(vec2(.5),blend)*stride);
    }
    pigment.rgb/=max(.28,pigment.a);
    pigment.a*=1.-smoothstep(670.,884.,treeRange);
    diffuseColor*=pigment;
   `)
   .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
    #ifdef ALPHA_TO_COVERAGE
      diffuseColor.a*=1.-smoothstep(.39,.99,share);
    #endif`)
   .replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*.18;
    #include <opaque_fragment>`)
   .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal*=faceDirection;`)
 }
 return material
}

function closeCopies(tree,clock,maxCount,focus){
 const {g,material}=tree
 const weight=new T.InstancedBufferAttribute(new Float32Array(maxCount),1).setUsage(T.DynamicDrawUsage)
 g.setAttribute('fullDetail',weight)
 material.onBeforeCompile=s=>{
  s.uniforms.breezeClock=clock
  s.uniforms.groveFocus=focus
  s.vertexShader=sway+'varying vec3 plantColor;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    share=fullDetail;
    plantColor=color;
    #ifdef USE_INSTANCING_COLOR
     vColor.xyz=instanceColor;
    #endif
    transformed.x+=crosswind()*position.y+leafBend()*position.y*position.y;
    #ifdef CANOPY_TIPS
      float phase=dot(position,vec3(7.,9.,4.))+instanceMatrix[0].x;
      float flutter=sin(3.63*breezeClock+phase)+.37*sin(5.4*breezeClock-phase);
      transformed+=normal*.0041*flutter*fract(uv.y*2.);
    #endif`)
  s.fragmentShader=leafFade+'uniform vec3 groveFocus; varying vec3 plantColor;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    #ifdef CANOPY_TIPS
     normal*=faceDirection;
    #endif`).replace('#include <color_fragment>',seasonal).replace('#include <map_fragment>',`
   #ifndef ALPHA_TO_COVERAGE
    if(share<=.77*foliageSample())discard;
   #endif
   #include <map_fragment>`).replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   #ifdef ALPHA_TO_COVERAGE
     diffuseColor.a*=smoothstep(.01,.61,share);
   #endif
   // Thin only foreground leaves in the sightline to the rider. Branches,
   // trunks, the opposite slope and the shadow pass remain solid.
   #ifdef CANOPY_TIPS
    vec3 actor=mat3(viewMatrix)*(groveFocus-cameraPosition);
    float ratio=dot(-vViewPosition,actor)/max(.01,dot(actor,actor));
    vec3 gap=vViewPosition+ratio*actor;
    float aperture=length(gap*vec3(1.25,.78,1.))/(.28+clamp(ratio,0.,1.));
    float cover=mix(smoothstep(.64,1.62,aperture),1.,smoothstep(.96,1.05,ratio));
    #ifdef ALPHA_TO_COVERAGE
     diffuseColor.a*=cover;
    #else
     if(cover<foliageSample())discard;
    #endif
   #endif`).replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*.21;
   #include <opaque_fragment>`)
 }
 const mesh=new T.InstancedMesh(g,material,maxCount)
 mesh.name='林间 · 枝干与树冠'
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false;mesh.visible=false
 mesh.castShadow=true;mesh.receiveShadow=true
 const lace=new T.MeshLambertMaterial(tree.tips.paint)
 lace.defines={...lace.defines,CANOPY_TIPS:1}
 lace.onBeforeCompile=material.onBeforeCompile
 lace.userData.noShadow=true
 const twigs=new T.InstancedMesh(tree.tips.g,lace,maxCount)
 tree.tips.g.setAttribute('fullDetail',weight)
 twigs.instanceMatrix=mesh.instanceMatrix
 twigs.name='新梢 · 细叶'
 twigs.frustumCulled=false;twigs.visible=false
 return {mesh,weight,maxCount,twigs}
}

export function forest(scene,ensemble,renderer,clock){
 if(!renderer||names.some(name=>!ensemble.get(name)?.geometry))return null
 const models=names.map((key,i)=>model(ensemble.get(key),i))
 if(models.some(i=>!i))return null
 const atlas=bake(renderer,models)
 const foliage=sprites(atlas.texture,clock),patches=new Map()
 const shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas.texture,alphaTest:.39,side:T.DoubleSide})
 shadow.defines={...shadow.defines,CANOPY_SHADOW:1}
 shadow.onBeforeCompile=foliage.onBeforeCompile
 const matrix=new T.Matrix4(),tint=new T.Color(),pivot=new T.Object3D()
 const focus={value:new T.Vector3()}
 const near=models.map(m=>{
  const group=closeCopies(m,clock,max(3,min(64,Math.floor(165000/m.faces))),focus)
  scene.add(group.mesh,group.twigs)
  return group
 })
 const candidates=[[],[]],live=[]
 const white=new T.Color(0xffffff)
 function plant(group,n,read){
  const g=new T.PlaneGeometry(1,1)
  const silhouettes=new Float32Array(n*2),detail=new T.InstancedBufferAttribute(new Float32Array(n),1).setUsage(T.DynamicDrawUsage)
  g.setAttribute('silhouette',new T.InstancedBufferAttribute(silhouettes,2))
  g.setAttribute('fullDetail',detail)
  const trees=new T.InstancedMesh(g,foliage,n)
  trees.customDepthMaterial=shadow
  const cells=new Map()
  for(let i=0;i<n;i++){
   const [x,y,z,w,h,a,kind,color,normal]=read(i)
   const shape=models[kind]
   // The branch envelope is in tree heights. Preserve narrow river alders.
   const width=h*min(1.3,max(.57,w/h*(.91+.133*sin(a*9.7+h*1.18))))
   pivot.position.set(x,y,z);pivot.rotation.y=a;pivot.scale.set(width,h,width);pivot.updateMatrix()
   if(normal){
    // Sink the buttress roots normal to a cliff, then let the crown recover
    // its original planting position. Both detail levels share this shear.
    const [nx,nz]=normal,m=pivot.matrix.elements
    const inset=h*.205*(nx*nx+nz*nz)
    m[12]-=nx*inset;m[14]-=nz*inset
    m[4]+=nx*inset*1.43;m[6]+=nz*inset*1.43
   }
   tint.copy(color).multiplyScalar(2.21).lerp(white,.44)
   if(kind){
    const warm=color.r>color.g*1.59
    if(warm){
     const factor=min(1,.43+color.r*.86)
     tint.setRGB(1.22,.43,color.b>.14?.57:.19).multiplyScalar(factor)
    }else{
     tint.r*=.56;tint.g*=.66;tint.b*=.91
    }
   }
   trees.setMatrixAt(i,pivot.matrix);trees.setColorAt(i,tint)
   silhouettes[2*i]=kind;silhouettes[2*i+1]=shape.diameter
   if(h<2.4)continue
   const cx=Math.floor(x/32),cz=Math.floor(z/32),key=(cx+1024)*4096+cz
   let cell=cells.get(key)
   if(!cell)cells.set(key,cell={x:cx*32+16,z:cz*32+16,items:[]})
   cell.items.push({i,x,y:y+h*.5,z,h,kind,score:0})
  }
  trees.name='群山 · 松柏杂木'
  trees.computeBoundingSphere();trees.boundingSphere.radius+=32
  group.add(trees)
  patches.set(trees,{group,trees,detail,cells:[...cells.values()]})
  return trees
 }
 function release(trees){
  if(!patches.delete(trees))return
  trees.geometry.dispose()
 }
 function tick(player,low){
  focus.value.set(player.x,player.y+1.13,player.z)
  for(const item of live){
   item.patch.detail.setX(item.i,0)
   item.patch.detail.needsUpdate=true
  }
  live.length=0
  candidates[0].length=0;candidates[1].length=0
  const radius=low?51:96
  for(const patch of patches.values()){
   const {trees,group,cells}=patch
   if(!group.visible||!trees.visible||group.parent?.visible===false)continue
   group.updateWorldMatrix(true,false)
   const e=group.matrixWorld.elements
   const x=player.x-e[12],y=player.y-e[13],z=player.z-e[14]
   if(group!==scene&&(abs(x)>512||abs(z)>512))continue
   for(const bin of cells){
    if(abs(x-bin.x)>radius+16||abs(z-bin.z)>radius+16)continue
    for(const item of bin.items){
     if(item.i>=trees.count)continue
     const dx=item.x-x,dy=item.y-y,dz=item.z-z,d2=dx*dx+dy*dy+dz*dz
     const limit=min(radius,18+6.8*item.h)
     if(d2>=limit*limit)continue
     item.score=d2/(limit*limit)
     item.patch=patch
     candidates[item.kind].push(item)
    }
   }
  }
  for(let kind=0;kind<2;kind++){
   const {mesh,weight,maxCount,twigs}=near[kind],items=candidates[kind]
   const capacity=low?max(2,Math.floor(.35*maxCount)):maxCount
   if(items.length>capacity)items.sort((a,b)=>a.score-b.score)
   const cutoff=items[capacity]?.score||1
   const n=min(capacity,items.length)
   mesh.position.set(Math.round(player.x/64)*64,0,Math.round(player.z/64)*64)
   for(let i=0;i<n;i++){
    const item=items[i],{trees,detail,group}=item.patch
    const amt=1-T.MathUtils.smoothstep(item.score,.68*cutoff,cutoff)
    trees.getMatrixAt(item.i,matrix);trees.getColorAt(item.i,tint)
    matrix.premultiply(group.matrixWorld)
    matrix.elements[12]-=mesh.position.x
    matrix.elements[14]-=mesh.position.z
    mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint)
    weight.setX(i,amt)
    detail.setX(item.i,amt);detail.needsUpdate=true
    live.push(item)
   }
   mesh.visible=n>0;mesh.count=n
   twigs.position.copy(mesh.position);twigs.instanceColor=mesh.instanceColor
   twigs.count=n;twigs.visible=n>0
   if(n){
    weight.needsUpdate=true
    mesh.instanceMatrix.needsUpdate=true
    mesh.instanceColor.needsUpdate=true
    mesh.computeBoundingSphere()
   }
  }
 }
 const result={plant,release,tick}
 nurseries.set(scene,result)
 valleyTrees(scene,result)
 return result
}
