// For vertices on a collapsed UV edge compute a stable perpendicular.
// Exporters otherwise write an all-zero tangent on these isolated points.
import {Vector3} from 'three'
export function bakedFrame(g){
 if(!g.attributes.tangent)g.computeTangents()
 const {tangent:t,normal:n}=g.attributes
 const axis=new Vector3(),perp=new Vector3()
 for(let i=0;i<t.count;i++){
  perp.set(t.getX(i),t.getY(i),t.getZ(i))
  if(perp.lengthSq()>.99999)continue
  axis.fromBufferAttribute(n,i)
  if(Math.abs(axis.x)>.85)perp.set(0,1,0)
  else perp.set(1,0,0)
  perp.cross(axis).normalize()
  t.setXYZW(i,perp.x,perp.y,perp.z,1)
 }
}
