import {mountainWorks,joinery} from './hanging'
import {terraceSilk} from './brocade'
import * as T from 'three'
import {isRoyal,precinct} from './monuments.js'
import {sectStyle,islandStyle} from './sectstyle.js'

const {PI,sin,cos,min,max,hypot}=Math

export function courtMaker({yard,model,clock,batch,brick,soil,flag,pennant,stone:grain,arbor}){
 const runner=terraceSilk()
 const cube=new T.BoxGeometry()
 const cliff=new T.MeshLambertMaterial()
 cliff.onBeforeCompile=s=>{
  s.uniforms.crags={value:grain}
  s.vertexShader='varying vec3 strata;varying float rockLight;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    strata=(instanceMatrix*vec4(position,1.)).xyz;rockLight=max(0.,normal.y);`)
  s.fragmentShader='uniform sampler2D crags;varying vec3 strata;varying float rockLight;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uvx=vec2(strata.x+.48*strata.z,strata.y+.13*strata.x);
    float crease=texture2D(crags,uvx*vec2(.11,.027)).b;
    float speck=texture2D(crags,strata.zy*.25).b;
    float seam=.47*strata.y+2.15*sin(.061*strata.x+.071*strata.z)+1.7*speck+1.32*crease;
    float vein=.84+.094*sin(seam)-.27*pow(.5+.5*sin(seam*1.64),9.);
    float exposure=.42+.58*rockLight;
    diffuseColor.rgb*=vec3(.87,.94,1.)+.22*exposure;
    diffuseColor.rgb*=clamp(.21+1.4*crease+.73*speck,.34,1.7)*vein;`)
 }
 const brass=new T.MeshStandardMaterial({color:0xcb8b37,metalness:.48,roughness:.43})
 const jade=new T.MeshBasicMaterial({color:0xffdc91})
 const halo=new T.TorusGeometry(1,.012,6,144)
 const inner=new T.TorusGeometry(1,.0029,5,144)
 const plane=new T.PlaneGeometry(1,1,12,20)
 const stream=new T.ShaderMaterial({
  uniforms:{t:clock},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`uniform float t; varying vec2 st;
   void main(){st=uv;vec3 p=position;p.x+=sin(uv.y*11.+t*1.7)*.1*(1.-uv.y);p.z+=.2*sin(uv.x*5.+t)*pow(1.-uv.y,2.);
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec2 st;uniform float t;
   void main(){
    float x=st.x+.013*sin(st.y*7.+t*2.);
    float band=sin(145.*x+.47*sin(t*6.+st.y*22.))+cos(49.*x+sin(st.y*18.+t*5.));
    float falls=sin(st.y*31.+t*8.+band)*.12;
    float fringe=.17*sin(32.*x+t)+.06*sin(x*67.+3.*t);
    float alpha=(.47+falls+.14*band)*smoothstep(.02,.8,st.y+fringe)*smoothstep(.0,.3,min(x,1.-x));
    gl_FragColor=vec4(vec3(.54,.88,1.),alpha);
    #include <colorspace_fragment>
   }`
 })
 stream.forceSinglePass=true
 const mount=mountainWorks({batch,brick,soil,clock},cliff)
 const freestone=new T.MeshLambertMaterial()
 function wheel(parent,x,y,z,r){
  const base=new T.Group()
  base.position.set(x,y,z);parent.add(base)
  for(let i=0;i<4;i++){
   const m=new T.Mesh(i===1?halo:inner,i===1?brass:jade)
   m.scale.setScalar(r*(1-i*.047));base.add(m)
  }
  const filigree=[]
  for(let i=0;i<144;i++){
   const a=i*PI/72,L=i%12===0?13:i%3===0?6.4:2.1,rad=r*.91
   filigree.push([sin(a)*rad,0,cos(a)*rad,i%12===0?2.5:.75,.68,L,a,i%12?0xffd48b:0xb78c45,1])
  }
  const marks=batch(base,cube,freestone,filigree);marks.rotation.x=-PI/2
  return base
 }
 // One set of swept bronze petals is shared by all contemplative halls.
 const lotusOutline=new T.CatmullRomCurve3([
  [0,42,0],[11,55,2],[13,72,3],[0,102,0],[-13,72,3],[-11,55,2]
 ].map(([x,y,z])=>new T.Vector3(x,y,z)),true)
 const petal=new T.TubeGeometry(lotusOutline,42,.67,6,true)
 function lotus(sun){
  const wreath=new T.InstancedMesh(petal,brass,24)
  const transform=new T.Matrix4()
  for(let j=0;j<24;j++){
   const v=j%2?.76:1
   transform.makeRotationZ(j*PI/12).scale(new T.Vector3(v,v,1))
   transform.setPosition(0,0,j%2?-2:2)
   wreath.setMatrixAt(j,transform)
   wreath.setColorAt(j,new T.Color(j%2?0xffc983:0xffedb3))
  }
  wreath.name='金莲梵轮';sun.add(wreath)
 }
 const plaque=new T.PlaneGeometry(4.18,1.25)
 function placard(text,parent){
  const ink=document.createElement('canvas')
  ink.width=768;ink.height=220
  const pen=ink.getContext('2d')
  pen.fillStyle='#381c19';pen.fillRect(0,0,768,220)
  pen.fillStyle='#1e2421';pen.fillRect(11,12,744,196)
  pen.strokeStyle='#ce9754';pen.lineWidth=6;pen.strokeRect(7,8,754,204);pen.lineWidth=2;pen.strokeRect(22,21,724,178)
  pen.textAlign='center';pen.textBaseline='middle';pen.fillStyle='#ffdc88'
  pen.font='154px Brush,"Songti SC",serif';pen.fillText(text,384,117,656)
  const surface=new T.CanvasTexture(ink)
  surface.colorSpace=T.SRGBColorSpace;surface.anisotropy=4
  const name=new T.Mesh(plaque,new T.MeshBasicMaterial({map:surface}))
  name.position.set(-52.65,9.44,0);name.rotation.y=-PI/2
  name.userData.board=true;parent.add(name)
 }
 function villagers(tile,center,r,homes,shadows,flags,land,lanterns){
  tile.instruments=[];tile.lions=[]
  if(!r.owner)return
  const style=sectStyle(r),{kind,accent:dye,wood,gold,stone}=style
  const add=(id,x,y,z,w,h,rot=0)=>{
   const a=model(center,id,x,y,z,w,h,rot,w>0?style:null)
   if(!a)return
   if(w>0&&w>=3)homes.push(a)
   shadows.push([x+.44,.225,z+.52,w*1.6||2,1,w*1.3||2,0,0xffffff,1])
   return a
  }
  if(tile.schoolName)placard(tile.schoolName,center)
  add('Gate',-52,-.81,0,22.6,17.5,-PI/2)
  const residents=['Scribe','Seer','Vanguard','Herbalist','Regent','Tide','Elder','Oracle']
  for(let s of [-1,1]){
   const a=add('Lion',-59,.36,6.5*s,2.42,4.96,-PI/2-.19*s)
   if(a)tile.lions.push(a.userData.mesh)
   add('WarDrum',-26,.27,6.3*s,4.26,4.7,s>0?PI-.47:.47)
   add('Pillar',41,.22,6.4*s,3.4,11)
   const icon=['Rack','Cauldron','WarDrum','Orrery','Bell','Rack','Bell','Dragon'][kind]
   const artifact=add(s===style.sign?icon:'Shelf',23,.38,6.2*s,3.55,4.3,s>0?PI:0)
   if(artifact&&s===style.sign&&icon==='Orrery')tile.instruments.push(artifact)
   add(residents[(kind+(s<0?1:4))%6],-47,.13,s*3.89,0,2.11,-PI/2-.62*s)
   if(s===style.sign)add(residents[kind],-24,.15,s*4.3,0,1.98,-PI/2-.7*s)
   else add('Regent',39,.16,s*4.5,0,2.07,-PI/2-.34*s)
   for(const [x,z,size] of [[-59,6.5,3.48],[-26,6.3,4.54],[41,6.4,4.35],[23,6.2,4.1]]){
    for(let i=0;i<3;i++)land.push([x,.06+.125*i,z*s,size-.14*i,.138,size-.14*i,0,i===1?gold:stone,1])
   }
   for(const x of (kind===5?[-55,-29,-5,18,45]:kind===1?[-55,45]:[-55,-19,31])){
    const z=4.42*s,h=x===-55?8:5.15
    land.push([x,h/2,z,.12,h,.12,0,wood,1],[x,h,z,.12,.1,1.44,0,gold,1])
    flags.push([x,h-1.45,z,1.35,2.89,1.32,-1.34,dye,1])
    lanterns.push([x,h+.23,z,.16,.34,.16,0,0xffb151,1])
   }
   for(let step=0;step<24;step++){
    const x=-44+step*3.85,z=s*3.37
    land.push([x,.22,z,.25,.64,.25,0,stone,1],[x,.6,z,.36,.14,.36,0,gold,1])
    if(step%3!==2)land.push([x+1.92,.42,z,3.85,.13,.17,0,wood,1])
    if(!(step%3))lanterns.push([x,.83,z,.21,.25,.21,0,0xffac54,1])
   }
  }
  for(const sign of [-1,1]){
   lanterns.push([-55.5,4.25,sign*4.33,.61,.91,.61,0,0xffbd76,1])
   land.push([-54.09,5.61,sign*4.33,3.41,.148,.18,0,0x863619,1],[-55.5,5.235,sign*4.33,.033,.79,.038,0,0xd3a445,1])
  }
  add('Shelf',-9,.21,7,3.85,4.67,PI)
  add('Scribe',-9,.16,5.7,0,1.9,PI)
 }
 function aerial(tile,center,r){
  tile.crown=null
  tile.retinue=null
  if(!isRoyal(tile.p,r))return
  const root=tile.crown=new T.Group();center.add(root)
  const {pads,buildings,spans}=precinct(tile.p,r)
  const plantings=[],posts=[],finials=[],steps=[],carpet=[],lanterns=[],banners=[],beams=[],items=[],trim=new T.Group()
  const style=sectStyle(r),{kind,accent:tint,roof,wood,gold,stone}=style
  root.add(trim)
  for(const b of buildings){
   const obj=model(root,b.id,b.x,b.y,b.z,b.w,b.h,b.rotation,style)
   if(obj)items.push({b,obj})
  }
  mount(root,trim,pads,islandStyle(style),plantings,lanterns,{plane,stream})
  for(const {x,y,z,w,d,threshold} of pads){
   if(threshold){
    // Two paired lanterns and an unbroken band of inlay identify
    // the only safe landing, even from the underside of the court.
    const e=w*.421
    for(const s of [-1,1]){
     for(const b of [-1,1]){
      const u=x+e*s,v=z+12*b
      steps.push([u,y+.54,v,1.88,1.08,1.88,0,stone,1],[u,y+1.4,v,1.28,.94,1.28,0,wood,1],
       [u,y+1.96,v,1.92,.23,1.92,0,gold,1],[u,y+3.92,v,1.95,.29,1.95,0,roof,1],[u,y+4.34,v,1.29,.58,1.29,0,gold,1])
      lanterns.push([u,y+2.91,v,1.08,1.71,1.08,0,0xffdea0,1])
     }
     steps.push([x+s*4.5,y+.027,z,.33,.08,d-.28,0,gold,1])
    }
    steps.push([x,y+.027,z,8,.07,d-.5,0,wood,1])
   }
   if(threshold)continue
   // Each family uses the rim in a different way: suspended swords,
   // defended battlements, mooring masts, or the army's long standards.
   for(const s of [-1,1]){
    const u=x+w*.283*s,v=z+d*.465
    if(kind===0&&w>35){
     const drop=12+w*.23
     beams.push([[u,y-1,v],[u,y-drop,v],.26,.26,gold])
     steps.push([u,y-drop,v,2.41,.63,2.41,.78,wood,1],[u,y-drop-1,v,1.5,1.62,1.5,.78,gold,1])
     lanterns.push([u,y-drop-2.7,v,.57,2.35,.57,.78,tint,1])
    }
    if(kind===2){
     const n=Math.ceil(w/12)
     for(let j=0;j<n;j++){
      const px=x+s*w*.31*(j+.5)/n
      steps.push([px,y+1.17,v,2.43,2.54,1.9,0,stone,1],[px,y+2.39,v,2.54,.37,2.03,0,gold,1])
     }
    }
    if((kind===4||kind===5||kind===2)&&w>39){
     const h=(kind===4?23:kind===5?26:12)+w*.114
     const X=x+w*.419*s,Z=z+d*.316
     const bw=kind===4?8.1:kind===5?6.3:3.8
     steps.push([X,y+h*.5,Z,.52,h,.52,0,wood,1],[X,y+h,Z,bw+.62,.38,.35,0,gold,1])
     banners.push([X,y+h*.624,Z,bw,h*.74,4.2,0,tint,1])
     lanterns.push([X,y+h+.85,Z,.69,1.36,.69,0,0xffc466,1])
     if(kind===4)for(const f of [-1,1])
      beams.push([[X,y+h*.95,Z],[X,y,Z-d*(.17+.25*f)],.119,.119,gold])
    }
   }
  }
  const stair=(x1,z1,x2,z2,h,rise,w)=>{
   const d=hypot(x2-x1,z2-z1),n=136,a=Math.atan2(x2-x1,z2-z1)
   for(let k=0;k<n;k++){
    const t=(k+.5)/n,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t,y=h+t*rise
    steps.push([x,y-1.6,z,w,3.2,d/n+.008,a,stone,1])
    carpet.push([x,y-.071,z,8,.269,d/n+.026,a,0xffffff,1])
    if(rise){
     for(const k of [-1,1]){
      steps.push([x+k*4.04,y+.023,z,.079,.097,d/n+.012,a,gold,1])
      steps.push([x+k*4.2,y+.03,z,.19,.17,d/n+.012,a,gold,1])
     }
     if(k%4!==0)continue
    }
    for(let side of [-1,1]){
     const u=x+side*(w*.5-.42)*cos(a),v=z-side*(w*.5-.42)*sin(a)
     posts.push([u,y-.87,v,.976,2.58,.976,a,0xe0d2b7,1])
     finials.push([u,y+1.68,v,.71,.39,.71,a,0xad783b,1])
     const railLength=d/n*(rise?4:1)
     const U=u+sin(a)*railLength*.5,V=v+cos(a)*railLength*.5,Y=y+(rise?35/68:0)
     if(k+(rise?4:1)<n){
      steps.push([U,Y+.81,V,.22,.19,railLength+.03,a,wood,1],[U,Y+.24,V,.22,.12,railLength+.03,a,gold,1])
      for(let i=-1;i<2;i++){
       const f=railLength*.235*i
       posts.push([U+f*sin(a),Y+.29,V+f*cos(a),.27,.44,.27,a,0xf0e0d0,1])
      }
     }
     if(rise){
      const lit=k%8===0
      steps.push([u,y+1.68,v,.68,.18,.68,a,0x7e3921,1],[u,y+1.79,v,.75,.08,.75,a,0xe8b666,1])
      if(lit){
       lanterns.push([u,y+2.27,v,.38,.52,.38,0,0xffedd4,1])
       for(const dx of [-1,1])for(const dz of [-1,1])
        steps.push([u+dx*.29,y+2.28,v+dz*.29,.051,.91,.051,a,0x74321b,1])
       for(const [height,size,depth,hue] of [[2.73,.94,.09,0xd29348],[2.88,.71,.22,roof],[3.02,.43,.16,roof],[3.15,.14,.21,0xe4aa56]])
        steps.push([u,y+height,v,size,depth,size,a,hue,1])
      }else steps.push([u,y+1.95,v,.36,.28,.36,a,0xe2b675,1])
     }else if(k%2===0)lanterns.push([u,y+2.13,v,.39,.58,.39,0,0xffb97d,1])
    }
   }
  }
  stair(0,6,0,-84,220,35,25)
  for(const sign of [-1,1])for(let i=0;i<5;i+=2){
   const z=-14-14*i,y=220+(6-z)/90*35
   const id=i===2?'Regent':['Vanguard','Herbalist','Scribe','Seer','Tide','Vanguard','Elder','Oracle'][kind]
   const courtier=model(trim,id,10.98*sign,y+.23,z,0,2.25,-sign*1.24)
   if(courtier)items.push({obj:courtier,b:{x:10.98*sign,y,z,w:1,h:2.25,id}})
  }
  // Side galleries follow the actual collision path. The short piers
  // cover the outside of each turn, with arched timber below the parapet.
  const half=[3.65,3.59,4.22,3.46,4.12,3.88,3.45,3.87][kind]
  for(let j=0;j<spans.length;j++){
   const [x,z,u,v,h,dy]=spans[j],length=hypot(u-x,v-z)
   const a=Math.atan2(u-x,v-z),b=h+(j%2?.042:0)
   const tip=b+dy
   beams.push([[x,b-1.02,z],[u,tip-1.02,v],2*half,1.96,stone],
    [[x,b-.052,z],[u,tip-.052,v],half*.88,.19,roof])
   // Intersect adjacent spans at a joint instead of leaving wedge gaps.
   steps.push([x,b-1.12,z,half*1.9,2.27,half*1.87,a,stone,1])
   for(const s of [-1,1]){
    const dx=s*(half-.24)*cos(a),dz=-s*(half-.24)*sin(a)
    const X=x+dx,Z=z+dz,U=u+dx,V=v+dz
    beams.push([[X,b+1,Z],[U,tip+1,V],.24,.2,wood],
     [[X,b+.36,Z],[U,tip+.36,V],.16,.16,gold],
     [[X,b-1.3,Z],[U,tip-4.7,V],.39,.42,wood],
     [[X,b-4.7,Z],[U,tip-1.3,V],.39,.42,wood])
    const n=Math.ceil(length/3.6)
    for(let i=0;i<n;i++){
     const t=i/n,px=X+t*(u-x),pz=Z+t*(v-z),y=b+t*dy
     posts.push([px,y-(i?.54:1.73),pz,.54,i?3.88:6.91,.54,a,stone,1])
     finials.push([px,y+1.5,pz,.73,.36,.73,a,gold,1])
     if(!i)lanterns.push([px,y+2.07,pz,.41,.85,.41,a,0xffcd70,1])
    }
   }
  }
  joinery(root,batch,brick,soil,beams)
  arbor(root,plantings)
  batch(root,brick,soil,steps)
  batch(root,brick,runner,carpet)
  batch(trim,flag,pennant,banners)
  yard.rail(root,posts,finials)
  yard.lamps(trim,lanterns)
  const sun=wheel(root,[0,-66,0,0,85,-54,0,0][kind]*style.sign,[322,333,311,340,336,320,341,327][kind]+style.variation*16,-256,[106,63,122,118,78,93,79,94][kind])
  if(kind===6)lotus(sun)
  sun.visible=kind===0||kind===3||kind===6
  sun.rotation.x=[0,-.49,-.18,.04,-.95,-.24,.014,-.26][kind]
  sun.userData.spin=style.sign*(.019+.042*style.variation)
  const attendants=[]
  for(let i=0;i<(kind===5?6:3);i++){
   const a=model(trim,i%4?'Vanguard':'Seer',0,0,0,0,2.52)
   if(a)attendants.push(a)
  }
  const astrolabes=[]
  for(const b of buildings)if(b.id==='Atlas'||b.id==='Orrery'){
   const orbit=new T.Mesh(inner,jade)
   orbit.position.set(b.x,b.y+b.h*(b.id==='Orrery'?.61:.83),b.z)
   orbit.scale.setScalar(b.w*.62)
   root.add(orbit);astrolabes.push(orbit)
  }
  const ship=kind===4?model(trim,'Ship',0,0,0,53,29):kind===7?model(trim,'Kun',0,0,0,61,30):null
  tile.retinue={items,sun,astrolabes,trim,attendants,ship}
 }
 function move(tile,t,d,low,player,pulsePose){
  for(const a of tile.instruments)a.rotation.y=t*.41
  for(const a of tile.lions)if(d<95)pulsePose(a,t*1.6)
  if(!tile.crown)return
  const x=player.x-tile.p.x,y=player.y-tile.p.base,z=player.z-tile.p.z
  tile.crown.visible=d<704&&y<1140
  if(!tile.crown.visible)return
  const {items,trim,sun,attendants,ship}=tile.retinue
  trim.visible=d<495;sun.rotation.z=t*sun.userData.spin
  for(const [k,o] of tile.retinue.astrolabes.entries())o.rotation.set(1.05+.27*sin(t*.42+k),t*.41,.35,'YXZ')
  for(const {b,obj} of items){
   const near=hypot(x-b.x,z-b.z,y-b.y-b.h*.44)
   const limit=low?92:b.w<48?94:b.w>90?442:252
   const on=near<limit+(obj.userData.detail?26:0)
   if(on!==obj.userData.detail){
    obj.userData.setDetail?.(on)
    obj.userData.detail=on
   }
  }
  if(!trim.visible)return
  if(ship){
   const kun=ship.userData.id==='Kun'
   const k=t*.072
   if(kun)pulsePose(ship.userData.mesh,t*1.3)
   ship.position.set(146*cos(k),(kun?399:372)+21*sin(k*1.66),159*sin(k)-52)
   ship.rotation.set(.032*cos(k*5),-k,.08*sin(k*4))
  }
  attendants.forEach((a,i)=>{
   const k=.19*t+.19*i
   a.position.set(10*cos(k),258+6*sin(2*k+i*.4)+5*(i%2),86*sin(k)+24)
   // Follow the actual tangent of the narrow ellipse. The courier
   // rolls in the two tight end turns and levels off along the stairs.
   const dx=-10*sin(k),dz=86*cos(k),dy=12*cos(2*k+i*.4)
   const bend=1/(1+22*cos(k)**2)
   a.rotation.set(-.56*Math.atan2(dy,hypot(dx,dz)),Math.atan2(dx,dz),.041+.285*bend,'YXZ')
  })
 }
 return {villagers,aerial,move}
}

