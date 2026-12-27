// Coordinates in each realm are local. Terrain, the flight solver, and camera
// avoidance all use the same triangulated height field.
const {min,max,abs,sin,cos,hypot,floor,PI}=Math
const ease=t=>(t=max(0,min(1,t)),t*t*(3-2*t))
const names=[['龙宫潮珠','鲛人泪','珊瑚王印'],['地心灵髓','炉心余烬','玄冰髓'],['星枢残片','月轮残片','坠星残片']]
const sites=names.map(([name,a,b])=>[
 {x:0,y:13,z:-44,name},{x:-121,y:17,z:12,name:a},{x:123,y:11,z:-29,name:b}
])
export const planeSites=i=>sites[i]
export const planeGoal=i=>sites[i][0]
export const planeSpawn=i=>({x:0,y:13,z:124,yaw:0,pitch:i===1?.045:.073})
export const fieldSize=576,fieldStep=2
const n=fieldSize/fieldStep,grids=[]
function relief(i,x,z){
 const r=hypot(x,z),c=cos(z*.057)+.51*sin(z*.119+x*.02)
 const grit=sin(x*.186+c)*cos(z*.201)+sin(z*.41+x*.24)*.43+sin(x*1.076+z*.558)*.14
 let v=0
 if(i===0){
  v=2.8*sin(x*.063+c)+1.2*cos(z*.104)+2.8*cos(x*.044-z*.042)+grit*.49
 }else if(i===1){
  // Channels of liquid rock meander between the dry ledges.
  const lip=abs(abs(x+11*c)-42-12*cos(z*.044))
  v=2.1+2.75*sin(.068*x+c)+grit-14*(1-ease((lip-2)/12))
 }else{
  // Three bands of ancient causeway around the rift.
  const b=abs((r+16)%79-40)
  v=-38+(38+grit*.28)*ease((18-b)/5)+grit*.37
 }
 let d=min(max(abs(x)-11,z-146,-137-z),hypot(x,z+116)-55)
 for(const site of sites[i])d=min(d,hypot(x-site.x,z-site.z)-15)
 for(const [,a,b,w,,depth] of planeMonuments[i])d=min(d,max(abs(x-a)-w*.56,abs(z-b)-depth*.56))
 const rim=ease((r-202)/67)
 return v*ease(d/11)+rim*((i===2?31:102)+24*sin(x*.042-z*.073)+17*grit)
}
export function planeGrid(i){
 if(grids[i])return grids[i]
 const g=grids[i]=new Float32Array((n+1)**2)
 for(let k=0;k<g.length;k++)g[k]=relief(i,(k%(n+1)-n/2)*fieldStep,(floor(k/(n+1))-n/2)*fieldStep)
 return g
}
export function planeFloor(i,x,z){
 const g=planeGrid(i),u=max(0,min(n-.0001,x/fieldStep+n/2)),v=max(0,min(n-.0001,z/fieldStep+n/2))
 const a=floor(u),b=floor(v),k=a+b*(n+1),s=u-a,t=v-b
 // PlaneGeometry indices fan out from the lower-left and upper-right.
 return s+t<=1?g[k]*(1-s-t)+g[k+1]*s+g[k+n+1]*t:
  g[k+n+2]*(s+t-1)+g[k+1]*(1-t)+g[k+n+1]*(1-s)
}
export const planeCeiling=(i,x,z)=>i===0?126:i===1?115+9*sin(x*.072+z*.011)+8*cos(z*.084)+2*cos(.35*x-.22*z):Infinity

// [asset, x, z, width, height, depth, heading]. The bases sink slightly into
// the ground. A column reserves clearance for its winding dragon as well.
export const planeMonuments=[
 [
  ['GrandHall',0,-144,112,74,91,0],['Dragon',0,-84,46,74,30,0],
  ['Pillar',-36,49,12,62,12,.38],['Pillar',36,49,12,62,12,-.38],
  ['Pillar',-56,-68,10,55,10,.21],['Pillar',56,-68,10,55,10,-.21],
  ['Tide',-132,-22,24,41,25,.75],['Belfry',144,-65,35,59,36,-.59],
  ['Cloud_guardian',-92,112,42,36,35,1.9],['Spire',103,103,19,55,20,-1.75]
 ],[
  ['Cauldron',0,-106,73,66,65,0],['Atlas',-83,-109,47,91,41,.56],
  ['Atlas',85,-131,42,85,36,-.54],['WarDrum',-138,-18,26,36,16,.57],
  ['Seer',137,-60,25,78,19,-.54],['Spire',-93,92,17,53,17,2.18],
  ['Cloud_chime',104,100,38,39,35,-1.89]
 ],[
  ['Cloud_astrolabe',0,-112,84,87,83,0],['Sovereign',-95,-116,58,100,54,.82],
  ['Orrery',-145,0,34,42,30,1.27],['Cloud_sentinel',141,-60,30,79,29,-.66],
  ['Pillar',-46,60,13,41,13,.33],['Pillar',51,84,13,59,13,-.39],
  ['Pillar',72,-69,16,89,16,-.66],['Atlas',-96,118,34,59,29,2.55]
 ]
]
// Crag bases and mineral clusters are physical landmarks. Decoration stays
// within their footprints, leaving the central path unobstructed.
export const planeCrags=[0,1,2].map(i=>{
 const clumps=[]
 for(let j=0;j<65;j++){
  const a=j*PI*2/65,r=237+7*cos(j*32.1)
  clumps.push([r*sin(a),r*cos(a),10+6*abs(cos(1.68*j)),(i===2?24:57)+34*cos(j*2.39)**2])
 }
 for(const [x,z,r,h] of [[-21,78,6,12],[29,21,5,19],[-62,7,9,34],[66,-13,8,30],[-83,76,12,53],[111,52,13,39],[77,118,12,21],[-39,-125,8,26],[102,-106,13,64],[-168,80,21,66],[150,117,20,56],[-155,-99,21,79],[45,163,25,46],[-71,169,19,68]]){
  if(planeMonuments[i].some(([,a,b,w,,d])=>abs(a-x)<w*.6+r&&abs(b-z)<d*.6+r))continue
  clumps.push([x,z,r,h*(i===0?.72:1)])
 }
 return clumps
})
// The clear ceiling describes the stone shell. Hanging formations stop
// forward travel rather than snapping a rider to their lower tip.
export const stalactites=Array.from({length:94},(_,n)=>{
 const x=(n%2?1:-1)*(113+98*sin(n*32.45)),z=187*cos(n*24.39)
 const h=9+5*cos(n*9.17),r=h*(.2+.052*sin(n*19.48))
 return [x,planeCeiling(1,x,z)-h*.28,z,r,h]
})
export function planeHit(i,x,y,z){
 if(hypot(x,z)>244||y>planeCeiling(i,x,z)-2.6||y<planeFloor(i,x,z)-.08)return true
 if(i===1&&y>76)for(const [a,b,c,r,h] of stalactites){
  if(y>b-h*.5-2&&(x-a)**2+(z-c)**2<(r+.62)**2)return true
 }
 for(const [id,a,b,w,h,d,angle] of planeMonuments[i]){
  const dx=x-a,dz=z-b
  if(abs(dx)+abs(dz)>w+d+14)continue
  const c=cos(angle),s=sin(angle),pad=id==='Pillar'&&i===0?4.8:1
  if(abs(dx*c-dz*s)>w*.5+pad||abs(dx*s+dz*c)>d*.5+pad)continue
  if(y<planeFloor(i,a,b)+h+.65)return true
 }
 for(const [a,b,r,h] of planeCrags[i]){
  if((x-a)**2+(z-b)**2>(r+.86)**2)continue
  const base=planeFloor(i,a,b)
  if(y<base+h+.3||i===1&&hypot(a,b)>216&&y>97-h*.69)return true
 }
 return false
}
