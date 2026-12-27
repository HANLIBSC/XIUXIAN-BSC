import * as T from 'three'
const {sin,cos,sqrt,abs,min,max,PI,pow,hypot,round,floor}=Math
const TAU=2*PI,S=[-1,1],V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const g=0xcb8c35,gl=0xe6b858,mute=0x805733,mud=0x4a3830,oak=0x321b17,red=0x912d1a,
 vermilion=0x9d200d,clay=0x6a1e14,coal=0x141d22,ink=0x1c282b,teal=0x1b494b,
 verd=0x346863,ash=0x989989,marble=0xccc8b7,deep=0x5d6260,shade=0x42494a
const mix=(a,b,x)=>a*(1-x)+b*x
function canvas(w,h,draw,repeat=false){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'))
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4
 if(repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
function ornament(kind='cloud'){
 const width=kind==='title'?512:1024,height=kind==='title'?1536:1024
 return canvas(width,height,q=>{
  const banner=kind==='silk',wall=kind==='wall',title=kind==='title',win=kind==='window'
  const br=wall?'#bab397':'#d39c41',hl=wall?'#d7cbb8':'#ffe6a4',base=wall?'#767572':banner?'#960f08':title?'#0b2427':'#174047',line=wall?'#41423f':'#702c10'
  function box(x,y,w,h,c){q.fillStyle=c;q.fillRect(x,y,w,h)}
  function border(d,w,c){
   q.strokeStyle=c;q.lineWidth=w;q.strokeRect(d,d,width-d*2,height-d*2)
  }
  function curl(x,y,s,k=1){
   q.save();q.translate(x,y);q.scale(s,s*k)
   for(let t=0;t<2;t++){
    q.translate(0,t?-3:2);q.strokeStyle=t?br:line;q.lineWidth=t?4:7
    q.beginPath();q.moveTo(0,106);q.bezierCurveTo(38,46,49,75,112,70)
    q.bezierCurveTo(163,64,166,118,145,111)
    q.bezierCurveTo(111,99,151,86,156,128)
    q.bezierCurveTo(170,182,88,142,129,131)
    q.bezierCurveTo(131,174,83,188,88,131)
    q.bezierCurveTo(89,111,44,109,60,128)
    q.bezierCurveTo(22,134,52,87,87,99)
    q.bezierCurveTo(104,106,79,122,84,113);q.stroke()
    q.beginPath();q.moveTo(28,163);q.quadraticCurveTo(55,134,77,166)
    q.bezierCurveTo(111,208,185,206,196,149);q.stroke()
   }
   q.restore()
  }
  box(0,0,width,height,base)
  if(win){
   const grad=q.createLinearGradient(0,0,0,height)
   grad.addColorStop(0,'#986432');grad.addColorStop(.42,'#ffe0a5')
   grad.addColorStop(.77,'#ffbd6b');grad.addColorStop(1,'#ae6730')
   box(0,0,width,height,grad)
   for(let j=0;j<4;j++){
    const x=j*256
    for(let p=0;p<4;p++)for(let m=0;m<12;m++){
     q.save();q.translate(x+32+64*p,34+m*64)
     q.rotate(PI*.25);q.strokeStyle='#48291b';q.lineWidth=7
     q.strokeRect(-22,-22,44,44)
     box(-7,-7,14,14,'#422419');q.restore()
    }
    box(x-12,0,24,1024,'#3d1d12');box(x-8,0,5,1024,br)
    for(let y=0;y<832;y+=192)box(x,y-5,256,11,'#461b12')
    box(x,743,256,281,'#4f1d11')
    for(const f of [0,1]){
     q.save();q.translate(x+128,879);q.scale(1,1-2*f)
     q.strokeStyle=br;q.lineWidth=5;q.strokeRect(-106,-110,212,220)
     q.rotate(PI*.25);q.strokeRect(-64,-64,128,128);q.restore()
    }
    curl(x+63,800,.71)
   }
  }else if(title){
   for(let i=0;i<3;i++){
    const t='承天阙'[i],y=128+432*i
    q.fillStyle=br;q.font='bold 359px "Songti SC","STSong","Kaiti SC",serif'
    q.textAlign='center';q.textBaseline='middle'
    q.save();q.translate(259,y+215);q.scale(.93,1.09)
    q.shadowColor='#080706';q.shadowBlur=13;q.shadowOffsetY=12
    q.fillText(t,0,0);q.shadowBlur=q.shadowOffsetY=0
    q.strokeStyle=hl;q.lineWidth=2.3;q.strokeText(t,0,-1.2);q.restore()
   }
  }else{
   q.save();q.translate(512,512)
   for(let j=0;j<16;j++){
    q.rotate(PI/8);curl(53,-424,.796)
    if(j%2===0){q.beginPath();q.moveTo(0,227);q.quadraticCurveTo(-72,323,0,455);q.quadraticCurveTo(72,323,0,227)
     q.strokeStyle=br;q.lineWidth=7;q.stroke()}
   }
   for(let k=0;k<4;k++){
    q.beginPath();q.arc(0,0,252-14*k,0,TAU);q.strokeStyle=k===1?hl:br;q.lineWidth=k===2?10:4;q.stroke()
   }
   for(let j=0;j<12;j++){
    q.rotate(PI/6)
    q.beginPath();q.moveTo(0,17);q.quadraticCurveTo(-48,105,0,205);q.quadraticCurveTo(48,105,0,17)
    q.fillStyle=j%3===0?br:line;q.fill();q.strokeStyle=hl;q.lineWidth=4;q.stroke()
    q.beginPath();q.arc(0,116,9,0,TAU);q.fillStyle=hl;q.fill()
   }
   q.restore()
   curl(56,36,1.33);curl(684,35,1.31)
   curl(83,993,1.27,-1);curl(693,996,1.31,-1)
  }
  border(12,24,line);border(19,8,hl);border(43,34,br);border(62,4,line);border(71,3,hl)
  for(let j=0;j<4;j++){
   q.save()
   if(j===1||j===2){q.translate(width,0);q.scale(-1,1)}
   if(j>1){q.translate(0,height);q.scale(1,-1)}
   for(let k=0;k<min(width,height)/128;k++){
    let x=32+k*62
    q.strokeStyle=line;q.lineWidth=3.5;q.beginPath();q.moveTo(x,30);q.lineTo(x+46,30);q.lineTo(x+46,48)
    q.lineTo(x+18,48);q.lineTo(x+18,38);q.lineTo(x+29,38);q.stroke()
   }
   q.restore()
  }
  let seed=169
  for(let k=0;k<64072;k++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const x=seed%width,y=(seed>>>12)%height
   box(x,y,1.5,2.44,k%2?'#fbe1ba16':'#1d201c1c')
  }
 })
}
function tiles(){
 return canvas(256,512,q=>{
  for(let u=0;u<4;u++)for(let i=0;i<256;i++){
   const v=i/256,f=cos(v*TAU),ridge=pow((.5+.5*f),4)
   const n=round(106+84*ridge+45*sin(v*TAU)*ridge+11*sin(v*TAU)+u*4)
   const col=q.createLinearGradient(0,u*128,0,u*128+128)
   for(let [k,l]of [[0,.48],[.055,.78],[.13,.92],[.75,1],[.901,1.063],[.948,1.236],[1,.52]]){
    const a=round(n*l);col.addColorStop(k,'rgb('+a+','+a+','+a+')')
   }
   q.fillStyle=col;q.fillRect(i,u*128,1,128)
  }
 },true)
}
function patch(){
 const p=[],i=[],v=[],c=[],col=new T.Color()
 function quad(a,b,d,e,k,u=0,w=1,t=0,h=1){
  const j=p.length/3
  col.setHex(k)
  for(const s of [a,b,d,e]){p.push(s.x,s.y,s.z);c.push(col.r,col.g,col.b)}
  i.push(j,j+1,j+2,j,j+2,j+3)
  v.push(u,t,w,t,w,h,u,h)
 }
 function emit(mat,name){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(v,2));geo.setIndex(i);geo.computeVertexNormals()
  const o=new T.Mesh(geo,mat);o.name=name;return o
 }
 return {quad,emit}
}
function turn(profile,n=8){return new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n)}
export function heaven(scene,ensemble,part,glow,stone,environment){
 const city=new T.Group();city.position.set(309,0,-735);city.name='承天阙';scene.add(city)
 const near=new T.Group(),middle=new T.Group();city.add(near,middle)
 near.name='槅扇细部';middle.name='檐铃'
 const sheets=patch(),blocks=patch(),fabrics=[]
 const templates={
  stone:new T.BoxGeometry(),timber:new T.BoxGeometry(),brass:new T.BoxGeometry(),small:new T.BoxGeometry(),
  column:new T.CylinderGeometry(.461,.505,1,16),
  relief:new T.PlaneGeometry(),door:new T.PlaneGeometry(),shutter:new T.PlaneGeometry(),title:new T.PlaneGeometry(),
  knop:new T.CylinderGeometry(.5,.5,1,8),rib:new T.CylinderGeometry(.5,.5,1,6),
  dome:turn([[.1,-.5],[.29,-.44],[.513,-.213],[.516,.153],[.332,.4],[.12,.5]],8),
  finial:turn([[.548,0],[.548,.122],[.317,.17],[.257,.38],[.34,.45],[.369,.51],[.27,.614],[.142,.693],[.05,.916],[0,1]],8),
  newel:turn([[.52,0],[.48,.115],[.298,.177],[.274,.65],[.474,.732],[.426,.833],[.319,.916],[.103,1]],6),
  ring:new T.TorusGeometry(.5,.021,6,72),
  medallion:new T.CylinderGeometry(.5,.5,1,20).rotateX(PI*.5)
 }
 const batches=new Map<string,any[]>()
 const put=(id,x,y,z,w,h,d,k,r=0,a=0,b=0)=>{
  if(!batches.has(id))batches.set(id,[])
  const mat=new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(a,r,b,'YXZ')),V(w,h,d))
  batches.get(id).push([mat,k])
 }
 const box=(x,y,z,w,h,d,k,r=0,a=0,b=0)=>put(k===gl||k===g?'brass':k===marble||k===deep||k===ash||k===shade?'stone':'timber',x,y,z,w,h,d,k,r,a,b)
 const line=(a,b,w,h,c,k='timber')=>{
  const f=b.clone().sub(a),d=f.length()
  if(d<1e-4)return
  const p=a.clone().lerp(b,.5)
  put(k,p.x,p.y,p.z,w,h,d+.024,c,Math.atan2(f.x,f.z),-Math.asin(f.y/d))
 }
 const col=(x,y,z,w,h,c)=>put('column',x,y,z,w,h,w,c)
 const band=(x,y,z,w,h,c)=>put('knop',x,y,z,w,h,w,c)
 function torch(x,y,z,k){
  col(x,y+k*1.765,z,k*.21,3.529*k,red)
  band(x,y+.36*k,z,.652*k,.72*k,deep)
  band(x,y+.793*k,z,.764*k,.133*k,g)
  band(x,y+3.455*k,z,1.104*k,.187*k,mute)
  put('dome',x,y+4.075*k,z,.824*k,1.17*k,.824*k,0xff9042)
  band(x,y+4.66*k,z,1*k,.178*k,g)
  put('finial',x,y+4.684*k,z,k*.546,k*.812,k*.546,gl)
 }
 function rail(a,b,k=1){
  const distance=a.distanceTo(b),count=max(round(distance/(3.74*k)),1)
  line(a.clone().addScaledVector(V(0,1,0),.23*k),b.clone().addScaledVector(V(0,1,0),.23*k),.67*k,.489*k,marble,'stone')
  line(a.clone().addScaledVector(V(0,1,0),.821*k),b.clone().addScaledVector(V(0,1,0),.821*k),.336*k,.861*k,ash,'stone')
  line(a.clone().addScaledVector(V(0,1,0),1.23*k),b.clone().addScaledVector(V(0,1,0),1.23*k),.392*k,.123*k,gl,'brass')
  for(let j=0;j<=count;j++){
   const p=a.clone().lerp(b,j/count)
   put('newel',p.x,p.y,p.z,k*.697,k*1.897,k*.697,marble)
   if(j<count)for(let r of [.235,.5,.755]){
    const v=a.clone().lerp(b,(j+r)/count)
    put('small',v.x,v.y+.832*k,v.z,.413*k,.757*k,.387*k,marble)
   }
  }
 }

 // Two concave slopes share their ridgeline and turn upwards at the hip ends.
 // Upper tiers close onto a horizontal spine, lower ones close against the next gallery.
 function crown(cx,Y,cz,w,d,h,cap=true,major=false,copper=false){
  const A=w*.5,B=d*.5
  const u1=cap?max(.12*A,A-.896*B):A-.41*B
  const d1=cap?.035:B*.521
  const lift=max(1.5,min(8.1,h*.345)),e=min(1.81,w*.017)
  const color=major?(cap?0xf5bb53:0xcd8c37):(copper?0xe6ad48:0x548787)
  function corner(s,t,f,extra=0){
   const l=pow(1-f,2.43)
   const dip=lift*pow(abs(t),5.2)*l
   const a=(s%2?1:t),b=(s%2?t:1)
   const taper=s<2?1:-1
   const x=mix(A,u1,f)*a*(s%2?taper:1)
   const z=mix(B,d1,f)*b*(s%2?1:taper)
   const y=Y+h*(.156*f+.844*f*f)+dip+extra
   return V(cx+x,y,cz+z)
  }
  const layers=major?10:7
  for(let side=0;side<4;side++){
   const sideRoof=side%2===1
   const n=sideRoof?(major?32:16):(major?44:26),L=2*(sideRoof?B:A)
   const amount=round(L/(major?.773:.709))
   for(let i=0;i<n;i++){
    const t=-1+2*i/n,T=-1+2*(i+1)/n
    for(let j=0;j<layers;j++){
     const f=j/layers,F=(j+1)/layers
     const a=corner(side,t,f),b=corner(side,T,f),r=corner(side,T,F),l=corner(side,t,F)
     sheets.quad(a,b,r,l,color,i*amount/n,(i+1)*amount/n,f*B*.52,F*B*.52)
     if(j<layers*.59){
      const lower=.44*e
      blocks.quad(corner(side,t,f,-lower),corner(side,t,F,-lower),corner(side,T,F,-lower),corner(side,T,f,-lower),i%3?oak:clay)
     }
     if((j<5||i===0)&&i%2===0){
      line(corner(side,t,f,-.51*e),corner(side,t,F,-.51*e),.159*e,.21*e,g,'small')
     }
    }
    for(let [k,v,c] of [[-.411,.346,red],[-.176,.161,gl],[0,.141,mute]]){
     line(corner(side,t,0,k*e),corner(side,T,0,k*e),v*e*1.09,v*e,c,c===red?'timber':'brass')
    }
   }
   for(let i=0;i<amount;i++){
    const t=-1+(i+.5)*2/amount,p=corner(side,t,0,-.258*e)
    put('small',p.x,p.y,p.z,.331*e,.331*e,.351*e,gl,0,.08,PI/4)
   }
   if(sideRoof)continue
   for(let j of S){
    // Chiwens, downslope guardian beasts and gilded ceramic ridge cap.
    for(let i=0;i<layers;i++){
     const a=corner(side,j,i/layers,.236*e),b=corner(side,j,(i+1)/layers,.236*e)
     line(a,b,e*.91,e*.77,g,'brass')
     if(i&&i<layers*.65&&w>36){
      let radius=e*(.43+.131*cos(i*1.21))
      put('finial',a.x,a.y+.329*e,a.z,radius,radius*1.56,radius,gl,0,.11,j*.15)
     }
    }
    let tip=corner(side,j,0,.074)
    let tail=tip.clone()
    for(let i=1;i<=6;i++){
     const f=i/6
     const v=tip.clone().add(V(j*(3.021*f-1.222*f**3)*e,(.707*f+2.788*f*f)*e,(side? -1:1)*.868*e*f))
     line(tail,v,max(.074,1.138-.998*f)*e,max(.061,1.106-.993*f)*e,gl,'brass')
     tail=v
    }
    // Eave pendants.
    const l=major?1.58:1
    put('rib',tip.x,tip.y-1.72*l,tip.z,.063*l,l*3.65,.063*l,mute)
    put('dome',tip.x,tip.y-3.63*l,tip.z,1.26*l,1.957*l,l*1.26,0xff6925)
    band(tip.x,tip.y-4.69*l,tip.z,.651*l,.234*l,g)
    put('rib',tip.x,tip.y-5.46*l,tip.z,.136*l,1.41*l,.136*l,red)
   }
  }
  if(cap){
   const k=major?1.65:min(1.638,w*.015)
   box(cx,Y+h,cz,2*u1+1.2*k,1.34*k,k*1.47,mute)
   box(cx,Y+h+.91*k,cz,2*u1+2.68*k,.52*k,1.69*k,gl)
   for(let side of S){
    for(let j of S){
     const cr=new T.CubicBezierCurve3(V(cx+side*(u1-6*k),Y+h+.47*k,cz+j*.41*k),V(cx+side*u1,Y+h+.411*k,cz+j*.511*k),V(cx+side*(u1+6.676*k),Y+h+7.668*k,cz+j*.473*k),V(cx+side*(u1+.181*k),Y+h+8.041*k,cz))
     const nodes=cr.getPoints(16)
     for(let n=0;n<16;n++){
      const m=n/16
      line(nodes[n],nodes[n+1],k*(2.03-m*1.864),k*(2.41-m*2.235),n%4===2?g:gl,'brass')
     }
    }
    for(let j=1;j<=4;j++)put('finial',cx+side*(u1-2.13*j*k),Y+h+.941*k,cz,k*.827,k*(1.024+.294*j),k*.827,g)
   }
   put('finial',cx,Y+h+1.06*k,cz,1.92*k,k*4.18,1.92*k,gl)
  }
 }
 function gallery(x,y,z,w,d,h,n,k){
  const spacing=w/n
  box(x,y+h*.45,z,w-.76*k,h*.91,d-.26*k,clay)
  box(x,y-.2*k,z,w+6*k,.701*k,d+6*k,ash)
  for(let j of S){
   for(let [dy,dx,depth,c] of [[1,.52,.87,g],[h/k-2.81,.6,1.32,teal],[h/k-1.46,.42,1.47,gl]]){
    box(x,y+dy*k,z+j*(d*.5+.109*k),w+1,dx*k,depth*k,c)
    box(x+j*(w*.5+.109*k),y+dy*k,z,depth*k,dx*k,d+1,c)
   }
  }
  function wall(side,N,W,D){
   const l=W/N,az=side*PI/2
   const p=(a,b,c)=>V(x+a*cos(az)+(c+D*.5)*sin(az),y+b,z+(c+D*.5)*cos(az)-a*sin(az))
   for(let j=0;j<=N;j++){
    const t=j*l-W*.5,u=p(t,0,.74*k)
    col(u.x,y+h/2,u.z,1.21*k,h,vermilion)
    for(let [v,r,c] of [[.26,1.63,marble],[.663,1.477,g],[h/k-3.216,1.526,gl]]){
     band(u.x,y+v*k,u.z,r*k,k*.407,c)
    }
    bracket(u.x,y+h-2.771*k,u.z,az,k)
    if(j<N){
     const panel=p(t+l*.5,h*.413,.31*k)
     put('door',panel.x,panel.y,panel.z,l*.946,h*.643,1,0xffcb8a,az)
     const j0=p(t+.5*l,h-2.113*k,.937*k)
     put('relief',j0.x,j0.y,j0.z,l-.53*k,1.776*k,1,0xd5d0b8,az)
    }
   }
   const a=p(-W*.5,h-.817*k,2.2*k),b=p(W*.5,h-.817*k,2.2*k)
   line(a,b,k*1.6,.421*k,g,'brass')
   line(p(-W*.5,h-.356*k,2.2*k),p(W*.5,h-.356*k,2.2*k),k*1.714,.594*k,clay)
  }
  wall(0,n,w,d);wall(2,n,w,d)
  wall(1,max(3,round(d/spacing)),d,w);wall(3,max(3,round(d/spacing)),d,w)
  for(let j of S){
   rail(V(x-w*.5-1.62*k,y,z+j*(d*.5+2.481*k)),V(x+w*.5+1.62*k,y,z+j*(d*.5+2.481*k)),1.062)
  }
 }
 function bracket(x,y,z,a,k){
  // Corbel arms alternate their grain direction with each tier.
  for(let i=0;i<4;i++){
   const rise=i*.669*k,w=(1.662+.737*i)*k
   const pt=(u,d)=>V(x+u*cos(a)+d*sin(a),y+rise,z+d*cos(a)-u*sin(a))
   const p=pt(0,(.37+i*.402)*k)
   box(p.x,p.y,p.z,w,.442*k,k*.681,i%2?teal:verd,a)
   const r=pt(0,(.47+i*.447)*k)
   put('small',r.x,r.y+.29*k,r.z,k*.58,k*.389,k*(1.67+i*.897),i%2?clay:red,a)
   for(let s of S){
    const tip=pt(s*w*.381,(.46+i*.435)*k)
    put('small',tip.x,tip.y+.19*k,tip.z,.54*k,.65*k,k*1.087,g,a)
   }
  }
 }


 function silk(x,y,z,w,h,a=0){
  box(x,y,z,w*1.21,w*.082,w*.082,g,a)
  for(const j of S)band(x+j*w*.592*cos(a),y,z-j*w*.592*sin(a),.171*w,.165*w,gl)
  fabrics.push([x,y,z,w,h,a])
 }
 // The processional terrace and its receding foundation.
 for(let [y,w,h,d,c]of [[113,241,87,64,shade],[134,282,49,80,deep],[154,305,16,87,ash],[161,327,4,96,deep],[166,319,7,93,shade],[170,331,1,101,g],[172,330,4,100,marble]]){
  box(0,y,0,w,h,d,c)
 }
 for(let i=-6;i<=6;i++){
  const x=i*22.88
  for(const s of S){
   box(x,148,45*s,13.32,31,9,deep)
   box(x,134,44*s,10,29,7,shade)
   box(x,157,49*s,14.1,7.41,5,ash)
   box(x,160,50*s,14.65,.46,5,g)
   put('shutter',x,146,49.61*s,11,18,.25,0xc6c5ba,s<0?PI:0)
  }
 }
 box(0,180,0,152,13.66,96,ash)
 box(0,188,0,157,2,103,marble)
 box(0,184,0,155,1,100,g)
 for(let j of S){
  box(j*45,183,52,63,11,18,deep)
  box(j*45,188,52,66,2,20,marble)
  box(j*45,186.54,52,66,.537,20,g)
  rail(V(j*21,189,60),V(j*77,189,60))
  rail(V(j*21,189,-50),V(j*76,189,-50))
 }
 box(0,180,53,37,18,10,marble)
 function span(z){return 174+(165-z)*15/108}
 for(let i=0;i<90;i++){
  const z=57+i*1.2,y=span(z)
  box(0,y-.32,z,37.76,.64,1.22,i%5?marble:ash)
  box(0,y+.032,z,7.7,.126,1.22,teal)
  for(let s of S)put('small',4.11*s,y+.056,z,.305,.116,1.22,g)
 }
 for(let i=-4;i<=4;i++)box(i*1.01,188.98,0,.965,.128,113,abs(i)===4?g:teal)
 line(V(0,span(57)-2.4,57),V(0,171.6,165),39,4.38,ash,'stone')
 for(let j of S){
  const x=19.26*j
  line(V(x,187.8,57),V(x,172.8,165),1.62,2.371,marble,'stone')
  rail(V(x,189,57),V(x,174,165),1.446)
  for(let i=0;i<=8;i++){
   const z=57+i*13.5,y=span(z)
   box(j*20.41,y-2.39,z,4.81,4.82,4.8,deep)
   box(j*20.41,y-.178,z,5.11,.857,5.12,marble)
   torch(x,y,z,1.52)
   if(i%2)continue
   box(0,y-13,z,40,19.81,6,deep)
   for(let [r,b,h,c]of [[9,6,2,ash],[17,4,2.1,marble],[20,5,2.4,ash],[21,5,.769,g]])box(x,y-r,z,b,h,b+1,c)
   col(x,y-41,z,4.51,41.61,ash)
   band(x,y-55,z,6.26,2,g)
   put('finial',x,y-59,z,4.41,9,4.41,mute,0,PI)
   if(i===2||i===6){
    col(x,y+11.9,z,1.5,23.8,red)
    for(let r of [1,4,18,20,22])band(x,y+r,z,2,.531,g)
    put('finial',x,y+23.35,z,2.22,3.676,2.22,gl)
    silk(x+j*3.4,y+20,z,6.17,15.96)
   }
  }
 }
 // Twin drum towers carry the lateral roof line. Recessed stone stele panels.
 for(let s of S){
  const x=s*132
  box(x,207,0,49,66,67,deep)
  for(let [y,w,h,d,c]of [[176,61,4,74,ash],[179,56,2,74,g],[183,53,6,69,shade],[209,52,46,68,ash],
  [234,54,5,73,deep],[237,55,1,74,g],[240,60,4,78,marble]]){
   box(x,y,0,w,h,d,c)
  }
  for(let j of S){
   box(x,209,j*34.5,34,40,2,deep)
   put('shutter',x,209,j*35.578,31,37,1,0xffffff,j<0?PI:0)
   put('ring',x,209,j*35.862,16.94,19.21,17,g,j<0?PI:0)
   for(let k of S){
    box(x+21*k,209,j*35.6,6.21,50,6,marble)
    box(x+21*k,209,j*38.785,3,42,1,ash)
    for(let a of [188,229])box(x+21*k,a,j*35.6,7.2,1.44,7,g)
   }
   for(let n=-1;n<=1;n++)put('shutter',x+j*26.08,209,20*n,19,39,.6,0xe3dec7,j*PI/2)
   for(let i=-3;i<=3;i++)torch(x+i*7.3,242,j*37.2,.91)
   rail(V(x-29,242,j*38),V(x+29,242,j*38))
  }
  gallery(x,242,0,45,55,18,5,1.75)
  crown(x,260,0,76,83,13,false,false,true)
  gallery(x,271,0,36,44,16,5,1.51)
  crown(x,287,0,62,69,12,false)
  gallery(x,297,0,29,34,11,5,1.21)
  crown(x,308,0,53,52,13,true,false,true)
  put('finial',x,324,0,3.59,13.19,3.59,gl)
  // Cascading galleries in the saddle of the side towers.
  box(s*88,199,-9,40,50,51,deep)
  box(s*88,223,-9,47,4,54,marble)
  gallery(s*88,225,-9,36,39,17,5,1.53)
  crown(s*88,242,-9,58,62,11)
  for(let j of S){
   const z=j*30
   box(s*90,188,z,36,28,28,shade)
   box(s*90,201,z,39,2,31,marble)
   gallery(s*90,202,z,25,21,12,3,1.38)
   crown(s*90,214,z,44,43,10,true,false,true)
   for(let m of S)silk(s*90+m*11,200,z+j*15.9,5.23,23,j<0?PI:0)
  }
 }
 // A real barrel vault. The centreline is 84 wide up to the spring and
 // 67.5 wide at y=280, without any physical beam through the opening.
 const R=42,nseg=52
 const point=(i,r,z)=>V(r*cos(i*PI/nseg),255+r*sin(i*PI/nseg),z)
 for(let i=0;i<nseg;i++){
  const a=point(i,R,40),b=point(i+1,R,40)
  blocks.quad(a,b,point(i+1,R,-40),point(i,R,-40),i%4===0?ink:teal)
  for(let j of S){
   const p=point(i,R,40*j),q=point(i+1,R,40*j)
   blocks.quad(p,q,V(q.x,308,q.z),V(p.x,308,p.z),i%7===1?deep:ash)
  }
  for(let z of [-39,-26,-13,0,13,26,39]){
   line(point(i,R-.18,z),point(i+1,R-.18,z),.67,.67,g,'brass')
   const u=point(i+.5,R-.46,z)
   if(i%2===0)put('dome',u.x,u.y,z,.749,.736,.74,0xff9a4d)
  }
  for(let j of S){
   for(let [r,w,d,c]of [[42,.6,3,gl],[42.6,1.8,2.5,teal],[44.4,.6,2.9,g],[45,4.4,1.9,i%2?marble:ash],[49.4,.47,2.5,g],[49.87,1.77,2.1,teal],[51.64,.55,2.28,gl]]){
    const a=point(i,r,j*(40+d)),b=point(i+1,r,j*(40+d)),c1=point(i+1,r+w,j*(40+d)),c2=point(i,r+w,j*(40+d))
    blocks.quad(a,b,c1,c2,c)
    blocks.quad(a,b,point(i+1,r,j*40),point(i,r,j*40),c)
    blocks.quad(c2,c1,point(i+1,r+w,j*40),point(i,r+w,j*40),mute)
   }
   const p=point(i+.5,47.2,42.1*j)
   put('medallion',p.x,p.y,p.z,1.82,1.82,.626,g)
   put('medallion',p.x,p.y,p.z+j*.377,1.21,1.21,.226,teal)
  }
 }
 for(let j of S){
  box(j*56,248,0,28,119,80,ash)
  for(let i=-3;i<=3;i++){
   const z=i*13
   col(j*41.693,222,z,1.24,66,red)
   for(let y of [190,194,252])band(j*41.693,y,z,1.622,1.69,g)
   if(i<3)for(let k=0;k<3;k++){
    put('shutter',j*41.927,199+k*21.54,z+6.5,11.69,19,1,0x938f7d,-j*PI/2)
    if(k===0)torch(j*39.12,189,z+6.5,1.454)
   }
  }
  for(let s of S){
   for(let [r,w,d,c]of [[42,.6,3,gl],[42.6,1.8,2.5,teal],[44.4,.6,2.9,g],[45,4.4,1.9,marble],[49.4,.47,2.5,g],[49.87,1.77,2.1,teal],[51.64,.55,2.28,gl]]){
    box((r+w/2)*s,222,40*j,w,66,d*2,c)
   }
   for(let i=0;i<24;i++)put('medallion',47.2*s,190+i*2.72,42*j,1.746,1.746,.59,g)
   for(let r of [55,68]){
    let x=r*s,z=j*42.75
    col(x,245,z,5.85,113,vermilion)
    for(let [y,w,h,c]of [[191,10,4,deep],[193,9,1,marble],[195,8,3,ash],[197,7,1,gl],[200,6.6,5,teal],[203,6.7,.78,g],[282,6.6,1,g],[285,6.56,4,teal],[288,6.5,.76,gl]]){
     band(x,y,z,w,h,c)
    }
    bracket(x,291,z,j===1?0:PI,5.38)
   }
   put('shutter',s*61.5,247,40.06*j,9.01,93,1,0xd3c9b6,j<0?PI:0)
   silk(s*61.48,289,j*47.57,8.7,75,j<0?PI:0)
   silk(s*75,287,j*43.14,6.9,47,j<0?PI:0)
   put('relief',37*s,295,40.11*j,16,18,1,0xebe6cb,j<0?PI:0)
   for(let a of [19,33,46])bracket(a*s,304,40*j,j===1?0:PI,1.4)
   for(let a of [9,21,33,45])torch(a*s,189,46*j,1.8)
  }
  for(let y of [306,308])box(0,y,j*41,151,1.6,4.7,y===306?teal:g)
 }
 gallery(0,308,0,140,74,20,11,2.3)
 crown(0,328,0,181,109,15,false,true)
 gallery(0,340,0,109,53,14,9,1.63)
 crown(0,354,0,143,83,21,true,true)
 for(let j of S){
  box(0,312,43.61*j,13,28,3.68,oak)
  box(0,312,45.35*j,12.6,27,.63,gl)
  put('title',0,312,45.706*j,11.92,26.31,.7,0xffffff,j<0?PI:0)
 }


 // Lateral facades return into the drum tower courtyards. Large gold-edged
 // beams lock the four upper bracket stacks into the stone piers.
 for(let s of S){
  for(let i=-2;i<=2;i++){
   const z=i*15
   for(let k=0;k<3;k++){
    const y=224+k*30
    put('shutter',70.083*s,y,z,14.06,27,1,0xc5beae,s*PI/2)
    box(70.503*s,y,z-6.96,1.077,29.9,.476,mute)
   }
   col(71.25*s,265,z-6.76,2.081,81,clay)
   for(let y of [231,257,288,302])band(71.25*s,y,z-6.76,2.57,1.354,g)
   bracket(71.25*s,299,z-6.76,s*PI/2,3.08)
  }
  for(let y of [226,240,270,299,305])box(70.4*s,y,0,2.936,1.671,81,teal)
  for(let j of S){
   for(let [dy,w,h,d,c] of [[0,34,1.58,14,teal],[1.84,33,2.1,13,red],[3.07,34,.42,14,gl]]){
    box(61*s,302.9+dy,46*j,w,h,d,c)
   }
   for(let r of [55,68]){
    for(let i=0;i<5;i++){
     const a=i/4
     band(r*s,282+7*a,42.75*j,6.662+.664*a,.419,g)
    }
    for(let i=0;i<4;i++){
     const z=j*(48.78+i*4.73),y=290.98+i*3.58
     box(r*s,y,z,3.42,3.18,1.341,mute)
     put('relief',r*s,y,z+j*.72,3.54,3.41,1,0xf3e7d0,j<0?PI:0)
    }
   }
   // A bracketed drip roof shelters the main arm ends.
   box(61.5*s,304.73,j*56,31,3.92,18,clay)
   box(61.5*s,306.466,j*57,33,1.24,19,g)
   box(61.5*s,307.19,j*57,33.6,.392,19.64,teal)
   for(let a=0;a<4;a++){
    let x=s*(50+7.63*a),z=j*65.32
    put('relief',x,304.6,z,7.4,2.879,1,0xfae4be,j<0?PI:0)
   }
   for(let r of [47,76]){
    const x=r*s,z=j*65
    put('rib',x,297,z,.14,12,.14,g)
    band(x,291.1,z,2.36,.531,mute)
    put('dome',x,289.5,z,2.69,3.86,2.69,0xfb6722)
    band(x,287.59,z,1.96,.531,g)
    put('rib',x,285.31,z,.286,4.1,.286,clay)
   }
   rail(V(46.63*s,307.35,j*65.67),V(77.1*s,307.35,j*65.67),1.33)
   {
    box(118*s,205,j*36,1.442,37,1.135,marble)
    box(145*s,205,j*36,1.442,37,1.135,marble)
   }
   if(j<0)continue
   // Pendants and narrow lattice bays make the scale legible from the plaza.
   for(let k=0;k<6;k++){
    const z=(k-2.5)*13
    const x=s*41.28
    put('relief',x,231,z,11.51,18.96,1,0xc6c7ad,-s*PI*.5)
    put('ring',x-s*.4,231,z,9.57,12.3,10.14,gl,-s*PI*.5)
    put('medallion',x-s*.308,231,z,3.32,4.77,1.406,gl,-s*PI*.5)
   }
  }
  for(let y of [189.12,191,209.43,211.57,251.08,253.4]){
   box(s*41.28,y,0,1.66,.568,81,g)
  }
  for(let y of [190,210.5,252.3])box(s*41.61,y,0,1.2,1.83,80,teal)
 }
 for(let z of [-39,-26,-13,0,13,26,39]){
  for(let s of S){
   const xo=39.85*s
   bracket(xo,246,z,-s*PI/2,1.49)
   put('rib',xo-s*5,243,z,.1,11.8,.1,g)
   band(xo-s*5,238,z,1.67,.531,g)
   put('dome',xo-s*5,236.73,z,1.68,2.33,1.68,0xff7f1b)
   band(xo-s*5,235.46,z,1.388,.341,g)
   put('rib',xo-s*5,234.02,z,.142,2.72,.142,red)
  }
 }
 // Six coffers between each vault rib, embroidered with radial motifs.
 for(let i=0;i<13;i++){
  const angle=PI*(i+.5)/13
  for(let k=0;k<6;k++){
   const z=(k-2.5)*13,r=41.83
   const centre=V(r*cos(angle),255+r*sin(angle),z)
   const side=V(-4.586*sin(angle),4.586*cos(angle),0)
   const a=centre.clone().sub(side),b=centre.clone().add(side)
   const q=new T.Matrix4().makeBasis(side.normalize(),V(0,0,-1),V(-cos(angle),-sin(angle),0))
   q.setPosition(centre)
   q.scale(V(9.286,11.996,1))
   batches.get('relief').push([q,i%2?0xae9674:0x99835b])
   if(k===0)line(V(a.x,a.y,-39),V(a.x,a.y,39),.25,.25,mute,'brass')
  }
 }
 // Use the original dragon and lion sculpts from the city's asset pack,
 // sharing geometry and textures in a single instanced draw per species.
 function sculpture(id,placements){
  const ref=ensemble?.get(id+'Low')
  if(!ref?.geometry)return
  const geo=ref.geometry.clone();geo.morphAttributes={}
  if(!geo.boundingBox)geo.computeBoundingBox()
  const r=geo.boundingBox,b=r.getCenter(V()),size=r.getSize(V())
  const o=new T.InstancedMesh(geo,ref.material,placements.length)
  o.name='Guardian'+id
  for(let i=0;i<placements.length;i++){
   const [x,y,z,w,angle,stretch=1]=placements[i],k=w/size.x
   const mat=new T.Matrix4().makeTranslation(x,y,z)
   mat.multiply(new T.Matrix4().makeRotationY(angle)).scale(V(k,k*stretch,k))
   mat.multiply(new T.Matrix4().makeTranslation(-b.x,-r.min.y,-b.z))
   o.setMatrixAt(i,mat)
  }
  middle.add(o)
 }
 const heads=[],lions=[]
 for(let s of S){
  for(let j of S){
   for(let r of [55,68])heads.push([r*s,296.5,65.39*j,7.38,j>0?0:PI])
   heads.push([132*s,202.3,j*35.75,13.6,j>0?0:PI])
   const x=29.41*s,z=(j>0?54.14:-43)
   box(x,190.32,z,9.9,2.64,11,deep)
   box(x,191.74,z,10.1,.364,11.3,g)
   box(x,192.37,z,10.75,.913,11.8,marble)
   lions.push([x,192.67,z,8.36,(j>0?0:PI)-s*j*.327])
  }
 }
 sculpture('Head',heads);sculpture('Lion',lions)


 // Batched solids and embossed maps. Fog falls off at the same rate for
 // the whole facade, independent of the local torch and window light.
 const fogScale={value:.642}
 const glint={value:0}
 const detail=[]
 const coarse={
  column:new T.CylinderGeometry(.46,.506,1,7),
  knop:new T.CylinderGeometry(.5,.5,1,5),
  dome:turn([[.19,-.5],[.503,-.193],[.503,.177],[.12,.5]],5),
  finial:turn([[.548,0],[.32,.28],[.31,.52],[0,1]],5),
  medallion:new T.CylinderGeometry(.5,.5,1,8).rotateX(PI*.5),
  ring:new T.TorusGeometry(.5,.021,4,28),
  newel:turn([[.46,0],[.288,.475],[.426,.793],[.178,1]],4)
 }
 function material(name,roughness,metalness,opts={},weathered=false){
  const o=new T.MeshStandardMaterial({roughness,metalness,envMap:environment??null,envMapIntensity:.476,...opts})
  o.name=name
  const noisy=weathered&&!!stone
  o.onBeforeCompile=q=>{
   q.uniforms.throneFog=fogScale
   q.fragmentShader='uniform float throneFog;\n'+q.fragmentShader.replace('#include <fog_fragment>',T.ShaderChunk.fog_fragment.replaceAll('vFogDepth','(vFogDepth*throneFog)'))
   {
    q.vertexShader='varying vec3 stonePos;\n'+q.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec4 cornerStone=vec4(transformed,1.);
     #ifdef USE_INSTANCING
     cornerStone=instanceMatrix*cornerStone;
     #endif
     stonePos=cornerStone.xyz;`)
    q.fragmentShader='varying vec3 stonePos;\n'+q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 court=vec3(abs(stonePos.x),stonePos.y,abs(stonePos.z));
     float c=abs(court.x-132.);
     float under=1.;
     if(court.x<84.&&court.y>303.){
      float roof=court.y>336.?354.:328.;
      float exposed=max(court.x-(roof>330.?61.:77.),court.z-(roof>330.?32.:42.));
      under-=.67*(1.-smoothstep(-1.,7.,exposed))*(1.-smoothstep(0.,16.,abs(court.y-roof-.5)));
     }
     if(c<34.&&court.y>241.){
      float roof=court.y>295.?308.:court.y>267.?287.:260.;
      float hw=roof>299.?18.:roof>275.?23.:27.;
      under-=.634*(1.-smoothstep(-1.,6.,max(c-hw,court.z-hw-4.)))*(1.-smoothstep(0.,13.,abs(court.y-roof)));
     }
     if(court.y<306.&&court.x<72.){
      float inner=length(vec2(court.x,max(0.,court.y-255.)));
      under*=mix(.32,1.,smoothstep(12.,43.,court.z)+.0);
      under*=mix(.496,1.,smoothstep(.1,7.,min(abs(court.y-189.),abs(court.y-305.))));
      if(court.z>40.&&court.z<46.9&&inner>52.){
       float piers=min(abs(court.x-55.),abs(court.x-68.));
       under*=.46+.54*smoothstep(0.,7.,piers);
      }
     }
     diffuseColor.rgb*=mix(vec3(.067,.082,.108),vec3(1.),max(.06,under));
    `)
   }
   if(name==='磨金'){
    q.uniforms.gateTime=glint
    q.fragmentShader='uniform float gateTime;\n'+q.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     float distArc=abs(length(stonePos.xy-vec2(0.,255.))-42.);
     float pulse=.5+.5*cos(stonePos.z*.074+gateTime*1.33);
     float gild=1.-smoothstep(.22,1.09,distArc);
     totalEmissiveRadiance+=vec3(.821,.379,.089)*(.19+1.29*pow(pulse,5.))*gild;
    `)
   }
   if(noisy){
    q.uniforms.vein={value:stone}
    q.fragmentShader='uniform sampler2D vein;\n'+q.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 v=stonePos;
     vec3 axis=abs(normalize(cross(dFdx(v),dFdy(v))));
     vec2 tc=axis.y>.65?v.xz:axis.z>axis.x?v.xy:v.zy;
     float grain=texture2D(vein,tc*.105).r;
     float chip=texture2D(vein,tc*.037).r;
     diffuseColor.rgb*=.431+.75*grain+.45*chip;
     if(abs(axis.y)>.95&&v.y<200.){
      vec2 line=abs(fract(tc*vec2(.21,.289))-.5);
      float lip=smoothstep(.477,.501,max(line.x,line.y));
      diffuseColor.rgb*=1.-.36*lip;
     }
     if(v.y<250.&&abs(axis.y)<.11&&abs(v.x)>67.){
      float slot=fract(tc.y*.341);
      float seam=fract(tc.x*.169+.5*mod(floor(tc.y*.341),2.));
      diffuseColor.rgb*=.72+.28*smoothstep(0.,.036,min(slot,seam));
     }
     `)
   }
  }
  o.customProgramCacheKey=()=>noisy?'ce_hewn':name==='磨金'?'ce_lit':'ce_paint'
  return o
 }
 const lattice=ornament('window'),mosaic=ornament(),silkMap=ornament('silk'),etch=ornament('wall')
 const gold=material('磨金',.338,.523)
 const jade=material('玉砌',.695,.052,{},true)
 const timber=material('髹漆',.492,.075)
 const shades=material('藻井',.57,.2,{vertexColors:true,side:T.DoubleSide},true)
 const mats={
  stone:jade,newel:jade,timber,column:timber,brass:gold,finial:gold,knop:gold,rib:gold,ring:gold,medallion:gold,
  small:material('镂金',.398,.291),
  dome:material('宫灯',.742,.014,{emissive:0xff6621,emissiveIntensity:.68}),
  door:material('槅窗',.615,.073,{map:lattice,emissiveMap:lattice,emissive:0xfba451,emissiveIntensity:.431}),
  relief:material('彩枋',.549,.327,{map:mosaic}),
  shutter:material('浮雕',.584,.211,{map:etch,bumpMap:etch,bumpScale:.756}),
  title:material('金榜',.403,.354,{map:ornament('title')})
 }
 const roofMat=material('金瓦',.38,.446,{map:tiles(),vertexColors:true,side:T.DoubleSide})
 roofMat.bumpMap=roofMat.map;roofMat.bumpScale=.512
 city.add(sheets.emit(roofMat,'GiltRoofs'),blocks.emit(shades,'StoneVaults'))
 for(let [id,items]of batches){
  // Sort once by a projected feature-size proxy. At distance the GPU
  // draws just a prefix of each instance buffer, with no per-frame upload.
  const radius=V()
  for(let e of items){
   radius.setFromMatrixScale(e[0])
   const {x,y,z}=radius,a=max(x,y,z)
   e.push(x+y+z-a-min(x,y,z)+.046*a)
  }
  items.sort((a,b)=>b[2]-a[2])
  const obj=new T.InstancedMesh(templates[id],mats[id],items.length)
  for(let i=0;i<items.length;i++){
   obj.setMatrixAt(i,items[i][0])
   obj.setColorAt(i,new T.Color(items[i][1]))
  }
  obj.name=id;obj.computeBoundingSphere()
  const where=id==='small'?near:['newel','rib','medallion'].includes(id)?middle:city
  where.add(obj)
  const cutoffs=id==='rib'||id==='brass'||id==='dome'?[0,.17,.42,.739]:[.46,.96,1.66,2.86]
  const counts=[items.length,...cutoffs.map(k=>items.reduce((n,e)=>n+Number(e[2]>=k),0))]
  detail.push({obj,counts,hi:templates[id],lo:coarse[id]||templates[id]})
 }
 // All silk panels share one index buffer and the same stitch pattern.
 const cloth=new T.BufferGeometry(),loops=7,rows=23
 const nodes=(loops+1)*(rows+1),xyz=new Float32Array(fabrics.length*nodes*3)
 const silkUV=[],silkIx=[]
 for(let i=0;i<fabrics.length;i++){
  for(let y=0;y<=rows;y++)for(let x=0;x<=loops;x++){
   silkUV.push(x/loops,1-y/rows)
   if(x<loops&&y<rows){
    const a=i*nodes+y*(loops+1)+x,b=a+loops+1
    silkIx.push(a,b,b+1,a,b+1,a+1)
   }
  }
 }
 cloth.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage))
 cloth.setAttribute('uv',new T.Float32BufferAttribute(silkUV,2));cloth.setIndex(silkIx)
 function stream(t,v){
  for(let i=0;i<fabrics.length;i++){
   const [x,y,z,w,h,a]=fabrics[i]
   const phase=sin(9.71*i)+t*1.256637
   const r=cos(a)
   for(let j=0;j<nodes;j++){
    const k=(i*nodes+j)*3,side=j%(loops+1)/loops-.5,f=floor(j/(loops+1))/rows
    const q=sin(phase-6*f+side*4.01),l=cos(phase*2-12*f+side*8.3)
    xyz[k]=x+w*side*r+f*f*w*v*(.834+.26*l+.153*q)
    xyz[k+1]=y-h*f+f*w*v*(.37+.16*q-.079*l)+w*max(f-.91,0)*(1-abs(side)*3)
    xyz[k+2]=z+r*w*((.08*f+.27*f*v*q+.188*v*f*l)+.091*sin(side*22+.64*q))
   }
  }
  cloth.attributes.position.needsUpdate=true;cloth.computeVertexNormals()
 }
 stream(0,.48)
 const banners=new T.Mesh(cloth,material('御风绛绡',.781,.055,{map:silkMap,side:T.DoubleSide}))
 banners.name='CrimsonSilks';city.add(banners)
 let previous=-3,stage=-1
 return (t,s,p,low,wx={})=>{
  const d=hypot(p.x-309,p.z+735,(p.y-245)*.71)
  city.visible=d<1610&&p.y>(city.visible?37:41)
  if(!city.visible)return
  const q=low?d*1.45:d
  near.visible=q<(near.visible?193:177)
  middle.visible=q<(middle.visible?386:362)
  // Do not swap mesh sets back and forth while hovering at a boundary.
  const levels=[127,211,344,504]
  let current=stage<0?0:stage
  while(current<4&&q>levels[current]+7)current++
  while(current>0&&q<levels[current-1]-7)current--
  if(stage!==current){
   stage=current
   for(let {obj,counts,hi,lo}of detail){
    obj.count=counts[stage]
    obj.geometry=stage<2?hi:lo
   }
  }
  fogScale.value=.923+max(0,d-529)*.0041+(wx.fog||0)*.15
  if(t-previous<(d<232&&!low?.033:.083)&&t>=previous)return
  previous=t;glint.value=t
  const cycle=1-cos((s?.time||0)/69)
  const shade=max(.07,cycle*.64,wx.dusk||0)
  const gleam=.862+.106*sin(t*2.1)+.031*sin(t*6.6)
  mats.dome.emissiveIntensity=(1+1.07*shade)*gleam
  mats.door.emissiveIntensity=(.242+.736*shade)*(.986+.067*sin(t*.923))
  roofMat.roughness=.382-.166*(wx.rain||0)
  roofMat.color.setRGB(1,1+.37*(wx.snow||0),1+.777*(wx.snow||0))
  gold.envMapIntensity=.416+.741*(wx.flash||0)
  if(d<454)stream(t,.625+(wx.wind||0)*.426)
 }
}

