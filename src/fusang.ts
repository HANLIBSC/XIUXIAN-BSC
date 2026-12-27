import * as T from 'three'

const {PI,sin,cos,sqrt,pow,min,max,abs}=Math,TAU=2*PI
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const out=(a,r,y)=>V(sin(a)*r,y,cos(a)*r)
const up=V(0,1,0)

// A spray of individual pointed leaves, with gaps through which the next
// layer of foliage is visible. White values carry the local light variation.
function leaflet(random){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=768
 const ctx=canvas.getContext('2d')
 const r=(a,b)=>a+(b-a)*random()
 ctx.lineCap='round'
 function spray(x,y,a,len,depth){
  const X=x+len*cos(a),Y=y+len*sin(a)
  ctx.strokeStyle='#4a382a'
  ctx.lineWidth=1+depth*1.35
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(X-len*.37*cos(a+.26),Y-len*.37*sin(a+.26),X,Y);ctx.stroke()
  if(depth){
   for(let n=-1;n<=1;n++)spray(X,Y,a+n*.68+r(-.36,.36),len*r(.52,.79),depth-1)
   return
  }
  const sun=r(.62,1)
  for(let k=0;k<16;k++){
   const tilt=a+r(-1.65,1.65),dx=cos(tilt),dy=sin(tilt),d=r(-23,27)
   const u=X+dx*d+r(-13,13),v=Y+dy*d+r(-13,13),h=r(13,40),w=r(.24,.58)*h
   const c=min(255,Math.floor(sun*(k<6?r(81,165):r(185,317))))
   ctx.fillStyle='rgb('+c+','+c+','+c+')'
   ctx.beginPath();ctx.moveTo(u,v)
   ctx.quadraticCurveTo(u+h*.32*dx+w*dy,v+h*.32*dy-w*dx,u+h*dx,v+h*dy)
   ctx.quadraticCurveTo(u+h*.56*dx-w*.83*dy,v+h*.56*dy+w*.83*dx,u,v)
   ctx.fill()
   if(k>8){
    ctx.strokeStyle='#fff8cf80';ctx.lineWidth=.92
    ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(u+h*.81*dx,v+h*.81*dy);ctx.stroke()
   }
  }
 }
 for(let n=0;n<10;n++)spray(384,396,n*TAU/10+r(-.18,.18),r(62,115),3)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
// Stable surface sampling keeps windblown sprays attached to the actual
// forked branches, including limbs at the back that cannot be seen on entry.
export function sacredTree({root,titan,animate}){
 let seed=9865223
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const r=(a,b)=>a+(b-a)*rand()
 const clock={value:0},cards=[],temp=new T.Object3D()
 const verts=titan.geometry.attributes.position
 const candidates=[],v=V(),tips=[]
 for(let i=0;i<verts.count;i+=3){
  v.fromBufferAttribute(verts,i)
  const radius=Math.hypot(v.x+.025,v.z)
  const weight=radius+v.y*.42
  if(v.y<.392||weight<.48||radius<.1&&v.y<.78)continue
  candidates.push({anchor:v.clone().applyMatrix4(titan.matrix),weight:weight+r(-.082,.082)})
 }
 candidates.sort((a,b)=>b.weight-a.weight)
 for(const {anchor} of candidates){
  const spacing=r(24,40)
  if(tips.some(p=>anchor.distanceToSquared(p)<spacing*spacing))continue
  tips.push(anchor)
  if(tips.length>=262)break
 }
 const palette=[0xffba39,0xffd754,0xff912c,0xeb6823,0xd44619,0xf78c29,0xffc944]
 for(const p of tips){
  const high=p.y/530
  const large=r(31,64)
  const hue=new T.Color(palette[Math.floor(rand()*palette.length)])
  const dir=V(p.x-11,0,p.z+63).normalize()
  const groups=3+Math.floor(rand()*5)
  for(let j=0;j<groups;j++){
   const a=j*2.41,push=j?large*r(.25,.77):0
   const centre=p.clone().addScaledVector(dir,push*.46)
   centre.add(V(push*sin(a),r(-6,13)+push*.15,push*cos(a)))
   const shade=hue.clone().lerp(new T.Color(palette[Math.floor(rand()*palette.length)]),r(.17,.67))
   if(high<.67&&rand()<.38)shade.lerp(new T.Color(0x627333),r(.44,.94))
   const extent=r(.49,.92)*large
   for(let z=0;z<19;z++){
    const a=z*2.39996,dy=r(-.8,.97),rad=sqrt(1-dy*dy)*r(.22,.73)
    const w=extent*r(.63,1.26)
    temp.position.copy(centre).add(V(sin(a)*rad*extent,dy*extent*.32,cos(a)*rad*extent))
    temp.rotation.set(r(-1.45,1.45),a+r(-.45,.45),r(-.6,.6),'YXZ')
    temp.scale.set(w,w*r(.49,.88),w)
    temp.updateMatrix()
    cards.push([temp.matrix.clone(),shade.clone().multiplyScalar((.51+.26*dy+.37*high)*r(.81,1.41))])
   }
  }
 }
 const foliage=new T.MeshLambertMaterial({map:leaflet(rand),side:T.DoubleSide,alphaTest:.29,alphaToCoverage:true,emissive:0x321003})
 foliage.onBeforeCompile=s=>{
  s.uniforms.branchTime=clock
  s.vertexShader='uniform float branchTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float phase=branchTime*1.17+dot(instanceMatrix[3].xyz,vec3(.081,.025,.097));
   transformed.z+=.073*(sin(phase)+.28*sin(phase*3.12))*dot(position.xy,position.xy);
   transformed.y+=.038*cos(phase*.76)*position.x;`)
 }
 const geo=new T.PlaneGeometry(1,1,2,2),points=geo.attributes.position
 for(let j=0;j<points.count;j++)points.setZ(j,.23-.39*points.getX(j)**2-.4*points.getY(j)**2)
 geo.computeVertexNormals()
 const crowns=new T.InstancedMesh(geo,foliage,cards.length)
 cards.forEach(([matrix,c],j)=>{crowns.setMatrixAt(j,matrix);crowns.setColorAt(j,c)})
 crowns.name='扶桑 · 金乌照叶';crowns.computeBoundingSphere();root.add(crowns)
 animate.push(t=>{clock.value=t})
}
