// A lane belongs to two adversaries for the duration of a battle. Its clock
// is independent of the three-second command clock. A fresh spectator can
// sample any instant, exactly like the server choosing a target for a player.
import {randomAt} from './geography.js'
const {PI,abs,cos,sin,min,max,floor}=Math
const tau=2*PI
const unit=x=>min(1,max(0,x))
const ease=x=>x*x*(3-2*x)
const drive=intent=>intent==='破阵'?1:intent==='突袭'?.83:intent==='固守'?.07:.35
export const releaseAt=seed=>.51+.97*seed

// Index the orders once when a new set of volleys arrives. The cache belongs
// to the reader, never to the saved world, and contains no frame history.
const orders=new WeakMap()
function order(shots,side,j){
 if(!shots?.length)return
 let rows=orders.get(shots)
 if(!rows){
  rows=[[],[]]
  for(const [s,k,v] of shots){
   const a=rows[s][k]??={},b=rows[1-s][v]??={}
   a.fire=releaseAt(randomAt(k,s,213))
   a.mark=v
   // If several spells converge, evade the first. Later ones may connect.
   if(!(b.arrival<=a.fire+1.06)){
    b.arrival=a.fire+1.06
    b.threat=k
   }
  }
  orders.set(shots,rows)
 }
 return rows[side][j]
}
function stance(out,mode,progress,hand,mark){
 out.mode=mode
 out.hand=hand
 out.progress=unit(progress)
 out.mark=mark
}
// A command takes precedence over free sparring. Use up to 56% of the
// motion to prepare a strike. Compress a dodge's wind-up when the same
// disciple has only just released their own spell.
function response(out,cmd,local,hand){
 if(!cmd)return
 if(cmd.fire!==undefined){
  const p=(local-cmd.fire)/.89+.56
  if(p>=0&&p<1){
   stance(out,'seal',p,hand,cmd.mark)
   out.volley=true
   return
  }
 }
 if(cmd.arrival!==undefined){
  const span=min(.51,cmd.arrival-((cmd.fire||0)+.89*.44))
  const lag=local-cmd.arrival
  // If the threat arrives before the spell is released there is no
  // opportunity to evade. Do not compress a whole dodge into one frame.
  if(span>=.29&&lag>=-span&&lag<.39){
   const p=.56+lag*(lag<0?.56/span:.44/.39)
   stance(out,'dodge',p,hand,cmd.threat)
   out.evading=true
  }
 }
}

function live(team,id,n){return team.line?.[floor(id/n)]>id%n}
function reserve(enemy,j,n){
 if(!enemy.line?.length)return -1
 const len=enemy.line.length
 for(let i=0,g=floor(j/n);i<len;i++){
  const slot=(g+i)%len
  if(enemy.line[slot])return slot*n+j%enemy.line[slot]
 }
 return -1
}

// Paths are evaluated in a rotating lane frame. The common centre drifts
// with the pursuer; the radius contracts to blade reach, then the two riders
// bank apart. No sorting by current survivors: losing a wingman must not
// teleport everyone behind them. The spare wing stays at ranged cover.
export function engage(b,side,j,t,out,high,beat,n,aiming=false){
 const team=b.teams[side],enemy=b.teams[1-side],sign=side?1:-1
 const seed=b.seed,local=t-beat*b.round,g=floor(j/n)
 const a=randomAt(j,seed,342),h=randomAt(j,seed,412),k=randomAt(j,side+17,seed)
 const phase=randomAt(seed,j,807)
 const period=5.15+2.65*h
 const clock=t/period+phase,pass=floor(clock),u=clock-pass
 const dt=(u-.5)*period
 // Weapon schools tend to lead. Initiative can reverse on the next pass.
 const blades=i=>b.teams[i].schools?.[g]===0||b.teams[i].style===5
 const leader=randomAt(seed+j,pass,129)<.5+.103*(blades(0)-blades(1))?0:1
 const pressing=leader===side
 const hand=randomAt(j,pass+side*93,seed+14)<.5?-1:1
 const counter=randomAt(seed-j,pass,384)<.53
 const paired=j<(enemy.size??enemy.line?.length*n)
 const face=live(enemy,j,n)
 const fallback=face?j:reserve(enemy,j,n)
 const strength=drive(team.previous)+(drive(team.intent)-drive(team.previous))*ease(unit(local/1.1))
 const wav=tau*u,sweep=sin(wav),closing=max(0,sweep)
 const contact=1-ease(unit(abs(dt)/(.375*period)))
 const radius=1.25+.1*h+(1-contact)*(13+13*a+3*k+5*(1-strength))
 const pivot=2.399963*j+seed*.11
 const seam=sin(t*.48+pivot)
 const tilt=.24*seam+.38*sweep+.19*cos(g*4.8)+(b.siege?0:.53*sin(t*.22+g*.19))
 const C=cos(tilt),S=sin(tilt)
 const flank=sin(t*.79+tau*k)
 const rise=cos(t*.59+k*17)
 const turn=(side?-1:1)*(.32*cos(wav)+.21*flank)
 // A parried cut closes to 2.5–2.7 m. A successful slip leaves a
 // sword-length of lateral space and a shorter, much sharper bank.
 const width=.82+.27*k
 const p=dt/width+.56
 const peel=paired&&!pressing&&!counter
 out.volley=out.evading=false
 stance(out,'cruise',u,hand,fallback)
 if(face&&p>=0&&p<1){
  stance(out,peel?'dodge':'slash',p,hand,j)
 }else if(u>.035&&p<0){
  stance(out,'chase',(u-.035)/(.465-.56*width/period),hand,fallback)
 }else if(!face||u>.64){
  // Reserve riders cover their own wing and renew seals on the retreat.
  const ward=team.ward>b.round||team.intent==='聚气'
  const support=(u-.67)/(.18+.05*k)
  if(support>=0&&support<1&&(!face||ward||randomAt(j,pass+side,seed+7)<.4))
   stance(out,'seal',support,hand,fallback)
 }
 const cmd=order(b.salvos,side,j)
 // A cast can cross the seam of the private pursuit clock. Keep its
 // sword hand fixed for that round, independent of the next pass.
 if(cmd)response(out,cmd,local,randomAt(j,side+123,b.round+seed)<.5?-1:1)
 if(out.mark>=0&&!live(enemy,out.mark,n))out.mark=fallback

 // No state switch changes the lane itself. Even the reaction to a volley
 // starts and ends at zero displacement and zero lateral speed.
 const evade=!aiming&&out.evading?sin(PI*out.progress)**2:0
 const slip=peel&&p>0&&p<1?sin(PI*p)**2:0
 const lateral=hand*slip*(2.35+.85*k)+out.hand*evade*(2.68+.96*k)
 const drift=(leader?1:-1)*sin(PI*u)**2*(4.6*sweep-1.8)
 const range=sign*(paired?radius:13+radius*.58)+drift
 const arc=(1-contact)*(3.2*flank+sign*3*cos(t*.58+7*h))+lateral
 const x=(b.siege?-8:7)-16*cos(pivot)-4.75*seam+range*C-arc*S
 const z=(b.siege?4:-7)+37*sin(pivot)+8*(a-.5)+4*cos(t*.61+pivot*2)+range*S+arc*C
 const y=32.5+19*randomAt(seed,j,799)+3*sin(pivot+t*.81)+3.2*seam+
  (1-contact)*(3.3*rise+(side||!b.siege?0:3.8-6*closing))+1.4*evade-.93*slip
 const margin=max(0,max(abs(x),abs(z+23))-18.1)
 const roof=(high?54.1:32.1)-margin*1.35
 out.x=b.x+x;out.z=b.z+z;out.y=b.y+max(25.5,y,roof)
 out.yaw=-sign*PI*.5-tilt+(1-contact)*.23*flank+hand*slip*.39+out.hand*evade*.46
 out.bank=turn+hand*slip*.57+out.hand*evade*.68
 out.dive=.08+.19*closing-.08*rise-.12*evade+.18*slip
 return out
}
