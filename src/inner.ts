import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {aisleX,bays,sideDesks,sideLights} from './innerground.js'
const {abs,max,min,pow,cos,sin,sqrt,hypot,atan2,round,floor,PI}=Math
const TAU=2*PI,S=[-1,1]
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const lerp=(a,b,f)=>a+f*(b-a)
const seed=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
const white=0xffffff,pearl=0xe1d4af,rock=0x938973,granite=0x514c42,black=0x101419,
 gold=0xdb9943,pale=0xf4ca7b,copper=0x925221,old=0x613b24,bronze=0x785534,bronzeGreen=0x315955,
 red=0x8a1d0b,cedar=0x521e0d,rose=0xd35e38,mahogany=0x351613,ebony=0x211515,sapphire=0x143745,
 celadon=0x64a698,jade=0x20524b,bone=0xc6a16e,orange=0xff873d,blue=0x6cddef
// Timber, painted brackets, silk, energy, sky, reflected floor stone, banner inscription.
const chambers=[
 [red,0x1c5454,0xa51206,0xffbf56,0xffdfac,0x444345,'帝君金殿','日月麗天','萬象咸寧'],
 [0x5a2616,0x225045,0x26594c,0xffdb88,0xffe1b7,0x463831,'藏書閣','觀物知微','守卷藏真'],
 [0x54201c,0x22544b,0x961909,0xff6131,0xffb284,0x483638,'丹鼎殿','金烏照海','玉兔凝丹'],
 [0x222c36,0x243d45,0x661414,0xb1e8ff,0xd1deef,0x343e4c,'問劍堂','劍心澄澈','一念凌霄'],
 [0x263246,0x23404e,0x304571,0xa2ccff,0x84a9d9,0x222941,'觀星臺','長庚映斗','銀漢垂天'],
 [0x206063,0x186576,0x0c7484,0x54ecf1,0x93e5e1,0x174243,'龍宮水殿','潮生萬壑','龍潛九淵']
]
function texture(w,h,paint,repeat=false){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const ctx=c.getContext('2d')
 paint(ctx,w,h)
 const m=new T.CanvasTexture(c)
 m.colorSpace=T.SRGBColorSpace;m.anisotropy=8
 if(repeat)m.wrapS=m.wrapT=T.RepeatWrapping
 return m
}
function atlas(){
 const G='#d6a252',L='#fbe2a4',T='#163335',R='#75200f',V='#407067',B='#140e10',W='#ffedca'
 const rng=seed(11871)
 function grain(q,w,h,n=17777){
  for(let i=0;i<n;i++){
   q.fillStyle=i%2?'#1a070923':'#fbd89020'
   q.fillRect(rng()*w,rng()*h,.42+rng()*2,.81+rng()*2)
  }
 }
 const paint=(q,c)=>{q.fillStyle=c;q.fillRect(0,0,q.canvas.width,q.canvas.height)}
 function frames(q,step,k,color){
  q.strokeStyle=color;q.lineWidth=k
  q.strokeRect(step,step,q.canvas.width-step*2,q.canvas.height-step*2)
 }
 function line(q,x,y,w,c,k=3){
  q.beginPath();q.moveTo(x,y);q.lineTo(w,y);q.lineWidth=k;q.strokeStyle=c;q.stroke()
 }
 function leaf(q,x,y,s,r,c,fill){
  q.save();q.translate(x,y);q.rotate(r);q.scale(s,s)
  q.beginPath();q.moveTo(0,0)
  q.bezierCurveTo(-4,-35,-55,-73,0,-150)
  q.bezierCurveTo(55,-73,4,-35,0,0)
  q.lineWidth=3;q.strokeStyle=c;q.fillStyle=fill;q.fill();q.stroke()
  q.beginPath();q.moveTo(0,-4);q.quadraticCurveTo(-9,-56,0,-117)
  q.stroke();q.restore()
 }
 function flower(q,x,y,s,n=12){
  q.save();q.translate(x,y);q.scale(s,s)
  for(let i=0;i<n*2;i++){
   const a=i*PI/n
   leaf(q,0,0,.96,a,G,i%2?T:V)
  }
  for(let i=0;i<n;i++){
   const a=i*TAU/n
   leaf(q,0,0,.632,a,L,i%2?R:G)
  }
  for(let i=0;i<4;i++){
   q.beginPath();q.arc(0,0,40-i*9,0,TAU)
   q.strokeStyle=i%2?G:L;q.lineWidth=4
   q.fillStyle=i%2?R:T;q.fill();q.stroke()
  }
  q.restore()
 }
 function cloud(q,x,y,v,s=1,k=1){
  q.save();q.translate(x,y);q.scale(v*s,v*k)
  for(const [w,c]of [[10,B],[6,G],[2,L]]){
   q.lineWidth=w;q.strokeStyle=c;q.lineCap='round'
   q.beginPath();q.moveTo(0,76)
   q.bezierCurveTo(39,53,93,89,101,39)
   q.bezierCurveTo(106,6,57,-1,51,32)
   q.bezierCurveTo(47,52,77,52,71,40)
   q.moveTo(103,36);q.bezierCurveTo(123,10,178,6,176,48)
   q.bezierCurveTo(173,86,119,79,129,54)
   q.bezierCurveTo(137,35,165,54,147,57)
   q.moveTo(175,51);q.bezierCurveTo(217,28,231,91,189,96)
   q.bezierCurveTo(133,104,141,138,100,118)
   q.bezierCurveTo(71,104,108,73,115,98)
   q.moveTo(90,111);q.bezierCurveTo(60,88,42,124,25,117)
   q.stroke()
  }
  q.restore()
 }
 const ruyi=texture(1024,256,(q,w,h)=>{
  paint(q,T)
  for(const [dy,k,c] of [[5,10,B],[11,4,G],[21,6,R],[28,3,L]]){line(q,0,dy,w,c,k);line(q,0,h-dy,w,c,k)}
  for(let i=0;i<2;i++){
   const x=256+i*512
   for(let j of S){
    cloud(q,x+j*45,43,.895,j)
    cloud(q,x+j*73,207,.697,j,-1)
    leaf(q,x+j*119,139,.65,j*1.32,L,V)
   }
   flower(q,x,128,.56,8)
   flower(q,x+256,128,.32,8)
  }
  grain(q,w,h,7904)
 },true)
 const roundel=texture(1024,1024,(q,w,h)=>{
  paint(q,T)
  q.save();q.translate(512,512)
  for(let i=0;i<24;i++){
   q.rotate(TAU/24)
   leaf(q,0,-150,2.14,0,L,i%2?V:R)
   cloud(q,-50,-456,.514,1,-1)
  }
  q.restore()
  flower(q,512,512,2.22)
  for(let r of [219,225,328,356,463,476,483]){
   q.beginPath();q.arc(512,512,r,0,TAU)
   q.lineWidth=r%2?4:9;q.strokeStyle=r%2?L:G;q.stroke()
  }
  for(let i=0;i<4;i++){
   q.save();q.translate(i&1?1024:0,i>1?1024:0);q.scale(i&1?-1:1,i>1?-1:1)
   cloud(q,70,52,1.08);cloud(q,52,286,.803,1,-1);q.restore()
  }
  frames(q,9,18,G);frames(q,23,4,L);frames(q,33,8,R)
  grain(q,w,h)
 })
 const pillar=texture(1024,1024,(q,w,h)=>{
  paint(q,'#722617')
  for(let i=0;i<96;i++){
   const x=i*w/96
   line(q,0,i*11,w,'#390e0b22',1+4*rng())
   q.fillStyle='#edcb8d0d';q.fillRect(x,0,rng()*4,h)
  }
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const x=i*256,y=j*256
   cloud(q,x+13,y+41,.82)
   cloud(q,x+228,y+226,.71,-1,-1)
   q.save();q.translate(x+128,y+128);q.rotate(.25*PI)
   q.lineWidth=3;q.strokeStyle='#daad5a70';q.strokeRect(-90,-90,180,180);q.restore()
  }
  grain(q,w,h)
 },true)
 const lattice=texture(512,1024,(q,w,h)=>{
  const c=q.createLinearGradient(0,0,0,h)
  c.addColorStop(0,'#896443');c.addColorStop(.18,'#fff5da');c.addColorStop(.55,'#fffcf6');c.addColorStop(1,'#aa855a')
  paint(q,c)
  for(let i=-1;i<5;i++)for(let j=-1;j<9;j++){
   const x=64+i*128,y=64+j*128
   q.save();q.translate(x,y)
   q.lineWidth=8;q.strokeStyle='#20100e'
   q.strokeRect(-64,-64,128,128)
   q.rotate(PI/4);q.strokeRect(-45,-45,90,90)
   q.lineWidth=4;q.strokeRect(-28,-28,56,56)
   q.fillStyle='#2c170f';q.fillRect(-11,-11,22,22)
   q.restore()
  }
  for(let i=0;i<4;i++)line(q,0,i*256,w,B,14)
  frames(q,8,18,B);frames(q,24,3,'#462515')
  grain(q,w,h)
 })
 const brocade=texture(1024,1024,(q,w,h)=>{
  paint(q,'#d5a99e')
  for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
   const x=i*128,y=j*128
   q.save();q.translate(x,y)
   q.rotate(PI/4)
   q.lineWidth=4;q.strokeStyle='#f2c4ac';q.strokeRect(-49,-49,98,98)
   q.lineWidth=3;q.strokeStyle='#822c1c';q.strokeRect(-43,-43,86,86)
   q.restore()
   if((i+j)%2===1)cloud(q,x-41,y-19,.36)
  }
  for(let x of [15,43,132,163,861,892,981,1009]){
   q.fillStyle=x%2?'#fff2cd':R;q.fillRect(x-6,0,12,h)
  }
  for(let i=0;i<=8;i++)for(let x of [91,935])flower(q,x,i*128,.289,8)
  grain(q,w,h,32931)
 },true)
 const scroll=texture(512,1024,(q,w,h)=>{
  paint(q,'#dcbd83')
  for(let i=0;i<126;i++){
   q.fillStyle=i%2?'#edcdad40':'#82564623';q.fillRect(0,i*8,w,rng()*3)
  }
  const text='天地玄黃宇宙洪荒日月盈昃辰宿列張雲騰致雨露結為霜金生麗水玉出崑岡'
  q.font='25px "Kaiti SC","STKaiti","Songti SC",serif'
  for(let i=0;i<13;i++){
   q.fillStyle='#472b20'
   for(let j=0;j<19+floor(12*rng());j++)q.fillText(text[(i*26+j)%text.length],w-63-i*35,69+30*j)
   q.fillStyle='#955c38';q.fillRect(w-67-i*35,31,1.1,917)
  }
  q.fillStyle='#823121';q.fillRect(25,878,42,57)
  frames(q,17,2,'#965138')
  grain(q,w,h)
 })
 function banner(str,wide=false){
  return texture(wide?1024:256,wide?368:1024,(q,w,h)=>{
   paint(q,'#0d1c1e')
   frames(q,7,14,G);frames(q,19,4,R);frames(q,27,3,L)
   for(let i=0;i<4;i++){
    q.save();q.translate(i%2?w:0,i>=2?h:0);q.scale(i%2?-1:1,i>=2?-1:1)
    cloud(q,29,34,wide?.513:.39)
    q.restore()
   }
   q.textAlign='center';q.textBaseline='middle';q.fillStyle=G
   q.shadowColor=B;q.shadowBlur=5;q.shadowOffsetY=7
   const n=str.length,size=wide?190:160
   q.font='bold '+size+'px "Kaiti SC","STKaiti","Songti SC",serif'
   let i=0
   for(const ch of str){
    const x=wide?w*(.5+((i+.5)/n-.5)*.827):w*.5
    const y=wide?h*.509:h*(.115+(i+.5)*.777/n)
    q.fillText(ch,x,y)
    q.lineWidth=1.495;q.strokeStyle=L;q.strokeText(ch,x,y-1)
    i++
   }
   grain(q,w,h,6501)
  })
 }
 const art=texture(512,1540,(q,w,h)=>{
  const sky=q.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#ae8357');sky.addColorStop(.36,'#fcebc3');sky.addColorStop(.739,'#dfc696');sky.addColorStop(1,'#564d32')
  paint(q,sky)
  q.fillStyle='#ad4b2b';q.beginPath();q.arc(324,286,67,0,TAU);q.fill()
  for(let i=0;i<6;i++){
   const y=680+i*178
   const mount=q.createLinearGradient(0,y-490,0,y+120)
   mount.addColorStop(0,i%2?'#1e3935':'#373f34');mount.addColorStop(1,i<4?'#cab48132':'#35392e')
   q.beginPath();q.moveTo(0,y+180)
   let rough=0
   for(let x=0;x<=w;x+=2){
    rough=rough*.887+(rng()-.5)*29
    const ht=.5+.49*cos(.0133*x+.21*i+i*2.51+cos(.038*x)*.223)
    q.lineTo(x,y-427*ht+rough)
   }
   q.lineTo(w,y+180);q.closePath()
   q.fillStyle=mount;q.fill()
  }
  q.font='42px "Kaiti SC","STKaiti",serif';q.fillStyle='#382b24'
  for(let i=0;i<4;i++)q.fillText('雲中有山'[i],75,103+i*54)
  q.fillStyle='#942c12';q.fillRect(71,320,33,42)
  frames(q,14,20,B);frames(q,35,9,G);frames(q,46,3,R)
  grain(q,w,h,18481)
 })
 const bloom=texture(256,256,(q,w,h)=>{
  const c=q.createRadialGradient(128,128,0,128,128,128)
  for(let [u,a]of [[0,1],[.12,.54],[.23,.241],[.56,.057],[1,0]])c.addColorStop(+u,'rgba(255,244,221,'+a+')')
  paint(q,c)
 })
 const shadow=texture(128,128,(q,w,h)=>{
  const c=q.createRadialGradient(64,64,0,64,64,64)
  for(let [u,a]of [[0,.9],[.45,.64],[.72,.27],[1,0]])c.addColorStop(+u,'rgba(4,1,0,'+a+')')
  paint(q,c)
 })
 const beam=texture(256,1024,(q,w,h)=>{
  const c=q.createLinearGradient(0,0,0,h)
  c.addColorStop(0,'#ffffff00');c.addColorStop(.05,'#ffffff2b');c.addColorStop(.73,'#ffffffc1');c.addColorStop(1,'#ffffff11')
  for(let i=0;i<256;i++){
   q.fillStyle=c;q.globalAlpha=pow(sin(i*PI/256),.83)*(.19+.57*rng()+.24*cos(i*.15))
   q.fillRect(i,0,1,1024)
  }
 })
 return {ruyi,roundel,pillar,lattice,brocade,scroll,banner,art,bloom,shadow,beam}
}


// World-space lattice projection. The same opening illuminates paving,
// stone bases, silk and the painted beams on the far side of the aisle.
const patternedLight=`
float crossing(float x,float w){
 float d=abs(fract(x)-.5);
 return 1.-smoothstep(w,w+max(.016,fwidth(x)*.67),d);
}
float latticeSun(vec3 q){
 float distance=15.85-q.x;
 float h=q.y+distance*.58;
 float u=q.z-distance*.347+.42;
 float panel=fract((u-2.)/6.6);
 float frame=smoothstep(.07,.158,panel)*(1.-smoothstep(.84,.93,panel));
 float sky=smoothstep(.95,2.17,h)*(1.-smoothstep(10.85,12.2,h));
 vec2 g=vec2(u/.728,h/.778);
 float bars=(1.-.69*crossing(g.x,.038))*(1.-.65*crossing(g.y,.041));
 bars*=1.-.43*crossing(g.x+g.y,.057);
 bars*=1.-.43*crossing(g.x-g.y,.057);
 float diaphragm=1.-.72*crossing(h/3.65,.021);
 return frame*sky*diaphragm*bars*smoothstep(-19.,-13.,u)*(1.-smoothstep(13.,17.,u));
}
`
function paving(scene,stone,theme,sun,clock){
 const shader={
  name:'Reflected black jade',
  uniforms:{...Reflector.ReflectorShader.uniforms,rockMap:{value:null},tile:{value:null},sunlight:{value:null},turn:{value:0}},
  vertexShader:`
   uniform mat4 textureMatrix;
   varying vec4 mirror;
   varying vec3 world;
   void main(){
    mirror=textureMatrix*vec4(position,1.);
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform sampler2D tDiffuse;
   uniform sampler2D rockMap;
   uniform vec3 tile,sunlight;
   uniform float turn;
   varying vec4 mirror;
   varying vec3 world;
   ${patternedLight}
   float hash(vec2 a){return fract(sin(dot(a,vec2(12.9898,78.233)))*4213.735);}
   void main(){
    vec2 st=world.xz;
    float id=floor(st.y/1.48);
    vec2 slab=vec2(st.x/2.18+.5+.5*mod(id,2.),st.y/1.48);
    float tint=hash(floor(slab));
    vec2 seam=abs(fract(slab)-.5);
    float rim=max(seam.x,seam.y);
    float aa=min(.045,.006+.48*max(fwidth(slab.x),fwidth(slab.y)));
    float edge=smoothstep(.494-aa,.499,rim);
    float glimmer=smoothstep(.477-aa,.484,rim)-smoothstep(.483,.493,rim);
    vec2 s=st*.177+vec2(.12,-.25)*tint;
    vec4 chip=texture2D(rockMap,s);
    vec3 film=texture2D(rockMap,s*5.721).rgb;
    float rock=.63+.87*chip.b+.343*film.r;
    float shadow=mix(.51,1.,smoothstep(0.,1.44,16.-abs(st.x)));
    vec2 upper=mirror.xy/mirror.w;
    vec2 r=upper+vec2(chip.g-.54,film.g-.44)*.008;
    vec2 d=vec2(.0015,.00256)*(1.9+film.r);
    vec3 ref=.26*texture2D(tDiffuse,r).rgb+
       .185*texture2D(tDiffuse,r+d).rgb+.185*texture2D(tDiffuse,r-d).rgb+
       .185*texture2D(tDiffuse,r+d*vec2(-1.,1.)).rgb+.185*texture2D(tDiffuse,r+d*vec2(1.,-1.)).rgb;
    float f=1.-max(0.,normalize(cameraPosition-world).y);
    float polish=.05+.244*pow(f,3.);
    float direct=latticeSun(world);
    vec3 falloff=mix(vec3(.347),vec3(1.),smoothstep(-19.,-5.,st.y));
    vec3 floorColor=tile*(.722+tint*.53)*rock*(.73+.32*chip.r)*falloff;
    float along=smoothstep(13.,16.1,abs(st.x));
    float aisle=smoothstep(1.24,1.69,abs(st.x));
    floorColor+=sunlight*direct*(.16+.63*rock)*(.694+.45*tint);
    float border=1.-smoothstep(.0,.022,abs(abs(st.x)-3.33));
    float line=1.-smoothstep(.0,.015,abs(abs(st.x)-3.41));
    floorColor+=vec3(.32,.155,.035)*(border+line);
    floorColor+=vec3(.182,.092,.038)*exp(-.58*length(vec2(st.x,st.y+10.)));
    floorColor+=max(vec3(0.),min(ref,vec3(3.31)))*polish*(.67+.52*tint);
    floorColor*=shadow*(1.-.72*edge);
    floorColor+=glimmer*vec3(.084,.061,.035)*(.425+direct);
    gl_FragColor=vec4(floorColor,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }
 const g=new Reflector(new T.PlaneGeometry(32.6,50.33),{textureWidth:704,textureHeight:440,clipBias:.001,multisample:0,shader})
 g.rotation.x=-PI*.5;g.position.set(0,-.003,3.023);g.name='玉鉴墁地';scene.add(g)
 Object.assign(g.material.uniforms,{rockMap:{value:stone},tile:theme,sunlight:sun,turn:clock})
 return g
}
function lathe(profile,n=12){
 return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n)
}
function geometry(){
 const box=new T.BoxGeometry(),flat=new T.PlaneGeometry(),disc=new T.CircleGeometry(.5,56)
 const shaft=new T.CylinderGeometry(.472,.5,1,24)
 const drum=new T.CylinderGeometry(.5,.5,1,20)
 const strip=new T.CylinderGeometry(.5,.5,1,7)
 const lotus=lathe([[0,-.5],[.368,-.5],[.468,-.427],[.499,-.365],[.436,-.332],[.355,-.285],
  [.283,-.144],[.252,.132],[.304,.24],[.383,.266],[.418,.306],[.426,.426],[.439,.461],[.38,.488],[0,.488]],20)
 const orb=new T.SphereGeometry(.5,14,9),diamond=new T.OctahedronGeometry(.5)
 const flare=lathe([[.1,-.5],[.286,-.428],[.414,-.351],[.465,-.24],[.502,-.096],[.504,.141],[.451,.28],[.371,.367],[.171,.476],[0,.5]],14)
 const finial=lathe([[.42,-.5],[.4,-.42],[.281,-.33],[.238,-.28],[.29,-.11],[.252,.038],[.106,.257],[.021,.475],[0,.5]],9)
 const cable=new T.TorusGeometry(.5,.012,5,56)
 const ring=new T.TorusGeometry(.5,.025,7,56)
 const vase=lathe([[.21,-.5],[.241,-.496],[.261,-.446],[.236,-.384],[.351,-.253],[.439,-.164],[.491,-.031],
  [.482,.064],[.448,.126],[.334,.237],[.177,.3],[.144,.352],[.146,.43],[.19,.467],[.208,.478],[.201,.5],[.164,.5],[.132,.428],[.134,.35],[0,.257]],24)
 const bowl=lathe([[0,-.5],[.21,-.5],[.247,-.361],[.271,-.218],[.448,-.024],[.484,.121],[.5,.31],[.477,.4],[.424,.475],
  [.416,.5],[.381,.498],[.367,.42],[.421,.343],[.416,.04],[0,-.134]],26)
 const plank=new T.BoxGeometry(1,1,1,2,2,2)
 return {box,flat,disc,shaft,drum,strip,lotus,orb,diamond,flare,finial,cable,ring,vase,bowl,plank,
  ripple:new T.TorusGeometry(.5,.0039,6,96),rug:new T.PlaneGeometry(),swag:new T.PlaneGeometry(1,1,15,27),frame:new T.PlaneGeometry(1,1,1,1)}
}
function workshop(geo,tex,stone,env,sun,clock){
 const mats={}
 function finish(key,r,m,opts={},grain=0){
  const mat=new T.MeshStandardMaterial({...opts,roughness:r,metalness:m,envMap:env||null,envMapIntensity:m>.5?.72:.252})
  mats[key]=mat;mat.name=key
  mat.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,{rockMap:{value:stone},sunlight:sun,turn:clock})
   sh.vertexShader='varying vec3 stagePos;uniform float turn;\n'+sh.vertexShader.replace('#include <project_vertex>',`
    ${key==='veil'?`float width=1.-uv.y;
     transformed.x+=.063*sin(turn*1.13+width*3.2+position.x*3.)*width;
     transformed.z+=.045*cos(position.x*23.3+.38*turn+width*2.1)*(.3+width);
     transformed.y+=.021*sin(position.x*7.1+width*4.3+turn*.76)*width;`:''}
    vec4 master=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      master=instanceMatrix*master;
    #endif
    stagePos=(modelMatrix*master).xyz;
    #include <project_vertex>`)
   sh.fragmentShader='varying vec3 stagePos;uniform vec3 sunlight;uniform sampler2D rockMap;uniform float turn;\n'+patternedLight+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 spot=stagePos;
    float lightBeam=latticeSun(spot);
    float occ=.494+.506*smoothstep(0.,1.415,spot.y);
    occ*=mix(.65,1.,smoothstep(.06,1.06,16.-abs(spot.x)));
    occ*=mix(.64,1.,smoothstep(.065,1.33,21.75+spot.z));
    occ*=mix(.67,1.,smoothstep(.02,1.78,abs(spot.y-12.8)));
    vec3 dirt=texture2D(rockMap,(spot.xz+vec2(.53,.861)*spot.y)*.285).rgb;
    ${grain===1?`diffuseColor.rgb*=.61+.78*dirt.b+.132*dirt.g;`:''}
    ${grain===2?`vec2 uvTimber=vec2(spot.x+spot.z,spot.y*.14);
     float ring=sin(73.*dot(uvTimber,vec2(.164,.761))+7.3*dirt.r)*.08;
     diffuseColor.rgb*=.641+.753*dirt.b+ring;`:''}
    ${grain===3?`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.096,.219,.131),smoothstep(.57,.898,dirt.g)*.76);
    diffuseColor.rgb*=.729+.596*dirt.b;`:''}
    diffuseColor.rgb*=occ;
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     totalEmissiveRadiance+=sunlight*diffuseColor.rgb*lightBeam*1.64;
     ${key==='lamp'?`totalEmissiveRadiance+=diffuseColor.rgb*(1.16+.133*sin(turn*3.91+stagePos.x*7.021));`:''}
     ${key==='lit'?`totalEmissiveRadiance+=diffuseColor.rgb*(1.73+.268*sin(turn*1.28+stagePos.z));`:''}
    `)
  }
  mat.customProgramCacheKey=()=>key+'_'+grain
  return mat
 }
 finish('wood',.429,.052,{},2)
 finish('metal',.326,.757,{},3)
 finish('rock',.533,.123,{},1)
 finish('old',.443,.549,{},3)
 finish('ceramic',.166,.298,{side:T.DoubleSide},1)
 finish('glass',.206,.456)
 finish('paper',.876,.006)
 finish('lamp',.543,.083)
 finish('lit',.386,.31)
 finish('door',.66,.018,{map:tex.lattice,emissiveMap:tex.lattice,emissive:0xffda95,emissiveIntensity:1.2,side:T.DoubleSide})
 for(const [id,map]of [['panel',tex.ruyi],['sunburst',tex.roundel],['paint',tex.pillar],['manuscript',tex.scroll],['art',tex.art]]){
  finish(id,.473,.193,{map,bumpMap:map,bumpScale:.076})
 }
 const woven=tex.brocade.clone();woven.repeat.y=7.4;woven.needsUpdate=true
 finish('rug',.889,.088,{map:woven,bumpMap:woven,bumpScale:.22})
 const curtains=tex.brocade.clone();curtains.repeat.y=2.4;curtains.needsUpdate=true
 finish('veil',.606,.287,{map:curtains,side:T.DoubleSide})
 const transparent={transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}
 mats['ray']=new T.MeshBasicMaterial({...transparent,map:tex.beam,opacity:.26,blending:T.AdditiveBlending,fog:false})
 mats['mist']=new T.MeshBasicMaterial({...transparent,map:tex.bloom,opacity:.39,blending:T.AdditiveBlending,fog:false})
 mats['shade']=new T.MeshBasicMaterial({...transparent,map:tex.shadow,opacity:.918})
 mats.scent=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{turn:clock},
  vertexShader:`
   varying vec2 v;varying float phase;
   void main(){
    phase=instanceMatrix[3].x*.849+instanceMatrix[3].z*.577;
    v=uv;
    vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   uniform float turn;
   varying vec2 v;
   varying float phase;
   void main(){
    float u=v.y;
    float t=turn*.96-u*6.31+phase;
    float w=(.017+u*.072);
    float side=(.055*sin(1.7*t)+.118*cos(.642*t)+.032*cos(3.5*t))*u;
    float d=(v.x-.5-side)/w;
    float trail=exp(-d*d);
    float twin=(v.x-.5+.098*u*sin(t*2.1))/(w*.58);
    trail+=.46*exp(-twin*twin);
    float alpha=(.613+.314*sin(t*2.46))*(1.-smoothstep(.131,1.,u));
    gl_FragColor=vec4(.935,.877,.774,.435*trail*alpha);
   }`
 })
 return {mats,finish}
}
function factory(group,geo,mats){
 const bins=new Map()
 function add(form,mat,x,y,z,w,h,d,color,a=0,pitch=0,bank=0){
  const key=form+'|'+mat
  if(!bins.has(key))bins.set(key,[])
  const quat=new T.Quaternion().setFromEuler(new T.Euler(pitch,a,bank,'YXZ'))
  const m=new T.Matrix4().compose(V(x,y,z),quat,V(w,h,d))
  bins.get(key).push([m,color])
 }
 const cube=(x,y,z,w,h,d,c,a=0,p=0,b=0,m='wood')=>add('box',m,x,y,z,w,h,d,c,a,p,b)
 const gild=(x,y,z,w,h,d,c=gold,a=0,p=0,b=0)=>cube(x,y,z,w,h,d,c,a,p,b,'metal')
 const slab=(x,y,z,w,h,d,c=granite,a=0)=>cube(x,y,z,w,h,d,c,a,0,0,'rock')
 const stick=(x,y,z,d,h,c,m='metal',a=0,b=0,r=0)=>add('strip',m,x,y,z,d,h,d,c,a,b,r)
 const disk=(x,y,z,d,h,c,m='metal',a=0,b=0,r=0)=>add('drum',m,x,y,z,d,h,d,c,a,b,r)
 const pic=(x,y,z,w,h,m,c=white,a=0,pitch=0,bank=0)=>add('flat',m,x,y,z,w,h,1,c,a,pitch,bank)
 const hoop=(x,y,z,d,c=gold,m='metal',a=0,p=0,b=0,k=1)=>add('cable',m,x,y,z,d,d*k,d,c,a,p,b)
 function bar(start,end,w,h,c,m='wood'){
  const u=start.clone().lerp(end,.5),v=end.clone().sub(start),d=v.length()
  if(d>.0001)cube(u.x,u.y,u.z,w,h,d+.001,c,atan2(v.x,v.z),-Math.asin(v.y/d),0,m)
 }
 function posShadow(x,z,w,d,y=.009){
  pic(x,y,z,w,d,'shade',white,0,-PI*.5)
 }
 function flush(){
  let records=0
  for(let [key,items] of bins){
   const [form,mat]=key.split('|')
   const layer=new T.InstancedMesh(geo[form],mats[mat],items.length)
   layer.name=key
   for(let j=0;j<items.length;j++){
    const [matrix,k]=items[j]
    layer.setMatrixAt(j,matrix)
    layer.setColorAt(j,new T.Color(k))
   }
   if(mat==='shade')layer.renderOrder=1
   if(mat==='ray')layer.renderOrder=3
   if(mat==='mist')layer.renderOrder=4
   layer.computeBoundingSphere();group.add(layer)
   records+=items.length
  }
  bins.clear();group.userData.instances=records
 }
 return {add,cube,gild,slab,stick,disk,pic,hoop,bar,posShadow,flush}
}


function chamber(type,ensemble,geo,tex,mats,finish,env){
 const group=new T.Group(),rng=seed(1929+type),animation=[]
 const [lacquer,bracket,curtain,energy,skyColor,floorColor,label,leftSong,rightSong]=chambers[type]
 const {add,cube,gild,slab,stick,disk,pic,hoop,bar,posShadow,flush}=factory(group,geo,mats)
 const warm=type===5?0x80f6e8:type===4?0xa1c3ff:type===3?0xffab63:0xff8634
 const wall=type===5?0x143e46:type===1?0x381912:type===4?0x182230:0x421811
 group.name=label
 function hanging(x,y,z,k=1,chain=1){
  stick(x,y+chain*.5,z,.033*k,chain,copper)
  for(const [v,w,h,c]of [[.59,.43,.085,gold],[.467,.536,.061,pale],[-.451,.471,.087,copper],[-.513,.386,.045,gold],[-.704,.095,.259,red]]){
   disk(x,y+k*v,z,k*w,k*h,c)
  }
  add('flare','lamp',x,y,z,k*.78,k*.976,k*.78,warm)
  for(let i=0;i<8;i++){
   const a=i*TAU/8
   const pt=(r,h)=>V(x+sin(a)*k*r,y+h*k,z+cos(a)*k*r)
   bar(pt(.17,-.49),pt(.402,-.118),k*.014,k*.022,bronze,'metal')
   bar(pt(.402,-.118),pt(.389,.21),k*.014,k*.024,copper,'metal')
   bar(pt(.389,.21),pt(.199,.483),k*.014,k*.022,bronze,'metal')
  }
  add('finial','wood',x,y-.93*k,z,k*.185,k*.54,k*.185,red,0,PI)
  pic(x,y,z,k*3.2,k*3.64,'mist',warm)
 }
 function standard(x,z,h=2.15){
  const k=h/2.15
  disk(x,.118*k,z,.671*k,.236*k,granite,'rock')
  disk(x,.243*k,z,.591*k,.089*k,gold)
  add('lotus','old',x,.51*k,z,.548*k,.61*k,.548*k,bronze)
  stick(x,1.146*k,z,.178*k,.819*k,copper)
  for(const [y,w,r]of [[.829,.318,.084],[.916,.243,.057],[1.324,.221,.05],[1.439,.333,.111],[1.517,.66,.132]]){
   disk(x,y*k,z,w*k,r*k,y===1.517?copper:gold)
  }
  add('bowl','old',x,1.56*k,z,.717*k,.343*k,.717*k,bronze)
  add('flare','lamp',x,1.91*k,z,.319*k,.638*k,.319*k,warm)
  pic(x,1.953*k,z,1.81*k,1.97*k,'mist',warm)
  posShadow(x,z,1.65*k,1.65*k)
 }
 function cap(x,y,z,a,k=1){
  function at(w,p,h){return V(x+cos(a)*w+sin(a)*h,y+p,z+cos(a)*h-sin(a)*w)}
  for(let i=0;i<4;i++){
   const yy=k*i*.275,b=k*(.749+i*.406),c=k*(.327+i*.276)
   const u=at(0,yy,c)
   cube(u.x,u.y,u.z,b,.226*k,.311*k,i%2?bracket:lacquer,a)
   const m=at(0,yy+.156*k,c-.086*k)
   cube(m.x,m.y,m.z,.267*k,.185*k,.585*k+i*k*.299,i%2?lacquer:bracket,a)
   const front=at(0,yy,c+.158*k)
   pic(front.x,front.y,front.z,b,.208*k,'panel',white,a)
   for(let s of S){
    const v=at(s*(b*.438),yy+.112*k,c+.057*k)
    cube(v.x,v.y,v.z,k*.217,k*.261,k*.33,bracket,a)
    gild(v.x,v.y+.052*k,v.z,k*.234,k*.057,k*.361,pale,a)
   }
  }
 }
 function base(x,z,k=1){
  slab(x,.123*k,z,1.52*k,.246*k,1.52*k,rock)
  slab(x,.288*k,z,1.354*k,.136*k,1.354*k,granite)
  disk(x,.413*k,z,1.43*k,.155*k,pearl,'rock')
  add('lotus','rock',x,.684*k,z,1.228*k,.521*k,1.228*k,rock)
  disk(x,.97*k,z,1.192*k,.196*k,old)
  disk(x,1.11*k,z,1.067*k,.106*k,gold)
  posShadow(x,z,3.73*k,3.918*k)
  for(let i=0;i<16;i++){
   const a=i*TAU/16,c=cos(a),s=sin(a)
   add('diamond','metal',x+.574*k*s,.963*k,z+.574*k*c,k*.132,k*.141,k*.061,pale,a)
  }
 }
 function column(x,z,hero){
  const c=hero?bronzeGreen:lacquer
  base(x,z)
  add('shaft',hero?'rock':'wood',x,5.857,z,1.014,9.572,1.014,c)
  for(let [y,d,h,k]of [[1.226,1.043,.096,copper],[1.378,1.056,.124,gold],[1.505,1.035,.076,bronze],
    [1.688,1.024,.078,gold],[9.114,.996,.103,gold],[9.317,.982,.077,copper],[9.675,1.045,.164,pale],[9.889,1.114,.178,old]]){
   disk(x,y,z,d,h,k)
  }
  for(let y of [1.845,9.494])for(let i=0;i<12;i++){
   const a=TAU*i/12
   add('diamond','metal',x+.497*sin(a),y,z+.497*cos(a),.134,.281,.046,pale,a)
  }
  disk(x,10.075,z,1.264,.24,bracket,'wood')
  cube(x,10.31,z,1.09,.248,1.09,cedar)
  for(let i=0;i<4;i++)cap(x,10.484,z,i*PI/2,.978)
 }
 function crossbeam(a,b,y,w,d){
  const dx=b.x-a.x,dz=b.z-a.z,l=hypot(dx,dz),x=(a.x+b.x)/2,z=(a.z+b.z)/2
  const yaw=-atan2(dz,dx)
  cube(x,y,z,l,w,d,lacquer,yaw)
  for(let s of S){
   const u=x+s*d*.504*sin(yaw),v=z+s*d*.504*cos(yaw)
   const count=max(round(l/(3.33*w)),1)
   for(let i=0;i<count;i++){
    const t=(i+.5)/count
    pic(u+(t-.5)*dx,y,v+(t-.5)*dz,l/count,w*.79,'panel',white,s>0?yaw:yaw+PI)
   }
   gild(x,y+s*w*.46,z,l,w*.067,d*1.068,s>0?pale:copper,yaw)
  }
 }
 function rail(a,b,k=1){
  const v=b.clone().sub(a),n=round(v.length()/(1.019*k)),pt=(i,h)=>a.clone().addScaledVector(v,i/n).add(V(0,h*k,0))
  for(const [h,w,d,c]of [[.133,.15,.197,black],[.272,.065,.089,gold],[.721,.103,.061,lacquer],[.947,.137,.13,lacquer],[1.024,.137,.028,gold]]){
   bar(pt(0,h),pt(n,h),k*w,k*d,c,c===gold?'metal':'wood')
  }
  for(let i=0;i<=n;i++){
   const p=pt(i,.586)
   cube(p.x,p.y,p.z,.116*k,1.121*k,.116*k,cedar)
   gild(p.x,p.y+.452*k,p.z,.153*k,.079*k,.153*k,pale)
   if(i%3===0)add('finial','metal',p.x,p.y+.593*k,p.z,k*.222,k*.341,k*.222,gold)
   if(i<n){
    for(let j of S){
     bar(pt(i+.501,.308),pt(i+.49*j+.5,.53),.048*k,.049*k,bracket)
     bar(pt(i+.501,.708),pt(i+.49*j+.5,.53),.048*k,.049*k,bracket)
    }
   }
  }
 }
 function windowBay(s,z){
  const a=-PI*.5*s
  const face=(x,y,d,w,h,m,c=white)=>pic(s*x,y,z+d,w,h,m,c,a)
  cube(s*15.945,.541,z,.35,1.082,6.58,wall)
  cube(s*15.965,7.881,z,.31,1.351,6.58,cedar)
  cube(s*15.981,13.266,z,.279,1.437,6.674,wall)
  for(let j=-2;j<=2;j++){
   const dz=j*1.166
   face(15.911,4.09,dz,1.145,6.22,'door')
   face(15.908,10.462,dz,1.145,4.006,'door')
   cube(15.825*s,6.853,z+dz-.557,.217,11.861,.118,cedar)
   gild(15.698*s,4.211,z+dz-.557,.036,5.731,.026,copper)
   if(j%2===0)face(15.737,.588,dz,1.071,.796,'sunburst')
  }
  for(let y of [1.144,3.11,5.659,7.111,8.655,10.424,12.353])cube(s*15.725,y,z,.297,.143,6.344,lacquer)
  for(let d of [-1.464,1.464])face(15.71,7.826,d,2.85,.737,'panel')
  add('shaft','wood',s*15.564,6.117,z-3.28,.679,12.53,.679,lacquer)
  for(let y of [.354,1.115,7.446,10.532])disk(s*15.564,y,z-3.28,.716,.182,gold)
  cap(15.527*s,10.804,z-3.28,a,1.12)
 }
 for(let s of S){
  for(let z of bays)column(aisleX*s,z,z===-4.6||z===8.6)
  for(let i=0;i<5;i++){
   const z=bays[i]+3.3
   crossbeam(V(s*aisleX,0,z-3.3),V(s*aisleX,0,z+3.3),11.75,.768,.664)
   crossbeam(V(s*15.54,0,z-3.3),V(s*15.54,0,z+3.3),11.96,.763,.623)
   hanging(s*(aisleX-.211),7.447,z,1.296,4.33)
   add('swag','veil',s*(aisleX-.035),7.62,z+1.949,1.394,6.945,1.12,curtain,-s*.931)
  }
  for(let z of [-17.8,-11.2,-4.6,2,8.6,15.2])windowBay(s,z+.03)
  for(let z of bays){
   crossbeam(V(s*7.6,0,z),V(s*15.6,0,z),11.706,.781,.757)
   hanging(s*12.71,5.77,z,.936,5.817)
  }
  slab(s*13.822,7.504,-1.72,4.45,.513,39.212,granite)
  cube(s*11.497,7.376,-1.72,.357,.431,39.237,bracket)
  gild(s*11.407,7.587,-1.72,.39,.061,39.22,gold)
  rail(V(s*11.649,7.751,-21.14),V(s*11.649,7.751,17.728),1.12)
  for(let z of bays){
   cube(s*12.513,3.735,z,.317,7.46,.318,lacquer)
   disk(s*12.513,.273,z,.563,.546,rock,'rock')
   disk(s*12.513,.621,z,.462,.182,gold)
   cap(s*12.513,6.46,z,-PI*.5*s,.659)
   posShadow(s*12.51,z,1.646,1.735)
  }
  for(let z of sideLights)standard(s*4.59,z,2.058)
 }
 // A double-height timber ceiling, interrupted by an eight-sided caisson.
 for(let z of bays){
  if(z!==-4.6&&z!==2)crossbeam(V(-7.6,0,z),V(7.6,0,z),11.743,.779,.707)
  else crossbeam(V(-7.6,0,z),V(7.6,0,z),13.15,.771,.708)
 }
 cube(0,14.173,-1.95,32.42,1.283,40.33,ebony)
 for(let j=0;j<11;j++){
  const x=(j-5)*3.2
  cube(x,12.95,-1.71,.275,.416,40.614,lacquer)
  gild(x,12.744,-1.71,.283,.042,40.609,gold)
  for(let i=0;i<12;i++){
   const z=16.72-i*3.32
   if(j===0){
    cube(0,12.974,z-1.66,32.22,.417,.271,lacquer)
    gild(0,12.753,z-1.66,32.22,.043,.288,gold)
   }
   if(j===10)continue
   const u=x+1.6
   pic(u,13.42,z,3.16,3.278,'sunburst',i%2?0xb29782:0xddc49d,0,PI/2)
   cube(u,13.293,z,3.18,.243,3.32,bracket)
   pic(u,13.146,z,2.974,3.079,'sunburst',0xceaf93,0,PI/2)
   for(let a of S)gild(u,13.073,z+1.419*a,2.998,.108,.086,copper)
  }
 }
 const zen=-1.3
 for(let i=0;i<6;i++){
  const r=7.31-i*.73,y=11.863+i*.222
  for(let j=0;j<8;j++){
   const az=(j+.5)*PI/4,c=cos(az),s=sin(az),w=r*.7668,x=s*r*.9239,z=zen+c*r*.9239
   cube(x,y,z,w,.307,.89,i%2?lacquer:bracket,az)
   gild(x,y-.166,z,w,.039,.934,i%2?gold:copper,az)
   for(let n=0;n<4;n++){
    const t=w*((n+.5)/4-.5)
    cube(x+t*c,y-.209,z-t*s,.239,.111,.941,bracket,az)
    gild(x+t*c,y-.278,z-t*s,.231,.048,.201,pale,az)
   }
  }
 }
 disk(0,12.892,zen,7.73,.222,bracket,'wood')
 add('disc','sunburst',0,12.775,zen,7.68,7.68,1,white,0,PI/2)
 for(let r of [1.214,3.75,6.26,7.11])hoop(0,12.649,zen,r,gold,'metal',0,PI/2)
 for(let j=0;j<12;j++){
  const a=j*TAU/12
  hanging(2.588*sin(a),11.799,zen+2.588*cos(a),.655,1.131)
 }
 hanging(0,10.76,zen,1.824,1.933)
 // Architrave, carved leaves swung inwards and the shaded veranda.
 slab(0,-.133,-2,32.11,.239,40.23,granite)
 cube(0,11.685,18,32.34,5.351,.559,wall)
 crossbeam(V(-16,0,17.7),V(16,0,17.7),9.633,1.14,.68)
 crossbeam(V(-16,0,18.3),V(16,0,18.3),9.636,1.14,.681)
 for(let s of S){
  cube(s*9.51,4.6,18,13.018,9.321,.415,wall)
  for(let k=0;k<4;k++){
   const x=s*(5.013+2.986*k)
   for(let j of S){
    pic(x,4.62,18.239+.003*j,2.79,7.792,'paint',0x9c8e86,j>0?0:PI)
    pic(x,4.62,18+j*.241,2.566,6.853,'art',0xdbba85,j>0?0:PI)
    cube(x-1.431*s,4.39,18+j*.421,.279,8.93,.388,lacquer)
   }
  }
  disk(3.37*s,4.577,18,.641,9.136,lacquer,'wood')
  for(let h of [.338,1.374,8.444])disk(3.37*s,h,18,.735,.245,gold)
  const phi=s*1.389
  const x=s*3.346,z=19.51
  cube(x,4.4,z,3.07,8.774,.265,red,phi)
  for(let k=-2;k<=2;k++){
   for(let j=0;j<12;j++){
    const dx=k*.517
    add('orb','metal',x+dx*cos(phi)-s*.151,1.099+j*.634,z-dx*sin(phi),.198,.203,.209,gold)
   }
  }
  for(let y of [.19,.898,7.99,8.66])gild(x,y,z,3.112,.124,.321,gold,phi)
  hanging(s*5.39,6.198,19.37,1.291,3.91)
  base(s*4.56,23.4,.879)
  add('shaft','wood',s*4.56,5.369,23.4,.854,9.707,.854,lacquer)
  cap(s*4.56,9.106,23.4,0)
  rail(V(s*6.11,0,25.62),V(s*15.734,0,25.62))
 }
 cube(0,10.463,22,32.433,.636,8.73,cedar)
 for(let i=-11;i<=11;i++)cube(i*1.494,10.048,22,.231,.315,8.711,bracket)
 // Rear shrine, raised white stone tiers, deep procession carpet.
 cube(0,6.942,-21.97,32.46,13.916,.434,wall)
 for(let j=-4;j<=4;j++){
  const x=j*3.388
  cube(x,6.18,-21.476,3.226,12.339,.28,bracket)
  pic(x,6.204,-21.322,3.095,11.993,j%2?'art':'paint',0xc39b7f)
  cube(x-1.672,6.315,-21.136,.315,12.741,.421,lacquer)
 }
 for(let i=0;i<6;i++){
  const depth=10.865-i*.692
  slab(0,.088+i*.173,-21.862+depth*.5,14.113-i*.236,.182,depth,i%2?rock:pearl)
  gild(0,.144+i*.173,-21.85+depth,14.15-i*.236,.043,.047,gold)
  cube(0,.19+i*.173,-22.221+depth,3.213,.032,.742,curtain)
 }
 for(let s of S){
  rail(V(s*6.192,1.048,-21.04),V(s*6.192,1.048,-14.724))
  rail(V(s*6.192,1.048,-14.724),V(s*3.371,1.048,-14.724))
 }
 add('rug','rug',0,.007,3.388,3.274,28.58,1,curtain,0,-PI/2)
 for(let j of S)gild(1.641*j,.011,3.393,.05,.019,28.57,copper)
 for(let z of [17.499,-10.851]){
  gild(0,.022,z,3.345,.022,.133,copper)
 }
 for(let i=0;i<3;i++){
  const key='calligraphy'+type+'x'+i
  if(!mats[key]){
   const ink=tex.banner([label,leftSong,rightSong][i],i===0)
   finish(key,.421,.356,{map:ink,bumpMap:ink,bumpScale:.111,emissiveMap:ink,emissive:0xb88d41,emissiveIntensity:.31})
  }
  if(!i){
   cube(0,10.859,-11.309,5.463,2.051,.441,ebony)
   gild(0,10.859,-11.067,5.357,1.962,.068,pale)
   pic(0,10.859,-11.021,5.226,1.831,key)
  }else{
   const x=i===1?-6.562:6.562
   cube(x,6.318,-11.131,1.423,6.716,.29,ebony)
   pic(x,6.318,-10.972,1.383,6.674,key)
   for(let h of [2.924,9.7])gild(x,h,-11.123,1.654,.124,.408,pale)
  }
 }


 // Every sculpt uses its own measured bounds. A material clone keeps the
 // exterior weather layer independent of this sheltered room.
 function artModel(id,x,y,z,w,angle=0,k=1,base=group,low=false){
  const owner=(low&&ensemble.get(id+'Low'))||ensemble.get(id)
  if(!owner?.geometry)return null
  const mesh=owner.clone(),geo=mesh.geometry
  if(!geo.boundingBox)geo.computeBoundingBox()
  const g=geo.boundingBox,b=g.getCenter(V()),size=g.getSize(V()),f=w/size.x
  const slot=new T.Group()
  slot.name=id
  slot.position.set(x,y,z);slot.rotation.y=angle
  b.y=g.min.y
  mesh.position.copy(b).negate()
  slot.scale.set(f,f*k,f);slot.add(mesh);base.add(slot)
  mesh.material=owner.material.clone()
  const m=mesh.material
  m.envMap=env||null;m.envMapIntensity=.58
  m.side=T.DoubleSide
  if(m.map)m.map.anisotropy=8
  if(id==='Head'||id==='Throne'){
   m.color.setHex(0xfac775)
   m.metalness=.582;m.roughness=.393
   m.emissiveMap=m.map;m.emissive.setHex(0x875019);m.emissiveIntensity=.419
  }
  if(id==='Orrery'||id==='Cauldron'){
   m.metalness=.466;m.roughness=.464
   m.emissiveMap=m.map;m.emissive.setHex(id==='Orrery'?0xc6cbd5:0xf18847);m.emissiveIntensity=.37
  }
  if(id==='Sovereign'||id==='SovereignLow'){
   m.color.setHex(0xf1b556);m.roughness=.48;m.metalness=.45
   m.emissiveMap=m.map;m.emissive.setHex(0x8b4818);m.emissiveIntensity=.44
  }
  return {slot,mesh,height:size.y*f*k,depth:size.z*f,width:w}
 }
 function kinetic(x,y,z,fn,update){
  const pivot=new T.Group()
  pivot.position.set(x,y,z);pivot.userData.kinetic=true;group.add(pivot)
  const ctx=factory(pivot,geo,mats)
  fn(ctx);ctx.flush()
  animation.push((t,dt,player)=>update(pivot,t,dt,player))
  return pivot
 }
 function curve(points,w,k,m='metal',n=24,volume=7){
  const path=new T.CatmullRomCurve3(points)
  const shape=new T.TubeGeometry(path,n,w,volume,false)
  const mat=mats[m]
  const mesh=new T.Mesh(shape,mat)
  {

   mesh.material=mat.clone()
   mesh.material.color.setHex(k)
   mesh.material.onBeforeCompile=mat.onBeforeCompile
   mesh.material.customProgramCacheKey=mat.customProgramCacheKey
  }
  group.add(mesh)
  return mesh
 }
 function helix(x,z,s){
  const offset=x>0?-.631:.631
  const path=(f,r=.607,skew=0)=>{
   const a=offset+s*(f-1)*TAU*1.604+skew
   return V(x+sin(a)*r,2.152+f*5.738+.132*sin(17*f),z+r*cos(a))
  }
  const steps=116
  const frames=Array.from({length:steps+1},(_,i)=>path(i/steps))
  curve(frames,.134,0xcc8327,'metal',123,9)
  for(let j of S){
   curve(Array.from({length:steps+1},(_,i)=>path(i/steps,.682,.111*j)),.0283,0xfbd287,'metal',123,5)
  }
  for(let i=0;i<=steps;i++){
   const f=i/steps,v=path(f,.737),a=atan2(v.x-x,v.z-z),k=.742+.28*f
   add('diamond','metal',v.x,v.y,v.z,k*.147,k*.203,k*.076,i%2?gold:pale,a,-.141,s*.56)
   if(i%3===0){
    const b=path(f,.726)
    add('finial','metal',b.x,b.y+.089,b.z,k*.183,k*.257,k*.176,gold,a,.336,s*.28)
   }
  }
  const neck=path(.993,.719)
  curve([path(.916,.622),path(.989,.657),V(neck.x,7.875,neck.z),V(neck.x+.19*sin(offset),8.091,neck.z+.249*cos(offset))],.168,0xc28326,'metal',21,8)
  add('orb','metal',neck.x,7.814,neck.z,.564,.591,.537,gold)
  const head=artModel('Head',neck.x,7.126,neck.z,1.316,offset,1,group,true)
  if(!head){
   add('orb','metal',neck.x,7.858,neck.z,1.04,.98,1.23,gold)
   for(let j of S)stick(neck.x+j*.38,8.267,neck.z,.11,.716,pale,'metal',0,.145,j*.386)
  }
  for(let i=0;i<4;i++){
   const f=.276+i*.156,s0=i%2?1:-1
   const a=path(f),b=path(f,.915,s0*.498),c=path(f,.611,s0*.897)
   b.y+=.225*s0;c.y+=.263*s0
   bar(a,b,.134,.122,gold,'metal');bar(b,c,.132,.127,gold,'metal')
   for(let j=-1;j<=1;j++){
    const d=path(f,.546,s0*(1.233+j*.082));d.y+=.289*s0+j*.116
    bar(c,d,.068,.056,pale,'metal')
   }
  }
 }
 for(let s of S)for(let z of [-4.6,8.6])helix(s*aisleX,z,s)
 function table(x,z,w,d,h,c=mahogany){
  cube(x,h-.092,z,w,.177,d,c)
  gild(x,h-.126,z,w+.014,.027,d+.014,copper)
  cube(x,h-.234,z,w-.159,.168,d-.064,cedar)
  gild(x,h-.334,z,w-.106,.049,d-.061,copper)
  for(let s of S){
   const u=x+s*(w*.5-.192)
   for(let j of S){
    const v=z+j*(d*.5-.127)
    cube(u,h*.423,v,.136,h*.846,.136,c)
    for(let y of [.052,.129,.377])gild(u,y,v,.146,.039,.146,y===.129?old:gold)
    cube(u,.037,v,.171,.073,.172,cedar)
    bar(V(u,h-.52,v),V(u-.262*s,h-.308,v),.091,.097,c)
   }
   cube(u,.238,z,.088,.078,d-.165,c)
   pic(x,h-.229,z+s*(d*.5-.026),w-.27,.169,'panel',white,s<0?PI:0)
  }
  posShadow(x,z,w*1.621,d*2.241)
 }
 function book(x,y,z,a,c,k=1){
  cube(x,y+.036*k,z,.311*k,.054*k,.477*k,0xe4cb99,a,0,0,'paper')
  for(let j of S)cube(x,y+.038*k+j*.034*k,z,.321*k,.013*k,.494*k,c,a)
  const q=x-.132*k*cos(a),r=z+.132*k*sin(a)
  cube(q,y+.039*k,r,.037*k,.083*k,.497*k,c,a)
  for(let j=-1;j<=1;j++)cube(q-j*.148*k*sin(a),y+.041*k,r-j*.148*k*cos(a),.046*k,.096*k,.013*k,pearl,a)
  const p=x+.084*k*cos(a)-.106*k*sin(a),v=z-.084*k*sin(a)-.106*k*cos(a)
  cube(p,y+.081*k,v,.058*k,.007*k,.188*k,0xffdfab,a)
 }
 function rolls(x,y,z,k,a=0){
  const p=(u,v,h)=>V(x+u*cos(a)+v*sin(a),y+h,z+v*cos(a)-u*sin(a))
  const start=p(-.381*k,0,.009),end=p(.382*k,0,.009)
  bar(start,end,.628*k,.019*k,pearl,'paper')
  pic(x,y+.023*k,z,.715*k,.595*k,'manuscript',white,a,-PI*.5)
  for(let s of S){
   const pt=p(s*.364*k,0,.058*k)
   disk(pt.x,pt.y,pt.z,.099*k,.644*k,0xd0ad7a,'paper',a,PI*.5)
   stick(pt.x,pt.y,pt.z,.044*k,.767*k,copper,'metal',a,PI*.5)
  }
 }
 function vase(x,y,z,k=1,c=celadon){
  posShadow(x,z,.813*k,.748*k,y+.006)
  add('vase','ceramic',x,y+k*.413,z,.556*k,.823*k,.556*k,c)
  for(let a of [.127,.212,.294,.481,.666,.803]){
   const ratio=a>.632?.201:a>.429?.56:a>.259?.519:a>.169?.403:.311
   disk(x,y+k*a,z,ratio*k,.017*k,gold)
  }
  for(let j=0;j<11;j++){
   const a=j*TAU/11
   add('diamond','metal',x+.261*k*sin(a),y+.42*k,z+.261*k*cos(a),.037*k,.192*k,.088*k,pale,a)
  }
 }
 function blossom(x,y,z,k=1){
  vase(x,y,z,k,0xebe3cf)
  for(let i=0;i<4;i++){
   const end=V(x+(i-1.5)*k*.25,y+k*(1.389+rng()*.481),z+(rng()-.5)*.523*k)
   const root=V(x,y+.789*k,z)
   bar(root,end,.019*k,.024*k,cedar)
   for(let j=0;j<7;j++){
    const u=root.clone().lerp(end,.43+.517*rng())
    const v=u.clone().add(V((rng()-.5)*.456*k,.112*k,(rng()-.5)*.363*k))
    bar(u,v,.013*k,.013*k,cedar)
    for(let s of S)add('diamond','paper',v.x+s*.033*k,v.y,v.z,.135*k,.121*k,.072*k,j%2?0xffdac9:0xe4866f,rng()*PI,rng()*PI,rng()*PI)
   }
  }
 }
 function cup(x,y,z,k){
  posShadow(x,z,.453*k,.417*k,y+.007)
  disk(x,y+.017*k,z,.216*k,.037*k,celadon,'ceramic')
  add('bowl','ceramic',x,y+.082*k,z,.157*k,.107*k,.157*k,0xedd2a3)
  disk(x,y+.114*k,z,.127*k,.004*k,copper)
 }
 function incense(x,y,z,k=1){
  posShadow(x,z,.718*k,.705*k,y+.007)
  pic(x,y+1.459*k,z,1.319*k,1.536*k,'scent')
  for(let j=0;j<3;j++){
   const a=TAU*j/3
   stick(x+.107*k*sin(a),y+.09*k,z+.107*k*cos(a),.045*k,.159*k,bronze,'metal',a,-.221)
  }
  add('bowl','old',x,y+.239*k,z,.379*k,.245*k,.397*k,bronzeGreen)
  disk(x,y+.336*k,z,.394*k,.013*k,gold)
  disk(x,y+.346*k,z,.343*k,.014*k,rock,'rock')
  for(let i=-1;i<=1;i++){
   stick(x+i*.047*k,y+.517*k,z,.009*k,.357*k,red,'wood',0,0,-i*.137)
   add('orb','lit',x+i*.07*k,y+.697*k,z,k*.019,k*.019,k*.019,orange)
  }
 }
 function stand(x,z,w,d,y,k){
  slab(x,.084,z,w+.31,.168,d+.183,granite)
  gild(x,.183,z,w+.281,.058,d+.147,gold)
  cube(x,y*.5+.05,z,w,y-.164,d,k)
  cube(x,y-.133,z,w+.134,.133,d+.13,cedar)
  gild(x,y-.088,z,w+.168,.045,d+.175,gold)
  slab(x,y-.041,z,w+.213,.082,d+.18,rock)
  pic(x,y*.51,z+d*.5+.009,w-.071,y-.342,'panel')
  posShadow(x,z,w*1.591,d*1.79)
 }
 function reading(x,z,y,k=1){
  posShadow(x-.127,z,1.623*k,1.106*k,y+.007)
  posShadow(x-.825*k,z-.095,.807*k,.908*k,y+.007)
  rolls(x-.127,y,z,.91*k,-.126)
  for(let j=0;j<4;j++)book(x-.831*k+.043*rng(),y+.086*j*k,z-.097,j*.142,j%2?jade:sapphire,k)
  incense(x+.815*k,y,z-.15,k)
  cup(x+.59*k,y,z+.21,k)
  const b=x+1.15*k
  disk(b,y+.176*k,z,.153*k,.352*k,cedar,'wood')
  for(let i=0;i<6;i++)stick(b+(i-2.5)*.023*k,y+.404*k,z+rng()*.067*k,.016*k,.501*k,i%2?old:ebony,'wood',0,.036*i,(i-2.5)*-.081)
 }
 for(let s of S){
  table(s*4.44,-9.67,3.36,1.044,1.018)
  reading(s*4.44,-9.659,1.021,.961)
  blossom(s*5.784,1.021,-9.793,.916)
  for(let j=0;j<3;j++){
   const x=s*11.696,z=sideDesks[j]
   table(x,z,3.116,1.421,1.032)
   if(type===1||type===4||j===1){
    reading(x,z,1.036)
    if(j!==1)vase(x-1.22,1.036,z,.774)
   }else{
    blossom(x-.872,1.036,z,1.16)
    incense(x+.18,1.036,z,1.419)
    cup(x+.77,1.036,z,.98);cup(x+1.132,1.036,z+.229,.914)
   }
   const seat=x-.123
   disk(seat,.264,z+.804,.586,.431,lacquer,'wood')
   disk(seat,.482,z+.804,.65,.134,bracket,'wood')
   disk(seat,.521,z+.804,.656,.038,gold)
  }
 }
 // Painted screens turn the shallow side galleries into a sequence of alcoves.
 function screen(x,z,a,k=1){
  const sx=cos(a),sz=-sin(a)
  for(let i=-2;i<=2;i++){
   const u=x+i*.895*k*sx+(i%2?-.174*k:0)*sin(a)
   const v=z+i*.895*k*sz+(i%2?-.174*k:0)*cos(a)
   const yaw=a+(i%2?-.192:.192)
   cube(u,1.823*k,v,.931*k,3.287*k,.106*k,mahogany,yaw)
   for(let s of S){
    pic(u+s*.063*k*sin(yaw),1.971*k,v+s*.063*k*cos(yaw),.863*k,2.734*k,'art',0xefd195,yaw+(s===1?0:PI))
    gild(u+.446*k*s*cos(yaw),1.823*k,v-.446*k*s*sin(yaw),.026*k,3.341*k,.137*k,gold,yaw)
   }
   cube(u,.169*k,v,.223*k,.338*k,.184*k,cedar,yaw)
   cube(u,.072*k,v,.187*k,.144*k,.519*k,lacquer,yaw)
   for(let h of [.534,3.34])gild(u,h*k,v,.937*k,.035*k,.132*k,gold,yaw)
  }
 }
 function shelves(x,z,a,w,h,n,levels,archive=false){
  const sx=cos(a),sz=-sin(a)
  const point=(u,d=.0)=>V(x+u*sx+d*sin(a),0,z+u*sz+d*cos(a))
  cube(x,h*.5,z,w,h,.74,mahogany,a)
  const p=point(0,.415)
  for(let j=0;j<=levels;j++){
   const y=.218+j*(h-.412)/levels,l=(h-.412)/levels
   cube(p.x,y,p.z,w+.13,.109,.588,cedar,a)
   gild(p.x+sin(a)*.306,y,p.z+cos(a)*.306,w+.157,.021,.019,copper,a)
   if(j===levels)break
   for(let i=0;i<n;i++){
    const u=(i+.5)*w/n-w*.5,node=point(u,.558),y0=y+.061
    if(archive&&((i+j)%5!==0)){
     const count=6+floor(4*rng())
     for(let k=0;k<count;k++){
      const q=point(u+(k-(count-1)/2)*.084,.527+rng()*.075)
      const col=[0x735339,0x17494a,0x69513f,0x29354c,0x423836,0x642b20][floor(6*rng())]
      const height=l*(.571+rng()*.282)
      cube(q.x,y0+height*.5,q.z,.079,height,.306,col,a)
      cube(q.x+sin(a)*.155,y0+height*.756,q.z+cos(a)*.155,.043,height*.272,.012,bone,a)
     }
    }else if((i+j)%3===0){
     const k=min(.896,l*.802)
     add('vase','ceramic',node.x,y0+.428*k,node.z,.551*k,.871*k,.55*k,(i+j)%2?celadon:pearl)
     disk(node.x,y0+.413*k,node.z,.565*k,.018*k,gold)
    }else{
     const k=min(.92,l*.8)
     for(let layer=0;layer<3;layer++){
      const count=4-layer
      for(let r=0;r<count;r++){
       const q=point(u+(r-(count-1)/2)*.146*k,.526)
       const v=y0+(.073+layer*.125)*k
       stick(q.x,v,q.z,.131*k,.459*k,rng()<.32?bone:pearl,'paper',a,PI/2)
       stick(q.x+.233*sin(a)*k,v,q.z+.233*cos(a)*k,.071*k,.014*k,copper,'wood',a,PI/2)
      }
     }
    }
   }
  }
  for(let j=0;j<=n;j++){
   const q=point(j*w/n-w*.5,.413)
   cube(q.x,h/2,q.z,.08,h,.61,cedar,a)
   gild(q.x+sin(a)*.314,h/2,q.z+cos(a)*.314,.018,h,.025,copper,a)
  }
  cube(x,h-.037,z,w+.22,.16,1.348,cedar,a)
 }
 for(let s of S){
  screen(s*11.347,-11.779,-s*.368,1.427)
  if(type!==1)screen(s*14.65,2.323,-s*1.51,.996)
  if(type===1){
   for(let z of [-14.71,-8.127,-1.466,5.307,11.924]){
    shelves(s*15.097,z,-s*PI*.5,5.539,6.665,5,8,true)
   }
  }else{
   shelves(s*15.087,-7.991,-s*PI*.5,5.487,4.461,5,4,type===2)
   shelves(s*15.087,11.907,-s*PI*.5,5.43,4.14,5,4,false)
  }
 }


 // Raised altar and a kinetic work for each of the six interiors.
 function ringWheel(x,y,z,r,mode,angular,accent){
  return kinetic(x,y,z,({add,cube,gild,hoop,bar})=>{
   for(let radius of [r*.782,r*.838,r*.949,r]){
    hoop(0,0,0,2*radius,mode===3?blue:gold,'metal')
   }
   const count=mode===1?72:60
   for(let i=0;i<count;i++){
    const a=i*TAU/count,s=sin(a),c=cos(a)
    const big=i%6===0
    const rr=mode===1?r*(1.1+.068*cos(10*a)):r*.899
    add('diamond','metal',rr*s,rr*c,.016,r*(big?.066:.037),r*(big?(mode===1?.377:.231):.134),.17,gold,0,0,-a)
    if(!big)continue
    add('orb','lit',s*.81*r,c*.81*r,.079,.201,.203,.202,accent)
    gild(r*.73*s,r*.73*c,0,.059,.427,.072,pale,0,0,-a)
   }
  },(o,t)=>{o.rotation.z=angular*t})
 }
 const middle=-17.73
 function mount(name,x,y,z,width,height,depth,yaw=0){
  const ref=ensemble.get(name)
  if(!ref)return null
  const g=ref.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  const d=g.boundingBox.getSize(V())
  const w=min(width,d.x*height/d.y,depth*d.x/d.z)
  return artModel(name,x,y,z,w,yaw)
 }
 function altar(x,y,z,r,h){
  for(let [dy,d,k]of [[.11,2,granite],[.251,1.986,gold],[.347,1.851,old],[.578,1.801,bracket],[.781,1.922,copper],[.954,2,rock]]){
   disk(x,y+dy*h,z,r*d,h*(dy===.578?.41:dy===.11?.22:.147),k,dy===.954?'rock':'metal')
  }
  for(let j=0;j<24;j++){
   const a=j*TAU/24
   const r0=r*.892
   add('diamond','metal',x+r0*sin(a),y+.497*h,z+r0*cos(a),r*.133,h*.641,r*.104,gold,a)
  }
 }
 function fang(ctx,x,y,z,h,az=0){
  const {add,cube,gild,bar}=ctx,k=h/4.53
  cube(x,y+1.431*k,z,.271*k,2.782*k,.11*k,pearl,0,0,0,'metal')
  add('diamond','metal',x,y+2.866*k,z,.269*k,1.341*k,.116*k,white,0,0,0)
  cube(x,y+1.676*k,z+.054*k,.041*k,2.93*k,.014*k,blue,0,0,0,'lit')
  for(let j of S){
   gild(x+j*.138*k,y+1.469*k,z,.022*k,2.74*k,.096*k,pale)
   bar(V(x,y+.212*k,z),V(x+j*.527*k,y+.016*k,z),.131*k,.114*k,gold,'metal')
   add('diamond','metal',x+j*.459*k,y+.069*k,z,.176*k,.349*k,.173*k,gold,0,0,-j*.744)
  }
  add('orb','glass',x,y+.139*k,z+.061*k,.242*k,.241*k,.148*k,celadon)
  cube(x,y-.271*k,z,.11*k,.943*k,.13*k,mahogany)
  for(let j=0;j<8;j++)gild(x,y-(j*.072+.061)*k,z,.133*k,.031*k,.143*k,copper)
  add('diamond','metal',x,y-.716*k,z,.211*k,.26*k,.21*k,gold)
 }
 function floatingBlades(x,y,z){
  for(let j=-4;j<=4;j++){
   const h=6.879-abs(j)*.597
   kinetic(x+j*.619,y-.29*abs(j),z+.17*abs(j),ctx=>fang(ctx,0,0,0,h),(o,t)=>{
    o.rotation.z=-.082*j+.043*sin(t*.5+j)
    o.rotation.y=.241*sin(t*.857+j)
    o.position.y=y-.196*abs(j)+.194*sin(t*1.839-j*.41)
   })
  }
 }
 if(type===0){
  ringWheel(0,6.896,-21.028,4.096,1,.027,energy)
  ringWheel(0,6.896,-20.816,2.92,2,-.047,energy)
  for(let j of S){
   for(let i=0;i<3;i++){
    const x=j*(3.031+.877*i)
    disk(x,5.18-i*.365,-19.813,.516,8.126-i*.73,lacquer,'wood')
    for(let k of [2.032,7.28-i*.72,8.69-i*.72])disk(x,k,-19.813,.573,.112,gold)
    add('finial','metal',x,9.596-i*.735,-19.813,.638,1.348,.638,gold)
   }
   artModel('Head',j*4.084,6.173,-19.377,1.896,-.253*j)
   artModel('Lion',j*4.755,1.079,-15.516,1.571,-j*.221)
   stand(j*11.34,-2.08,1.61,1.51,.869,bracket)
   artModel('Lion',j*11.34,.884,-2.08,1.196,-j*.507,1,group,true)
   hanging(j*4.841,6.571,-15.356,1.446,5.407)
  }
  altar(0,1.04,middle,3.074,.708)
  const throne=mount('Throne',0,1.762,middle,7.78,7.117,5.611)
  if(!throne){
   mount('SovereignLow',0,1.776,middle,7.171,7.886,6.07)
  }
  table(0,-14.893,4.09,1.031,1.895,red)
  incense(0,1.902,-14.966,1.982)
  for(let j of S)vase(j*1.516,1.922,-14.898,1.094,pearl)
 }
 if(type===1){
  for(let s of S){
   shelves(s*3.719,-20.542,.042*s,7.303,10.663,7,12,true)
   shelves(s*11.447,-17.46,-.681*s,6.611,8.769,6,11,true)
   const rack=mount('Shelf',s*4.564,1.051,-16.706,3.652,7.859,3.341,-s*.348)
   if(!rack)shelves(s*4.681,-16.773,-s*.441,3.581,7.986,4,10,true)
   hanging(s*3.537,6.915,-14.667,1.327,4.753)
   table(4.6*s,-15.028,2.789,.977,1.823)
   reading(4.6*s,-15.028,1.841,.866)
  }
  altar(0,1.058,middle,2.476,.803)
  const scrollArt=kinetic(0,5.56,-16.76,({add,disk,stick,pic,hoop,gild})=>{
   add('swag','manuscript',0,0,0,3.129,6.019,.86,white)
   for(let j of S){
    disk(0,j*3,0,.307,3.343,pearl,'paper',0,0,PI/2)
    stick(0,j*3,0,.124,3.799,copper,'metal',0,0,PI/2)
    for(let l of S)disk(l*1.79,j*3,0,.221,.184,gold,'metal',0,0,PI/2)
   }
   hoop(0,0,-1.9,7.893,gold)
   hoop(0,0,-1.91,7.711,gold)
  },(o,t)=>{o.position.y=5.46+.197*sin(t*.738);o.rotation.y=.112*sin(t*.527)})
  for(let i=0;i<7;i++){
   const angle=i*TAU/7
   kinetic(0,2.717,-16.699,({pic,gild})=>{
    pic(1.927*sin(angle),0,1.917*cos(angle),.653,.893,'manuscript',white,angle)
   },(o,t)=>{o.rotation.y=t*.162;o.position.y=3.069+.483*sin(t*.662+angle)})
  }
 }
 if(type===2){
  altar(0,1.045,-17.407,3.436,.693)
  const ding=mount('Cauldron',0,1.757,-17.407,6.571,5.097,5.886)
  if(!ding){
   for(let i=0;i<3;i++){
    const a=TAU*i/3
    disk(sin(a)*1.672,2.494,-17.407+cos(a)*1.672,.51,1.858,bronze,'old',a,-.199)
   }
   add('bowl','old',0,4.194,-17.407,5.526,3.43,5.526,bronzeGreen)
   for(let [y,w]of [[3.713,4.726],[4.164,5.221],[5.301,5.572],[5.499,5.235]])disk(0,y,-17.407,w,.118,gold)
   for(let j of S)hoop(2.817*j,5.356,-17.407,1.485,gold,'metal',0,0,0,1.531)
   disk(0,5.616,-17.407,4.486,.22,orange,'lit')
  }
  for(let i=0;i<17;i++){
   const a=i*TAU/17
   const u=(i%3)*.384+.681
   kinetic(u*cos(a),6.126,-17.404+u*sin(a),({add,pic})=>{
    add('diamond','lit',0,0,0,.181,.705,.148,orange)
    pic(0,0,0,1.683,2.32,'mist',orange)
   },(o,t)=>{
    const f=(i*.328+t*.292)%1
    o.position.y=(ding?.height??4.53)+1.378+3.08*f
    o.position.x=(u-.66*f)*sin(a+t*.667)
    o.scale.setScalar(.12+sin(f*PI)*.94)
   })
  }
  for(let s of S)for(let j=0;j<3;j++){
   const x=s*(4.117+.666*j),z=-16.411-j*1.23
   vase(x,1.063,z,2.396+.861*j,j===1?bronzeGreen:bronze)
  }
  for(let j of S)pic(.172*j,(ding?.height??4.531)+3.184,-17.407+j*.162,2.664,3.121,'scent')
  const ember=new T.PointLight(0xff5918,23,6.4,1.431)
  ember.position.set(0,(ding?.height??4.531)+1.805,-16.916)
  group.add(ember)
  animation.push(t=>{ember.intensity=19+6*sin(t*3.48)+3*sin(5.27*t)})
  ringWheel(0,6.117,-20.792,3.762,2,-.126,orange)
 }
 if(type===3){
  altar(0,1.059,middle,3.31,.746)
  floatingBlades(0,4.117,-17.721)
  ringWheel(0,6.023,-20.71,4.036,3,-.129,blue)
  for(let s of S){
   stand(s*11.361,-2.08,1.971,1.402,.681,bracket)
   const rack=mount('Rack',s*4.97,1.059,-16.777,3.153,4.812,2.849,-.384*s)
   mount('Rack',s*11.36,.687,-2.08,1.911,2.391,1.296,-s*.719)
   if(!rack)for(let i=0;i<4;i++){
    fang({add,cube,gild,bar},s*(4.121+i*.487),1.885,-16.226-i*.124,3.12+.28*i)
    if(i<3)fang({add,cube,gild,bar},s*(10.776+i*.471),1.306,-2.19,1.871)
   }
   if(!rack)for(let i=0;i<2;i++){
    const y=.816+1.626*i
    cube(s*4.902,y,-16.358,2.702,.251,.568,mahogany)
    gild(s*4.902,y+.139,-16.358,2.712,.049,.577,gold)
   }
  }
 }
 if(type===4){
  altar(0,1.066,middle,3.643,1.421)
  const dial=mount('Orrery',0,2.47,middle+.414,6.198,6.563,6.241)
  if(!dial){
   add('orb','glass',0,5.937,middle,2.833,2.833,2.833,0x17384b)
   for(let n=0;n<11;n++){
    const a=(n-5)*.224
    hoop(0,5.937,middle,2.911,gold,'metal',a)
    hoop(0,5.937+sin(a)*1.44,middle,2.923*cos(a),copper,'metal',0,PI/2)
   }
  }
  for(let j=0;j<3;j++){
   const r=3.008+j*.391
   kinetic(0,6.419,middle+.446,({add,hoop,gild})=>{
    hoop(0,0,0,r*2,gold)
    hoop(0,0,.148,r*2,pale)
    add('orb','lit',0,r,.05,.487,.487,.487,j===0?gold:blue)
    for(let i=0;i<76;i++){
     const a=i*TAU/76
     gild(r*sin(a),r*cos(a),.07,.037,i%5===0?.283:.128,.162,gold,0,0,-a)
    }
   },(o,t)=>{o.rotation.set(1.13+j*.377,j*1.37+t*.124,t*(.24+j*.051))})
  }
  ringWheel(0,5.86,-21.11,4.962,1,-.034,blue)
  for(let i=0;i<180;i++){
   const a=TAU*rng(),r=3.6+2.015*rng(),k=.043+rng()*.105
   add('diamond','lit',r*sin(a),6.557+r*cos(a),-16.42+4.464*(rng()-.5),k,k*1.51,k,blue)
  }
 }
 if(type===5){
  altar(0,1.032,middle,3.226,.851)
  const dragon=mount('Dragon',0,1.891,middle,6.096,7.806,5.938)
  if(!dragon){
   const path=[]
   for(let i=0;i<184;i++){
    const f=i/183,a=f*TAU*1.526,r=2.064+.457*sin(6.19*f)
    const p=V(sin(a)*r,2.232+f*5.096,middle+cos(a)*r)
    path.push(p)
    add('diamond','metal',p.x+sin(a)*.309,p.y+.138,p.z+cos(a)*.309,.198,.482,.43,i%2?gold:celadon,a,.132,.512)
   }
   curve(path,.363,0x70bca5,'ceramic',178,12)
   const a=path.at(-1)
   artModel('Head',a.x,6.691,a.z+.695,3.329,-.433)
  }
  ringWheel(0,6.159,-20.84,4.43,3,.047,blue)
  for(let i=0;i<3;i++)kinetic(0,2.18+i*.211,middle,({add,hoop})=>{
   const r=3.024+i*.489
   for(let l of [0,.081]){
    add('ripple',l?'metal':'lit',0,0,0,r*2+l,r*2+l,r*2+l,l?gold:celadon,0,PI/2)
   }
   for(let j=0;j<21;j++){
    const a=TAU*j/21,k=.087+rng()*.091
    add('orb','glass',sin(a)*r,rng()*.376,r*cos(a),k,k,k,blue)
   }
  },(o,t)=>{o.rotation.y=(i%2?1:-1)*t*.117;o.position.y=1.91+i*.141+.098*sin(t*1.51+i)})
  for(let s of S){
   stand(11.29*s,-1.95,1.954,1.862,1.218,jade)
   mount('Dragon',11.29*s,1.218,-1.95,1.853,2.353,1.922,-s*.635)
   artModel('Head',4.676*s,3.481,-16.424,1.946,-s*.453)
   vase(4.676*s,1.054,-16.424,3.343,celadon)
  }
 }


 for(let i=0;i<5;i++){
  const z=bays[i]+3.311
  for(let j=-2;j<=2;j++){
   const a=V(15.482,10.19,z+j*.818),b=V(-2.2,-.065,z+6.48+j*.818)
   const pt=a.clone().lerp(b,.5)
   add('flat','ray',pt.x,pt.y,pt.z,.769+j*.081,a.distanceTo(b),1,skyColor,-1.222,1.072,0)
  }
 }
 flush()
 return {group,animation}
}
function particles(scene,tex,clock){
 const n=1296,r=seed(4494),pos=new Float32Array(n*3)
 for(let i=0;i<n;i++){
  pos[i*3]=r()*31.78-15.8
  pos[i*3+1]=r()*12.09
  pos[i*3+2]=r()*35.4-19.62
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.BufferAttribute(pos,3))
 const shader=new T.ShaderMaterial({uniforms:{turn:clock,glow:{value:tex.bloom}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
  uniform float turn;
  varying float amount;
  void main(){
   vec3 p=position;
   p.x+=.31*sin(turn*.28+position.z*1.13);
   p.y+=.33*cos(turn*.36+position.x*1.8);
   p.z+=.35*sin(turn*.19+position.x*.35);
   vec4 v=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*v;
   gl_PointSize=clamp(52./max(.1,-v.z),1.3,15.);
   amount=(.41+.27*cos(turn*.87+p.z*6.2))*(1.-smoothstep(12.,32.,-v.z));
  }`,
  fragmentShader:`
  uniform sampler2D glow;
  varying float amount;
  void main(){
   gl_FragColor=vec4(1.,.81,.43,texture2D(glow,gl_PointCoord).a*amount);
  }`
 })
 const o=new T.Points(mesh,shader);o.name='流萤';o.renderOrder=6;scene.add(o)
}
export function inner(ensemble,stone,environment){
 const scene=new T.Scene()
 scene.name='内廷'
 const clock={value:0},sun={value:new T.Color(0xffd399)},tint={value:new T.Color(0x544335)}
 const ambient=new T.HemisphereLight(0xffddaf,0xae6643,1.314)
 const key=new T.DirectionalLight(0xffdbac,2.74)
 key.position.set(14,11,-5.2)
 const bounce=new T.DirectionalLight(0x9cd2f7,.789)
 bounce.position.set(-11,9,8)
 const altar=new T.PointLight(0xffc781,63,16,1.747)
 altar.position.set(0,6,-10.77)
 const entry=new T.PointLight(0xffc670,32,18,1.91)
 entry.position.set(0,5,9.542)
 scene.add(ambient,key,bounce,altar,entry)
 scene.fog=new T.FogExp2(0xe9b993,.0136)
 scene.background=new T.Color(0xffe2aa)
 let tex,geo,active,work,horizon,kind=-1,seal=null
 const rooms=new Map()
 function tick(dt,t,room,player,wx={}){
  const id=room?.type??0
  if(kind!==id){
   if(!tex){
    tex=atlas();geo=geometry()
    work=workshop(geo,tex,stone,environment,sun,clock)
    paving(scene,stone,tint,sun,clock)
    particles(scene,tex,clock)
    horizon=courtyard(scene,clock,ensemble,environment)
   }
   if(active)scene.remove(active.group)
   if(!rooms.has(id))rooms.set(id,chamber(id,ensemble,geo,tex,work.mats,work.finish,environment))
   active=rooms.get(id);scene.add(active.group);kind=id
   const [wood,bracket,silk,glow,sky,pavingColor]=chambers[id]
   scene.fog.color.setHex(sky).lerp(new T.Color(0x91bcde),.658)
   scene.background.setHex(sky)
   horizon.value.setHex(sky)
   tint.value.setHex(pavingColor)
   work.mats.door.emissive.setHex(sky)
   key.color.setHex(sky);ambient.color.setHex(sky)
   ambient.groundColor.setHex([0x9b5536,0x9d6042,0xa0452a,0x614135,0x544368,0x33726b][id])
   altar.color.setHex(glow)
   entry.color.setHex(sky)
  }
  // Shared architecture does not duplicate GPU buffers for each of the 48
  // addresses. Every arrival replaces the actual wooden tablet and dye lot.
  const caption=room?.name||chambers[id][6]
  const stamp=id+'/'+caption
  if(seal!==stamp){
   seal=stamp
   const old=work.mats['calligraphy'+id+'x0']
   if(active.group.name!==caption){
    const sign=tex.banner(caption,true)
    old.map?.dispose()
    old.map=old.emissiveMap=old.bumpMap=sign
    old.needsUpdate=true
    active.group.name=caption
   }
   const family=floor((room?.id??0)/6)%8
   const shade=[0xffffff,0xc8ffec,0xffd697,0xe9a9c6,0xa2c9fe,0xffeca1,0xff947a,0x96aecc][family]||white
   work.mats.veil.color.setHex(shade)
   work.mats.rug.color.setHex(shade)
   work.mats.panel.color.setHex(shade)
   work.mats.wood.color.setHex(shade).lerp(new T.Color(white),.59)
  }
  clock.value=t
  const mood=wx||{},dim=1-.36*(mood.storm||0)-.254*(mood.dusk||0)
  const glint=.063*sin(t*3.636)+.035*sin(t*5.18)
  sun.value.copy(key.color).multiplyScalar(dim*.592)
  ambient.intensity=1.16+.28*dim
  key.intensity=1.93*dim+.81*(mood.flash||0)
  work.mats.ray.opacity=.213*dim
  work.mats.door.emissiveIntensity=.91*dim
  altar.intensity=(49+17*glint)*(kind===4?1.49:1)
  entry.intensity=32+9*glint
  for(let fn of active.animation)fn(t,dt,player)
 }
 return {scene,tick}
}


 // Painted cloudbanks outside the entrance use the view direction, so the
 // horizon stays on the far side of the veranda when the camera turns.
function courtyard(scene,clock,ensemble,environment){
 const horizon={value:new T.Color(0xffe7ba)}
 const sky=new T.Mesh(new T.SphereGeometry(205,48,30),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{turn:clock,horizon},
  vertexShader:`
   varying vec3 outsidePt;
   void main(){
    outsidePt=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(outsidePt,1.);
   }`,
  fragmentShader:`
   varying vec3 outsidePt;
   uniform vec3 horizon;uniform float turn;
   float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    vec4 x=vec4(0.,1.,57.,58.)+i.x+i.y*57.;
    vec4 h=fract(3457.1731*sin(x));
    return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y);
   }
   float puffs(vec2 st){
    float v=0.,a=.54;
    for(int i=0;i<5;i++){
     v+=noise(st)*a;
     st=mat2(1.714,1.102,-1.102,1.714)*st+vec2(13.,15.);
     a*=.524;
    }
    return v;
   }
   void main(){
    vec3 direction=normalize(outsidePt-cameraPosition);
    float y=direction.y;
    vec2 st=direction.xz;
    vec3 color=mix(horizon*1.65+vec3(.22,.36,.65),vec3(.101,.325,.694),smoothstep(-.051,.561,y));
    vec2 location=st/max(.033,.112-y)*1.263+vec2(turn*.037,turn*.025);
    float clouds=puffs(location);
    float wave=puffs(location+vec2(.24,-.15));
    float cloud=smoothstep(.24,.62,clouds-.25*y);
    vec3 glow=mix(vec3(.297,.513,.764),vec3(1.45,1.43,1.34),clamp((clouds-wave)*2.33+.74*cloud,0.,1.));
    color=mix(color,glow,1.-smoothstep(-.16,.075,y));
    float haze=smoothstep(.49,.767,puffs(direction.xy*vec2(3.5,10.21)+vec2(turn*.017,.471)));
    color+=haze*.405;
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 sky.name='檐外云水';sky.renderOrder=5;scene.add(sky)
 const land=new T.Group()
 const rng=seed(973)
 for(let j=-7;j<=7;j++){
  const x=j*14.4,z=71.424+rng()*38.771
  const y=1.381+8.379*pow(rng(),1.441)+(j%2?2:-6.5)
  const profile=[[14,-36],[11,-23],[8,-14],[6,-6],[4,-1],[3,0],[0,.13]]
  const g=lathe(profile,22),v=g.getAttribute('position')
  for(let k=0;k<v.count;k++){
   let u=v.getX(k),w=v.getZ(k),h=v.getY(k)
   let s=1+.138*sin(h*.347+u+cos(w))+.097*sin(u*4.614+w*3.399)
   v.setXYZ(k,u*s+h*.118,h+rng()*.927,w*s)
  }
  g.computeVertexNormals()
  const p=new T.Mesh(g,new T.MeshLambertMaterial({color:0x5b7781}))
  p.position.set(x,y,z);land.add(p)
  const ref=ensemble.get(j%3?'TowerLow':'BellLow')
  if(ref&&(j%2===1||j===-1||j===-3||!j)){
   const tower=ref.clone()
   const geo=tower.geometry
   if(!geo.boundingBox)geo.computeBoundingBox()
   const d=geo.boundingBox.getSize(V()),c=geo.boundingBox.getCenter(V()),k=8.971/d.x
   tower.position.set(x-k*c.x,y-k*geo.boundingBox.min.y,z-k*c.z)
   tower.scale.setScalar(k);tower.material=ref.material.clone()
   tower.material.envMap=environment||null;tower.material.envMapIntensity=.317
   land.add(tower)
  }
 }
 const mist=new T.Mesh(new T.PlaneGeometry(214,34),new T.ShaderMaterial({
  depthWrite:false,transparent:true,side:T.DoubleSide,uniforms:{turn:clock},
  vertexShader:`
    varying vec2 v;
    void main(){
     v=uv;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
   uniform float turn;
   varying vec2 v;
   float puff(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    vec4 n=fract(sin(vec4(0.,1.,63.,64.)+i.x+63.*i.y)*8221.72);
    return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
   }
   void main(){
    vec2 p=v*vec2(36.,5.423)+vec2(.044*turn,.013*turn);
    float k=.0,z=.543;
    for(int i=0;i<6;i++){
     k+=z*puff(p);z*=.517;p=mat2(1.373,1.57,-1.57,1.373)*p+vec2(53.,33.);
    }
    float shape=1.-smoothstep(.171,.604,v.y-k*.35);
    vec3 color=mix(vec3(.224,.416,.676),vec3(1.316,1.424,1.396),k);
    gl_FragColor=vec4(color,clamp((.342+.717*k)*shape*1.32,0.,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
 mist.renderOrder=2;mist.position.set(0,-4.674,49);land.add(mist)
 scene.add(land)
 return horizon
}

