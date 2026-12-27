// Use the full game camera/lighting pipeline. Frame changes are measured in
// world space so moving the camera doesn't count crossing a tile as flicker.
import * as T from 'three'
import {createView} from '../../src/view'
import {fresh} from '../../src/world.js'
import {visibleWorld,newWorld} from '../../src/society.js'
import {flight} from '../../src/flight'
async function run(){
 const canvas=document.getElementById('ocean') as HTMLCanvasElement
 let seed=21199
 Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const view=await createView(canvas) as any
 const {renderer,scene,camera}=view
 document.body.className='unframed';document.getElementById('loading').remove()
 const sim=flight(()=>{}),p=sim.p,s=fresh(),world=newWorld()
 const gl=renderer.getContext()
 const stone=new T.Scene()
 const m=new T.Matrix4(),size=new T.Vector3(),pos=new T.Vector3(),c=new T.Color()
 const caps=[],cores=[]
 // Side faces must still occlude the core when viewed at a grazing angle.
 // Mark them green, like the background. Black indicates exposed support tops.
 const faces=new T.BoxGeometry()
 const idMat=new T.ShaderMaterial({
  vertexShader:`varying vec3 face;
   void main() {
    face=normal.y>.99?instanceColor:vec3(0.,1.,0.);
    vec4 mvPosition=instanceMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*(modelViewMatrix*mvPosition);
   }`,
  fragmentShader:'varying vec3 face; void main(){gl_FragColor=vec4(face,1.);}'
 })
 const idMesh=new T.InstancedMesh(faces,idMat,120)
 const top=new T.Color(0xffffff),dark=new T.Color(0x000000)
 let count=0
 for(const o of scene.getObjectByName('太微宫').children){
  if(!o.isInstancedMesh||o.geometry.type!=='BoxGeometry')continue
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,m)
   size.setFromMatrixScale(m);pos.setFromMatrixPosition(m)
   if(size.x<12||size.z<9)continue
   o.getColorAt(i,c)
   let isCap=Math.abs(size.y-.36)<.0001,core=size.y>=3.6&&c.getHex()===0x27434b
   if(!isCap&&!core)continue
   ;(isCap?caps:cores).push([pos.x,pos.y+size.y/2,pos.z,size.x,size.z,pos.y-size.y/2])
   idMesh.setMatrixAt(count,m);idMesh.setColorAt(count,isCap?top:dark);count++
  }
 }
 idMesh.count=count;stone.add(idMesh);stone.background=new T.Color(0x00ff00)
 const loc={
  east:[347,216,-143,-1.62,-.675],central:[300,212,-232,-.039,-.202],
  west:[271,221,-139,1.62,-.684],gate:[309,160,-263,0,-.134],
  lowpass:[413,146,-154,-.075,-.25],drift:[284,194,-286,-.13,-.208],
  high:[302,318,-183,-.03,-.46]
 }
 window.shot=async (id,low)=>{
  const [x,y,z,yaw,pitch]=loc[id]
  s.time=8;s.weather=0;s.gate={}
  sim.spawn({x,y,z,yaw,pitch})
  s.frontier=visibleWorld(world,p)
  view.quality(low)
  const draw=dt=>view.draw(dt,p,s,'fly',[],null)
  draw(.26);for(let i=0;i<6;i++)draw(i<3?1.68:1/60)
  const w=canvas.width,h=canvas.height,buf=new Uint8Array(w*h*4)
  const color=[],switches=[],gap=[],poses=[]
  let prev,frame='',end='',mask=''
  const n=18
  const pixels=new Uint8Array(w*h*4)
  // Grid stays away from railing, bridge landing, the tower and the player.
  const coords=[],probe=new T.Vector3()
  const side=x<300?-1:1
  if(['east','west'].includes(id))for(let u=-10;u<=10;u+=.32)for(let v=9.3;v<12.8;v+=.22)
   coords.push([309+side*(168+u),138,-163+v])
  for(let i=0;i<n;i++){
   const f=i/(n-1)
   if(id==='central'||id==='drift'){p.y=y+Math.sin(f*5)*.14;p.yaw=yaw+f*.004}
   else {p.x=x+f*4.2*side;p.y=y-f*3;p.z=z-f*2.8;p.pitch=pitch-.008*f}
   draw(1/30)
   poses.push([...camera.position.toArray(),...camera.quaternion.toArray()])
   if(i===0)frame=canvas.toDataURL().split(',')[1]
   if(i===n-1)end=canvas.toDataURL().split(',')[1]
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   if(coords.length){
    const row=[]
    for(const pt of coords){
     probe.set(...pt).project(camera)
     const a=Math.floor((probe.x+1)*.5*w),b=Math.floor((probe.y+1)*.5*h)
     if(a<0||a>=w||b<0||b>=h||probe.z>=1)continue
     const k=(a+b*w)*4
     row.push((pixels[k]+pixels[k+1]+pixels[k+2])/3)
    }
    if(prev&&row.length===prev.length)switches.push(row.filter((v,j)=>Math.abs(v-prev[j])>42).length)
    color.push([row.length,Math.round(row.reduce((n,v)=>n+v,0)/row.length),row.filter(v=>v<131).length])
    prev=row
   }
   renderer.render(stone,camera)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf)
   let ink=0,marble=0
   for(let k=0;k<buf.length;k+=4){
    if(buf[k+1]<32)ink++
    if(buf[k]>230)marble++
   }
   gap.push([ink,marble])
   if(i===0)mask=canvas.toDataURL().split(',')[1]
  }
  const error=gl.getError()
  if(error||gl.isContextLost())throw Error('WebGL '+error+' in '+id)
  return {frame,end,mask,metrics:{id,w,h,n,low,caps,cores,gap,color,switches,poses}}
 }
}
run().catch(e=>{console.error(e.stack);window.failed=e.message})
