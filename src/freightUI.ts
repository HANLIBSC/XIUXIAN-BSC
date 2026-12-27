import {loadText,shipPose,workPose,distanceToJob,perch} from './cargo.js'
import {item} from './artwork'
const demo=location.hash==='#trade'
const cash=n=>(n/100).toLocaleString('en-US',{maximumFractionDigits:2})
const button=(id,text)=>'<button data-go="'+id+'">'+text+'</button>'
const key=(k,text)=>'<kbd>'+k+'</kbd>'+text
const allJobs=f=>[...f.guild.ships,...f.guild.roads,...f.guild.cities]
const pose=(v,f)=>v.kind?workPose(v):shipPose(v,f.motion??f.time)
export function closest(f,p,kind='',last=''){
 if(!f?.guild)return
 const T=f.motion??f.time
 const jobs=allJobs(f).filter(b=>!b.closed&&(!kind||(b.kind||'ship')===kind)&&(!b.done||kind==='bridge'))
 const dist=b=>distanceToJob(p,pose(b,f))
 if(!kind){
  const near=jobs.filter(b=>dist(b)<=(b.kind?37:53))
  return near.sort((a,b)=>dist(a)-dist(b))[0]
 }
 const score=b=>dist(b)+(b.done?2e8:0)+(b.end-T<9?1e8:b.end-T<30?2e5:0)+(b.id===last?1e7:0)+(b.kind==='bridge'&&!b.stage?1e6:0)
 return jobs.sort((a,b)=>score(a)-score(b))[0]
}
export function sailAlong(f,p,id){
 const s=f?.guild?.ships.find(a=>a.id===id)
 if(!s||p.room!=null||p.zone!=null||p.hidden||p.walk)return false
 const v=pose(s,f)
 if(distanceToJob(v,p)>110)return false
 const {x,y,z}=perch(v,'ship')
 p.x=x;p.y=y;p.z=z
 return true
}
export function trail(f,p,me){
 const job=closest(f,p),follow=f.guild.ships.find(s=>s.id===me.convoy)
 const b=follow||job
 if(!b)return ''
 const ship=!b.kind,city=b.kind==='city',title=ship?b.from+'　至　'+b.to:city?b.name+' · 筑城':b.name+' · 天桥'
 const stage=ship?Math.max(0,Math.ceil(b.end-(f.motion??f.time)))+' 秒靠港':b.stage+' / '+(city?'3 段':'8 跨')
 const task=ship?loadText(b.load)+(b.site?'　桥材':'　易货'):(b.hold||'施工中')+(city?'　城内余矿 '+b.stock.ore:'　余料 '+(loadText(b.stock)||'待运'))
 const prompt=follow?b.escort<6?'护送 '+Math.floor(b.escort||0)+' / 6 秒':'货物已护住 · 到港领赏':ship?'随船护送':'参与施工'
 return '<strong>'+title+'</strong><span>'+stage+'　'+task+'</span>'+
  (follow?'<b>'+prompt+'</b>'+button('releaseBoat',key('E','离队')):button('assist',key('E',prompt)))
}
export function routes(){
 return '<div id="routes">'+button('works',item(3)+key('4','天下工程'))+(demo?button('job1',key('1','商队'))+button('job2',key('2','天桥'))+button('job3',key('3','筑城'))+button('step',key('5','过一候'))+button('home','退出试游'):'')+'</div><div id="freight"></div>'
}
export function registerView(f,me){
 const g=f.guild,m=g.money
 const job=(n,title,what,icon)=>button('job'+n,item(icon)+'<span>'+key(n,title)+'</span><em>'+what+'</em>')
 const b=g.roads.find(v=>v.stage&&!v.done&&!v.closed)||g.roads.find(v=>!v.done&&!v.closed)
 const a=g.ships[0],c=g.cities[0]
 return '<div class="almanac"><section>'+
  job(1,'随商队',g.ships.length+' 艘在途'+(a?'　'+a.from+'至'+a.to:''),0)+
  job(2,'造天桥',g.active.length+' 处开工'+(b?'　'+b.name+' '+b.stage+'/8':'　已通 '+g.completed+' 座'),14)+
  job(3,'筑城池',g.cities.length+' 处开工'+(c?'　'+c.name+' '+c.stage+'/3　矿 '+c.stock.ore:''),3)+
  '<p>在船边按 E 跟船六秒。到港后得 1 灵石和 1 修为。靠近吊架按 E 帮忙，一候一次。天桥每跨用木 4、矿 2、粮 2。</p>'+
  '<h3>商路近况　<small>已到港 '+g.traffic+' 艘</small></h3>'+
  (g.ledger.slice(0,4).map(([n,t])=>'<div class="shipEntry"><time>'+n+' 候</time>'+t+'</div>').join('')||'等待相邻洲开通商路')+
  '</section><section><h3>天下工钱　<small>Flap 模拟</small></h3>'+
  '<div class="purse">'+cash(m.works-m.spent)+'<small> 可用</small></div><div>买入 '+cash(m.buy)+' × 1%　卖出 '+cash(m.sell)+' × 1%</div><p>共收 '+cash(m.levy)+'，其中 35% 拨给工程，已用 '+cash(m.spent)+'。工钱不足时乡民轮班，每三候修一跨。</p>'+
  (demo?'<div class="levy">'+button('buyVolume',key(6,'买入 1,000'))+button('sellVolume',key(7,'卖出 1,000'))+'</div>':'')+
  '<h3>山河印　<small>ML-DSA-65 · BSC 主网</small></h3>'+
  '<div class="deed">'+(me.deed?.what||'入山登记')+'　·　第 '+me.life+' 世</div>'+
  '<p>'+(demo?'本次试游用临时密钥，退出即清除。':'首签绑定当前浏览器，清除站点数据会丢失签印密钥。')+'只向主网节点发公钥、摘要和签名做只读验证。无交易，不扣费，不上链。</p>'+
  '<div class="print">'+button('sign65','签名并在主网验签')+button('proof65','导出回执')+'</div><div role="status" id="imprint"></div></section></div>'
}
let proof,working=false
function notice(msg){
 const el=document.getElementById('imprint')
 if(el)el.textContent=msg
 const b=document.querySelector<HTMLButtonElement>('[data-go="sign65"]')
 if(b)b.disabled=working
 const out=document.querySelector<HTMLButtonElement>('[data-go="proof65"]')
 if(out)out.disabled=working||!proof
}
const result=()=>proof?'上次验签通过 · 主网 #'+proof.check.block+' · '+(proof.check.via==='native'?'原生':'EVM 只读')+' · '+proof.message.slice(0,10):''
export async function stamp(id,desk,p){
 if(id==='proof65'&&proof){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(proof,null,2)],{type:'application/json'}))
  a.download='Wenshan-BSC-56-'+proof.check.block+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  return
 }
 if(working){notice('正在请求主网节点核验…');return}
 const signing=id==='sign65'
 if(!signing)proof=null
 working=true
 notice(signing?'正在签名，等待主网节点核验…':'读取上次签印…')
 try{
  proof=signing?await desk.sign(p):await desk.last()
  working=false;notice(result())
 }catch(e){working=false;notice(e.message||'无法完成签印')}
}
