import {fracture,islandBlock} from './crag.js'
export {keel} from './crag.js'
import {sectStyle,islandStyle} from './sectstyle.js'

// Local coordinates from the heart of the province. All layouts keep the
// imperial stairway, the ceremonial landing and the army's muster lane.
const {PI,abs,max,min,hypot,cos,sin}=Math
const plans=new Map()
// Aspect limits of the low-detail game assets, including the scale clamp
// in wilderness.model. Hiding a roof LOD cannot change its blocking volume.
const profile={
 GrandHall:[.83,.816],Hall:[.773,.777],Monastery:[.967,.816],Vault:[.884,.448],
 Atlas:[2.21,.663],Spire:[3.29,.816],Pillar:[3.98,.786],Tower:[1.89,1],
 Belfry:[1.89,.816],Cauldron:[1.24,.784],TitanArch:[1.82,.4],Sovereign:[1.95,.816],
 Cloud_guardian:[1.03,.742],WarDrum:[1.51,.455],Dragon:[2.32,.392],Orrery:[1.49,.66],Lion:[2.5,.816],Bell:[1.05,.816]
}
export function precinct(m,state={owner:1,sectStyle:0}){
 const key=m.id+'|'+state.owner+'|'+state.sectStyle
 if(plans.has(key))return plans.get(key)
 const style=sectStyle(state),terrain=islandStyle(style),{kind,sign,variation,seed}=terrain
 const buildings=[],pads=[],spans=[]
 const spread=variation*12-6,lift=(seed>>>12)%19-9,rank=(seed>>>3)%3
 // Deck dimensions are also used by the flight solver. Each deck has enough
 // unoccupied stone in front of the building for an unobstructed approach.
 function mount(id,x,y,z,w,h,dia,rot=0,depth=dia){
  const [ratio,breadth]=profile[id]
  const b={id,x,y,z,w,h:min(h,w*ratio),d:w*breadth,rotation:rot}
  buildings.push(b)
  if(dia)pads.push({x,y,z,w:dia,d:depth})
  return b
 }
 const [hall,width,height]=[
  ['GrandHall',174,118],['Hall',160,84],['GrandHall',183,104],
  ['Monastery',143,135],['Vault',178,138],['GrandHall',156,101],
  ['Monastery',148,112],['GrandHall',157,92]
 ][style.kind]
 const w=width+spread*.8,depth=w*profile[hall][1]
 mount(hall,0,255,-85-depth/2,w,height+lift*.44,w+8,0,depth+4)
 const arch=kind===0
 if(arch)mount('TitanArch',0,220,-5,126,184,0)
 const twins=[
  ['Spire',53,165],['Bell',36,36],['Tower',48,89],
  ['Orrery',46,62],['Belfry',48,88],['Dragon',54,118],
  ['Belfry',39,67],['Dragon',46,94]
 ][style.kind]
 const front=[
  ['Pillar',14,48],['Cauldron',49,54],['Lion',37,67],
  ['Pillar',21,77],['Bell',41,39],['WarDrum',50,67],
  ['Bell',37,37],['Lion',35,66]
 ][style.kind]
 const wing=[
  ['Tower',36,68],['Monastery',62,47],['Belfry',59,116],
  ['Spire',50,161],['Hall',75,54],['Tower',52,94],
  ['Tower',39,72],['Belfry',58,89]
 ][style.kind]
 // Span the lower entrance with a landing. Leave the centreline
 // and the full width of the first step clear for an arriving rider.
 // Bend only the side paths. The centre stair remains continuous.
 function link(x,z,u,v,h,delta=0){
  const d=hypot(u-x,v-z),bend=[.14,.34,.09,.32,.22,.24][kind]*min(d,61)
  const n=d<13?1:kind===2?3:6
  let X=x,Z=z,Y=h
  for(let i=1;i<=n;i++){
   const t=i/n
   const curve=bend*(kind===4||kind===3?sin(2*PI*t):sin(PI*t))
   const px=x+(u-x)*t+(v-z)*curve/d*sign,pz=z+(v-z)*t-(u-x)*curve/d*sign,py=h+delta*t
   spans.push([X,Z,px,pz,Y,py-Y])
   X=px;Z=pz;Y=py
  }
 }
 const landing=[30,58,51,47,58,40,49,43][style.kind]
 pads.push({x:0,y:219.86,z:22,w:landing,d:33,threshold:true})
 for(const s of [-1,1]){
  const lead=s===sign
  const dx=lead?spread:-spread
  if(arch)pads.push({x:39*s,y:220,z:-5,w:36,d:43})
  // A pair of dedicated forecourts frames the procession. In open courts
  // the flanks replace the old giant arch, exposing the hall seen from Y.
  const x=s*([132,91,99,80,99,82,101,112][style.kind]+dx),y=220+(lead?[8,-14,18,16,-8,12]:[-5,8,18,-9,-8,12])[kind]
  const z=[20,lead?56:-17,-26,lead?26:-12,lead?58:-14,37,36,lead?61:-19][style.kind]+dx*1.21
  const a=mount(twins[0],x,y,z,twins[1]+dx*.43,twins[2]+(lead?lift:0),twins[1]+9,-s*.22)
  if(arch)link(s*49,-5,x-s*(a.w*.5+1),z,219.89,y-220)
  if(!arch)link(s*(landing/2-1),23,x-s*(a.w*.5+3),z,219.84,y-220)
  else link(s*14.5,11,s*24,11,219.82)
  const dx2=s*([156,151,158,177,171,153][kind]+dx),z2=[-148,-138,-160,-139,-133,-156][kind]+(lead?lift:0)
  const tier=(lead?[20,-11,0,23,6,-13]:[20,4,0,-22,6,14])[kind]
  const b=mount(wing[0],dx2,255+tier,z2,wing[1]+(lead?rank*2:0),wing[2],wing[1]+11,-s*.18)
  link(s*(w*.5+2),z2,dx2-s*(b.w*.5+3),z2,254.92,tier)
  const x3=s*([103,146,102,140,161,135,129,151][style.kind]-dx),z3=[135,126,86,116,130,134][kind]+dx*1.2
  mount(front[0],x3,[198,185,225,257,196,244][kind]+(lead?lift:0),z3,front[1],front[2],front[1]+8,-s*.46)
 }
 // Offset the landmark along a diagonal to keep its silhouette readable
 // beside the main processional axis and leave the opposite side open.
 const variant=style.id<=4?0:(seed>>>17)%3
 const emblem=[
  [['Atlas',65,142],['Spire',61,183],['Dragon',66,144]],
  [['Hall',80,49],['Cauldron',73,84],['Bell',65,59]],
  [['Tower',60,110],['Sovereign',60,115],['Monastery',61,58]],
  [['Sovereign',81,154],['Orrery',80,113],['Belfry',62,102]],
  [['Monastery',76,66],['Vault',81,56],['Tower',57,98]],
  [['Spire',55,177],['Atlas',65,127],['Dragon',78,142]],
  [['Sovereign',72,130],['Bell',76,71],['Tower',59,103]],
  [['Cloud_guardian',73,57],['Dragon',62,119],['Lion',61,109]]
 ][style.kind][variant]
 mount(emblem[0],sign*(203+spread*.5),[232,199,214,250,202,239][kind]+lift,([-65,-20,2,-13,0,-14][kind])+spread*.45,emblem[1],emblem[2],emblem[1]+7,-sign*.61)
 for(const pad of pads){
  pad.roots=fracture(pad,terrain)
  pad.bottom=pad.y-2-max(...pad.roots.map(b=>b.h))
 }
 const r={buildings,pads,spans}
 if(plans.size>=128)plans.delete(plans.keys().next().value)
 plans.set(key,r)
 return r
}
// Level-three satellite cities keep their ground walls, but only a
// ruling seat raises a court. Preserve the historic player landings.
export const isRoyal=(m,state,seat=state?.isSeat)=>!!state?.owner&&(state.palace||state.city===3&&seat!==false||['2,0','0,2','-2,0','0,-3'].includes(m.id))
export function districtHeight(x,z,active){
 if(!active)return 0
 const az=abs(z)
 if(abs(x+52)<3.4&&az>2.55&&az<11.8)return 17.6
 if(abs(x+59)<1.85&&abs(az-6.5)<1.95)return 5.3
 if(abs(x+26)<2.5&&abs(az-6.3)<2.6)return 4.8
 if(abs(x-41)<2.8&&abs(az-6.4)<2.6)return 11
 if(abs(x-23)<2.8&&abs(az-6.2)<2.4)return 4.8
 if(abs(x+9)<2.1&&abs(z-7)<2.1)return 5.7
 return 0
}
// The central steps are 136 treads spanning 90 units. The short sloped
// transition on the last third of a tread keeps the chase camera continuous.
export function stairTop(m,z){
 const n=(6+m.z-z)*136/90,k=Math.floor(n)
 return m.base+220+(k+.5+max(0,(n-k-.66)/.34))*35/136+.095
}
export function palaceBlock(m,state,x,y,z,r=.38,h=2.08){
 const u=x-m.x,v=z-m.z,a=y-m.base,top=a+h
 if(!state?.owner)return false
 if(abs(u+52)<3.7+r&&abs(v)<12+r&&a<17.4&&top>5.56)return true
 if(top<90||a>448||abs(u)>264||abs(v)>266||!isRoyal(m,state))return false
 const {buildings,pads,spans}=precinct(m,state)
 for(const b of buildings){
  if(top<=b.y||a>b.y+b.h)continue
  const X=u-b.x,Z=v-b.z,c=cos(b.rotation),s=sin(b.rotation)
  const dx=abs(X*c-Z*s),dz=abs(X*s+Z*c)
  if(dx>b.w*.51+r||dz>b.d*.51+r)continue
  const t=max(0,top-b.y)
  if(b.id==='TitanArch'){
   const gap=t>b.h*.57?0:t>b.h*.49?12.7:15.7
   if(dx+r>=gap&&dx<b.w*(a-b.y>105?.505:.446)+r)return true
  }else if(b.id==='GrandHall'){
   if(dx<(.51-.145*(a-b.y)/b.h)*b.w+r)return true
  }else if(b.id==='Spire'||b.id==='Tower'){
   if(hypot(dx,dz)<r+b.w*(.516-.20*max(0,(a-b.y)/b.h)))return true
  }else return true
 }
 for(const p of pads)if(islandBlock(p,u,v,top,a,r))return true
 if(abs(u)<13+r&&v<6+r&&v> -84-r){
  const deck=220+min(1,max(0,(6-v)/90))*35
  if(top>deck-4&&a<deck+(abs(u)>11?2.3:.58))return true
 }
 for(const [x1,z1,x2,z2,deck,rise] of spans){
  const dx=x2-x1,dz=z2-z1,t=min(1,max(0,((u-x1)*dx+(v-z1)*dz)/(dx*dx+dz*dz)))
  const plane=deck+rise*t
  if(a>plane+2.5||top<plane-4.5)continue
  if(hypot(u-x1-t*dx,v-z1-t*dz)<4.4+r)return true
 }
 return false
}

