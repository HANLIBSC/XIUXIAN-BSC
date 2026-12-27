import {code,plan,randomAt,coastHeight,cell} from './geography.js'
import {engage} from './duels.js'
export {releaseAt} from './duels.js'

// One garrison unit is a disciple who leads nine outer disciples. Dead slots
// disappear from the formation. The last living disciple anchors each squad.
const {min,max,floor,round,hypot,sin,cos}=Math
export const cohort=10,duration=120,beat=3
export const timeOf=w=>w.tick*30+w.carry
export const place=k=>plan(...k.split(',').map(Number))
export const elapsed=(b,time)=>max(0,min(duration,time-b.start))
export const distanceTo=(b,p)=>hypot(p.x-b.x,p.z-b.z,p.y-b.y-33)
export const theatre=(b)=>{
 const x=b.x-6,z=b.z+72
 return {x,z,y:max(b.y+44,coastHeight(x,z)+10,coastHeight(x,z+10)+10),yaw:-.08,pitch:-.113,room:null,walk:false,hidden:false,port:null,overlook:true}
}
const random=(b,n)=>randomAt(b.seed,n,b.round*1231+45)
const zone=(c,r)=>({id:c.id,name:c.name,style:c.style,at:code(r.i,r.j),size:r.guard*cohort,
 left:r.guard*cohort,line:Array(r.guard).fill(cohort),intent:'列阵',ward:0,merit:0})
export function mobilize(w,p,other,foe,force,resist){
 const d=w.dynasty,q=p.target,id=code(q.i,q.j),map=plan(q.i,q.j)
 const b={id:id+'@'+w.tick,site:id,start:w.tick*30,kind:p.kind,town:map.name,x:map.x,y:map.base,z:map.z,
  siege:p.kind==='攻城',owner:q.owner,keeper:q.keeper,seed:w.tick+q.i*173+q.j*601,round:0,
  teams:[zone(p.who,p.from),zone(foe,other)],power:[force,resist],points:[0,0],casts:[],members:{},salvos:[]}
 if(p.leader){
  b.start=timeOf(w);b.leader=p.leader;b.id+=':'+p.leader+':'+d.serial
  b.teams[0]=zone(p.who,{...p.from,guard:p.deployed})
  b.members[p.leader]={side:0,ready:0,casts:0,hits:0}
  b.teams[0].schools=p.squads
  b.teams[0].ward=p.squads?.includes(1)?2:0
 }
 if(b.siege)b.teams[1].ward=q.city*2
 d.wars[id]=b
 aim(b)
 return b
}
function aim(b){
 const shots=[]
 for(let side=0;side<2;side++){
  const a=b.teams[side],e=b.teams[1-side],ahead=b.points[side]-b.points[1-side]
  // Evaluate formations in response to enemy spells, casualties and progress.
  a.previous=a.intent
  const wary=a.style===2||a.left/a.size<.71
  a.intent=e.ward>b.round?'聚气':ahead< -60||b.round>=31&&ahead<0?'破阵':
   (ahead>50||wary)&&random(b,8+side)>.39?'固守':side===0&&b.round%4===1?'突袭':'列阵'
  const active=[]
  for(let i=0;i<e.line.length;i++)if(e.line[i])active.push(i)
  if(!active.length)continue
  for(let i=0;i<a.line.length;i++){
   if(!a.line[i])continue
   const k=100*side+i
   let victim=active[floor(random(b,310+k)*active.length)]
   if(a.intent==='破阵'||a.style===5||a.schools?.[i]===0){
    const alt=active[floor(random(b,510+k)*active.length)]
    if(e.line[alt]<e.line[victim])victim=alt
   }
   const caster=floor(random(b,k+710)*a.line[i])
   shots.push([side,i*cohort+caster,victim*cohort+e.line[victim]-1])
  }
 }
 b.salvos=shots
}
function wound(a,group,n){
 const lost=min(a.line[group],n)
 a.line[group]-=lost;a.left-=lost
 return lost
}
// Shared prediction for the final approach of a spell. A player may still
// raise a ward or wound a caster before the next authoritative beat.
// Only advanceBattle consumes casualties and awards points.
export function incomingHits(b){
 const incoming=[[],[]],pending=[[],[]]
 for(const [i,actor,mark] of b.salvos){
  const team=b.teams[i],target=b.teams[1-i],slot=floor(actor/cohort),group=floor(mark/cohort)
  if(team.line[slot]<=actor%cohort||!target.line[group])continue
  const strength=team.intent==='突袭'?1.35:team.intent==='破阵'?1.25:team.intent==='聚气'?.42:1
  const defense=(target.ward>b.round?.2:1)*(target.intent==='固守'?.52:1)
  const focus=team.schools?.[slot]===2&&target.ward<=b.round?1.26:1
  if(random(b,1005+actor+410*i)<.074*strength*defense*focus*team.line[slot]/cohort){
   const index=(pending[1-i][group]??target.line[group])-1
   if(index>=0){
    pending[1-i][group]=index
    incoming[1-i].push([group*cohort+index,actor])
   }
  }
 }
 return incoming
}
export function advanceBattle(b,now){
 const stop=floor(elapsed(b,now)/beat)
 while(b.round<stop){
  b.falls=[]
  const incoming=incomingHits(b)
  for(let i=0;i<2;i++){
   const a=b.teams[i]
   for(const [j,source] of incoming[i]){
    if(wound(a,floor(j/cohort),1))b.falls.push([i,j,(b.round+1)*beat,source])
   }
   const posture=a.intent==='破阵'?1.12:a.intent==='固守'?.96:a.intent==='聚气'?1.06:1
   const base=b.power[i]*2/(b.power[0]+b.power[1])
   b.points[i]+=round(25*base*Math.sqrt(a.left/a.size)*posture*(.84+.32*random(b,37+i)))
  }
  b.round++
  if(!b.teams[0].left||!b.teams[1].left){b.salvos=[];break}
  if(b.round<duration/beat)aim(b)
 }
}
// Movement, hit selection and spatial audio use one clock and flight path.
export function formation(b,side,j,t,out,aiming=false){
 return engage(b,side,j,t,out,place(b.site).kind===1,beat,cohort,aiming)
}
export const nearby=(w,p)=>{
 if(!p||p.room!=null||!w.dynasty?.wars)return
 const b=w.dynasty.wars[code(cell(p.x),cell(p.z))]
 if(b&&distanceTo(b,p)<300)return b
}
export function actBattle(w,p,v){
 const fail=msg=>({ok:false,msg}),b=nearby(w,p),time=timeOf(w)
 if(!b||!v||b.id!==v.id||time>=b.start+duration||p.dead||p.race)return fail('此处已无这场战事')
 if(distanceTo(b,p)>112)return fail('请靠近交战处至 112 丈内')
 const who=p.uid
 if(!Number.isSafeInteger(who))return fail('请先入山')
 let m=b.members[who]
 if(v.move==='join'){
  if(m)return fail('本场已立誓，不能易帜')
  if(v.side!==0&&v.side!==1)return fail('请选择一方')
  const side=v.side
  if(w.dynasty.marches?.[p.uid])return fail('亲征途中不可另投战场')
  if(b.teams[1-side].id===p.school?.id)return fail('已入本宗，不能为敌军助阵')
  b.members[who]={side,ready:0,casts:0,hits:0}
  w.dynasty.serial++
  return {ok:true,msg:'已助阵'+b.teams[side].name+' · K 御剑　C 护阵'}
 }
 if(!m)return fail('请先选择相助的宗门')
 if(time<m.ready)return fail('正在调息')
 if(!['sword','ward'].includes(v.move))return fail('无法施展')
 const i=m.side,t=elapsed(b,time),a=b.teams[i],enemy=b.teams[1-i]
 const cast={side:i,who,t,move:v.move,x:p.x,y:p.y+1.22,z:p.z}
 if(v.move==='sword'){
  let best=Infinity,chosen=-1,pt={}
  for(let g=0;g<enemy.line.length;g++){
   if(!enemy.line[g])continue
   const k=g*cohort+enemy.line[g]-1
   formation(b,1-i,k,t,pt)
   const dx=pt.x-p.x,dz=pt.z-p.z,d=hypot(dx,dz,pt.y-p.y)
   const rate=d+(dx*sin(p.yaw)+dz*cos(p.yaw))*.67
   if(rate<best){best=rate;chosen=k}
  }
  if(chosen<0)return fail('敌阵已破')
  cast.to=chosen
  const close=distanceTo(b,p)<50
  cast.hit=wound(enemy,floor(chosen/cohort),enemy.ward>b.round?1:(close?3:2)+(p.rank>=3?1:0))
  w.dynasty.serial++
  m.hits+=cast.hit;cast.value=(close?26:18)+cast.hit*3
 }else{
  if(a.ward>b.round)return fail('同门护阵仍在')
  a.ward=b.round+3;cast.value=24
 }
 b.points[i]+=cast.value;a.merit+=cast.value;m.casts++
 if(p.school?.id===a.id&&m.casts<=5)p.school.merit+=2
 m.ready=time+(v.move==='sword'?4:7)
 b.casts=b.casts.filter(c=>c.t>t-3).slice(-15);b.casts.push(cast)
 return {ok:true,msg:v.move==='ward'?'护阵已开':'剑阵击退 '+cast.hit+' 名敌修'}
}
export function briefWar(b){
 return {id:b.id,site:b.site,kind:b.kind,start:b.start,town:b.town,parties:b.teams.map(a=>a.name),numbers:b.teams.map(a=>a.left)}
}
export function battleView(w,p){
 const b=nearby(w,p)
 if(!b)return null
 const {members,...view}=b
 return {...view,me:members[p.uid]||null}
}

