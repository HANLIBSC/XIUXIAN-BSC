import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {residents} from '../../src/walker.ts'
import {persona} from '../../src/rites.js'
import {bindRider} from '../../src/rider.ts'
import {inner} from '../../src/inner'
function bytes(id){
 const e=document.getElementById(id),s=atob(e.textContent.trim())
 e.remove()
 return gunzipSync(Uint8Array.from(s,x=>x.charCodeAt(0))).buffer
}
const loader=new GLTFLoader(),models=new Map()
for(let e of Array.from(document.querySelectorAll('[data-jade]'))){
 const id=e.getAttribute('data-jade')
 const doc=await loader.parseAsync(bytes(e.id),'')
 for(let name of [id,id+'Low']){
  const ref=doc.scene.getObjectByName(name)
  if(ref)models.set(name,ref)
 }
}
for(let item of Array.from(document.querySelectorAll('[data-model]'))){
 const id=item.getAttribute('data-model')
 const data=Uint8Array.from(atob(item.textContent.trim()),x=>x.charCodeAt(0)).buffer
 const glb=await loader.parseAsync(data,'')
 for(const name of [id,id+'Low']){
  const m=glb.scene.getObjectByName(name);if(m)models.set(name,m)
 }
}
const stone=await new T.TextureLoader().loadAsync('data:image/png;base64,'+document.getElementById('relief').textContent.trim())
stone.flipY=false;stone.anisotropy=3;stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.needsUpdate=true
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
renderer.setSize(innerWidth,innerHeight);document.body.appendChild(renderer.domElement)
const room=new T.Scene();room.background=new T.Color(0x5d808a)
function softbox(x,y,z,w,h,strength,r=1,g=1,b=1){
 let light=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(r*strength,g*strength,b*strength),side:T.DoubleSide}))
 light.position.set(x,y,z);light.lookAt(0,0,0);room.add(light)
}
softbox(-1.3,2.5,1,4,1.1,3.91,1,.87,.63)
softbox(1.24,2,-.8,2.6,4.6,2.28,.76,.9,1)
softbox(-1.8,.6,-2.3,2.5,3,.24,.9,1,1.15)
softbox(0,-1,0,6,6,.107,.6,.96,.91)
softbox(1,.4,1.7,.94,5,3.22,1,.9,.74)
const pm=new T.PMREMGenerator(renderer),env=pm.fromScene(room,.025,.1,12)
const hall=inner(models,stone,env.texture),camera=new T.PerspectiveCamera(52,innerWidth/innerHeight,.076,2600)
const staff=residents(models,env.texture)
hall.scene.add(staff.root)
const actor=(await loader.parseAsync(bytes('human'),'')).scene.getObjectByName('Shen')
const rig=bindRider(actor.geometry,actor.material)
hall.scene.add(rig.mesh);rig.mesh.rotation.y=Math.PI;rig.mesh.material.envMap=env.texture;rig.mesh.material.envMapIntensity=.17
const scenes={
 walk:[.851,1.997,.816,.326,1.518,-6.214],
 braid:[1.292,2.2,4,.52,1.65,-2.5],
 way:[-.86,2.163,3.2,-.197,1.812,-4.02],
 sprint:[.98,1.77,6.14,.41,1.4,-.11],
 lead:[-.35,1.56,-5.65,.034,1.245,-8.9],
 host:[.26,1.69,-7.31,0,1.72,-8.95],
 bench:[4,1.62,-.2,1.89,1.26,-9],
 duo:[0,1.81,4.1,0,2.11,-9],
 stage:[0,1.89,10,0,4.114,-16],entry:[0,2.03,20.66,0,4.774,-10],
 altar:[1.106,1.75,1.78,0,4.326,-15.93],npc:[.39,1.65,-4.61,-.45,3.58,-14.19],
 wing:[3.455,1.575,-2.81,10.739,2.658,-8.917],
 desk:[9.58,1.581,7.481,11.91,1.024,5.42],high:[.28,1.91,4,.144,13.44,-2.221],
 asia:[-5.47,1.611,5.092,-.716,3.93,-10.05],
 forward:[.62,1.92,14.571,0,3.982,-11.74],
 post:[4.196,1.728,1.54,7.349,4.17,-4.774],back:[-1.7,1.72,7.2,.791,3.228,18.267],
 exit:[.536,1.98,15.353,-.051,2.02,23.662],close:[-2.116,1.675,-7.646,-.49,4.68,-18.344]
}
window.probe=([type,name,time=11])=>{
 const [x,y,z,a,b,c]=scenes[name]
 camera.position.set(x,y,z);camera.lookAt(a,b,c)
 rig.mesh.position.set(0,0,z-3.94)
 for(let j=0;j<117;j++)rig.update(time+j/60,1/60,.04,0,0,'walk',name==='sprint'?6.45:2.92,0)
 const place=persona(type);hall.tick(.03,time,place,camera.position,{})
 for(let i=0;i<24;i++)staff.tick(.04,time+i*.04,place,camera.position)
 renderer.render(hall.scene,camera)
 return [renderer.info.render.calls,renderer.info.render.triangles,renderer.info.memory.textures]
}
