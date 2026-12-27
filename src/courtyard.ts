import * as T from 'three'
import {seeded} from './valley'
import {gardenTree} from './vestibule'
const {PI,sin,cos,max,min,hypot}=Math
// Shared profiles, brass hardware and silk. All coordinates are local to a
// province. Instance batches can go away without disposing the shared meshes.
export function courtyard({scene,batch,garden,clock,stone,environment}){
 const night={value:0},damp={value:0}
 const profile=(rows,segments)=>new T.LatheGeometry(rows.map(([r,h])=>new T.Vector2(r,h)),segments)
 const metal=new T.MeshStandardMaterial({metalness:.63,roughness:.41,envMap:environment,envMapIntensity:.68})
 const post=profile([[.52,0],[.52,.08],[.47,.12],[.47,.17],[.31,.21],[.27,.29],[.23,.41],[.22,.67],[.29,.75],[.35,.81],[.31,.88],[.48,.92],[.48,1]],8)
 const fitting=profile([[.01,-1.66],[.08,-1.51],[.14,-1.39],[.1,-1.26],[.21,-1.18],[.47,-1.12],[.51,-1],[.69,-.95],[.7,-.81],[.56,-.78],[.32,-.75],[.27,.73],[.84,.81],[.92,.87],[.92,.92],[.69,1.02],[.55,1.17],[.4,1.19],[.26,1.25],[.12,1.47],[0,1.53]],12)
 const paper=profile([[.38,-.86],[.65,-.79],[.84,-.62],[.97,-.35],[1,0],[.96,.34],[.84,.64],[.68,.78],[.38,.86]],16)
 metal.userData.noShadow=true
 const silk=new T.MeshStandardMaterial({roughness:.68,side:T.DoubleSide})
 silk.userData.noShadow=true
 silk.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{dimming:night,flame:clock})
  s.vertexShader='varying vec3 shadeUV;varying float phase;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    shadeUV=position;phase=instanceMatrix[3].x*3.41+instanceMatrix[3].z*.98;`)
  s.fragmentShader='uniform float dimming,flame;varying vec3 shadeUV;varying float phase;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
    float band=abs(shadeUV.y);
    float rib=sin(16.*atan(shadeUV.x,shadeUV.z));
    float roll=sin(56.*shadeUV.y);
    float body=(.86+.07*roll-.18*smoothstep(.66,.98,rib))*(1.-smoothstep(.44,.97,band));
    float pulse=.97+.048*sin(2.85*flame+phase)+.028*sin(5.72*flame-phase);
    diffuseColor.rgb=vec3(.57,.057,.013)*(.58+.3*body);
    totalEmissiveRadiance=mix(vec3(1.,.116,.012),vec3(1.,.545,.164),body*body)*body*pulse*(.72+dimming*4.17);
   `)
 }
 const halo=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{dimming:night},
  vertexShader:`varying vec2 p;void main(){
    p=uv-.5;
    vec4 c=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
    c.xy+=position.xy*instanceMatrix[0].x;c.z+=.18;
    gl_Position=projectionMatrix*c;
   }`,
  fragmentShader:`varying vec2 p;uniform float dimming;
   void main(){float d=dot(p,p);float f=exp(-d*41.)*.44+exp(-d*146.)*.68;
    gl_FragColor=vec4(1.,.463,.113,(.062+.49*dimming)*f);}`})
 const plane=new T.PlaneGeometry()
 const stoneware=new T.MeshStandardMaterial({roughness:.71,metalness:.11,envMap:environment,envMapIntensity:.245})
 stoneware.onBeforeCompile=s=>{
  s.uniforms.relief={value:stone}
  s.fragmentShader='uniform sampler2D relief;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float grain=texture2D(relief,vTurn*vec2(4.,1.77)).b;
    float lotus=abs(sin(PI*8.*vTurn.x));
    diffuseColor.rgb*=.62+grain*.62-.26*lotus*smoothstep(.19,.46,vTurn.y);
    `).replace('void main() {','varying vec2 vTurn;\nvoid main() {')
  s.vertexShader='varying vec2 vTurn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTurn=uv;')
 }
 function lamps(parent,list){
  const halos=[],cases=[],covers=[]
  for(const [x,y,z,r,h] of list){
   const radius=r*1.035
   const height=min(h,r*1.34)
   covers.push([x,y,z,radius,height,radius,0,0xffffff,1])
   cases.push([x,y,z,radius*1.08,height,radius*1.08,0,0x97622d,1])
   if(h>.235)halos.push([x,y,z,r*10,1,1,0,0xffffff,1])
  }
  batch(parent,paper,silk,covers);batch(parent,fitting,metal,cases)
  batch(parent,plane,halo,halos)
 }
 // Curved newels at each major change of height and stone tracery between them.
 function rail(parent,posts,trim){
  batch(parent,post,stoneware,posts)
  batch(parent,post,metal,trim)
 }
 const meadow=new T.BufferGeometry()
 {
  const rnd=seeded(4655),pos=[],idx=[],col=[]
  for(let i=0;i<14;i++){
   const angle=rnd()*6.283,d=.314*rnd(),x=cos(angle)*d,z=sin(angle)*d
   const hue=.24+.43*rnd(),height=.128+rnd()*.38,bend=height*(.3+.62*rnd())
   const w=.009+rnd()*.031,base=pos.length/3
   for(let j=0;j<=2;j++){
    const u=j*.5,r=bend*u*u
    for(const side of [-1,1]){
     pos.push(x+r*cos(angle)-w*side*(1-u)*sin(angle),u*height*(1.-.14*u),z+r*sin(angle)+w*side*(1-u)*cos(angle))
     col.push(.29*hue+u*.38,hue+.23*u,.22*hue+.08*u)
    }
   }
   idx.push(base,base+1,base+2,base+1,base+3,base+2,base+2,base+3,base+4)
  }
  meadow.setAttribute('position',new T.Float32BufferAttribute(pos,3));meadow.setAttribute('color',new T.Float32BufferAttribute(col,3))
  meadow.setIndex(idx);meadow.computeVertexNormals()
 }
 const herb=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 herb.userData.noShadow=true
 herb.onBeforeCompile=s=>{
  s.uniforms.wind=clock
  s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed.x+=sin(wind*1.9+instanceMatrix[3].z+instanceMatrix[3].x*.86)*position.y*position.y*.17;`)
 }
 const pines=['Gr','Nr','vr'].map(name=>{
  const m=gardenTree(garden.get(name)),previous=m.onBeforeCompile
  m.onBeforeCompile=function(s,r){
   previous.call(m,s,r)
   s.uniforms.night=night
   s.fragmentShader='uniform float night;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight*=mix(vec3(1.),vec3(.14,.209,.31),night);
     #include <opaque_fragment>`)
  }
  return m
 })
 const pine=new T.PlaneGeometry(1,1,3,3);pine.translate(0,.46,0)
 const fallen=new T.IcosahedronGeometry(1,0)
 const petals=new T.MeshLambertMaterial()
 petals.userData.noShadow=true
 const haloFoot=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 haloFoot.onBeforeCompile=s=>{
  s.uniforms.warmth=night
  s.fragmentShader='uniform float warmth;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 uv0=vSeat-.5;
    float d=dot(uv0,uv0);
    diffuseColor.a*=warmth*max(0.,exp(-d*14.)-.034)*.51;
    #include <opaque_fragment>`).replace('void main() {','varying vec2 vSeat;\nvoid main() {')
  s.vertexShader='varying vec2 vSeat;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSeat=uv;')
 }
 const floorPlane=new T.PlaneGeometry().rotateX(-PI/2)
 function gardenPath(parent,tile,lanterns,land,shadows){
  const close=tile.garden=new T.Group()
  parent.add(close)
  const r=seeded(961+tile.p.i*31+tile.p.j),grass=[],leaves=[],trees=[[],[],[]],pools=[]
  const box=(x,y,z,w,h,d,c)=>land.push([x,y,z,w,h,d,0,c,1])
  const cool=0x787465,light=0xc0b395
  // A broad apron continues the street under the gate and around the lions.
  box(-66.8,-.13,0,29.1,.355,17.24,0xa49e8e)
  for(let i=0;i<6;i++){
   box(-78.7+i*3.84,-.064,0,3.807,.29,5.67,i%2?0xb2aa97:0xc6b799)
  }
  for(const s of [-1,1]){
   for(const [z,w,c] of [[2.84,.124,0x635442],[2.96,.082,0xb79556],[3.38,.41,0x8e8268]])box(-13,.056,s*z,136.43,.075,w,c)
   for(let j=0;j<14;j++)box(-80.35+j*2.02,.08,s*8.55,1.96,.214,.52,j%3===0?light:cool)
   for(const x of [-77,-69,-62.5,-55.1,-36,-15,7,33,51]){
    const z=s*(x< -50?9.6+r()*2:9.1+r()*1.7)
    const a=x< -50?0:1,h=(a?5.5:6.7)+r()*3.4
    // Alternate crown shapes, sizes and angles along the road.
    const angle=(s>0?-1:1)*(1.04+r()*.51)
    trees[(x===-69||x===33)?2:r()>.6?0:1].push([x,.012,z,h,h,h,angle,0xffffff,.77+r()*.35])
    shadows.push([x,.132,z,h*.87,1,h*.71,0,0xffffff,1])
   }
   for(let j=0;j<2450;j++){
    const x=r()*138-82,z=s*((x< -51.94?8.8:4.75)+r()**1.42*(x< -51.94?6.8:9.7))
    if(Math.abs(x)<2.6||Math.abs(x+52)<3)continue
    const scale=.48+1.18*r()**2
    grass.push([x,-.025,z,scale,scale,scale,6*r(),r()<.38?0xb1a356:0x71934a,.58+.58*r()])
   }
   for(let i=0;i<550;i++){
    const x=-80+133*r(),z=s*(.32+3.14*(1-r()**3))
    leaves.push([x,.113,z,.018+.038*r(),.008,.043+.052*r(),r()*PI,r()>.33?tile.p.climate.leaf:0xb78136,.63+.6*r()])
   }
  }
  for(const [x,y,z,r]of lanterns){
   if(y>5||r<.18)continue
   const w=3.15+y*.89
   pools.push([x,.124,z,w,1,w,0,0xff9a38,1])
  }
  for(let i=0;i<3;i++)batch(close,pine,pines[i],trees[i])
  batch(close,meadow,herb,grass)
  batch(close,fallen,petals,leaves)
  batch(close,floorPlane,haloFoot,pools)
 }
 const accents=[-1,1].map(()=>{
  const light=new T.PointLight(0xff912d,0,12,1.89)
  scene.add(light);return light
 })
 // Light nearest the player, smoothly cross-faded by distance. An actual
 // pair of lights reaches the rider, stone lions, robes and nearby masonry.
 function tick(p,wx,cycle,cache){
  night.value=.065+.93*min(1,max(0,(cycle-.27)*.79)+.36*wx.rain+.22*wx.snow+.18*wx.fog)
  damp.value=wx.rain
  let closest=null,dist=1e9
  for(const tile of cache.values()){
   if(!tile.garden||!tile.town?.visible)continue
   const m=tile.p,d=hypot(m.x-56-p.x,m.z-p.z,m.base+4-p.y)
   if(d<dist){dist=d;closest=m}
  }
  for(let i=0;i<2;i++){
   const lamp=accents[i]
   lamp.intensity=0
   if(!closest||dist>42)continue
   lamp.position.set(closest.x-55.5,closest.base+4.25,closest.z+(i?1:-1)*4.33)
   lamp.intensity=(.44+night.value*76)*min(1,(42-dist)/16)*(.985+.021*sin(clock.value*3.71+i))
  }
 }
 return {lamps,rail,gardenPath,tick,damp,night}
}
