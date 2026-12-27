import * as T from 'three'
import {halls,local,approach,inside} from './rooms.js'
const {max,min,sin,cos,PI,hypot,abs}=Math
export async function rockGarden(){
 const textures=new Map()
 await Promise.all([...document.querySelectorAll('[data-yun]')].map(async el=>{
  const tex=await new T.TextureLoader().loadAsync('data:image/webp;base64,'+el.textContent.trim())
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  textures.set(el.getAttribute('data-yun'),tex);el.remove()
 }))
 return textures
}
function board(h){
 const c=document.createElement('canvas');c.width=768;c.height=204
 const q=c.getContext('2d')
 const field=q.createLinearGradient(0,0,0,206)
 field.addColorStop(0,'#0b1717');field.addColorStop(.55,['#733020','#213f39','#672708','#482023','#1e2641','#174e54'][h.type]);field.addColorStop(1,'#241818')
 q.fillStyle=field;q.fillRect(0,0,768,204)
 q.strokeStyle='#e3b766'
 for(const j of [3,10,19]){
  q.lineWidth=j===10?7:2;q.strokeRect(j,j,768-j*2,204-j*2)
 }
 for(const a of [0,1])for(const b of [0,1]){
  q.save();q.translate(a*768,b*204);q.scale(a?-1:1,b?-1:1)
  q.lineWidth=3
  q.strokeRect(23,23,34,34);q.strokeRect(36,36,38,38);q.strokeRect(63,26,42,29)
  q.restore()
 }
 q.font='121px Brush, STKaiti, KaiTi, serif';q.textAlign='center';q.textBaseline='middle'
 q.shadowColor='#050504';q.shadowOffsetY=6;q.shadowBlur=5
 q.fillStyle='#ffdc89'
 for(let i=0;i<h.name.length;i++)q.fillText(h.name[i],384+(i-(h.name.length-1)*.5)*141,105)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
}
export function gardenTree(tex){
 const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,alphaTest:.64})
 m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float fringe=smoothstep(.105,.56,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
 diffuseColor.a*=1.-fringe;
 diffuseColor.rgb=max(vec3(.004),(diffuseColor.rgb-.48*fringe)/max(.11,1.-fringe));`).replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
 diffuseColor.a*=smoothstep(1.3,4.3,1./gl_FragCoord.w);`)}
 return m
}
export function vestibules(scene,renderer,env,garden,prepare){
 const portalRT=new T.WebGLRenderTarget(696,880)
 const portalLens=new T.PerspectiveCamera(56,696/880,.1,240)
 const map=garden.get('Mr')
 if(map){map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(2,.39)}
 const stones=new T.MeshStandardMaterial({map:map||null,color:0xfffced,roughness:.69})
 const varnish=new T.MeshStandardMaterial({color:0xffffff,roughness:.53,envMap:env,envMapIntensity:.32})
 const metal=new T.MeshStandardMaterial({color:0xffffff,metalness:.63,roughness:.41,envMap:env,envMapIntensity:.66})
 const lamp=new T.MeshBasicMaterial()
 // Radially chased bronze bosses, ring pulls and bands on both door leaves.
 const torus=new T.TorusGeometry(1,.128,8,28)
 const relief=new T.MeshStandardMaterial({color:0xffffff,roughness:.34,metalness:.52,envMap:env,envMapIntensity:.91})
 const geo=new T.BoxGeometry(),col=new T.CylinderGeometry(.5,.5,1,16),bead=new T.SphereGeometry(.5,10,7)
 const trees=['Gr','Nr','vr'].map(key=>garden.get(key)?gardenTree(garden.get(key)):null)
 const doors=new Map(),dummy=new T.Object3D()
 const build=h=>{
  const m=new T.Group(),U=h.size,H=h.climb,W=h.half
  m.position.set(h.originX,h.y,h.originZ);m.rotation.y=h.angle;m.name=h.name+' · 仪门'
  const red=0x751b12,gold=0xd4a447,dark=0x271811,slate=0x173839,white=0xe8dfcb
  const all=new Map()
  function add(g,mat,c,x,y,z,w,height,d,parent=m,roll=0){
   const key=g.id+'_'+mat.id+'_'+parent.id
   if(!all.has(key))all.set(key,{g,mat,parent,parts:[]})
   dummy.position.set(x,y,z);dummy.rotation.z=roll;dummy.scale.set(w,height,d);dummy.updateMatrix()
   all.get(key).parts.push([dummy.matrix.clone(),new T.Color(c)])
  }
  const box=(c,x,y,z,w,b,d,parent=m,mat=c===gold?metal:varnish)=>add(geo,mat,c,x,y,z,w,b,d,parent)
  const finish=()=>{
   for(const {g,mat,parent,parts}of all.values()){
    const merged=new T.InstancedMesh(g,mat,parts.length)
    parts.forEach(([mx,c],i)=>{merged.setMatrixAt(i,mx);merged.setColorAt(i,c)})
    merged.computeBoundingSphere();parent.add(merged)
   }
  }
  // A deep landing covers the gap between a small temple and its cliff.
  box(0x46535c,0,-.83,h.dist*.5,2*W+3.94,1.64,h.dist+5.7)
  box(white,0,-.229,h.dist*.5,2*W+4.09,.47,h.dist+6)
  box(0xaabbc0,0,.012,h.dist*.5,2*W+2.96,.08,h.dist+5.76,m,stones)
  const step=h.run/h.steps
  for(let i=0;i<h.steps;i++){
   const z=step*(i+.5),y=H*(1-i/h.steps)
   // Match tread and riser tones so the edges do not strobe during a sprint.
   box(0x909585,0,y*.5,z,W*2+2,y,step+.01)
   box(0xd8d8c9,0,y+.014,z,2*W+2.32,.068,step+.043,m,stones)
   box(0x334846,0,y+.055,z,2*W*.53,.053,step+.014,m,stones)
   box(0x233834,0,y-H/h.steps*.5+.048,z+step*.5+.017,W*1.06,H/h.steps+.003,.025)
   if(i%4===0)box(0xa88041,0,y-.038,z+step*.5+.036,W*1.054,.022,.019)
   for(const s of [-1,1]){
    box(gold,s*W*.499,y+.089,z,.05,.025,step+.019)
    const x=s*(W+.79)
    box(0xc4c2af,x,y+.29,z,.47,.69,step+.03)
    box(white,x,y+.642,z,.57,.094,step+.04)
    if(!(i%4)){
     box(white,x,y+.62,z,.48,1.24,.48)
     box(gold,x,y+1.17,z,.545,.13,.545)
     add(bead,metal,gold,x,y+1.42,z,.39,.48,.39)
    }
   }
  }
  const arch=U*5.68,leaves=[]
  box(0x101619,0,H+arch*.5,-1.74,2*W+1,arch+.37,.54)
  box(slate,0,H-.068,-.79,W*2.04,.24,1.72)
  const screen=new T.Mesh(new T.PlaneGeometry(W*2.04,arch*1.07),new T.MeshBasicMaterial({map:portalRT.texture,fog:false}))
  screen.position.set(0,H+arch*.498,-.85);m.add(screen)
  for(const s of [-1,1]){
   const leaf=new T.Group();leaf.position.set(s*W,H,.02);m.add(leaf);leaves.push({s,leaf})
   const colors=[0x6e160d,0x113934,0x652211,0x431312,0x222441,0x0d4544]
   const shade=colors[h.type]
   box(shade,-s*W*.499,arch*.5,0,W,arch,.21,leaf)
   for(let j=1;j<8;j++){
    const X=-s*W*j/8
    box(0x170c0a,X,arch*.5,.108,.009*U,arch*.952,.006,leaf)
    box(0xaf7647,X-s*.007*U,arch*.5,.107,.004*U,arch*.952,.006,leaf)
   }
   for(let a of [.068,.932])for(let b of [.057,.943]){
    for(let k=0;k<3;k++){
     const sign=a<.5?1:-1,dir=b<.5?1:-1
     const X=-s*W*(a+sign*k*.024),Y=arch*(b+dir*k*.014)
     box(gold,X-s*W*sign*.077,Y,.135,W*.16,.03*U,.036,leaf)
     box(gold,X,Y+dir*arch*.044,.135,.03*U,arch*.09,.036,leaf)
    }
   }
   const X=-s*W*.71,Y=arch*.444
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    add(bead,relief,j%2?0xbf8c43:gold,X+.325*U*sin(a),Y+.325*U*cos(a),.154,.17*U,.27*U,.154*U,leaf,-a)
   }
   add(torus,relief,gold,X,Y,.176,.359*U,.359*U,.36*U,leaf)
   add(bead,metal,0x604126,X,Y,.192,.576*U,.55*U,.262*U,leaf)
   for(let j of [-1,1]){
    add(bead,relief,0xffcf71,X+j*.1*U,Y+.052*U,.145+.108*U,.165*U,.074*U,.128*U,leaf,j*.51)
    add(bead,metal,0x322410,X+j*.098*U,Y+.02*U,.16+.145*U,.07*U,.07*U,.075*U,leaf)
   }
   add(bead,relief,0xe5b262,X,Y-.061*U,.18+.166*U,.23*U,.22*U,.2*U,leaf)
   add(torus,relief,0xf1b960,X,Y-.332*U,.17+.191*U,.264*U,.264*U,.285*U,leaf)

   for(let i=0;i<5;i++)for(let j=0;j<7;j++){
    if(i===3&&(j===2||j===3))continue
    add(bead,metal,gold,-s*W*(.16+.169*i),arch*(.113+j*.128),.133,U*.13,U*.13,U*.138,leaf)
   }
   for(const b of [.048,.95]){
    box(gold,-s*W*b,arch*.5,.109,.083,arch,.044,leaf)
    box(gold,-s*W*.5,arch*b,.126,W,.061,.036,leaf)
   }
   box(dark,s*(W+1.19*U),H+arch*.5,-.63,2.65*U,arch+1.1,1.66)
   for(let j=0;j<12;j++)box(j%3?red:gold,s*(W+(.1+j*.2)*U),H+arch*.5,.229,.078*U,arch,.184)
   const x=s*(W+.42*U)
   add(col,varnish,red,x,H+arch*.5,.54,.741*U,arch,.741*U)
   for(const b of [0,.054,.092,.896,.937,.97])add(col,metal,gold,x,H+b*arch,.54,.875*U,.123*U,.875*U)
   const a=s*(W+1.04*U)
   add(col,metal,gold,a,H+arch*.721,1.14,.053,arch*.515,.053)
   for(let j=0;j<5;j++)add(col,metal,gold,a,H+arch*.72-j*.17*U,1.14,.63*U,.03*U,.63*U)
   add(bead,lamp,0xff923c,a,H+arch*.659,1.14,.69*U,1.17*U,.69*U)
   box(red,a,H+arch*.51,1.14,.113*U,.876*U,.103*U)
   for(let j=0;j<4;j++){
    const y=H+arch+U*(j*.253+.21)
    box(j===3?gold:j%2?red:slate,0,y,-.14,W*2+U*(4.9+j*.37),.252*U,2.4+.32*j)
    for(let k=0;k<=j+1;k++)box(k%2?gold:slate,x+(k-j*.5)*.38*U,y,1.08+j*.15,.3*U,.22*U,.47*U)
   }
   // Potted cliff pines and hanging willows use the original Yanliu foliage plates.
   const tree=trees[(h.id+(s===1?1:0))%trees.length]
   if(tree&&h.width>24){
    let scale=3.76+U*2.83
    const X=(W+2.1)*s,Z=h.run+.64
    box(dark,X,-.44,Z,3.08,1.46,3.22);box(slate,X,.33,Z,2.67,.48,2.66)
    box(gold,X,.62,Z,2.85,.12,2.82);box(0x6b7066,X,.76,Z,2.98,.16,2.92)
    box(0x343226,X,.851,Z,2.69,.067,2.65)
    for(let i=0;i<9;i++){
     const a=i*2.19,R=.38+(i%4)*.206
     add(bead,varnish,i%2?0x465334:0x343f2a,X+sin(a)*R,.87,Z+cos(a)*R,.78,.21+.09*(i%3),.55)
    }
    for(let j=-1;j<2;j++){
     box(0x6a725f,X+j*.825,.36,Z+1.353,.742,.314,.088);box(dark,X+j*.825,.36,Z+1.399,.67,.256,.02)
     add(torus,metal,gold,X+j*.825,.36,Z+1.439,.108,.108,.166)
    }
    const plate=new T.Mesh(new T.PlaneGeometry(scale,scale),tree)
    plate.position.set(X,.78+scale*.5,Z);plate.rotation.y=-s*.37;m.add(plate)
   }
  }
  const name=new T.Mesh(new T.PlaneGeometry(4.26*U,1.14*U),new T.MeshBasicMaterial({map:board(h)}))
  name.position.set(0,H+arch+.21*U,2.023);m.add(name)
  box(gold,0,H+arch+.21*U,1.906,4.47*U,1.28*U,.193)
  finish();scene.add(m)
  return {m,leaves,screen,open:0}
 }
 // Cut back only the masonry in the width of the portal, in the source
 // building's actual placement. Retain the original LOD switches and patina.
 scene.updateMatrixWorld(true)
 scene.traverse(n=>{
  if(!n.isGroup||!(/^(Hall-|Monastery-Seat|守剑 · Hall)/.test(n.name)))return
  const origin=n.getWorldPosition(new T.Vector3())
  const h=halls.find(h=>hypot(h.x-origin.x,h.z-origin.z)<.13)
  if(!h)return
  n.traverse(o=>{
   if(!o.isMesh||!/^((Hall|Monastery)(Low)?)$/.test(o.name))return
   const base=o.material,mat=base.clone(),before=base.onBeforeCompile,cache=base.customProgramCacheKey()
   mat.customProgramCacheKey=()=>cache+'-gate'
   mat.onBeforeCompile=(sh,r)=>{
    before.call(base,sh,r)
    sh.uniforms.doorOrigin={value:new T.Vector3(h.originX,h.y,h.originZ)}
    sh.uniforms.doorBasis={value:new T.Vector4(h.C,h.S,h.half,h.climb)}
    sh.vertexShader='varying vec3 doorXYZ; uniform vec3 doorOrigin;\n'+sh.vertexShader.replace('#include <project_vertex>',`doorXYZ=(modelMatrix*vec4(transformed,1.)).xyz-doorOrigin;
     #include <project_vertex>`)
    sh.fragmentShader='varying vec3 doorXYZ;uniform vec4 doorBasis;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
     vec4 aDoor=doorBasis;
     float crossA=abs(dot(doorXYZ.xz,vec2(aDoor.x,-aDoor.y)));
     float frontA=dot(doorXYZ.xz,aDoor.yx);
     if(frontA>-1.1&&crossA<aDoor.z+1.15&&doorXYZ.y<aDoor.w+1.827*aDoor.z)discard;`)
   }
   o.material=mat
  })
 })
 let previous=-1,frame=0
 return (dt,t,p,wx,low)=>{
  const near=approach(p,3.1)
  for(const h of halls){
   let d=hypot(p.x-h.originX,p.y-h.y,p.z-h.originZ)
   const shown=d<max(79,h.width*1.82)
   if(!doors.has(h.id)&&shown)doors.set(h.id,build(h))
   let obj=doors.get(h.id)
   if(!obj)continue
   obj.m.visible=shown
   if(!shown)continue
   const selected=h.id===near?.h.id
   const open=selected&&near.v<h.run+4.2
   obj.open+=((open?1:0)-obj.open)*(1-Math.exp(-dt*5))
   for(const {leaf,s} of obj.leaves)leaf.rotation.y=-s*obj.open*1.63
   obj.screen.visible=selected
   if(!selected||(!open&&obj.open<.02))continue
   if(previous===h.id&&near.v>5&&++frame%(low?3:2))continue
   previous=h.id
   const stage=prepare(dt,t,h,{x:0,y:0,z:20,yaw:0},wx)
   portalLens.position.set(near.u*.43,1.78,14.4+Math.min(4,near.v*.38))
   portalLens.lookAt(near.u*.27,7.4,-8)
   const was=renderer.getRenderTarget()
   renderer.setRenderTarget(portalRT);renderer.render(stage,portalLens);renderer.setRenderTarget(was)
  }
 }
}
