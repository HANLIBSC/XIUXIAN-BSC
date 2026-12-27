import * as T from 'three'
import {massif,shrines,swordRoot,rake} from './relicground.js'
const {PI,sin,cos,abs,min,max,hypot,round,pow,atan2}=Math
const tau=2*PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),co=cos(rake),si=sin(rake)
const C=(n:number)=>new T.Color(n)
const steel=0xadc3ba,edge=0xe4e8d9,gold=0xb07832,rim=0xefca70,black=0x183136
const jade=0x137570,bronze=0x704120,patina=0x27645d,vermilion=0x9a2b20
const Y=V(0,1,0)
type Climate={wind?:number,storm?:number,rain?:number,snow?:number,flash?:number,dusk?:number}
export function relic(scene,ensemble,part,glow,stone,environment){
 const root=new T.Group(),sword=new T.Group()
 root.name='镇山神剑';sword.name='镇岳 · 剑身'
 scene.add(root);root.add(sword);root.position.set(...swordRoot);sword.rotation.z=rake
 let seed=36421
 const rn=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const turn=(x,y,z=0)=>V(x*co-y*si,y*co+x*si,z)
 const time={value:0},rain={value:0},snow={value:0},gleam={value:0}
 // Long-distance haze still takes its colour and light direction from the game's
 // weather. Preserve contrast on the enormous blade beyond the nearest shrines.
 function haze(shader){
  const chunk=T.ShaderChunk.fog_fragment.replace('fogDensity*','fogDensity*.52*').replace('waterMist=.12','waterMist=.063').replace('+.35*upper','+.12*upper')
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',chunk)
 }
 function alloy(name,metalness,roughness,kind=0){
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness,roughness,envMap:environment,envMapIntensity:kind===2?.165:kind===1?1.04:.742})
  mat.name=name
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,{oxidation:{value:stone},elapsed:time,wet:rain,flash:gleam,frost:snow})
   sh.vertexShader='varying vec3 place;varying vec3 grainN;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef USE_INSTANCING
   place=(instanceMatrix*vec4(position,1.)).xyz;
   #else
   place=position;
   #endif
   grainN=normal;
   `)
   sh.fragmentShader='varying vec3 place;varying vec3 grainN;uniform sampler2D oxidation;uniform float elapsed,wet,flash,frost;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p0=(place.xy+place.z*vec2(.445,.583));
    vec3 cloud=texture2D(oxidation,p0*.083).rgb;
    vec3 scratch=texture2D(oxidation,p0*vec2(.64,.13)).rgb;
    vec3 broader=texture2D(oxidation,p0*vec2(.025,.014)).rgb;
    float field=broader.b*.531+cloud.b*.359+scratch.b*.11;
    float aging=smoothstep(.297,.68,field);
    float highlights=smoothstep(.28,.82,grainN.y);
    ${kind===2?`
      float streak=texture2D(oxidation,p0*vec2(.033,.009)).g;
      float mica=smoothstep(.32,.78,broader.b*.42+.58*cloud.b);
      float coldAir=smoothstep(-45.,8.,place.y+broader.r*24.);
      
      diffuseColor.rgb*=.18+1.19*aging+.524*streak;
      diffuseColor.rgb*=.312+cloud.b*.848+scratch.b*.488;
      diffuseColor.rgb+=vec3(.069,.10,.14)*coldAir*mica;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.837,.883),highlights*(.61*frost+coldAir*mica*.28));
      diffuseColor.rgb+=.012;
    `:kind===1?`
      float scratchZone=smoothstep(.58,.735,cloud.b*.316+broader.b*.555+scratch.b*.129);
      diffuseColor.rgb*=.39+.77*aging+.22*scratch.r;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.127,.173,.163),scratchZone*.32);
      float exposed=smoothstep(.47,.89,diffuseColor.r);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.865,.942,.956),.11*exposed);
    `:`
      float wear=smoothstep(.51,.707,broader.b*.62+cloud.b*.27+.11*scratch.b);
      float pit=1.-smoothstep(.18,.39,scratch.b*.52+.48*cloud.b);
      float goldTint=smoothstep(.03,.39,diffuseColor.r-diffuseColor.b);
      float flake=1.-smoothstep(.19,.45,field);
      diffuseColor.rgb*=.46+.61*aging+.188*scratch.r;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.024,.084,.077),.79*wear*(.32+.68*goldTint));
      diffuseColor.rgb*=1.-.48*pit-.34*flake;
    `}
    diffuseColor.rgb*=1.-wet*.16;
   `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.48*(.52-scratch.b)+.161*(.54-broader.b)-.035-.136*wet,.156,.915);
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 grain=vec3(.6*(cloud.rg-.50)+.91*(scratch.rg-.50),.0);
    float amount=${kind===2?'1.35':kind===1?'.214':'.399'};
    normal=normalize(normal+amount*(grain-normal*dot(grain,normal)));
   `).replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*(${kind===2?'.098':'.069'}+.139*flash);
   `)
   haze(sh)
  }
  mat.customProgramCacheKey=()=>name
  return mat
 }
 const cast=alloy('错金青铜',.716,.366),cold=alloy('水淬剑锋',.801,.291,1),rock=alloy('青崖',.027,.85,2)
 const lantern=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 lantern.name='流火';lantern.onBeforeCompile=haze
 const luminous=new T.MeshStandardMaterial({vertexColors:true,emissive:0x03634d,roughness:.212,metalness:.35,envMap:environment,envMapIntensity:.874})
 luminous.name='碧心'
 luminous.onBeforeCompile=sh=>{
  sh.uniforms.vessels={value:stone};sh.uniforms.tide=time
  sh.vertexShader='varying vec3 insideGem;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ninsideGem=position;')
  sh.fragmentShader='varying vec3 insideGem;uniform sampler2D vessels;uniform float tide;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   vec2 trace=insideGem.xy+insideGem.z*vec2(.216,.418);
   float bed=texture2D(vessels,trace*.286+tide*.005).b;
   float arc=texture2D(vessels,trace*.131+vec2(bed*.014,0.)).b;
   float seam=smoothstep(.62,.753,bed*.426+arc*.574);
   float halo=1.-smoothstep(.41,.898,length(insideGem.xy));
   diffuseColor.rgb*=.47+.81*bed;
   totalEmissiveRadiance*=.41+1.36*arc+.88*halo;
   totalEmissiveRadiance+=seam*vec3(.185,.355,.278);
  `)
  haze(sh)
 }
 const pools=new Map(),pieces=new Map()
 // Break the silhouette of the six pendant islands into narrow buttresses.
 // Alternate cuts echo the horizontal beds of granite while sharing one mesh.
 function peak(pendant:boolean){
  const p=[],ids=[],sides=11
  const station=pendant?[.017,.403,.72,.608,.757,.912,.887,1,.925,.224]:[.29,.819,.892,1,.893,.903,.742,.773,.604,.324,.041]
  const radial=Array.from({length:sides},()=>.67+.41*rn())
  for(let j=0;j<station.length;j++){
   const v=j/(station.length-1)
   for(let a=0;a<sides;a++){
    const w=tau*a/sides+.138*v+.08*rn()
    const r=radial[a]*station[j]*(.935+.141*rn())
    p.push(sin(w)*r+v*.116,-1+2*v+.113*(rn()-.5),cos(w)*r-v*.088)
    const n=j*sides+a,m=j*sides+(a+1)%sides
    if(j>0)ids.push(n-sides,m-sides,n,m-sides,m,n)
   }
  }
  const k=(station.length-1)*sides
  for(let i=1;i<sides-1;i++)ids.push(0,i+1,i,k,k+i,k+i+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ids);g.computeVertexNormals()
  return g
 }
 const boxG=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,7),drum=new T.CylinderGeometry(1,1,1,24),rockG=peak(true)
 const m=new T.Matrix4(),q=new T.Quaternion(),zero=new T.Quaternion(),nrm=new T.Matrix3()
 const pos=V(),normal=V(),rgb=new T.Color()
 // Bake all the reliefs of one metal to a single indexed mesh. Repeated chain
 // links and chisel-cut blocks stay instanced. No mesh per petal or per rivet.
 let host=sword
 function batch(geo,material){
  const id=host.id+'/'+material.id+'/'+geo.id
  if(!pools.has(id))pools.set(id,{host,geo,material,rows:[]})
  pools.get(id).rows.push([m.clone(),rgb.clone()])
 }
 function put(geo,p,size,c,mat=cast,rot=zero,repeat=false){
  m.compose(p,rot,size);rgb.set(c)
  if(repeat)return batch(geo,mat)
  const id=host.id+'/'+mat.id
  if(!pieces.has(id))pieces.set(id,{host,mat,P:[],N:[],C:[],I:[]})
  const {P,N,C,I}=pieces.get(id),k=P.length/3
  const a=geo.attributes.position,b=geo.attributes.normal,f=geo.index?.array
  nrm.getNormalMatrix(m)
  for(let i=0;i<a.count;i++){
   pos.fromBufferAttribute(a,i).applyMatrix4(m);normal.fromBufferAttribute(b,i).applyNormalMatrix(nrm)
   P.push(pos.x,pos.y,pos.z);N.push(normal.x,normal.y,normal.z);C.push(rgb.r,rgb.g,rgb.b)
  }
  const count=f?f.length:a.count
  const flipped=m.determinant()<0
  for(let i=0;i<count;i+=3){
   const a=f?f[i]:i,b=f?f[i+1]:i+1,c=f?f[i+2]:i+2
   I.push(k+a,k+(flipped?c:b),k+(flipped?b:c))
  }
 }
 const spin=(x=0,y=0,z=0)=>q.setFromEuler(new T.Euler(x,y,z,'YXZ'))
 const block=(x,y,z,w,h,d,c,rot=zero,mat=cast)=>put(boxG,V(x,y,z),V(w,h,d),c,mat,rot,true)
 const orb=(x,y,z,w,h,d,c,mat=cast)=>put(ball,V(x,y,z),V(w,h,d),c,mat,zero,true)
 const cylinder=(x,y,z,w,h,c,mat=cast)=>put(drum,V(x,y,z),V(w,h,w),c,mat,zero,true)
 const scale=V(1,1,1)
 function ring(x,y,z,r,d,c,flat=false,mat=cast,n=32){
  put(new T.TorusGeometry(r,d,6,n),V(x,y,z),scale,c,mat,flat?spin(PI/2):zero)
 }
 function stroke(points,r,c,mat=cast,segments=16){
  const guide=new T.CatmullRomCurve3(points.map(a=>V(...a)))
  put(new T.TubeGeometry(guide,segments,r,6,false),V(),scale,c,mat)
 }
 function relief(points,x,y,z,d,b,sx,sy,c,mat=cast){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  const geometry=new T.ExtrudeGeometry(shape,{depth:d,bevelSize:b,bevelThickness:b*.813,bevelSegments:2,curveSegments:4})
  put(geometry,V(x,y,z-d/2),V(sx,sy,1),c,mat)
 }
 function flush(){
  for(const {host,mat,P,N,C,I} of pieces.values()){
   const g=new T.BufferGeometry()
   for(const [key,col] of [['position',P],['normal',N],['color',C]])g.setAttribute(key,new T.Float32BufferAttribute(col,3))
   g.setIndex(I);g.computeBoundingSphere()
   const mesh=new T.Mesh(g,mat);mesh.name=mat.name+' · '+mesh.id;host.add(mesh)
  }
  for(const {host,material,geo,rows} of pools.values()){
   if(!geo.hasAttribute('color'))geo.setAttribute('color',new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3).fill(1),3))
   const mesh=new T.InstancedMesh(geo,material,rows.length)
   mesh.name=material.name+' · '+mesh.id
   for(let j=0;j<rows.length;j++){mesh.setMatrixAt(j,rows[j][0]);mesh.setColorAt(j,rows[j][1])}
   host.add(mesh)
  }
  pools.clear();pieces.clear()
 }

 // Forged blade. Each bevel has its own normal and hue. The sun catches
 // the two outermost hollows differently as the player circles the spine.
 const stops=[[.01,.04,.008],[43,14.2,.83],[92,17.1,1],[190,20.4,1],[252,22.4,1],[289,23.1,1]]
 for(const front of [1,-1])for(const side of [1,-1]){
  function profile(i){
   const [y,w,b]=stops[i]
   return [[0,7.32],[4.96*b,7.32],[5.25*b,7.01],[5.57*b,7.57],[6.12*b,7.63],[6.64*b,6.48],
    [7.01*b,6.22],[7.33*b,6.43],[w*.72,4.46],[w*.83,3.66],[w*.869,3.83],[w*.985,.38],[w,0]]
    .map(([x,z])=>[side*x,y,front*z*b])
  }
  for(let j=0;j<stops.length-1;j++){
   const lo=profile(j),hi=profile(j+1)
   const hues=[0x142d31,black,gold,rim,bronze,0x112932,0x8a926c,0x547d81,0x35565c,steel,0xd0dcd9,edge]
   for(let i=0;i<hues.length;i++){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([...lo[i],...lo[i+1],...hi[i+1],...hi[i]],3))
    g.setIndex(front*side>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]);g.computeVertexNormals()
    put(g,V(),scale,hues[i],i<6?cast:cold)
   }
  }
 }
 // Faint parallel grind marks and traces of the gilding lost along the blade.
 for(const face of [1,-1])for(const k of [-1,1]){
  const route=[[8.5,54,5.51],[10,92,5.75],[11.52,191,5.48],[12.86,252,5.25],[13.48,279,5.16]]
  for(const gap of [0,.62]){
   stroke(route.map(([x,y,z])=>[k*(x+gap),y,face*(z-gap*.23)]),.114,gap?0xb6b390:0x203f40,cold,20)
  }
  for(let i=0;i<17;i++){
   const y=92+i*9.87,x=9.24+(y-92)*.013
   const a=.082+(i%4===0?.073:0)
   stroke([[k*(x+1.67),y+4.7,face*5.66],[k*x,y,face*6.25],[k*(x+.46),y-2.01,face*6.01]],a,0xbab178,cast,4)
  }
 }
 function scripture(){
  const canvas=document.createElement('canvas');canvas.width=288;canvas.height=4096
  const g=canvas.getContext('2d')!
  g.textAlign='center';g.textBaseline='middle'
  g.fillStyle='#181814';g.fillRect(0,0,288,4096)
  for(let j=0;j<6800;j++){
   g.fillStyle=rn()<.5?'#3e372b':'#1a1915';g.fillRect(1+286*rn(),4096*rn(),rn()*5,1+rn()*6)
  }
  const words='天地玄黃宇宙洪荒日月盈昃辰宿列張'
  g.font='196px "Kaiti SC","STKaiti","KaiTi","Songti SC",serif'
  g.shadowBlur=12;g.shadowColor='#ed9628'
  for(let i=0;i<words.length;i++){
   const y=342+i*226.8
   g.fillStyle='#8b5417';g.fillText(words[i],146,y+6,227)
   g.fillStyle='#fff1a1';g.fillText(words[i],144,y,227)
  }
  for(const x of [7,19,269,281]){
   g.fillStyle='#ab7434';g.fillRect(x-1.6,124,3.2,3848)
  }
  g.shadowBlur=0
  for(let y of [138,3958]){
   g.save();g.translate(144,y);g.rotate(PI/4)
   g.strokeStyle='#ebbe65';g.lineWidth=8
   for(let i=0;i<3;i++)g.strokeRect(-67+i*15,-67+i*15,134-i*30,134-i*30)
   g.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const mat=new T.MeshStandardMaterial({map,emissiveMap:map,color:0xf4cf83,emissive:0xffbc40,emissiveIntensity:.89,metalness:.52,roughness:.381})
  mat.name='刻铭 · 星宿'
  mat.onBeforeCompile=sh=>{
   sh.uniforms.sealTime=time
   sh.fragmentShader='uniform float sealTime;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    float beam=sin(10.4*vMapUv.y-sealTime*1.26);
    totalEmissiveRadiance*=.65+1.33*pow(.5+.5*beam,4.);
    totalEmissiveRadiance+=vec3(1.,.51,.118)*.074*smoothstep(.862,1.,beam);
   `)
   haze(sh)
  }
  const g0=new T.PlaneGeometry(9.55,158)
  for(const f of [-1,1]){
   const panel=new T.Mesh(g0,mat);panel.name=f>0?'阳铭':'阴铭'
   panel.position.set(0,171,7.347*f);if(f<0)panel.rotation.y=PI;sword.add(panel)
  }
 }
 scripture()
 // Two mirrored beasts rise up from the collar. The pierced contours, beveled
 // bronze, nested scrolls and gold wire follow the same relief on both faces.
 for(const f of [-1,1]){
  for(const s of [-1,1]){
   const trail=[[0,54],[3.55,66],[2.47,79],[1.27,83],[.48,88]]
   stroke(trail.map(([x,y])=>[s*x,y,f*(7.33-.0243*(91-y))]),.233,gold)
   const flare=[[0,61],[1.6,71],[.64,79],[0,81]]
   stroke(flare.map(([x,y])=>[s*x,y,f*(7.33-.0243*(91-y))]),.127,rim)
  }
  orb(0,72,6.964*f,1.07,4.37,.469,jade,luminous)
 }
 const wing=[[4,-5],[9,11],[20,14],[29,14],[42,21],[52,30],[54,20],[51,14],[43,8],[55,11],[66,17],[74,25],[74,15],[72,9],[67,3],[56,-4],[43,-8],[36,-7],[27,-12],[19,-12],[12,-16]]
 const scaleFeather=[[10,1],[16,8],[26,10],[36,13],[48,20],[43,14],[37,10],[31,6],[40,5],[50,6],[60,10],[68,14],[63,7],[51,0],[44,-3],[32,-3],[27,-8],[20,-8],[15,-4]]
 const beard=[[8,-11],[30,-3],[45,-5],[32,-10],[24,-17],[21,-29],[18,-41],[14,-47],[15,-35],[11,-26],[5,-22]]
 for(const s of [-1,1]){
  relief(wing,0,293,0,11,1.28,s,1,gold)
  relief(beard,0,293,0,12,.96,s,1,bronze)
  for(const f of [-1,1]){
   relief(scaleFeather,0,293,f*6.7,1.42,.42,s,1,patina)
   const cloud=(a,d,w,c,n=16)=>stroke(a.map(([x,y])=>[x*s,293+y,d*f]),w,c,cast,n)
   cloud([[6,6],[21,12],[31,13],[44,20],[51,27]],6.62,.59,rim)
   cloud([[18,-9],[28,-5],[43,-6],[55,-2],[66,4],[72,14],[73,21]],6.44,.63,rim)
   cloud([[20,-8],[24,-1],[36,2],[49,2],[60,6],[67,11]],7.95,.497,gold)
   cloud([[9,-4],[17,-5],[20,1],[26,5],[37,11],[44,16]],7.86,1.27,bronze)
   cloud([[9,-4],[17,-5],[20,1],[26,5],[37,11],[44,16]],8.72,.56,rim)
   cloud([[21,-8],[20,-22],[17,-36],[18,-41],[20,-33],[24,-17],[35,-8]],6.93,.6,gold)
   cloud([[8,-6],[14,-14],[15,-23],[18,-21],[17,-16],[14,-17]],7.1,.54,rim)
   cloud([[16,9],[25,10],[33,12],[28,9],[18,5]],7.967,.61,gold)
   // Chased gold eyebrows, nostrils and the three backward-pointing horns.
   const face=[[12,2],[17,6],[20,9],[26,8],[32,11],[28,7],[32,5],[27,3],[28,1],[26,-4],[22,-5],[20,-3],[14,-5],[13,-2]]
   relief(face,0,293,8.55*f,.876,.374,s,1,0x61502d)
   cloud([[12,-1],[14,3],[17,4],[20,7],[27,7],[30,10]],9.47,.428,rim)
   cloud([[12,-4],[16,-3],[21,-4],[24,-3],[22,0],[18,-.7]],9.52,.398,gold)
   cloud([[17,3],[19,5],[26,5.4],[29,7]],9.62,.513,rim)
   cloud([[19,1.7],[22,1.194],[24,3.68],[29,5.24]],9.527,.368,rim)
   cloud([[13,-2],[14.4,-1],[16.6,-1],[17.2,.1],[15.6,.42]],9.456,.301,gold)
   orb(s*20.9,295.84,f*9.567,1.24,.698,.657,jade,luminous)
   for(let t=0;t<3;t++){
    const a=t*2.33
    cloud([[25+a,3],[31+a,4.16],[38+a,8.07],[42+a,8.1]],8.197,.261,rim,10)
   }
   cloud([[33,-2],[42,-5],[55,-1],[68,8],[72,20]],6.94,.258,gold)
   for(let j=0;j<9;j++){
    const x=41+3.21*j
    orb(s*x,293-4.41+(x-41)*.13+.01287*(x-41)**2,f*6.99,.467,.477,.574,rim)
   }
   const curl=(x,y,r,base,tilt)=>{
    const a=[]
    for(let j=0;j<=24;j++){
     const d=j/24,b=d*PI*2.31+tilt
     a.push([x+r*(1-.844*d)*cos(b),y+r*(1-.844*d)*sin(b)])
    }
    cloud(a,base,.533,gold,24)
   }
   curl(25.51,-1.47,2.07,9.49,-1.86);curl(44,.61,3.41,7.97,2.018)
   for(let i=0;i<7;i++){
    const x=30+i*4.36
    const y=3.3+.0068*(x-40)**2-.062*(x-44)
    cloud([[x,y-1.86],[x+2.32,y+.38],[x+1.6,y+2.4]],8.2,.355,0xe0b663,5)
    orb(x*s,293+y-.4,8.05*f,.61,.68,.54,i%2?jade:rim)
   }
   for(let j=0;j<3;j++){
    const x=30+3*j,y=7.56+1.28*j
    cloud([[x,y],[x+4,y+.47],[x+8,y+2.86]],8,.247,rim,4)
   }
  }
  // The iron links are physically hooked through these eyes.
  ring(s*55,289,0,5.2,1.63,bronze)
  ring(s*55,289,0,5.25,.592,gold)
 }
 // Bound silver bands over the rear and the end of the plunging quillons.
 for(const v of [-1,1]){
  for(let i=0;i<4;i++){
   const z=-4.2+i*2.8
   stroke([[74.85*v,317,z],[75.21*v,308,z],[73.48*v,301,z],[66.6*v,294,z],[57*v,289,z]],.321,i%2?bronze:rim,cast,14)
   stroke([[52.98*v,322.11,z],[44*v,316,z],[34*v,310.44,z],[24*v,308.11,z]],.314,i%2?gold:bronze,cast,14)
  }
 }
 const apron=[[0,24],[8,15],[16,10],[19,3],[16,-13],[11,-19],[8,-36],[3,-44],[0,-59],[-3,-44],[-8,-36],[-11,-19],[-16,-13],[-19,3],[-16,10],[-8,15]]
 const inlay=[[0,19],[12,6],[13,-8],[8,-16],[4,-32],[0,-47],[-4,-32],[-8,-16],[-13,-8],[-12,6]]
 relief(apron,0,293,0,15.3,.884,1,1,gold)
 for(const f of [-1,1]){
  relief(inlay,0,293,8.4*f,2.26,.713,1,1,black)
  for(const a of [-1,1]){
   stroke([[a*14,299,f*9.7],[a*16,288,f*9.72],[a*10,278,f*9.846],[a*6,259,f*9.4],[0,240,f*8.31]],.543,rim)
   stroke([[a*10,291,f*10.13],[a*7.38,280,f*10.16],[a*5.63,273,f*10.17],[0,255,f*10.17]],.536,gold)
   for(const y of [261,267,273])orb(a*(y-252)*.166,y,f*10.12,.71,1.61,.66,jade,luminous)
  }
  orb(0,293,f*9.29,13.8,13.8,4.3,0x513316)
  for(const [r,d,c] of [[13.9,.46,rim],[12.5,1.21,gold],[10.34,.31,rim],[8.05,1.26,bronze],[7.62,.46,rim]]){
   ring(0,293,f*(r>11?11:13.6),r,d,c,false,cast,48)
  }
  for(let i=0;i<36;i++){
   const h=i*tau/36
   const x=sin(h),y=cos(h)
   block(x*10.59,293+y*10.59,f*12.94,.433,i%3?1.5:3.817,1.54,i%3?gold:rim,spin(0,0,-h))
   if(i%3===0)orb(x*12.54,293+y*12.54,f*12.29,.94,.94,.92,jade,luminous)
  }
  orb(0,293,f*13,7.4,7.4,3.72,0x41cbb0,luminous)
  const halo=glow(V(0,293,f*17.24),49,0x6affdf,.56,sword)
  if(halo)halo.name='护心玉 · 辉'
 }
 // Cord-wrapped hilt and the looped bronze pommel of a ritual jian.
 cylinder(0,343,0,7.62,74,vermilion)
 for(let dir of [-1,1]){
  for(let k=0;k<3;k++){
   const path=[]
   for(let j=0;j<=72;j++){
    const t=j/72,a=dir*t*PI*5.4+k*tau/3
    path.push([7.63*sin(a),317+t*53,7.63*cos(a)])
   }
   stroke(path,.635,dir>0?0x491e17:0x291617,cast,76)
  }
 }
 for(let [y,h,r,c] of [[310,7,12,bronze],[315,6,10.3,gold],[320,3.2,9.2,patina],[344,3.3,9.1,gold],[368,3.72,9.8,patina],[374,7.7,11.31,gold],[379,4.7,13.36,bronze]]){
  cylinder(0,y,0,r,h,c)
  for(let u of [-1,1])ring(0,y+u*h*.42,0,r,.515,rim,true)
  if(h>5)for(let i=0;i<12;i++)orb(sin(tau*i/12)*r,y,cos(tau*i/12)*r,.82,1.27,.82,i%2?jade:rim)
 }
 ring(0,392,0,12.01,4.212,bronze,false,cast,48)
 for(const f of [-1,1]){
  for(const r of [9.68,12,14.42])ring(0,392,f*(r===12?4.24:3.43),r,.663,r===12?gold:rim,false,cast,48)
  for(let i=0;i<16;i++){
   const a=i*tau/16
   orb(sin(a)*12.05,392+cos(a)*12.05,4.42*f,.874,.874,.883,i%2?rim:jade)
  }
 }
 for(const k of [-1,1])relief([[0,0],[4,8],[9,7],[16,13],[19,22],[19,12],[16,7],[10,1]],0,374,0,7,.574,k,1,gold)
 orb(0,406,0,4.77,4.38,5,jade,luminous)

 // An interlocking cable is sampled at equal arc intervals, not at equal
 // horizontal spacing. The end tangents run through the anchoring rings.
 host=root
 const linkG=new T.TorusGeometry(1.54,.489,5,14)
 function cable(start,end,sag,weight=1){
  const control=V().addVectors(start,end).multiplyScalar(.5)
  control.y-=sag*2
  const curve=new T.QuadraticBezierCurve3(start,control,end)
  const count=round(curve.getLength()/(4.08*weight))
  const align=new T.Quaternion()
  for(let i=0;i<count;i++){
   const a=(i+.444)/count
   align.setFromUnitVectors(Y,curve.getTangentAt(a)).multiply(spin(0,.15+.17*sin(i*.176)+PI*.5*(i%2),0))
   put(linkG,curve.getPointAt(a),V(1,1.706,1).multiplyScalar(weight),i%11===0?gold:i%3===0?0x54625c:0x363936,cast,align,true)
  }
 }
 const roofs=[]
 function shrine(name,x,y,z,w,angle=0){
  const hi=ensemble.get(name),lo=ensemble.get(name+'Low')||hi
  if(!hi)return
  const g=hi.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  const size=g.boundingBox.getSize(V()),k=w/size.x,c=g.boundingBox.getCenter(V())
  const pivot=new T.Group()
  pivot.name='守剑 · '+name;pivot.position.set(x,y,z)
  pivot.rotation.y=angle;root.add(pivot)
  const high=hi.clone(),low=lo.clone()
  high.position.set(-c.x,-g.boundingBox.min.y,-c.z).multiplyScalar(k);low.position.copy(high.position)
  high.scale.setScalar(k);low.scale.setScalar(k);pivot.add(high,low)
  high.visible=false
  roofs.push({pivot,high,low})
 }
 function railing(x,y,z,r,n,gap=0){
  for(let i=0;i<n;i++){
   const a=tau*i/n,b=a+PI/n
   const u=x+sin(a)*r,v=z+cos(a)*r
   block(u,y+.81,v,.38,1.64,.38,0x73908a,spin(0,a),rock)
   block(u,y+1.56,v,.56,.21,.56,gold,spin(0,a))
   orb(u,y+1.862,v,.267,.313,.267,rim)
   if(abs(sin(b*.5))*2<gap)continue
   for(let h of [.36,1.24]){
    block(x+sin(b)*r*cos(PI/n),y+h,z+cos(b)*r*cos(PI/n),2*r*sin(PI/n),.157,.18,h>1?gold:patina,spin(0,b))
   }
  }
 }
 // Six hanging temples and their anchor pylons. The chain mouths face the hilt.
 const foundation=new T.CylinderGeometry(1,.428,1,8)
 for(let i=0;i<shrines.length;i++){
  const [x,y,z,r,name]=shrines[i] as [number,number,number,number,string]
  const dir=i%2?1:-1
  const angle=atan2(-x-60,-z),dx=sin(angle),dz=cos(angle)
  // Anchor heavy chains off the ceremonial axis so visitors can use the gate.
  const lead=angle+(name==='Hall'?.99*dir:0)
  const u=x+r*.744*sin(lead),v=z+r*.744*cos(lead)
  cylinder(x,y-1.46,z,r,2.92,0xb2aea1,rock)
  put(foundation,V(x,y-10,z),V(r*.9,15,r*.9),0x254d50,cast,spin(0,angle),true)
  cylinder(x,y-17.13,z,r*.516,2.15,bronze)
  cylinder(x,y-19.63,z,r*.193,4.91,gold)
  ring(x,y-16.91,z,r*.525,.486,rim,true)
  ring(x,y-1.44,z,r,.44,gold,true)
  ring(x,y-3.3,z,r*.91,.33,bronze,true)
  railing(x,y,z,r*.927,24)
  const w=r*(name==='Tower'?1.087:name==='Bell'?1.113:1.17)
  shrine(name,x-dx*1.4,y,z-dz*1.4,w,angle)
  for(let s of [-1,1]){
   const px=x+r*.71*cos(angle)*s,pz=z-r*.71*sin(angle)*s
   cylinder(px,y+.47,pz,.811,.94,patina)
   cylinder(px,y+2.2,pz,.312,3.35,gold)
   orb(px,y+3.98,pz,.568,.801,.568,0xffaf33,lantern)
  }
  // Half-buried crags beneath each foundation.
  for(let j=0;j<15;j++){
   const a=j*tau/15+.3*rn()
   const l=(.41+rn()*.30)*r
   const depth=6+25*rn()
   put(rockG,V(x+sin(a)*l,y-5.86-depth*.574,z+cos(a)*l),V(3+rn()*3,depth*.677,3.84),rn()>.41?0x4e686b:0x37494e,rock,spin(.09,rn()*tau,.213*rn()-.102),true)
  }
  const top=i<4?turn(dir*55,289):turn(dir*41,298,-4.2)
  const foot=V(u,y+5.67,v)
  cylinder(u,y+1.85,v,1.436,3.72,gold)
  put(new T.TorusGeometry(2.67,.765,6,20),foot,scale,bronze,cast,spin(0,angle))
  cable(top,foot,i<2?42:i<4?58:51,i<4?1.16:.82)
  if(i<4){
   const r0=V(x,y-19,z),ground=V(x*.311,0,z*.486)
   ground.y=massif(ground.x,ground.z)-.85
   cable(r0,ground,16.4,.682)
  }
 }
 // Local terrain uses the same function as the player clearance model.
 const land=new T.PlaneGeometry(532,462,158,138).rotateX(-PI/2)
 const p=land.attributes.position,colors=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=massif(x,z)
  p.setY(i,y)
  const slope=hypot(massif(x+1,z)-y,massif(x,z+1)-y)
  const moss=(1-min(1,slope*.53))*max(0,min(1,(y+61)/28))*.792
  const c=C(0x5f777c).lerp(C(0x426244),moss).multiplyScalar(.644+.176*rn()+.27*max(0,y+50)/90+.186*sin(z*.166+x*.751))
  c.toArray(colors,3*i)
 }
 land.setAttribute('color',new T.BufferAttribute(colors,3));land.computeVertexNormals()
 const mountain=new T.Mesh(land,rock)
 mountain.name='断岳';root.add(mountain)
 const ravine=peak(false)
 for(let i=0;i<257;i++){
  const a=tau*rn(),r=51+rn()*142,x=r*1.2*cos(a),z=r*sin(a)
  const h=massif(x,z),k=11+rn()*25
  if(abs(x)<21&&z>0)continue
  put(ravine,V(x,h-k*.63,z),V(4+rn()*9,k,4+rn()*7),rn()>.55?0x536770:0x34474a,rock,spin(.091,rn()*tau,.006-.223*rn()),true)
 }
 // A carved stone court and the path of a hundred and forty steps.
 cylinder(0,19.2,0,37.4,7.6,0xabb0a7,rock)
 for(const y of [16.21,20.48,22.783])ring(0,y,0,37.27,.331,gold,true,cast,64)
 railing(0,23,0,36.4,52,.25)
 for(const r of [13,16,29,29.82,34.67])ring(0,23,0,r,.122,gold,true,cast,64)
 for(let i=0;i<64;i++){
  const a=i*tau/64,k=sin(a),l=cos(a)
  const d=i%4?1.7:3.57
  block(26.87*k,23.039,26.87*l,.203,.087,d,gold,spin(0,a))
  if(i%8===4){
   const x=31*k,z=31*l
   cylinder(x,23.55,z,1.24,1.1,patina)
   cylinder(x,26.77,z,.52,5.87,gold)
   for(let y of [24.18,28.67,30.03])cylinder(x,y,z,.83,.235,rim)
   orb(x,29.43,z,.674,.847,.674,0xffc555,lantern)
  }
 }
 for(const s of [-1,1]){
  shrine('Bell',s*23.6,23,4,13.98,-s*.244)
  shrine('Pillar',s*9.1,23,27,4.65)
 }
 shrine('Gate',0,23,23,17.12)
 for(let j=0;j<140;j++){
  const z=36.21+j*.719,y=23-j*.2446
  block(0,y-.256,z,13,.502,.78,j%3?0x8c9da5:0xb2bcae,zero,rock)
  if(j%14===2)for(let s of [-1,1]){
   block(s*5.87,y+.97,z,.66,2,.66,0x909c93,zero,rock)
   block(s*5.87,y+1.31,z+5,.185,.243,10.751,gold,spin(.327))
   block(s*5.87,y-34,z,1.47,68,1.47,0x39535c,zero,rock)
   orb(s*5.87,y+2.1,z,.378,.566,.378,0xffcb63,lantern)
  }
  for(const s of [-1,1]){
   block(s*6.12,y-1.4,z,.82,2.54,.79,0x486268,zero,rock)
   block(s*1.87,y,z,.153,.079,.779,gold)
  }
 }
 // Two interleaved stands of wind-shaped cedars. Silhouette branches are
 // sampled on three crossed cards, so they remain full from either bank.
 function pines(){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=768
  const ctx=canvas.getContext('2d')!
  ctx.lineCap='round'
  function line(x,y,u,v,w,h){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=w
   ctx.strokeStyle='rgb('+h+','+h+','+h+')';ctx.stroke()
  }
  const stem=t=>256+t*(24*sin(t*8.1)+19*sin(t*14.7))
  for(let i=0;i<80;i++){
   let a=i/80,b=(i+1)/80
   line(stem(a),768-715*a,stem(b),768-715*b,22*(1-a)+3,86)
  }
  for(let j=0;j<18;j++){
   const u=.174+j*.045,x=stem(u),y=768-715*u
   const side=j%2?1:-1
   const length=(249-209*u)*(.56+rn()*.55)
   for(let i=0;i<9;i++){
    const v=i/9,h=(i+1)/9,thick=14*(1-v)*(.985-u)+2
    const point=f=>[x+f*length*side,y-39*f+25*sin(f*3.186)]
    const [a,b]=point(v),[e,f]=point(h)
    line(a,b,e,f,thick,87)
    if(i<4)continue
    for(let sign of [-1,1]){
     const wx=e+sign*rn()*30,wy=f-rn()*17-8
     line(e,f,wx,wy,4,98)
     for(let k=0;k<38;k++){
      const nx=wx+rn()*28-14,ny=wy+rn()*10-3
      const rad=4+rn()*17,ang=rn()*3.14-.32
      line(nx,ny,nx+rad*cos(ang)*side,ny-rad*sin(ang),2+rn()*2,Math.round(79+92*u+rn()*67))
     }
    }
   }
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=3
  const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.95,alphaTest:.286,side:T.DoubleSide,emissive:0x0a1115})
  mat.name='风松';mat.onBeforeCompile=haze
  const p=[],uv=[],ids=[]
  for(let j=0;j<3;j++){
   const x=cos(j*PI/3)*.5,z=sin(j*PI/3)*.5,k=p.length/3
   p.push(-x,0,-z,x,0,z,x,1,z,-x,1,-z)
   uv.push(0,0,1,0,1,1,0,1);ids.push(k,k+1,k+2,k+2,k+3,k)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals()
  function plant(x,y,z,h,pal){
   const w=(.69+rn()*.382)*h
   put(g,V(x,y,z),V(w,h,w),pal,mat,spin(.08*rn()-.04,tau*rn(),.15*rn()-.075),true)
  }
  for(let i=0;i<1330;i++){
   const a=rn()*tau,r=41+rn()*69,x=r*1.1*cos(a),z=r*sin(a),y=massif(x,z)
   if(y< -21||z>0&&abs(x)<8.8||sin(x*.267)*cos(z*.218)<-.43)continue
   const red=sin(x*.181+z*.055)>.918
   plant(x,y-3,z,7+3*rn()+1.98*rn(),red?0xbe662d:rn()<.42?0x477269:0x6b7859)
  }
  for(let i=0;i<16;i++){
   const a=(i+.437)*tau/16
   if(cos(a)>.876||abs(sin(a))>.873)continue
   plant(sin(a)*32.67,22.83,cos(a)*32.67,6+rn()*3.2,0x506a4e)
  }
  for(const [x,y,z,r] of shrines as any[])for(let i=0;i<5;i++){
   const a=.84+i*1.32
   plant(x+sin(a)*r*.793,y-.16,z+cos(a)*r*.793,5.21+rn()*2.17,i===0?0xae4023:0x53756b)
  }
 }
 pines()
  flush()

 // Silk is simulated in world gravity, not in the leaning sword frame. Both
 // selvedges and the central fold follow the same centreline and the same gust.
 function brocade(){
  const c=document.createElement('canvas');c.width=256;c.height=1024
  const g=c.getContext('2d')!,fill=g.createLinearGradient(0,0,256,0)
  for(const [stop,hue] of [[0,'#821e14'],[.16,'#c32f1d'],[.43,'#a51c0d'],[.63,'#d13417'],[1,'#891609']] as const)fill.addColorStop(stop,hue)
  g.fillStyle=fill;g.fillRect(0,0,256,1024)
  g.fillStyle='#ecb656'
  for(const p of [5,14,240,249])g.fillRect(p,0,3,1024)
  for(let i=0;i<8;i++){
   g.save();g.translate(128,i*128+64);g.rotate(.25*PI)
   g.strokeStyle=i%2?'#da7436':'#ea9a43';g.lineWidth=3
   for(const s of [26,39])g.strokeRect(-s,-s,s*2,s*2)
   g.rotate(.25*PI);g.strokeRect(-19,-19,38,38);g.restore()
  }
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace;tex.wrapT=T.RepeatWrapping;tex.repeat.y=3.5;tex.anisotropy=4
  return tex
 }
 const clothTexture=brocade()
 const silk=new T.MeshStandardMaterial({map:clothTexture,emissiveMap:clothTexture,emissive:0xc32818,emissiveIntensity:.236,side:T.DoubleSide,roughness:.607})
 silk.name='云锦';silk.onBeforeCompile=haze
 const tails=[]
 function streamer(origin,width,height,flow,phase){
  const seg=65,n=8,geo=new T.PlaneGeometry(width,height,n,seg)
  const ribbon=new T.Mesh(geo,silk)
  ribbon.name='祈风带'+tails.length;ribbon.position.copy(origin);root.add(ribbon)
  const axis=geo.attributes.position
  geo.boundingSphere=new T.Sphere(V(0,-height*.4,0),height)
  const flutter=(t,w)=>{
   const f=t*1.94+phase
   for(let j=0;j<=seg;j++){
    const u=j/seg,v=pow(u,1.23),a=u*12-f,b=u*21-f*1.27
    const swell=sin(a+sin(b)*.26)
    const x=height*v*(flow+w*.21+.137*swell+.036*sin(b*.56))
    const z=height*v*(.137*sin(u*7+phase-t*.92)+.043*cos(b))
    const y=-height*u*(1-v*(.104+.143*abs(flow)+w*.205+.059*cos(a)))
    const twist=1.11*sin(7*u-t*.914+phase)+.314*sin(a)
    const wr=width*(.67+.31*cos(u*4.32)+.237*u)
    for(let k=0;k<=n;k++){
     const l=k/n-.5,edge=sin(l*PI)
     const fold=wr*(.073*cos(l*8+u*5)+.057*sin(l*13+u*7-f))
     axis.setXYZ(j*(n+1)+k,x+wr*l*cos(twist)+fold*sin(twist),
      y+wr*l*(flow+.265*swell)-pow(u,17)*wr*1.42*abs(edge),
      z+wr*l*sin(twist)-fold*cos(twist))
    }
   }
   axis.needsUpdate=true;geo.computeVertexNormals()
  }
  flutter(0,.21);tails.push(flutter)
 }
 streamer(turn(-9,392,4.35),9.8,128,-.624,.16)
 streamer(turn(-8,392,-4.2),6.3,89,-.377,2.63)
 streamer(turn(65,298,1.7),6.2,100,.42,1.36)
 streamer(turn(65,298,-.6),4.5,72,.291,4.37)
 streamer(turn(-58,292,3),5.72,85,-.284,2.72)
 const core=glow(turn(0,30,9),55,0xffb541,.42,root)
 const embers=new T.BufferGeometry(),trail=new Float32Array(240*3)
 for(let i=0;i<240;i++){
  const a=tau*rn(),r=11+rn()*31
  trail.set([sin(a)*r,28+rn()*246,cos(a)*r],3*i)
 }
 embers.setAttribute('position',new T.BufferAttribute(trail,3))
 const emberMaterial=new T.PointsMaterial({color:0xffcd69,size:.548,transparent:true,opacity:.83,depthWrite:false,blending:T.AdditiveBlending})
 emberMaterial.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=gl_PointCoord-vec2(.5);
    float d=max(0.,1.-4.*dot(p,p));
    diffuseColor.a*=d*d;
  `)
 }
 const sparks=new T.Points(embers,emberMaterial)
 sparks.name='灵火';sword.add(sparks)
 return (t,s,p,low,weather:Climate={})=>{
  const x=p.x+118,y=p.y-104,z=p.z+674
  const d=hypot(x+43,z,y-209)
  root.visible=d<(low?1110:1530)
  if(!root.visible)return
  time.value=t;rain.value=weather.rain||0;snow.value=weather.snow||0;gleam.value=weather.flash||0
  if(core)core.material.opacity=.34+.13*sin(t*1.49)+.51*gleam.value
  luminous.emissiveIntensity=.82+.17*cos(t*1.926)+.12*(weather.dusk||0)+.65*gleam.value
  for(const {pivot,high,low:lo} of roofs){
   const a=pivot.position,k=hypot(a.x-x,a.y-y,a.z-z)
   pivot.visible=k<(low?302:491)
   high.visible=k<(low?34:73)*(high.visible?1.055:.945);lo.visible=!high.visible
  }
  for(const wave of tails)wave(t,.169+.679*(weather.wind||0))
  sparks.visible=d<301; sparks.rotation.y=.036*t
  if(sparks.visible){
   const a=embers.attributes.position
   for(let i=0;i<a.count;i++)a.setY(i,31+(i*97.37+t*(2.6+i%4*.95))%241)
   a.needsUpdate=true
  }
 }
}

