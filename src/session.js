import {attend,freight} from './cargo.js'
import {completeCity} from './sects.js'
import {province,skyStep} from './geography.js'
import {journey} from './pilgrimage.js'
import {planeHit} from './planeGround.js'
import {enterLine,endLine,letterAction,unread,readMail} from './letters.js'
import {register,inscribe} from './lives.js'
import {actInk,witness,openBook,echo,headline} from './history.js'
import {actSchool,schoolBook,reconcilePlayer,taskInfo} from './school.js'
import {councilSeed,summary,report} from './sects.js'
import {newWorld,evolve,discover,actWorld,visibleWorld} from './society.js'
import {hoops} from './land.js'
import {fresh,birth,moveTo,tide,live,apply} from './world.js'
export function create(){return {s:fresh(),frontier:newWorld(),players:{},acks:{}}}
export function clock(data,connections,now,dt,stamp=null){
 const migrated=!data.frontier?.ink||!data.frontier?.dynasty?.wars||data.updated==null
 data.frontier??=newWorld()
 councilSeed(data.frontier);register(data.frontier)
 // Character time is bounded by an active lease. The world has a separate
 // monotonic wall clock, which survives suspension and process restarts.
 const before=data.updated??stamp
 const elapsed=stamp==null?dt:Math.max(0,stamp-before)/1000
 if(stamp!=null)data.updated=Math.max(before,stamp)
 let running=false
 for(let [key,conn] of connections){
  if(now-conn.seen>2400){connections.delete(key);continue}
  if(conn.active){running=true;const actor=data.players[key],living=actor&&!actor.dead
   live(data.s,actor,dt)
   if(living&&actor.dead)endLine(data.frontier,actor)
   if(living&&actor.dead)inscribe(data.frontier,'身后',actor.name+'寿尽',actor.name+'过完了这一世，享年 '+actor.limit+' 岁。',0,'',4)
   reconcilePlayer(data.frontier,data.players[key])}
 }
 tide(data.s,elapsed)
 const changed=evolve(data.frontier,elapsed)
 return running||changed||migrated||Math.floor(before/15000)!==Math.floor(data.updated/15000)
}
export function exchange(data,connections,body,now){
 const {key,active,position,act,v,nonce}=body
 const {s,players,acks}=data
 const w=data.frontier??=newWorld()
 const record=councilSeed(w),b=register(w)
 if(!s.beacons)s.beacons={}
 while(s.orbs.length<hoops.length)s.orbs.push(0)
 let p=players[key],result=null
 reconcilePlayer(w,p)
 if(position&&p&&!p.dead&&(position.zone??null)===(p.zone??null)){
  if(p.zone==null)moveTo(p,position,s)
  else{
   const {x,y,z,yaw}=position
   if([x,y,z,yaw].every(Number.isFinite)&&!planeHit(p.zone,x,y,z))Object.assign(p,{x,y,z,yaw,walk:!!position.walk,hidden:!!position.hidden})
  }
 }
 if(act){
  if(acks[key]?.nonce===nonce)result=acks[key].result
  else{
   const previous=p
   if(act==='enter'){
    if(!p)p=players[key]=birth(s,v,null)
    // A pre-existing save may be standing on the steps of a province
    // which is no longer the capital. Keep that landing for the visit.
    p.enteredAt??=w.tick
    const old=p.returnPoint||p
    if(old.walk&&old.room==null&&old.y>200){
     const m=province(old.x,old.z),r=m&&w.cells[m.id]
     if(r?.owner&&!r.palace&&r.city===3){
      const level=skyStep(old.x,old.y,old.z,{cells:{[m.id]:r}})
      if(level&&Math.abs(level-old.y)<1.5)r.palace=true
     }
    }
    const past=p.lastCouncil,now=summary(w)
    p.away=past&&now.tick>past.tick?{from:past.tick,to:now.tick,found:now.found-past.found,taken:now.taken-past.taken,fallen:now.fallen-past.fallen,built:now.built-past.built}:null
    p.lastCouncil=now
    enterLine(w,p)
    result={ok:true}
   }else if(act==='next'&&p?.dead){
    p=players[key]=birth(s,v,p);p.enteredAt=w.tick;enterLine(w,p,true);result={ok:true,msg:'又入人间'}
   }else if(p&&act==='journey')result=journey(w,p,v)
   else if(p?.zone!=null&&!['mail','ink'].includes(act))result={ok:false,msg:'按 F 先返回出发处'}
   else if(p&&act==='mail')result=letterAction(w,p,v)
   else if(p&&act==='ink')result=actInk(w,p,v)
   else if(p&&act==='freight')result=freight(w,p,v,r=>completeCity(w,r))
   else if(p&&act==='school')result=actSchool(w,p,v)
   else if(p&&record.marches?.[p.uid]&&['sail','south','visitHall','beginRace','way','lift','ascend','battle'].includes(act))result={ok:false,msg:'亲征中，请先按 T 回师'}
   else if(p&&['sail','restore','forage','supply','battle'].includes(act))result=actWorld(w,p,act,v)
   else result=apply(s,p,act,v)
   reconcilePlayer(w,p)
   witness(w,p,act,v,result,s,previous)
   if(p?.dead)endLine(w,p)
   if(p)acks[key]={nonce,result}
  }
 }
 if(body.present&&p&&!p.dead){
  if(p.room==null&&p.zone==null){discover(w,p);attend(w,p)}
  if(p.lastCouncil?.tick!==w.tick)p.lastCouncil=summary(w)
 }
 const others=[]
 for(const [id,item] of connections){
  const other=players[id]
  if(item.present&&(p?.zone??null)===(other?.zone??null)&&id!==key&&other&&!other.dead&&(p?.room??null)===(other.room??null)&&now-item.seen<2400){
   const {x,y,z,yaw,name,uid,rank,room,walk,hidden}=other;others.push({x,y,z,yaw,name,uid,rank,room,walk,hidden})
  }
 }
 if(p)connections.set(key,{active:!!active&&!p.dead,present:!!body.present,seen:now})
 // Send the large political history only on request and when it changed.
 const realm=p&&Number.isInteger(body.realm)&&body.realm!==record.serial?report(w):undefined
 const school=p&&Number.isInteger(body.school)&&(act==='school'||body.school!==record.serial)?schoolBook(w,p):undefined
 const frontier=visibleWorld(w,p?.returnPoint||p)
 if(p?.zone!=null){frontier.battle=null;frontier.recent=null}
 if(p){
  frontier.task=taskInfo(w,p)
  frontier.march=record.marches?.[p.uid]
  if(!frontier.march&&!frontier.battle&&p.room==null&&p.zone==null){
   for(const other of others){
    const army=record.marches?.[other.uid]
    if(army&&Math.hypot(p.x-other.x,p.z-other.z,p.y-other.y)<230){
     frontier.escort={...army,pilot:other};break
    }
   }
  }
 }
 const q=body.book
 const book=p&&q&&Number.isSafeInteger(q.request)&&(q.stamp!==b.serial+'-'+w.tick||act==='ink')?openBook(w,p,q):undefined
 const mail=p&&body.mail?readMail(w,p,body.mail):undefined
 if(p&&w.wonders)frontier.discoveries=Object.fromEntries(Object.entries(w.wonders).map(([k,m])=>[k,{t:m.t,name:m.name}]))
 if(p){frontier.post=unread(w,p);frontier.headline=headline(w);frontier.echo=echo(w,p)}
 return {s:{...s,frontier},p,others,result,realm,school,book,mail}
}
