import {halls,inside,approachPoint,talking,inBounds} from './rooms.js'
import {rite} from './rites.js'
import {skylights} from './skypaths.js'
import {weatherNames} from './climate.js'
import {sites,regions,skySite,realms,hoops,course,distance,clamp} from './land.js'
export const costs=[30,45,65,88,112]
export const patrons=['金衡','陆隐','绛书']
export const pathNames=['观势','追踪','传讯']
export const year=12
export const fresh=()=>({time:0,beacons:{},seq:0,uid:0,sha:8,grass:10,growth:0,planted:[],gate:null,sect:null,seals:0,best:null,donors:[],hp:7,nextBeast:0,orbs:hoops.map(()=>0),events:[],ancestors:[],signal:null})
export const forecast=s=>Math.ceil((1-s.growth)*(10+s.sha*.32)/(s.seals===4?2:1))
export const info=p=>({name:p.name,uid:p.uid})
export const age=p=>16+Math.floor(p.days/year)
export const canReach=(s,k)=>!skySite(k)||!!s.gate
export const origin=()=>({x:-7.5,y:.94,z:179,yaw:-.066})
export function moveTo(p,v,s){
 if(!v||![v.x,v.y,v.z,v.yaw].every(Number.isFinite))return
 if(inside(v)){
  if(v.room!==p.room&&!inBounds(halls[v.room],p))return
  p.room=v.room;p.x=clamp(v.x,-15.5,15.5);p.z=clamp(v.z,-21.5,23.6);p.y=0;p.yaw=v.yaw;p.walk=p.hidden=true
  return
 }
 if(Math.max(Math.abs(v.x),Math.abs(v.z))>Number.MAX_SAFE_INTEGER/8)return
 p.room=null;p.walk=!!v.walk;p.hidden=!!v.hidden||p.walk
 p.x=v.x;p.z=v.z;p.y=Math.max(v.y,p.walk?0:.65);p.yaw=v.yaw
}
function record(s,p,what,source=null){
 let e={who:info(p),what,from:source?{...source}:null,t:Math.floor(s.time/year)+1,num:++s.seq,age:age(p)}
 s.events.unshift(e);s.events.length=Math.min(s.events.length,96)
 if(p)p.actions++
 return e
}
function nameOf(x,n){return Array.from(String(x||'').trim().replace(/[<>&"'`\u0000-\u001f]/gu,'')).slice(0,n).join('')}
export function birth(s,text,last){
 let uid=++s.uid,name=nameOf(text,9)||['沈鹤','白苏','江遥','陆渊','云笙','李照'][((uid-1)%6)]
 const p={...origin(),uid,name,days:0,limit:80,rank:0,qi:0,stone:1,herb:0,seen:0,mentor:-1,learned:false,blessing:false,cure:-100,shot:-10,note:'',soul:last?.soul||last?.uid||uid,past:last?.uid||0,life:(last?.life||0)+1,actions:0,dead:''}
 record(s,p,'在南浦入道，携一枚灵石。',last?info(last):null)
 return p
}
function end(s,p,why){
 if(p.dead)return
 p.dead=why
 const line=why+(p.note?'，留下「'+p.note+'」':'')+'。'
 record(s,p,line)
 s.ancestors.unshift({...info(p),note:p.note,age:age(p),rank:p.rank,end:why,actions:p.actions})
 s.ancestors.length=Math.min(s.ancestors.length,64)
}
export function tide(s,dt){
 s.time+=dt
 if(s.weatherUntil!=null&&s.time>=s.weatherUntil){delete s.weather;delete s.weatherUntil}
 if(s.grass<12){
  s.growth+=dt*(s.seals===4?2:1)/(10+s.sha*.32)
  while(s.growth>=1&&s.grass<12){s.grass++;s.growth--}
  if(s.grass===12)s.growth=0
 }
 if(!s.hp&&s.time>=s.nextBeast)s.hp=7+Math.floor(s.sha/10)
 if(s.signal&&s.time>s.signal.until)s.signal=null
}
export function live(s,p,dt){
 if(!p||p.dead)return
 if(p.race){
  p.race.elapsed+=dt
  if(p.race.elapsed>56)p.race=null
 }
 p.days+=dt
 if(age(p)>=p.limit)end(s,p,'寿元已尽')
}
export function apply(s,p,act,v){
 if(!p||p.dead)return {msg:'此生已结'}
 let link=null,out='',change=null,warp
 const error=msg=>({msg})
 const at=i=>!inside(p)&&distance(p,sites[i])<=8.5
 const adjust=n=>{s.sha=clamp(s.sha+n,0,100)}
 const gain=n=>{p.qi+=n;return '修为 +'+n}
 const check={beginRace:8,pick:0,strip:0,plant:0,repair:1,lift:1,found:2,learn:2,pill:3,wash:4,write:6,rest:6,bless:7,ascend:7,seal:8,mentor:8,beacon:8}
 if(Object.hasOwn(check,act)&&!at(check[act]))return error('请飞近'+sites[check[act]].name+'再试')
 if(p.race&&!['cross','stopRace','orb'].includes(act))return error('结束巡天后即可交互')
 if(inside(p)&&!['rite','visitHall','south','break','spend'].includes(act))return error('请先走出大殿')
 switch(act){
  case 'visitHall':{
   if(!Number.isInteger(v)||!halls[v])return error('殿址未知')
   warp=approachPoint(v);moveTo(p,warp,s)
   out=halls[v].name+' · P 收剑踏地，按 W 登阶入殿';break
  }
  case 'rite':{
   if(!talking(p)||p.room!==v?.id)return error('请靠近殿主')
   const answer=rite(s,p,p.room,v)
   if(!answer.ok)return answer
   out=answer.msg;change=answer.change;break
  }
  case 'south':
   warp={...origin(),site:8}
   moveTo(p,warp,s);out='已回南浦 · 沿江向北可至天枢港';break
  case 'lightWay':{
   const i=sites.findIndex(q=>q.i>=9&&at(q.i))
   if(i<9||!canReach(s,i))return error('靠近外境的灯台才能引路')
   s.beacons??={}
   if(s.beacons[i])return error('此地已有人点亮')
   s.beacons[i]=info(p)
   adjust(-8)
   change='在'+sites[i].name+regions[i-9]+'，留下可供后人借用的引路灯。'
   out='引路灯已亮 · '+gain(25)+' · 煞气至多减八'
   break
  }
  case 'beyond':case 'edict':{
   if(!at(13)||!s.gate||!s.beacons?.[13])return error('请到已点灯的云上京施法')
   if(!Number.isInteger(v)||v<0)return error('无此法门')
   if(act==='edict'){
    if(!weatherNames[v])return error('无此天象')
    if(s.weatherUntil>s.time)return error('天象未散，尚余 '+Math.ceil(s.weatherUntil-s.time)+' 息')
    s.weather=v;s.weatherUntil=s.time+60
    out='司天令 · '+weatherNames[v]+' · 六十息'
    change='在云上京颁下司天令，山河共见'+weatherNames[v]+'六十息。'
   }else{
    if(!skylights[v])return error('此地无引路灯')
    const {name,points}=skylights[v],[,x,y,z,yaw,pitch]=points[0]
    warp={x,y,z,yaw,pitch,site:13,overlook:true}
    moveTo(p,warp,s);out='抵达'+name+' · 按 F 可飞回云上京'
   }
   break
  }
  case 'way':{
   const i=sites.findIndex(q=>q.i>=9&&at(q.i))
   if(i<9||!Number.isInteger(v)||v<9||v>=sites.length||v===i||!s.beacons?.[i]||!s.beacons[v]||!canReach(s,v))return error('只可在已经点亮的两地之间借光')
   link=s.beacons[v];const q=sites[v]
   warp={x:q.x,y:q.y,z:q.z,yaw:0,site:v}
   moveTo(p,warp,s);change='循引路灯从'+sites[i].name+'抵达'+q.name+'。';out='循光抵达 · '+q.name
   break
  }
  case 'orb':{
   if(!Number.isInteger(v)||!hoops[v]||s.orbs[v]>s.time)return error('')
   const [x,y,z]=hoops[v]
   if(distance({x,y,z},p)>(p.mentor===1?9:4.3))return error('')
   s.orbs[v]=s.time+19+s.sha*.18;p.seen++
   let bonus=p.seen%3===0
   if(bonus)p.stone++
   out='拾得灵光 · '+gain(10+s.seals+(p.learned?4:0)+(p.mentor===0?3:0)+(s.signal?3:0))+(bonus?' · 灵石 +1':'')
   if(s.signal&&p.aided!==s.signal.num&&s.signal.uid!==p.uid){
    link=info(s.signal);p.aided=s.signal.num;change='循传讯拾光，额外得修为三点。'
   }else if(p.sails!==s.seals&&s.seals){link=s.donors[s.seals-1];p.sails=s.seals;change='乘金印顺风，拾光额外得修为 '+s.seals+'。'}
   else if(p.learned&&!p.lineage){link=s.sect.by;p.lineage=true;change='依书院心法吐纳，额外得修为四点。'}
   break
  }
  case 'beginRace':
   if(p.race)return error('已在巡天途中')
   p.race={leg:0,elapsed:0}
   warp={x:4,y:2.95,z:2.53,yaw:0}
   moveTo(p,warp,s);out='试剑开始 · 按住 W 穿过金环，空格升高';break
  case 'stopRace':
   p.race=null;out='已退出试剑';break
  case 'cross':{
   let r=p.race
   if(!r||r.leg!==v||distance(p,course[r.leg])>4.85||r.elapsed>56)return error('')
   r.leg++;out='穿阵 '+r.leg+' / '+course.length
   if(r.leg===course.length){
    if(!s.best||r.elapsed<s.best.seconds)s.best={...info(p),seconds:r.elapsed}
    const elapsed=r.elapsed.toFixed(1)
    p.race=null
    change='用 '+elapsed+' 秒穿过五道天枢金环。'
    out='试剑完成 · '+gain(20)
    if(s.seals<4){
     s.donors.push(info(p));s.seals++;out+=' · 金印 +1'
     change+='点亮第 '+s.seals+' 方金印，全境剑速 +8%。'+(s.seals===4?' 药田再生翻倍。':'')
    }else{p.stone++;out+=' · 灵石 +1'}
   }
   break
  }
  case 'seal':
   if(s.seals>=4)return error('四印已满，天地同风')
   if(!p.stone)return error('还需一枚灵石，拾取三点灵光可得一枚')
   p.stone--;s.donors.push(info(p));s.seals++;out='金印 '+s.seals+' / 4 · '+gain(10)
   change='向币安天枢港献石，点亮第 '+s.seals+' 方金印。全境御剑加速 8%。'+(s.seals===4?' 药田生长速度翻倍。':'')
   break
  case 'mentor':
   if(!Number.isInteger(v)||v<0||v>2||p.mentor===v)return error('已研修此道')
   p.mentor=v;out='随'+patrons[v]+'研修'+pathNames[v]
   break
  case 'beacon':
   if(p.mentor!==2)return error('先随绛书修习传讯')
   if(s.signal)return error('已有传讯生效')
   if(p.qi<6)return error('还需六点修为')
   p.qi-=6;s.signal={...info(p),until:s.time+60,num:s.seq+1}
   change='燃起传讯灯。六十息内全境拾光额外得三点修为。';out='传讯灯已点亮'
   break
  case 'pick':case 'strip':{
   let count=act==='strip'?4:2
   if(s.grass<count)return error('灵草不足，还剩 '+s.grass+' 株')
   s.grass-=count;p.herb+=count
   adjust(count===4?18:2);link=s.planted.shift()||null
   out='灵草 +'+count+' · 煞气 +'+(count===4?18:2)
   change='采去 '+count+' 株灵草，药田余 '+s.grass+' 株。'+(count===4?'拔根伤脉，再生变慢。':'')
   break
  }
  case 'plant':{
   if(!p.herb)return error('需要一株灵草作种')
   if(s.grass>10)return error('药田尚无两处空位')
   p.herb--;s.grass+=2;s.planted.push(info(p));adjust(-7);out='灵草返田 · '+gain(6)
   change='以一株分种两株，青枫渡现有 '+s.grass+' 株，煞气消退。'
   break
  }
  case 'pill':{
   if(p.herb<2)return error('开炉需要两株灵草')
   p.herb-=2
   const good=v===true
   adjust(good?1:6);out=(good?'上品金丹':'寻常灵丹')+' · '+gain(good?36:19)
   change='开炉成丹，丹烟使山中煞气增加 '+(good?1:6)+'。';break
  }
  case 'wash':
   if(s.time-p.cure<18)return error('再等 '+Math.ceil(18-s.time+p.cure)+' 息')
   if(!s.sha)return error('山河澄明，暂无煞气')
   p.cure=s.time;let old=s.sha;adjust(-24);out='涤气 · '+gain(Math.min(14,old))
   change='净去 '+(old-s.sha)+' 点煞气，灵草复苏加快。';break
  case 'repair':
   if(s.gate)return error('云阵已通')
   if(!p.stone)return error('还需一枚灵石')
   p.stone--;s.gate=info(p);change='重启玄天云阵，天下修士皆可登悬空山。';out='云路已开 · '+gain(12);break
  case 'lift':
   if(!s.gate)return error('云阵尚未开启')
   link=s.gate;warp={x:94,y:81,z:-122,yaw:0};moveTo(p,warp,s);change='借云阵抵达悬空山。';out='云阵由'+link.name+'修复';break
  case 'bless':
   if(!s.gate||p.blessing)return error('此生已感悟剑意')
   p.blessing=true;p.limit+=8;out='寿元 +8 · '+gain(28)
   change='在悬空山承天泽，延寿八载。';link=s.gate;break
  case 'found':
   if(s.sect)return error('书院已有传承')
   if(p.rank<1||!p.stone)return error('筑基后携一枚灵石传法')
   let name=nameOf(v,8);if(!name)return error('请题写心法名')
   p.stone--;p.learned=true;s.sect={name,by:info(p),students:0}
   change='创立「'+name+'」，心法留予后世。';out='传法 · '+gain(12);break
  case 'learn':
   if(!s.sect||p.learned)return error('暂无新心法')
   link=s.sect.by;s.sect.students++;p.learned=true;out='习得心法，拾光修为额外 +4'
   change='习得「'+s.sect.name+'」，成为第 '+s.sect.students+' 位传人。';break
  case 'strike':
   if(distance(p,sites[5])>23)return error('请飞近伏魔峰')
   if(!s.hp||s.time-p.shot<.46)return error('')
   p.shot=s.time
   let damage=p.rank>=2?2:1
   if(s.time%3.4<.82){damage*=2;out='破绽 · '}
   s.hp=Math.max(0,s.hp-damage)
   out+='剑气命中 · '+gain(3)
   if(!s.hp){
    s.nextBeast=s.time+40;adjust(-14);p.stone++;out='降伏山魈 · 灵石 +1 · '+gain(16)
    change='击退山魈，煞气消退，群山安宁四十息。'
   }
   break
  case 'spend':
   if(!p.stone)return error('每拾三点灵光凝成一枚灵石')
   p.stone--;out='化石入体 · '+gain(22);break
  case 'break':
   if(p.rank>=4)return error('化神后请至悬空山引雷飞升')
   if(p.qi<costs[p.rank])return error('还差 '+(costs[p.rank]-p.qi)+' 点修为')
   p.qi-=costs[p.rank];p.rank++;p.limit+=14;out='破境 · '+realms[p.rank]+' · 寿元 +14'
   change='在 '+age(p)+' 岁破境入'+realms[p.rank]+'。';break
  case 'ascend':
   if(!s.gate||p.rank!==4||p.qi<costs[4]||v!==3)return error('化神后积满修为，承受三道天雷')
   p.qi-=costs[4];p.rank++;adjust(-30);end(s,p,'渡劫飞升');out='飞升 · 煞气消退三十点';break
  case 'write':
   p.note=nameOf(v,32);if(!p.note)return error('请写下心愿')
   change='在长明祠刻下「'+p.note+'」。';out='心愿已留在山中';break
  case 'rest':
   end(s,p,'在长明祠归隐');out='此生归山';break
  default:return error('无此法门')
 }
 if(change)record(s,p,change,link)
 return {ok:true,msg:out,warp}
}
