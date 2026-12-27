import {reserve} from './works.js'
import {updraft,affinities,names,overlookSite,nearby,seal,gatesTo} from './wonders.js'
import {planeSpawn,planeSites} from './planeGround.js'
import {inscribe} from './lives.js'
import {origin} from './world.js'
import {province} from './geography.js'
const {hypot,abs}=Math
export function direction(p,me){
 const q=p.zone==null?nearby(p.x,p.z,704):null
 if(!q&&p.zone==null)return
 const dots=q?[seal(q)]:planeSites(p.zone).map((g,j)=>({...g,id:'p'+p.zone+'-'+j}))
 for(const item of dots)item.gap=hypot(p.x-item.x,p.z-item.z,p.y-item.y)
 const lead=dots[0]
 dots.sort((a,b)=>a.gap-b.gap)
 const closest=dots[0],goal=closest.gap<18&&!me.seenSeals?.[closest.id]?closest:!me.seenSeals?.[lead.id]?lead:dots.find(g=>!me.seenSeals?.[g.id])||closest
 const done=!!me.seenSeals?.[goal.id],link=q?gatesTo[q.k]:-1
 const a=Math.atan2(p.x-goal.x,p.z-goal.z)-p.yaw
 const rel=Math.atan2(Math.sin(a),Math.cos(a)),level=p.y-goal.y
 const course=(abs(rel)<.22?'前方':rel>0?'左转 '+Math.round(rel*57.296)+'°':'右转 '+Math.round(-rel*57.296)+'°')+'　'+(abs(level)<7?'':level>0?'下降 ':'上升 ')+Math.round(goal.gap)+' 丈'
 const near=goal.gap<=14
 return {goal,q,done,wind:q?.k===2&&updraft(p.x,p.y,p.z)>2,name:q?q.name:names[8+p.zone],link,near,course,
  prompt:near&&!done?'点亮'+goal.name:done&&near&&link>=0?'进入'+names[8+link]:done?'已点亮 · '+goal.name:goal.name+'　'+course}
}
const fail=msg=>({ok:false,msg})
export function journey(w,p,request){
 if(!p||p.dead||p.race||p.room!=null||w.dynasty.marches?.[p.uid])return fail('请先出殿、结束试剑或收兵')
 const move=(to,msg)=>{
  const warp={room:null,walk:false,hidden:false,port:null,zone:null,pitch:0,...to}
  Object.assign(p,warp)
  return {ok:true,msg,warp}
 }
 if(request==='back'){
  if(p.zone==null)return fail('已经回到山海')
  const home=p.returnPoint||origin();delete p.returnPoint
  return move(home,'已返回出发处')
 }
 if(request==='light'){
  const a=direction(p,p)
  if(!a?.near)return fail('请飞到发光标记十四丈内')
  if(a.done)return fail('这一世已经点亮过了')
  const {goal,q,name}=a
  const site=q?province(p.x,p.z)?.id:''
  const book=w.wonders??={},first=!book[goal.id]
  const jewel=first?3:1
  p.stone+=jewel;p.qi+=2
  ;(p.seenSeals??={})[goal.id]={t:w.tick,name:goal.name}
  if(first)book[goal.id]={t:w.tick,name:p.name,uid:p.uid,at:site}
  let gift=''
  const g=w.dynasty.groups[p.school?.id],seat=w.cells[g?.seat]
  if(q&&g&&g.style===affinities[q.k]&&seat?.owner===g.id){
   const wood=seat.beams||0,grain=seat.rations||0
   reserve(seat,6,3)
   const cargo=[]
   if(seat.beams>wood)cargo.push('木料 '+(seat.beams-wood)+' 份')
   if(seat.rations>grain)cargo.push('粮食 '+(seat.rations-grain)+' 份')
   if(cargo.length)gift=' '+p.name+'还为'+g.name+'的山门带回了'+cargo.join('、')+'。'
  }
  const msg=name+' · '+goal.name+'　灵石 +'+jewel+'　修为 +2'+gift
  inscribe(w,'游历',p.name+(first?'最先点亮':'点亮了')+goal.name,p.name+'在'+name+'找到了'+goal.name+'，获得了 '+jewel+' 块灵石和 2 点修为。'+gift,0,site,first?5:2)
  return {ok:true,msg}
 }
 if(!Number.isInteger(request)||request<0||request>=names.length)return fail('这条航路不存在')
 if(request<8){
  delete p.returnPoint
  return move(overlookSite(request),names[request]+' · 寻找发光石台，靠近后按 E')
 }
 if(p.zone==null){
  const {x,y,z,yaw,walk,hidden,port}=p
  p.returnPoint={x,y,z,yaw,walk:!!walk,hidden:!!hidden}
  if(port!=null)p.returnPoint.port=port
 }
 return move({...planeSpawn(request-8),zone:request-8},names[request]+' · E 点亮法阵　F 返回')
}
