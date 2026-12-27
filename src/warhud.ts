import {distanceTo,duration,elapsed} from './battle.js'
const two=n=>String(n).padStart(2,'0')
const keys={KeyZ:'attack',KeyX:'defend',KeyK:'sword',KeyC:'ward'}
export function warHud(app,send){
 const el=document.createElement('section')
 el.id='warfront';app.appendChild(el)
 el.hidden=true
 const swords=`<svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor"><path d="M2 2L10 5 32 28 28 32 5 10ZM23 34L34 23 36 25 25 36ZM30 33L33 30 39 36 36 39ZM38 2L35 10 25 20 21 16 30 5ZM14 22L18 26 12 32 8 28ZM6 23L17 34 15 36 4 25ZM1 36L7 30 10 33 4 39Z"/></svg>`
 const wing=n=>`<div class="force wing${n}"><div><b></b><span></span></div><small></small></div>`
 el.innerHTML=`<div class="warScore">${wing(0)}<div class="warClock"><strong></strong><em>${swords}<time></time></em></div>${wing(1)}
 <div class="battleMeter"><i></i></div></div><div class="fieldKeys">
 <div class="warAct"><button data-war="attack"><kbd>Z</kbd><span></span></button>
 <button data-war="defend"><kbd>X</kbd><span></span></button>
 <button data-war="sword" title="御剑齐射，靠近阵心五十丈内威力更高"><kbd>K</kbd><span>万剑诀</span></button>
 <button data-war="ward" title="为同宗弟子展开屏障，抵御接下来的三轮攻击"><kbd>C</kbd><span>护山阵</span></button></div>
 <div class="warCue"></div></div><div class="warEnd" role="status"></div>`
 const find=q=>el.querySelector(q),wingNodes=[find('.wing0'),find('.wing1')]
 const buttons=Array.from(el.querySelectorAll('button'))
 function show(node,t){if(node.textContent!==t)node.textContent=t}
 let battle=null,range=0,clock=0
 function issue(key){
  if(!battle||range>112)return false
  const move=keys[key]
  if(!move)return false
  const side=move==='attack'?0:move==='defend'?1:null
  if((side==null)===!!battle.me){
   if(battle.me?.ready>clock||move==='ward'&&battle.teams[battle.me.side].ward>battle.round)return true
   send({id:battle.id,move:side==null?move:'join',side})
  }
  return true
 }
 buttons.forEach((btn,i)=>{btn.onclick=()=>{btn.blur();issue(Object.keys(keys)[i])}})
 function sync(atlas,p){
  const b=battle=atlas?.battle
  const end=atlas?.recent
  const open=!!b||!!end
  el.hidden=!open
  app.classList.toggle('inBattle',open)
  const marker=app.querySelector('#bar .wars')
  if(marker)marker.dataset.count=atlas?.battles?String(atlas.battles):''
  if(!open)return
  el.classList.toggle('resolved',!b)
  show(find('.warEnd'),end?end.line:'')
  if(!b)return
  clock=atlas.time
  const left=Math.ceil(duration-elapsed(b,clock)),m=b.me
  show(find('.warClock strong'),b.town+' · '+b.kind)
  show(find('time'),two(Math.floor(left/60))+':'+two(left%60))
  const total=b.points[0]+b.points[1]
  find('.battleMeter i').style.width=(total?100*b.points[0]/total:50)+'%'
  for(let i=0;i<2;i++){
   const team=b.teams[i],node=wingNodes[i]
   show(node.querySelector('b'),team.name)
   show(node.querySelector('span'),team.left+' 人')
   show(node.querySelector('small'),(i?'守':'攻')+'　'+(team.ward>b.round?'护阵':team.intent)+'　战势 '+b.points[i])
   show(buttons[i].querySelector('span'),'助'+team.name)
  }
  range=distanceTo(b,p)
  const near=range<=112,delay=Math.max(0,Math.ceil((m?.ready||0)-clock))
  buttons.forEach((btn,i)=>{
   btn.hidden=!near||(i<2)===!!m
   btn.disabled=i>=2&&!!m&&(delay>0||i===3&&b.teams[m.side].ward>b.round)
  })
  if(m){
   const n=b.teams[m.side].ward
   show(buttons[3].querySelector('span'),n>b.round?'阵护 '+Math.ceil(n*3-elapsed(b,clock))+' 秒':'护山阵')
  }
  show(find('.warCue'),!near?'交战中　·　距阵心 '+Math.ceil(range)+' 丈，靠近至 112 丈可参战':
   !m?'可旁观　·　本场选定后不可换边':
   '助阵 '+b.teams[m.side].name+'　·　击退 '+m.hits+' 人　·　'+(delay?'调息 '+delay+' 秒':range<50?'阵心内 · 剑诀增强':'飞近阵心可增强剑诀'))
 }
 return {sync,issue}
}
