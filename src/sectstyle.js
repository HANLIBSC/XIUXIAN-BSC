// The lineage owns its architecture. Climate and location only affect how
// a particular settlement occupies the site. No sequence or discovery order.
const traditions=[
 ['剑宗',0x223d60,0x54444a,0xcddcde,0xe5ece7,0x75e1f0,'Tower',18,29,['Spire','Hall','Bell','Tower']],
 ['丹阁',0x30796a,0x925437,0xe0d1ab,0xe9be72,0xacd970,'Monastery',27,21,['Hall','Bell','Monastery','Hall']],
 ['道院',0x7a4823,0x542f23,0xaca18c,0xefab48,0xe26539,'GrandHall',28,21,['GrandHall','Vault','Hall','Bell']],
 ['玄门',0x583c6c,0x423249,0xded8ed,0xe9dcc4,0xba8be2,'Spire',12,30,['Tower','Monastery','Spire','Hall']],
 ['仙盟',0x147283,0x9b3726,0xf0dbb5,0xffcf58,0xf88044,'Hall',28,21,['Hall','GrandHall','Monastery','Tower']],
 ['剑派',0x302b36,0x862c25,0x867778,0xcb8450,0xe03c20,'Vault',26,22,['Tower','Vault','Bell','Hall']],
 ['禅寺',0xb17a24,0x63372a,0xffebc3,0xeebe66,0xffd483,'Bell',20,18,['Hall','Bell','Tower','Monastery']],
 ['灵谷',0x19493f,0x624735,0xbeceaa,0xd6ab63,0x46d9ab,'Belfry',15,26,['Belfry','Monastery','Hall','Spire']]
]
function mix(n){
 n=Math.imul(n^n>>>16,0x7feb352d);n=Math.imul(n^n>>>15,0x846ca68b)
 return (n^n>>>16)>>>0
}
// The two new orders inherit tested island profiles. Keep their own
// palette, model choices and seed across collision and garden rendering.
export function islandStyle(style){
 return style.kind<6?style:{...style,kind:style.kind===6?1:4}
}
const atlas=new Map()
export function sectStyle(state){
 const id=state?.owner||0
 const kind=Number.isInteger(state?.sectStyle)&&traditions[state.sectStyle]?state.sectStyle:(id?mix(id)%6:0)
 const key=id+':'+kind
 if(atlas.has(key))return atlas.get(key)
 const seed=mix(id^Math.imul(kind+1,131)),variation=mix(seed+29)/4294967296
 const [name,roof,wood,stone,gold,accent,sanctum,width,height,houses]=traditions[kind]
 const hue=(a,b,t)=>[16,8,0].reduce((v,k)=>v+(Math.round((a>>k&255)*(1-t)+(b>>k&255)*t)<<k),0)
 const profile=Object.freeze({id,kind,name,seed,variation,sign:seed&1?-1:1,roof:hue(roof,accent,variation*.29),
  wood:hue(wood,accent,.16*mix(seed+6)/4294967296),stone,gold,accent,sanctum,width,height,houses})
 if(atlas.size>=384)atlas.delete(atlas.keys().next().value)
 atlas.set(key,profile)
 return profile
}
// Each family builds outward in a different order around the street.
// Empty lots stay gardens until the settlement really has enough households.
const courts=[
 [0,1,4,5,2,3,6,7,8,9,10],[8,5,7,2,3,10,6,4,0,9,1],
 [2,3,6,7,0,1,4,5,8,9,10],[4,1,7,8,2,9,5,0,3,10,6],
 [6,7,8,9,10,0,1,2,3,4,5],[0,3,4,7,10,1,2,5,6,8,9],
 [8,9,10,0,1,4,5,6,7,2,3],[6,3,9,4,1,7,10,2,5,0,8]
]
const lots=[[-24,-18],[24,-18],[-41,-18],[41,-18],[-25,-37],[25,-37],
 [-37,21],[37,21],[0,35],[-20,35],[20,35]]
const plans=new Map()
export function housePlan(p,state){
 const style=sectStyle(state)
 const key=p.id+'|'+style.id+'|'+style.kind
 if(plans.has(key))return plans.get(key)
 const local=mix(Math.imul(p.i,7823)^Math.imul(p.j,17111)^style.seed)
 const r=k=>mix(local+Math.imul(k+9,524287))/4294967296
 const {kind,sign}=style
 const plots=[]
 function add(x,z,w,name,h,rot=0){
  const ratio={Tower:1.89,Belfry:1.89,Monastery:.967,Hall:.773,GrandHall:.83,Spire:3.29,Bell:1.05,Vault:.884}[name]
  plots.push({x:p.x+x,z:p.z+z,w,name,h:Math.min(h,w*ratio),rot,depth:w*(name==='Tower'?1:name==='Vault'?.448:name==='Hall'?.777:.816)})
 }
 if(style.id)add(0,-26,style.width,style.sanctum,style.height)
 else add(0,-26,22,p.kind===1?'Tower':p.kind===2?'Monastery':'Hall',p.kind===1?39:19)
 for(const [j,index] of courts[style.id?kind:p.kind].entries()){
  const [u,v]=lots[index],s=Math.sign(u)*sign
  const name=style.id?style.houses[(j+(style.seed>>>3)%4)%4]:['Hall','Bell','Monastery','Tower'][(index+p.kind)%4]
  const outer=index===2||index===3||index===6||index===7
  const curve=(kind===1||kind===3||kind===7)
  const x=u*sign+(r(index)-.5)*(outer?2:2.4)
  const z=v+(r(index+16)-.5)*2+(index<=1?1:outer?Math.sign(v)*2:0)+(index===8&&curve?4:0)
  const height=name==='Spire'?20:name==='Tower'||name==='Belfry'?15:10
  const width=(name==='Spire'?6:outer?9:index<2?8.3:10)+r(index+30)*1.8
  const angle=(z>0?Math.PI:0)+s*(z>0?1:-1)*(curve?.22+style.variation*.23:.03+style.variation*.09)
  add(x,z,width,name,height*(.84+.13*r(53+j)),angle)
 }
 if(plans.size>=216)plans.delete(plans.keys().next().value)
 plans.set(key,plots)
 return plots
}

// Outlying courts retain the founder's style, including after the house ends.
// Model, initial width, initial height, and preferred approach to the town.
export const workshops=[
 ['试剑塔','Tower',5.4,9.4,1],
 ['百草庐','Monastery',7.1,6.6,3],
 ['护城钟楼','Belfry',5.1,8.7,0],
 ['观星阁','Spire',3.5,10.2,2],
 ['行商会馆','Hall',7.4,5.6,0],
 ['铸剑坊','Vault',7.4,6.4,1],
 ['听钟禅院','Bell',7.2,6.7,3],
 ['灵兽台','Lion',4.6,8.2,2]
]
