import {profiles} from './valleyProfiles.js'
import {spineHeight} from './spine.js'
import {regionAt,carve,obstruction} from './wonders.js'
import {workHeight} from './works.js'
import {housePlan} from './sectstyle.js'
import {districtHeight,palaceBlock,isRoyal,stairTop} from './monuments.js'
export function bridgeDeck(x,z,atlas,r=0){
 const roads=atlas?.guild?.roads
 if(!roads)return 0
 for(const b of roads){
  const u=x-b.x,v=z-b.z,along=u*b.dx+v*b.dz
  if(along>=-5-r&&along<=b.len*b.stage/8+5+r&&abs(v*b.dx-u*b.dz)<=5.1+r)return b.y
 }
 return 0
}
export function skyStep(x,y,z,atlas){
 const bridge=bridgeDeck(x,z,atlas)
 if(bridge&&y>bridge-1.6)return bridge
 const m=province(x,z)
 if(!m||!isRoyal(m,holdings(atlas,m.id))||abs(x-m.x)>10.32||z-m.z< -78||z-m.z>37.4)return 0
 if(z-m.z>=6)return y>m.base+215?m.base+219.93:0
 return y>m.base+215?stairTop(m,z):0
}
function holdings(atlas,id){
 const r=atlas?.cells?.[id]
 if(!r?.owner||r.sectStyle!=null)return r
 const g=atlas.dynasty?.groups?.[r.owner]
 return g?{...r,sectStyle:g.style,isSeat:g.seat===id}:r
}
export function highBlock(x,y,z,atlas,r=.38,h=2.08){
 const deck=bridgeDeck(x,z,atlas,r)
 if(deck&&y<deck-.04&&y+h>deck-2.2)return true
 const m=province(x,z)
 if(!m)return false
 return obstruction(regionAt(x,z),x,y,z,r)||hitsCrag(m,x,y,z,r)||palaceBlock(m,holdings(atlas,m.id),x,y,z,r,h)
}
// Coordinates here are world coordinates. No camera- or visit-order entropy.
export const span=640, spacing=8, side=span/spacing
export const heart={west:-568,east:850,north:-1410,south:530}
export const outlying=(x,z)=>Math.max(heart.west-x,x-heart.east,heart.north-z,z-heart.south)
// Locate a tile using a local remainder. Adding .5 to a huge
// quotient first can round a point just short of an edge into its neighbour.
export const cell=x=>{
 const i=Math.floor(x/span)
 return x-i*span>=span/2?i+1:i
}
export const code=(i,j)=>i+','+j
export const boundsOfWild=(i,j)=>i<=-2||i>=2||j<=-3||j>=2
export const types=[
 {land:'烟雨竹海',water:83,fertility:86,relief:142,tree:0x23654d,leaf:0x97b552,turf:0x568159,cliff:0x536366,peak:0xa5afa0},
 {land:'霜原雪岭',water:49,fertility:36,relief:195,tree:0x315369,leaf:0xb8d4d8,turf:0x758e8a,cliff:0x687689,peak:0xe6eff6},
 {land:'赤焰火山',water:29,fertility:39,relief:174,tree:0x752c22,leaf:0xe25819,turf:0x8c5034,cliff:0x503f44,peak:0xc96739},
 {land:'桃源花谷',water:78,fertility:89,relief:121,tree:0x396847,leaf:0xf893a4,turf:0x789157,cliff:0x756572,peak:0xeabeb2},
 {land:'流金沙海',water:21,fertility:31,relief:114,tree:0x546630,leaf:0xd59124,turf:0xc8975c,cliff:0xa86640,peak:0xeac28a},
 {land:'丹枫群峰',water:67,fertility:72,relief:161,tree:0x29443d,leaf:0xc1390c,turf:0x7c8337,cliff:0x66554d,peak:0xb69565}
]
const {floor,hypot,imul,max,min,abs,cos,sin}=Math
export const clamp01=x=>min(1,max(0,x))
const ease=x=>x*x*(3-2*x)
export const smooth=(a,b,x)=>ease(clamp01((x-a)/(b-a)))
export function randomAt(x,z,k=0){
 let n=imul(x,1597334677)^imul(z,3812015801)^imul(k+257,2113935321)
 // imul discards the high bits. Preserve every original 32-bit seed while
 // distinguishing otherwise identical continents a full word apart.
 if(x>2147483647||x< -2147483648)n^=imul(floor((x+2147483648)/4294967296),0x51ed270b)
 if(z>2147483647||z< -2147483648)n^=imul(floor((z+2147483648)/4294967296),0x68bc21eb)
 n=imul(n^(n>>>16),0x7feb352d)
 n=imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}
export function noise(x,z,k){
 const i=floor(x),j=floor(z),u=ease(x-i),v=ease(z-j)
 return (1-v)*((1-u)*randomAt(i,j,k)+u*randomAt(i+1,j,k))+v*((1-u)*randomAt(i,j+1,k)+u*randomAt(i+1,j+1,k))
}
const plans=new Map()
const first='青紫灵碧凤星丹古玄千万九翠长云金鹤玉流望明落浮荒昆栖天离月海白夜寒飞'
const last='岚竹阙衡野渊梧光台沙树谷山川羽丘霄风雪阳微照鹿归泽松冥华泉陵隐月鸿潇'
const starts={'2,0':[3,'桃源洲'],'-2,0':[4,'流金沙洲'],'0,2':[5,'丹霞洲'],'0,-3':[1,'千雪洲']}
export function plan(i,j){
 const id=code(i,j)
 if(plans.has(id))return plans.get(id)
 const rnd=k=>randomAt(i,j,k)
 const kind=starts[id]?.[0]??floor(rnd(6)*types.length)
 const climate=types[kind]
 const name=starts[id]?.[1]??first[floor(rnd(11)*first.length)]+last[floor(rnd(12)*last.length)]+'洲'
 // Far from the four starting routes, connected patches of exposed
 // headland have no founding village. Existing save records take priority.
 const wild=max(abs(i),abs(j))>=9&&noise(i*.37,j*.37,292)>.638
 const angle=rnd(1)*6.283
 const p={i,j,id,name,kind,climate,wild,x:i*span+floor(rnd(2)*121)-60,z:j*span+floor(rnd(3)*121)-60,
  angle,C:cos(angle),S:sin(angle),a:240+rnd(4)*171,b:213+rnd(5)*123,
  base:12+floor(rnd(7)*28),spine:rnd(8)*68+116,rich:rnd(9),offset:rnd(10)*800,active:boundsOfWild(i,j)}
 if(plans.size>=768)plans.delete(plans.keys().next().value)
 plans.set(id,p)
 return p
}
export function province(x,z){
 const p=plan(cell(x),cell(z))
 return p.active?p:null
}
export function adjacent(p){
 return [[1,0],[0,1],[-1,0],[0,-1]].map(([i,j])=>plan(p.i+i,p.j+j)).filter(a=>a.active)
}
// Drawing and movement always use the same owner's plan.
export const plots=housePlan
export function structures(p,state){
 if(!state||!state.people&&!state.houses)return 0
 return min(plots(p,state).length,1+(state.houses||0))
}
// A shared plan for wall faces and actual movement clearance. Leave four
// avenues through the fortifications, even when a city grows around a rider.
const defenses=[[]]
for(let level=1;level<=3;level++){
 const parts=[],top=2.45+level*1.44
 for(let k=0;k<8;k++){
  const a=k*Math.PI/4,S=sin(a),C=cos(a)
  const piece=(u,w,h,depth,kind)=>parts.push({x:S*58+C*u,z:C*58-S*u,w,h,d:depth,a,C,S,kind})
  if(k%2)piece(0,48.4,top,2.7,'wall')
  else for(const sign of [-1,1]){
   piece(18.65*sign,11.05,top,2.7,'wall')
   if(level>=2)piece(sign*17.6,6.1,top+(level===2?7:13),6.1,'tower')
  }
 }
 defenses.push(parts)
}
export function ramparts(level){return defenses[level]||defenses[0]}
export function wallParts(level,raising){
 if(!raising?.stage)return ramparts(level)
 const n=raising.stage*8/3
 return ramparts(raising.level).filter(b=>b.a*4/Math.PI<n).concat(ramparts(level).filter(b=>b.a*4/Math.PI>=n))
}
export function stoneHeight(x,z,level,raising=null){
 if(!level&&!raising||max(abs(x),abs(z))<37||max(abs(x),abs(z))>63)return 0
 let top=0
 for(const b of wallParts(level,raising)){
  const u=x-b.x,v=z-b.z
  if(abs(b.C*u-b.S*v)<b.w*.5+.33&&abs(b.S*u+b.C*v)<b.d*.5+.33)top=max(top,b.h+.46)
 }
 return top
}

export function roofAt(x,z,atlas){
 const p=province(x,z)
 if(!p||abs(x-p.x)>81||abs(z-p.z)>74)return 0
 const state=holdings(atlas,p.id)
 const works=workHeight(state,x-p.x,z-p.z);if(works)return p.base+works
 const district=districtHeight(x-p.x,z-p.z,state?.owner)
 if(district)return p.base+district
 const wall=stoneHeight(x-p.x,z-p.z,state?.city,state?.raising)
 if(wall)return p.base+wall
 const list=plots(p,state),n=structures(p,state)
 for(let i=0;i<n;i++){
  const b=list[i]
  const dx=x-b.x,dz=z-b.z,c=cos(b.rot),s=sin(b.rot)
  if(abs(dx*c-dz*s)<b.w*.5+.44&&abs(dz*c+dx*s)<b.depth*.5+.44)return p.base+b.h+.13
 }
 return 0
}
// The land is a continuous elevation field, evaluated globally even on
// shared tile edges. Warped coastal shelves blend across neighbouring charts.
function elevation(x,z,neighbours){
 const edge=outlying(x,z)
 if(edge<12)return -12
 const twist=(noise(x/175,z/175,110)-.5)*89
 const fold=(noise(x/139,z/139,111)-.5)*72
 const broad=noise(x/126,z/126,122),mid=noise(x/52,z/52,123)
 const rock=noise(x/21,z/21,124)
 const grain=noise(x/10,z/10,125)
 const rough=(mid-.5)*.35+(rock-.5)*.22+(grain-.5)*.11
 let h=-34,base=0,town=0
 for(const p of neighbours){
  const dx=x-p.x,dz=z-p.z
  if(abs(dx)>620||abs(dz)>620)continue
  const distance=hypot(dx,dz)
  // Most villages straddle an open, winding valley with a high ridge on
  // one flank and a low pass on the other. Avoid concentric crater walls.
  if(distance<248){
   const meander=sin(dx*.021+p.angle)*18*smooth(55,146,abs(dx))
   const throat=1-smooth(28,100,abs(dz-meander))
   const open=throat*(1-smooth(114,244,distance))*(.57+.41*smooth(-90,60,dx))
   const apron=(1-smooth(90,129,abs(dx)))*(1-smooth(21,43,abs(dz)))
   const blend=max(apron,open,1-smooth(68,164+23*sin(p.angle),distance))
   if(blend>town){base=p.base;town=blend}
  }
  const a=(dx+twist)*p.C+(dz+fold)*p.S,b=(dz+fold)*p.C-(dx+twist)*p.S
  const coast=hypot(a/p.a,b/p.b)
  if(coast>1.47)continue
  const shelf=1-coast+(broad-.5)*.39+rough*.48
  const ridge=abs(b+.29*a+sin(a*.021+p.offset)*31)-p.spine
  const spine=max(0,1-abs(ridge)*.009)
  // Interlocking fault planes break up the former smooth cones. A
  // broader divide and gentler gullies keep the valley flanks continuous.
  const sharp=1-abs(2*broad-1)
  const fault=noise((a+.24*b)/76,(b-.12*a)/34,116)
  const ribs=1-abs(2*fault-1)
  const bank=noise((a+.2*b)/27,(b-.09*a)/78,119)
  let crown=spine**1.14*(.40+.35*sharp+.18*ribs+.13*bank)+.155*sharp+.086*ribs+rough*.73
  if(p.kind===2){
   const r=hypot(a-97,b+115)
   crown+=.69*max(0,1-abs(r-54)/84)
  }
  if(p.kind===4)crown=crown*.51+.12*(1+sin((a+fold)*.066))
  let y=13+min(1,shelf*1.9)*23+min(0,shelf)*100+rough*30
  // Reuse the harbour's actual triangulated hill country. Its native
  // height samples are well inside the chart margin, with the province's
  // own rotation, shoreline and village footprint determining the blend.
  const foothills=spineHeight(a*.77+62*p.S,b*.84-95*p.C)
  const relief=max(0,crown)*p.climate.relief*(.7+p.rich*.44)
  y+=smooth(-.03,.34,shelf)*(relief*(p.kind===1?.64:p.kind===4?.66:.47)+foothills*(p.kind===4?.32:1.25))
  // A meandering tidal channel, kept clear of the village plateau.
  const channel=abs(b-105-36*sin(a*.023+p.offset))
  if(p.kind!==4)y-=(max(0,y)+5)*(1-smooth(4,49,channel))*smooth(78,142,distance)
  h=max(h,y)
 }
 return -12+smooth(12,117,edge)*(12+h*(1-town)+base*town)
}
const grids=new Map()
export function grid(i,j){
 const id=code(i,j)
 if(grids.has(id))return grids.get(id)
 const x0=i*span-span/2,z0=j*span-span/2
 const nearby=[]
 for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){
  const p=plan(u,v)
  if(p.active)nearby.push(p)
 }
 const heights=new Float32Array((side+1)**2)
 if(!nearby.length)heights.fill(-12)
 else for(let b=0,k=0;b<=side;b++)for(let a=0;a<=side;a++,k++)
   {
   const x=x0+a*spacing,z=z0+b*spacing
   heights[k]=carve(regionAt(x,z),x,z,elevation(x,z,nearby))
  }
 if(grids.size>=84)grids.delete(grids.keys().next().value)
 grids.set(id,heights)
 return heights
}
export function rawHeight(x,z){
 const i=cell(x),j=cell(z),g=grid(i,j)
 const a=(x-i*span+span/2)/spacing,b=(z-j*span+span/2)/spacing
 const u=min(side-1,floor(a)),v=min(side-1,floor(b)),s=a-u,t=b-v,k=v*(side+1)+u
 return s+t<=1?g[k]*(1-s-t)+g[k+1]*s+g[k+side+1]*t:g[k+1]*(1-t)+g[k+side+1]*(1-s)+g[k+side+2]*(s+t-1)
}
export const coastHeight=(x,z)=>max(0,rawHeight(x,z))
export function overlook(p){
 const x=p.x-81,z=p.z+12
 let y=p.base+26
 for(let j=-1;j<6;j++)y=max(y,coastHeight(x+j*10,z)+9)
 return {x,z,y,yaw:-Math.PI/2,pitch:-.155,room:null,walk:false,hidden:false,port:null,overlook:true}
}


// Choose jointed stone along exposed slope breaks. A province has the same
// outcrops when approached from any direction and after cache eviction.
import {hitTitan} from './hitTitan.js'
const rockCache=new Map()
export function crags(p){
 const cached=rockCache.get(p.id)
 if(cached)return cached
 const places=[]
 if(rockCache.size>=72)rockCache.delete(rockCache.keys().next().value)
 rockCache.set(p.id,places)
 if(!p.active)return places
 const heights=grid(p.i,p.j),n=side+1,xx=p.i*span,zz=p.j*span
 const candidates=[]
 // Rank by local prominence and exposed height rather than latitude.
 for(let j=5;j<side-4;j+=2)for(let i=5;i<side-4;i+=2){
  const k=i+n*j,y=heights[k]
  if(y<39)continue
  const x=xx+i*spacing-span/2,z=zz+j*spacing-span/2
  if(hypot(x-p.x,z-p.z)<133||outlying(x,z)<119)continue
  const q=regionAt(x,z)
  if(q&&hypot(x-q.x,z-q.z)<369)continue
  const dx=heights[k+2]-heights[k-2],dz=heights[k+2*n]-heights[k-2*n]
  const slope=hypot(dx,dz)/32
  const crest=y-(heights[k+3]+heights[k-3]+heights[k+3*n]+heights[k-3*n])*.25
  if(crest<1.8||slope<.31&&crest<7)continue
  const score=(.47*crest+.16*y+14*min(slope,2.9))*(.56+.66*randomAt(x,z,912))
  candidates.push({x,z,y,dx,dz,slope,score})
 }
 candidates.sort((a,b)=>b.score-a.score)
 for(const a of candidates){
  if(places.length>=11)break
  const {x,z,y,dx,dz}=a,rand=i=>randomAt(x,z,1301+i)
  // Long direction is local Z. Seat each foot well below the downslope
  // face so a player looking up does not see a flat underside.
  const key=rand(0),chip=key>.90
  const shape=key<.20?'pass':key<.46?'grove':key<.77?'bank':''
  const id=shape?'valley_'+shape:chip?'bedrock':'escarp'
  const [sx,crest,sz]=shape?profiles[shape].size:chip?[.808,.735,1]:[.515,.3662,1]
  const w=shape?108+rand(1)*62:chip?42+rand(1)*36:57+rand(1)*45
  const d=shape?w*(.80+rand(2)*.40):68+rand(2)*49
  const angle=Math.atan2(dz,-dx)+(rand(4)-.5)*.78+(rand(5)<.5?Math.PI:0)
  const C=cos(angle),S=sin(angle)
  const rad=hypot(w*sx,d*sz)*.5+2
  if(max(abs(x-xx),abs(z-zz))+rad>319||hypot(x-p.x,z-p.z)-rad<111)continue
  if(places.some(b=>hypot(x-b.x,z-b.z)<.69*(b.rad+rad)))continue
  // Bury the full skirt so a sea cliff does not present a suspended base.
  const bottom=shape?max(-15,y-1.17*w*crest):-16
  const cap=y+(shape?rad*(.16+.30*rand(3)):rad*.041)
  if(!shape&&cap>107||shape&&cap>187)continue
  const h=(cap-bottom)/crest
  // Reject spots where a skirt would hang out over a drop. Retain the
  // original height-to-width ratios of the Southern Valley meshes.
  if(shape&&bottom>0)continue
  places.push({id,shape,x,y:bottom,z,w,h,d,angle,C,S,rad,cap,unit:min(w,h,d),tint:.78+rand(6)*.32})
 }
 return places
}
export function hitsCrag(p,x,y,z,pad=.38){
 if(!p||y>590||hypot(x-p.x,z-p.z)<109)return false
 for(const o of crags(p)){
  const a=x-o.x,b=z-o.z
  if(abs(a)>o.rad+pad||abs(b)>o.rad+pad||y>o.cap+pad||y<o.y-pad)continue
  if(hitTitan(o.id,(a*o.C-b*o.S)/o.w,(y-o.y)/o.h,(b*o.C+a*o.S)/o.d,pad/o.unit))return true
 }
 return false
}
