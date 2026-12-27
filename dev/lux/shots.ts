import {createView} from '../../src/view'
import {fresh,origin} from '../../src/world.js'
import {visibleWorld,newWorld} from '../../src/society.js'
import {flight} from '../../src/flight'
import {plan} from '../../src/geography.js'
import {stairTop} from '../../src/monuments.js'
import {approachPoint} from '../../src/rooms.js'
async function run(){
 const canvas=document.getElementById('ocean') as HTMLCanvasElement
 let seed=21199
 Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const view=await createView(canvas) as any
 document.body.className='unframed';document.getElementById('loading').remove()
 const sim=flight(()=>{}),p=sim.p,s=fresh(),w=newWorld(),m=plan(2,0)
 const pose=(x,y,z,yaw=0,pitch=.073)=>({x:m.x+x,z:m.z+z,y:m.base+y,yaw,pitch,overlook:true})
 const arch=pose(0,299,251),gate=pose(-72,3.7,0,-Math.PI/2,.07)
 const loc={
  sky:arch, gate, lane:pose(-45,2.5,0,-Math.PI/2,.013), high:pose(-59,446,116,-.335,-.37), god:pose(-65,253,136,.31,.21),
  stair:{...pose(0,0,-39,0,.21),y:stairTop(m,m.z-39),walk:true}, side:pose(67,273,121,.52,-.026),altar:pose(3,269,-38,.06,.34),
  valley:origin(),bridge:{x:-4,y:5.3,z:116,yaw:-.018,pitch:.052}, green:{x:-8,y:37,z:128,yaw:-.13,pitch:-.16},
  river:{x:0,y:17,z:58,yaw:-.08,pitch:.06},hall:approachPoint(0),street:{x:283,y:150,z:-340,yaw:-.01,pitch:.2},
  cliff:pose(-237,71,114,-1.42,-.19),face:{...arch,orbit:Math.PI},chamber:{x:0,z:3,y:0,yaw:0,pitch:.039,walk:true,room:0},
  twilight:arch,rain:gate,shade:{...gate,x:m.x-55},night:gate, snow:{x:309,y:151,z:-381,yaw:0,pitch:.05},fog:gate
 }
 window.shot=async (id,low,measure)=>{
  const {scene,renderer,camera}=view
  const [tm,weather]=({rain:[155,2],night:[207,0],twilight:[91,1],snow:[45,4],fog:[30,5]})[id]||[8,0]
  s.time=tm;s.weather=weather;s.gate={}
  const obj=loc[id]
  if(!obj)throw Error(id)
  sim.spawn(obj);p.orbit=obj.orbit??Math.PI;p.zoom=6.38
  s.frontier=visibleWorld(w,p)
  view.quality(low)
  function draw(dt){view.draw(dt,p,s,id==='face'?'portrait':'fly',[],null)}
  draw(.26)
  for(let i=0;i<21;i++)draw(i<3?1.68:.01666667)
  const gl=renderer.getContext()
  const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  sync();let t=performance.now()
  if(measure)for(let j=0;j<16;j++)draw(1/60)
  sync()
  if(location.hash==='#stats'){
   const list={},fn=renderer.renderBufferDirect
   renderer.renderBufferDirect=function(cam,sc,geo,mat,o,group){
    let a=(geo?.index?.count||geo.attributes.position.count||0)/3*(o.isInstancedMesh?o.count:1),n=o,code=o.name||''
    while(n.parent&&n.parent!==scene){n=n.parent;if(n.name)code=n.name}
    code=(cam.isOrthographicCamera?'cast ':'lit ')+(code||mat.name||geo.type)+(o.isInstancedMesh?' I':'')
    list[code]=(list[code]||0)+a
    return fn.apply(this,arguments)
   }
   draw(.016);renderer.renderBufferDirect=fn
   console.log('cost',id,JSON.stringify(Object.entries(list).sort((a,b)=>b[1]-a[1]).slice(0,15)))
  }
  const error=gl.getError()
  if(error||gl.isContextLost())throw Error('WebGL '+error+' in '+id)
  const ms=measure?(performance.now()-t)/16:0
  let casters=0,receivers=0,rl=[],maps=0
  scene.traverseVisible(o=>{if(o.isMesh&&o.castShadow)casters++;if(o.isMesh&&o.receiveShadow)receivers++;if((o.isDirectionalLight||o.isSunLight))rl.push([o.intensity,o.castShadow,!!o.shadow.map]);if(o.isMesh&&o.material.metalnessMap)maps++})
  return {frame:canvas.toDataURL().split(',')[1],metrics:{id,width:canvas.width,height:canvas.height,ms:Math.round(ms*10)/10,casters,receivers,maps,rl,draws:renderer.info.render.calls,tris:renderer.info.render.triangles,cam:camera.position.toArray()}}
 }
}
run().catch(e=>{console.error(e.stack);window.failed=e.message})

