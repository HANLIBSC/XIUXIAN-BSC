import {vapour} from './vapour'
import {crossing} from './causeway'
import * as T from 'three'
import {hills,buildings,sites,clamp} from './land.js'
const {sin,cos,sqrt,pow}=Math,TAU=2*Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
import {cliffs} from './valley'
import {forest} from './forest'
export function terrain(scene,part,glow,tex){
 const highlands=cliffs(scene,tex),trees=forest(scene,highlands.trees,tex)
 const root=new T.Group();scene.add(root)
 const deco=new T.Group();scene.add(deco)
 function object(tag,x,y,z,s=1,rot=0){
  const node=part(tag)
  node.scale.setScalar(s);node.position.set(x,y,z);node.rotation.y=rot
  deco.add(node);return node
 }
 crossing(scene,object,glow,tex)
 const build=buildings.map(([x,y,z,k,kind,a])=>object(y>120&&k<1?kind+'Far':kind,x,y,z,k,a))
 sites.forEach(({x,z},i)=>{
  if(i===7)object('Deck',94.5,80.21,-129.43,1.11,-.074)
  else if(i===13)object('Deck',309,141.79,-357,1.46)
  else if(i!==8&&i<9)object('Deck',x,.38,z,.72)
 })
 const sail=object('Vessel',-9,0,19,.81,.8)
 const mill=object('Mill',-69,3,-72,1,Math.PI*.4)
 const lampGlow=sites.map(s=>glow(V(s.x,s.y,s.z),6,0xffbd58,.7))
 const mist=vapour(scene,tex)
 return (t,st)=>{
  mill.rotation.z=t*.34;sail.position.y=Math.sin(t)*.092;sail.rotation.z=.048*Math.sin(t*.86);sail.position.z=20+sin(t*.14)*5
  mist(t,1-Math.cos((st.time||0)/69))
  highlands.tick(1-Math.cos((st.time||0)/69));trees(t)
  build[2].visible=!!st.sect
  lampGlow[1].visible=!!st.gate
 }
}
