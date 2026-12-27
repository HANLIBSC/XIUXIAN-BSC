import * as T from 'three'
import {bridge} from './land.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{cos,sin,PI}=Math
// Stone voussoirs, two covered watch posts and a shallow walkway follow the same span.
export function crossing(scene,object,glow,tex){
 const {x:cx,z:cz}=bridge,root=new T.Group()
 root.position.set(cx,0,cz);scene.add(root)
 const forms={timber:new T.BoxGeometry(),brick:new T.BoxGeometry(),ring:new T.CylinderGeometry(.5,.5,1,10),shade:new T.SphereGeometry(.5,14,8)}
 let parts={timber:[],brick:[],ring:[],shade:[]}
 const place=(type,x,y,z,w,h,d,c,a=0)=>{
  const m=new T.Matrix4().makeRotationZ(a);m.scale(V(w,h,d));m.setPosition(x,y,z)
  parts[type].push([m,new T.Color(c)])
 }
 const block=(...p)=>place('brick',...p),box=(...p)=>place('timber',...p)
 const jade=0x294442,ink=0x312d2b,brown=0x703525,gold=0xc28d43,stone=0x878780
 function line(fn,x,y,X,Y,z,w,d,c){
  fn((x+X)*.5,(y+Y)*.5,z,Math.hypot(X-x,Y-y)+.028,w,d,c,Math.atan2(Y-y,X-x))
 }
 function lamp(x,y,z,k){
  box(x,y-.24*k,z,.046,.51*k,.046,ink)
  place('shade',x,y-1.02*k,z,.92*k,1.16*k,.92*k,0xff6024)
  for(const a of [.47,1.58])place('ring',x,y-a*k,z,.57*k,.11*k,.57*k,gold)
  place('ring',x,y-1.82*k,z,.106*k,.52*k,.106*k,0x982107)
  glow(V(x+cx,y-1.06*k,z+cz),k*4.9,0xff9233,.53)
 }
 function deck(x){return 11.5+1.35*cos(x*PI/33)}
 for(let i=-55;i<55;i++){
  const x=i*.546,X=x+.546
  line(block,x,deck(x)-.297,X,deck(X)-.297,0,.635,5.07,i%2?0x7c7567:stone)
  for(const side of [-1,1]){
   line(box,x,deck(x)-.577,X,deck(X)-.577,side*2.56,.13,.119,gold)
   line(box,x,deck(x)-.176,X,deck(X)-.176,side*2.56,.26,.154,jade)
  }
 }
 for(let j=0;j<58;j++){
  const angle=PI*j/58,b=PI*(j+1)/58
  const x=-14.29*cos(angle),y=10.71*sin(angle),X=-14.29*cos(b),Y=10.71*sin(b)
  line(block,x,y,X,Y,0,1.12,4.78,[0x69675e,0x877e6f,0x726e63,0x807466][j%4])
  const h=deck((x+X)*.5)-(y+Y)*.5-.64
  block((x+X)*.5,(y+Y)*.5+h*.5,0,X-x+.098,h+.1,4.24,0x696860)
  for(const side of [-1,1]){
   line(box,x,y,X,Y,side*2.407,.21,.118,jade)
   line(box,x,y+.174,X,Y+.174,side*2.412,.053,.135,gold)
   if(j%5===1)place('ring',x,y,side*2.463,.147,.161,.149,gold)
  }
 }
 for(let sign of [-1,1]){
  for(const i of [0,1,2]){
   const x=sign*(16.43+i*5.13)
   block(x,4,0,5.21,13.03,4.95,i%2?0x716f6a:0x6b6863)
   for(const j of [-2.2,2.2])block(x+j,4.51,0,.44,12,5.37,0x8d8a7b)
   block(x,10.31,0,5.2,deck(x)*2-20.62,4.68,0x605b50)
   for(let h=0;h<8;h++)block(x,.35+h*1.21,0,5.24,.105,5.017,0x524e41)
   block(x,.63,0,5.41,.86,6.15,0x736c62)
   block(x,1.14,0,5.44,.249,6.22,0xb0a590)
   if(!i){
    const y=deck(x)
    block(x,y-.11,0,5.86,.36,5.84,stone)
    object('Lodge',x+cx,y+.1,cz,.574)
    for(let z of [-1,1])for(let k of [-1,1]){
     const u=x+k*2.12
     box(u,9.46,z*2.77,.145,4.46,.129,brown)
     box(u,11.47,z*3.04,.136,.135,1.64,gold)
     lamp(u,11.46,z*3.6,.89)
    }
   }
  }
  for(let i=-14;i<14;i++){
   const x=i*1.83,X=x+1.83,y=deck(x),Y=deck(X)
   if(Math.abs(x+.9)>13.55&&Math.abs(x+.9)<19.4)continue
   box(x,y+.78,sign*2.27,.168,1.76,.168,brown)
   box(x,y+1.63,sign*2.27,.232,.116,.232,gold)
   for(const t of [.22,.91,1.24])line(box,x,y+t,X,Y+t,sign*2.27,.13,.15,t===1.24?ink:brown)
   for(let j=1;j<6;j++)box(x+j*.305,deck(x+j*.305)+.57,sign*2.27,.06,.73,.077,brown)
   if(i%3===0&&i!==0)lamp(x,y-.567,sign*2.694,.66)
  }
 }
 for(const [type,g]of Object.entries(forms)){
  const stonework=type==='brick'
  const mat=type==='shade'?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:stonework?.75:.46,metalness:stonework?.01:.2})
  if(stonework)mat.onBeforeCompile=s=>{
   s.uniforms.relief={value:tex}
   s.vertexShader='varying vec3 arch;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\narch=(instanceMatrix*vec4(position,1.)).xyz;')
   s.fragmentShader='uniform sampler2D relief;varying vec3 arch;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=arch.xy+.7*arch.z;float k=texture2D(relief,p*.123).b;
   diffuseColor.rgb*=.21+k*1.19;
   diffuseColor.rgb*=.65+.35*smoothstep(.01,2.11,arch.y);`)
  }
  const a=parts[type],mesh=new T.InstancedMesh(g,mat,a.length)
  a.forEach(([m,c],j)=>{mesh.setMatrixAt(j,m);mesh.setColorAt(j,c)})
  root.add(mesh)
 }
}
