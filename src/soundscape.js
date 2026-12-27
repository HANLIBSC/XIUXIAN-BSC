import {distanceTo,beat,duration,elapsed,formation,releaseAt,incomingHits,cohort} from './battle.js'
import {environment} from './acoustics.js'
import {province,randomAt} from './geography.js'
import {isRoyal} from './monuments.js'
import {swordRoot} from './relicground.js'

const {abs,min,max,hypot}=Math
const unit=x=>min(1,max(0,x))
// Heights alone cannot distinguish a palace from a mountain or an empty cloud.
export function inCourt(p,atlas,was=false){
 if(p.room!=null)return true
 const {x,y,z}=p, pad=was?22:0
 const island=province(x,z)
 if(island&&isRoyal(island,atlas?.cells?.[island.id])){
  const h=y-island.base
  return h>=160-pad&&h<520+pad&&abs(x-island.x)<270+pad&&abs(z-island.z)<274+pad
 }
 if(y<100-pad||y>735+pad)return false
 // Cloud capital, the upper gate, the sanctuary, the suspended bell and sword.
 // The side courts project farther out than the central stairway.
 const front=abs(x-309)>76?-146:-170
 return (abs(x-309)<221+pad&&z<front+pad&&z> -806-pad)||
   (abs(x-309)<317+pad&&z< -724+pad&&z> -1360-pad)||
   hypot(x-662,z+860)<176+pad||hypot(x-swordRoot[0],z-swordRoot[2])<242+pad
}

// This state belongs to the listener, never to a shared world or save.
export function listener(){
 let last=null,above=false,travel=0,lastSpeed=0,wind=0,clock=0,burstAt=-10,bellAt=-10
 let fight='',lastT=-1,lastRound=-1,spells=new Set(),field=false
 const habitat=environment()
 return function sample(dt,p,atlas,uid,reading=false,world={},seconds=clock){
  const fx=[]
  const cue=(name,gain=1,pan=0,rate=1,source=null)=>fx.push({name,gain,pan,rate,source})
  if(!p){
   last=null;above=false;travel=lastSpeed=wind=0;fight='';field=false;spells.clear();bellAt=-10
   return {music:'home',wind:0,fx,reading}
  }
  clock+=dt
  const inRoom=p.room!=null,air=!inRoom&&!p.walk,blade=air&&!p.hidden
  const jump=!last||last.room!==p.room||hypot(last.x-p.x,last.y-p.y,last.z-p.z)>max(12,dt*92)
  // Mounting moves the rider above the deck in one frame.
  const rise=!jump&&last.blade===blade&&dt>0?(p.y-last.y)/dt:0
  const speed=air&&!reading?hypot(p.v||0,rise):0
  const court=inCourt(p,atlas,above)
  const b=atlas?.battle
  const dist=b&&!inRoom?distanceTo(b,p):Infinity
  const audible=!!b&&dist<300&&atlas.time>=b.start&&atlas.time<b.start+duration
  const live=audible&&dist<(field&&fight===b.id?218:180)
  const arrival=court&&!above&&!live&&clock-bellAt>10
  const ring=court&&!live&&clock-bellAt>49&&clock>5
  const sound=habitat(clock,p,world,court,arrival,ring,seconds,reading,cue,live)
  if(!reading){
   if(last&&!jump&&last.blade!==blade)cue(blade?'draw':'sheath')
   if(!last&&blade&&!court&&!live)cue('draw',.65)
   if(!jump&&speed>17&&lastSpeed<=17&&clock-burstAt>1.4){
    cue('dash',.9);burstAt=clock
   }
   if(arrival||ring)bellAt=clock
  }
  // A short hover or briefly browsing a panel must not restart the score.
  if(air&&blade&&(speed>1.1||p.y>5))travel=4.2
  else if(!reading)travel=air&&blade?max(0,travel-dt):0
  const target=air&&!reading?Math.sqrt(unit(speed/32)):0
  wind+=(target-wind)*(1-Math.exp(-dt*(target>wind?5:3.4)))
  const music=live?(b.me?'charge':'war'):court?'palace':travel>0?'flight':'home'
  if(audible){
   const t=elapsed(b,atlas.time),local=t-b.round*beat
   const changed=b.id!==fight||lastT>t+.4
   if(changed){lastT=t;lastRound=b.round;spells.clear()}
   const timed=!changed&&!reading&&t-lastT<.68&&t>lastT
   const valid=typeof b.site==='string'&&Number.isFinite(b.seed)&&b.teams?.[0]&&b.teams?.[1]
   const at=(side,k,when=t,aiming=false)=>{
    const target=formation(b,side,k,when,{},aiming)
    target.y+=1
    return target
   }
   // Stop old packets from replaying the same move or conjuring a volley
   // when a spectator joins in the middle of a round.
   const fresh=new Set()
   for(const cast of b.casts||[]){
    const key=cast.who+':'+cast.t+':'+cast.move,age=t-cast.t
    if(age<-.00001)continue
    fresh.add(key)
    if(spells.has(key)||age>.46||reading)continue
    const mine=cast.who===uid
    const source={x:cast.x,y:cast.y,z:cast.z}
    if(!Number.isFinite(source.x+source.y+source.z))continue
    if(cast.move==='sword'&&valid&&Number.isInteger(cast.to)&&b.teams[cast.side]){
     source.to=at(1-cast.side,cast.to,t+.71);source.span=.71;source.arc=5
    }
    cue(cast.move==='ward'?'ward':'strike',mine?1:.69,0,1,mine?{self:true,path:source}:source)
   }
   spells=fresh
   if(timed&&valid){
    const pre=lastT-b.round*beat
    // Pick a living pair per wing. Use the same launch phase, slot motion
    // and impact tick as skirmish.ts without creating hundreds of nodes.
    for(const side of [0,1]){
     const alive=(s,k)=>b.teams[s].line?.[Math.floor(k/cohort)]>k%cohort
     const shot=b.salvos?.find(([s,k,v])=>s===side&&alive(s,k)&&alive(1-s,v))
     if(!shot)continue
     const [,k,v]=shot,phase=randomAt(k,side,213)
     const fire=releaseAt(phase)
     if(pre<fire&&local>=fire){
      const from=at(side,k)
      const hit=incomingHits(b)[1-side].find(pair=>pair[1]===k)
      from.span=hit?beat-local:1.06
      from.to=at(1-side,hit?hit[0]:v,t+from.span,true);from.arc=2+10*phase
      cue(side?'strike':'volley',side?.65:1.18,0,.87+.25*phase,from)
     }
     if(pre<fire+1.06&&local>=fire+1.06&&!incomingHits(b)[1-side].some(pair=>pair[1]===k)){
      const end=at(1-side,v,t,true)
      cue(end.evading?'strike':'clash',end.evading?.51:.92,0,.82+.24*phase,end)
     }
    }
    if(lastRound!==b.round&&b.falls?.length){
     const [s,k]=b.falls[0]
     cue('impact',min(1.25,.68+.07*b.falls.length),0,.91,at(s,k))
    }
    // The leading dive hits the western wall, or the orbiting vein.
    if(b.teams[0].line?.[0]&&Math.floor((t-1.85)/2.81)>Math.floor((lastT-1.85)/2.81)){
     const point=b.siege?{x:b.x-58,y:b.y+5,z:b.z-15}:{x:b.x+7+Math.sin(t)*3,y:b.y+5,z:b.z-7+Math.cos(t)*3}
     cue('peal',.94,0,.83+randomAt(b.seed,b.round,18)*.24,{...point,near:92,reach:318})
    }
   }
   lastRound=b.round;lastT=t;fight=b.id
  }else{fight='';spells.clear()}
  field=live;lastSpeed=speed;above=court;last={x:p.x,y:p.y,z:p.z,room:p.room,blade}
  return {...sound,music,wind:wind*(court?.66:live?.54:1),fx,reading}
 }
}
