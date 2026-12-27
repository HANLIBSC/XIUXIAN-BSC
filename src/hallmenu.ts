import {halls,inside,approach,talking} from './rooms.js'

const seals=['敕','书','丹','剑','星','水']
const schools=['诸殿','金殿','书阁','丹房','剑堂','星台','水宫']
export function directory(modal,me,select,close){
 const life=new AbortController()
 const count=halls.filter(h=>me?.rites?.[h.id]).length
 modal.className='directory'
 modal.setAttribute('aria-labelledby','directory-title')
 modal.innerHTML=`<header><div><small>云上京　·　已受印　${count} / ${halls.length}</small>
  <h2 id="directory-title">天宫殿录</h2></div>
  <div class="inscribe">选一座大殿，御剑抵达山门。<br>收剑后沿中道登阶，拜访殿主。</div>
  <button data-out><kbd>Esc</kbd>离开</button></header>
  <nav>${schools.map((n,i)=>`<button data-order="${i-1}" aria-pressed="${!i}">${n}</button>`).join('')}</nav>
  <section class="courtList">${halls.map(h=>`<button data-wing="${h.id}" data-type="${h.type}" title="${h.sector} · ${h.role} · ${h.trial}">
  <i>${me?.rites?.[h.id]?'印':seals[h.type]}</i><span><strong>${h.name}</strong><small>${h.npc} · ${h.trial}</small></span></button>`).join('')}</section>`
 modal.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-out'))close()
  if(b.hasAttribute('data-wing'))select(+b.dataset.wing)
  if(b.hasAttribute('data-order')){
   modal.querySelectorAll('[data-order]').forEach(a=>a.setAttribute('aria-pressed',String(a===b)))
   modal.querySelectorAll('[data-wing]').forEach(a=>{a.hidden=+b.dataset.order>=0&&a.dataset.type!==b.dataset.order})
  }
 },{signal:life.signal})
 return ()=>{life.abort();modal.removeAttribute('aria-labelledby')}
}
export function courtStatus(p){
 if(inside(p)){
  const h=halls[p.room],near=talking(p),dist=Math.ceil(Math.hypot(p.x,p.z+9))
  return {h,near,dist,text:near?'E 拜访'+h.npc:'循中道拜访'+h.npc+'　'+dist+' 丈'}
 }
 const a=approach(p)
 if(a)return {h:a.h,near:false,dist:Math.ceil(a.v),text:p.walk?(Math.cos(p.yaw-a.h.angle)<0?'P 唤剑升空':'W 登阶入殿'):p.hidden?'Q 降落　W 登阶入殿':'P 收剑落地　W 登阶入殿'}
 return null
}
export function statusMark(app,p,status){
 const mode=inside(p)?'inside':p.walk?'walk':p.hidden?'air':'fly'
 if(app.dataset.motion!==mode)app.dataset.motion=mode
 const name=status?.h?.name||''
 if(app.dataset.court!==name)app.dataset.court=name
 const talk=status?.near?'yes':'no'
 if(app.dataset.audience!==talk)app.dataset.audience=talk
}

