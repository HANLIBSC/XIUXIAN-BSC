import * as T from 'three'
import {MeshBVH} from 'three-mesh-bvh'
import {halls,local,facing} from './rooms.js'

// The original height map cannot represent a tunnel under a bridge, the
// underside of a roof or the open span between two buildings. Use a stable
// collision mesh independent of the visible LOD and of the cloud passes.
export function skySolids(scene){
 scene.updateMatrixWorld(true)
 const instances=[],shapes=new Map(),m=new T.Matrix4(),tmp=new T.Vector3(),size=new T.Vector3()
 const verts=[],faces=[]
 const simpleColumn=new T.CylinderGeometry(.5,.5,1,8)
 function geometry(src,transform){
  const v=src.attributes.position,idx=src.index?.array,offset=verts.length/3
  for(let j=0;j<v.count;j++){
   tmp.fromBufferAttribute(v,j).applyMatrix4(transform)
   verts.push(tmp.x,tmp.y,tmp.z)
  }
  if(idx)for(let j=0;j<idx.length;j++)faces.push(idx[j]+offset)
  else for(let j=0;j<v.count;j++)faces.push(j+offset)
 }
 function add(src,matrix,h=null){
  if(!shapes.has(src))shapes.set(src,new MeshBVH(src,{indirect:true}))
  const scale=size.setFromMatrixScale(matrix)
  const width=Math.min(scale.x,scale.y,scale.z)
  if(width<1e-5)return
  const box=shapes.get(src).getBoundingBox(new T.Box3()).applyMatrix4(matrix)
  instances.push({bvh:shapes.get(src),inv:matrix.clone().invert(),width,box,h})
 }
 for(const title of ['太微宫','白玉天衢','太初道场','承天阙','镇山神剑','星衡别阙']){
  const root=scene.getObjectByName(title)
  if(!root)continue
  root.traverse(o=>{
   if(!o.isMesh||o.material?.transparent)return
   const g=o.geometry
   if(title==='星衡别阙'){if(o.userData.fixed)add(g,o.matrixWorld);return}
   if(/^(Hall|Tower|Vault|Pillar|Lion|Gate|Bell|Monastery|Sovereign|Belfry)Low$/.test(o.name)){
    const origin=o.parent.parent.getWorldPosition(tmp)
    if(title==='镇山神剑')o.parent.getWorldPosition(origin)
    const h=halls.find(h=>Math.hypot(h.x-origin.x,h.z-origin.z)<.13)
    add(g,o.matrixWorld,h)
    return
   }
   if(!o.isInstancedMesh){
    if(o.name==='GiltRoofs'||o.name==='StoneVaults'||(title==='白玉天衢'&&o.parent===root&&g.attributes.position.count>36)||
     (title==='镇山神剑'&&g.type==='BufferGeometry'&&g.attributes.position.count>150&&!o.name.includes('铭')&&!o.name.includes('祈风')))add(g,o.matrixWorld)
    return
   }
   const box=g.type==='BoxGeometry',column=g.type==='CylinderGeometry'
   if(!box&&!column)return
   if(!g.boundingBox)g.computeBoundingBox()
   const dim=g.boundingBox.getSize(new T.Vector3())
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,m);m.premultiply(o.matrixWorld)
    size.setFromMatrixScale(m).multiply(dim)
    if(Math.max(size.x,size.y,size.z)<1.5||size.x*size.y*size.z<.48)continue
    if(box)geometry(g,m)
    else {
     const centre=g.boundingBox.getCenter(tmp)
     m.setPosition(centre.applyMatrix4(m));m.scale(dim)
     geometry(simpleColumn,m)
    }
   }
  })
 }
 // Doorways are drawn lazily, so build their structural faces from the
 // shared hall dimensions even when the corresponding door hasn't loaded.
 const cube=new T.BoxGeometry(),dim=new T.Vector3()
 for(const h of halls){
  const H=h.climb,W=h.half,U=h.size,step=h.run/h.steps
  const part=(u,y,v,w,b,d)=>{
   const point=facing(h,u,v)
   m.makeRotationY(h.angle).scale(dim.set(w,b,d)).setPosition(point.x,h.y+y,point.z)
   geometry(cube,m)
  }
  part(0,-.8,h.dist*.5,W*2+4,1.69,h.dist+5.8)
  const arch=U*5.68
  part(0,H+arch*.5,-1.21,W*2+.8,arch,.63)
  part(0,H+arch+.47*U,-.14,W*2+5*U,U,3.29)
  for(const s of [-1,1]){
   part(s*(W+.42*U),H+arch*.5,.54,.75*U,arch,.75*U)
   if(h.width>24)part(s*(W+2.1),.346,h.run+.64,2.98,1.04,2.92)
  }
  for(let i=0;i<h.steps;i++){
   const v=(i+.5)*step,y=H*(1-i/h.steps)
   part(0,y*.5,v,W*2+2,y+.119,step)
   for(const s of [-1,1])part(s*(W+.79),y+.45,v,.5,i%4?.59:1.83,step)
  }
 }
 if(verts.length){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces)
  add(g,new T.Matrix4())
 }
 const broad=new T.Box3(),line=new T.Line3(),range=new T.Box3()
 const ray=new T.Ray(),from=new T.Vector3(),to=new T.Vector3(),vec=new T.Vector3()
 let radius=0
 const callbacks={
  intersectsBounds:box=>box.intersectsBox(range),
  intersectsTriangle:triangle=>triangle.closestPointToSegment(line)<radius
 }
 function exempt(h,a,b){
  // The original closed GLB has an opening cut by the door shader.
  if(!h)return false
  const {u,v}=local(h,a)
  return Math.abs(u)<h.half+1.17&&v>-.65&&Math.min(a.y,b.y)<h.y+h.climb+h.size*5.56
 }
 function capsule(a,b,r){
  broad.min.copy(a).min(b);broad.max.copy(a).max(b);broad.expandByScalar(r)
  for(const mesh of instances){
   if(!mesh.box.intersectsBox(broad)||exempt(mesh.h,a,b))continue
   const {inv,bvh,width}=mesh
   line.start.copy(a).applyMatrix4(inv)
   line.end.copy(b).applyMatrix4(inv)
   radius=r/width
   range.min.copy(line.start).min(line.end);range.max.copy(line.start).max(line.end);range.expandByScalar(radius)
   if(bvh.shapecast(callbacks))return true
  }
  return false
 }
 function bladeHit(x,y,z,sx,sy,sz,length){
  from.set(x-sx*length,y-sy*length,z-sz*length)
  to.set(x+sx*length,y+sy*length,z+sz*length)
  return capsule(from,to,.19)
 }
 // When turning in a confined space only the exposed part of the magic
 // blade can extend. Movement still tests the entire available length.
 function reach(x,y,z,sx,sy,sz){
  if(y>690||y<29||!bladeHit(x,y,z,sx,sy,sz,2.355))return 1
  let l=0,r=1
  for(let i=0;i<7;i++){
   const f=(l+r)*.5
   if(bladeHit(x,y,z,sx,sy,sz,2.355*f))r=f
   else l=f
  }
  return l
 }
 function hit(x,y,z,yaw,blade=true,feet=false,scale=1){
  if(y>690||y<29)return false
  from.set(x,y+(feet?.54:.17),z);to.set(x,y+1.79,z)
  if(capsule(from,to,.395))return true
  if(!blade)return false
  return bladeHit(x,y,z,Math.sin(yaw),0,Math.cos(yaw),2.355*scale)
 }
 // First surface on the entire camera boom, even with a roof between two
 // otherwise valid endpoints. Disallow the boom from crossing the player.
 function fraction(a,b){
  if(a.y>700||a.y<29)return 1
  broad.min.copy(a).min(b);broad.max.copy(a).max(b)
  let factor=1
  const worldDistance=a.distanceTo(b)
  if(worldDistance<.001)return 1
  for(const mesh of instances){
   if(!mesh.box.intersectsBox(broad)||exempt(mesh.h,a,b))continue
   ray.origin.copy(a).applyMatrix4(mesh.inv)
   vec.copy(b).applyMatrix4(mesh.inv).sub(ray.origin)
   const distance=vec.length()
   ray.direction.copy(vec).normalize()
   const wall=mesh.bvh.raycastFirst(ray,T.DoubleSide,0,distance*factor)
   if(wall)factor=Math.max(.0,wall.distance/distance-.38/worldDistance)
  }
  return factor
 }
 function ahead(x,y,z,sx,sz,distance){
  from.set(x,y+.94,z)
  to.set(x+sx*distance,y+.94,z+sz*distance)
  return fraction(from,to)*distance
 }
 return {hit,fraction,reach,ahead,count:instances.length}
}

