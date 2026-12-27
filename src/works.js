import {sectStyle,workshops} from './sectstyle.js'
import {plan,rawHeight} from './geography.js'

// Keep the four approach lanes clear and leave space between compounds.
// These offsets are relative to the town, never the current render origin.
const sites=[[-72,-18,'西北坡'],[72,-18,'东北坡'],[72,18,'东南坡'],[-72,18,'西南坡']]
const {abs,min,max}=Math
const styleOf=a=>sectStyle({owner:a.owner,sectStyle:a.kind})
const caption=a=>sites[a.site][2]+(a.relic?'山门遗碑':workshops[a.kind][0])
const active=a=>a.ruined==null
const live=r=>(r.outposts||[]).filter(active)
function chooseSite(r,g,p,threat){
 const style=sectStyle({owner:g.id,sectStyle:g.style})
 const preferred=workshops[style.kind][4]
 let best=-Infinity,index=-1
 const latest=r.outposts?.filter(a=>!active(a)).sort((a,b)=>b.ruined-a.ruined)[0]
 for(let i=0;i<sites.length;i++){
  const old=r.outposts?.find(a=>a.site===i)
  // Keep the newest evidence, even on a repeatedly conquered coast.
  if(old&&(active(old)||old===latest))continue
  const [x,z]=sites[i]
  const wind=(x*p.C+z*p.S)/74
  const road=(r.trade?2.1:.35)*(x<0?1:0)
  const reserve=(r.water<50?1:.2)*(z>0?1:0)
  const flank=threat?(x*threat.x+z*threat.z)/40:0
  const merit=(preferred===i?1.25:0)+road+reserve+flank+wind*(style.kind===1?-1:1)
    +((style.seed>>>(i*7))&127)/140-(old?5:0)
  if(merit>best){best=merit;index=i}
 }
 return index
}
function register(r,a,t,kind,text){
 a.changed=t
 r.buildRev=(r.buildRev||0)+1
 return {kind,text,title:caption(a),owner:a.owner}
}
function start(g,site,t){
 const style=sectStyle({owner:g.id,sectStyle:g.style})
 return {owner:g.id,name:g.name,kind:style.kind,site,born:t,level:0}
}

// The town already paid for these supplies. Recover offcuts from its own
// construction and assign a portion of city maintenance to the outer lots.
// A separate bounded reserve avoids charging the same grain twice.
export function reserve(r,timber,grain){
 if(timber>0)r.beams=min(24,(r.beams||0)+timber)
 if(grain>0)r.rations=min(16,(r.rations||0)+grain)
}
// A local crew acts only after the council has fed the troops and placed
// military orders. A labour shortage or siege delays a real building stage.
export function develop(r,g,p,t,threat,commission=true){
 if(!g||r.owner!==g.id||r.people<14||r.houses<3||r.water<17||t<(r.blocked||0)||t<(r.nextBuild||0))return
 const list=live(r)
 let a=list.find(q=>q.level===0)
 if(!a&&r.city&&r.people>=25)a=list.find(q=>q.level===1)
 const limit=r.city>=2&&r.people>=40&&r.houses>=7?2:1
 if(!a&&(!commission||list.length>=limit))return
 const level=a?a.level+1:0
 const timber=[4,6,8][level],grain=[2,3,4][level]
 if((r.beams||0)<timber||(r.rations||0)<grain||r.wood<22||r.food<24||r.keeper!==r.owner&&r.guard<4)return
 if(!a){
  const site=chooseSite(r,g,p,threat)
  if(site===-1)return
  a=start(g,site,t)
  r.outposts=(r.outposts||[]).filter(q=>q.site!==site)
  r.outposts.push(a)
 }
 r.rations-=grain;r.beams-=timber
 a.level=level
 r.nextBuild=t+(level===0?8:level===1?20:32)
 const action=['开工','落成','扩建'][level]
 const line=g.name+'在'+p.name+sites[a.site][2]+['开建了','建好了','扩建了'][level]+workshops[a.kind][0]+'，用了木料 '+timber+' 份、粮食 '+grain+' 份'
 return register(r,a,t,action,line)
}

// A gate existed wherever a sect ruled before this feature was introduced.
// If no outlying court had yet been started, keep its salvaged name stone
// instead of claiming a non-existent building had once stood on this lot.
export function wreck(r,g,p,t,reason,partial=false){
 if(!g||g.id!==r.owner)return
 const list=live(r)
 if(!list.length){
  if(partial)return
  const site=chooseSite(r,g,p,null)
  if(site<0)return
  const a={...start(g,site,t),relic:true}
  r.outposts=(r.outposts||[]).filter(q=>q.site!==site)
  r.outposts.push(a);list.push(a)
 }
 if(partial)list.length=1
 for(const a of list){a.ruined=t;a.reason=reason;a.changed=t}
 r.nextBuild=t+16
 const remains=list.map(a=>a.relic?sites[a.site][2]+'留下了山门旧匾':caption(a)+(a.level?'成了废墟':'只剩下没盖完的地基')).join('，')
 return register(r,list[0],t,'遗迹',p.name+'的'+g.name+reason+'，'+remains)
}

// A bounded local summary survives the settlement's rolling five news items.
// The full chronological record is in the world's ink archive.
export function workNotes(r,n=3){
 const items=(r.outposts||[]).slice().sort((a,b)=>b.changed-a.changed)
 if(!items.length)return r.history.slice(0,n)
 const ruin=items.find(q=>!active(q)),court=items.find(active)
 const rows=[ruin,court].filter(Boolean).map(a=>[a.changed,
  a.name+' · '+caption(a)+' · '+(active(a)?['施工中','已建成','已扩建'][a.level]:a.reason)])
 return [...rows,...r.history].slice(0,n)
}

// Terrain is sampled only when drawing or colliding. The server does not
// need to generate terrain meshes for every sleeping town.
const foundations=new Map()
export function workShape(r,a){
 const [x,z]=sites[a.site],key=r.i+','+r.j+':'+a.site
 let y=foundations.get(key)
 if(y==null){
  const p=plan(r.i,r.j)
  y=0
  for(const dx of [-5,0,5])for(const dz of [-4,0,4])
   y=max(y,rawHeight(p.x+x+dx,p.z+z+dz)-p.base)
  y+=.48
  if(foundations.size>=512)foundations.delete(foundations.keys().next().value)
  foundations.set(key,y)
 }
 const [title,id,w,h]=workshops[a.kind],scale=a.level===2?1.24:1
 return {x,z,y,sign:z<0?1:-1,style:styleOf(a),title,id,w:w*scale,h:h*scale}
}
export function workHeight(r,u,v){
 if(!r?.outposts||abs(abs(u)-72)>5.8||abs(abs(v)-18)>4.9)return 0
 for(const a of r.outposts){
  const [x,z]=sites[a.site],dx=abs(u-x),dz=abs(v-z)
  if(dx>5.8||dz>4.9)continue
  const {y,h,w}=workShape(r,a)
  if(!active(a))return y+(dx<2.68&&dz<1.35?3.68:dx>2.8&&dz>1.6?2.94:.82)
  if(!a.level)return y+4.46
  if(dx<w*.5+.48&&dz<w*.5+.48)return y+h+.18
  if(dx>3.8&&dz>2.6)return y+5.41
  return y+.22
 }
 return 0
}
