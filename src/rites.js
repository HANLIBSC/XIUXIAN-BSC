// Entries alternate by wing. The public room index is stable across saves.
const masters=[
 ['太微正殿','太微帝君','九曜之主','天桥落成那日，九盏宫灯曾一同亮起。后来有人拨错一盏，守夜人便再没见过桥的尽头。'],
 ['玉简阁','沈见微','典籍仙子','江水冲散了旧卷。末页还留着墨迹，替我把乱了次序的字排回去。'],
 ['抱朴丹殿','容青禾','药圃主人','我在北崖寻到一味新药，药性偏寒。照着前人的方子，你能把它调平么？'],
 ['听雪剑堂','燕行霜','守剑人','当年雪夜里，我听风辨出了第一剑。你先看清来势，再出手。'],
 ['望舒台','许照夜','司月使','月食过去三日，镇上的更鼓还慢一刻。帮我把星盘校回天心。'],
 ['沧渊水殿','敖清漪','龙泉使','春汛冲歪了白玉渠。山下等着插秧，得先让水回到田里。'],
 ['承露殿','裴玉衡','掌衡官','天秤只收足重的玉。少一钱，露水落不到南岸，多一钱，江堤又要遭殃。'],
 ['琅嬛阁','苏砚秋','藏印人','藏书虫啃掉了题签。幸好每部书的上下卷，仍盖着同一枚印。'],
 ['朱明殿','陆燃','守炉老人','我徒儿留下这炉丹，自己却去看云了。咱们两人一道，守它到出炉。'],
 ['渡鸦剑堂','叶惊鸿','踏罡客','渡鸦衔走了剑穗。石桩上的脚印还在，踏对步子就能跟上它。'],
 ['天璇台','白遥','巡天使','昨夜一颗客星划断星图。请把断线补上，走过的星路莫再走第二遍。'],
 ['洄澜殿','江汀','量潮使','江心的船户想带一壶甜水回去。可惜我的两把壶都没有刻度。'],
 ['金阙殿','商无涯','金印监','守印人去巡关了。灯盏之间共用一根灯芯，你可要看清它牵动了谁。'],
 ['落霞书阁','温辞','丹青客','我把归舟画在卷尾，谁知一阵风吹乱了画上的题诗。'],
 ['百草殿','林棠','采芝人','昨夜灵芝初开，白鹿便来敲门。再晚些，芝上的露就要散了。'],
 ['长风剑堂','风照棠','御风剑客','初到北塞时，我只顾追风，接连丢了三柄好剑。今日你来试试守势。'],
 ['紫垣台','姜流光','紫垣太史','祖父留下的星盘整整停了十年。今天它又动了，却找不到北辰。'],
 ['碧落龙宫','敖闻溪','行雨使','龙宫檐下收了一池细雨。我许过岸上的桃树，开花前给它送去。'],
 ['昭德殿','赵秉钧','司禄使','云市的秤砣出了差错。来领米的人排到了山外，帮我把这杆秤拨平。'],
 ['墨池阁','周兰舟','篆刻师','我给双生的两个小徒儿刻了对印。他们一高兴，竟把整匣子印全倒了出来。'],
 ['赤霄殿','唐照胆','铸炉人','山火退后，只剩一道炭脉还红着。借它的热，正好炼一炉辟寒丹。'],
 ['照影剑堂','顾栖鹤','照影剑师','月下的影子会学人舞剑。若你走出它没走过的路，它便肯放你过去。'],
 ['牵牛台','季短歌','织星人','我织了一半的云锦，线头挂在了星尖上。沿着银丝，把余下的路织完吧。'],
 ['归墟水殿','闻人澈','听潮客','海眼涨落有时。趁着潮歇，替我量一份泉水，封进这口旧井。'],
 ['含元殿','祁朝曦','晨钟使','东山上的晨钟要见满庭灯火才肯开口。你听，钟舌已经在颤了。'],
 ['松风阁','纪南枝','松下女史','我常把新得的句子写在落叶上。今天山风淘气，把它们堆在你脚边了。'],
 ['兰芷丹殿','姚白芷','香药师','闻得出兰香么？香气太盛会盖过药味，照方合药，才能两全。'],
 ['鸣泉剑堂','谢听泉','鸣泉剑主','我曾把剑藏进瀑布，听了七年水声。来，试着接下这几道水刃。'],
 ['玉衡台','何岁安','历官','山民说，今年的春天来晚了。我拿出旧历一瞧，果然有几枚星轮走偏了。'],
 ['镜湖龙宫','敖鹤汀','守湖人','湖底有一面古镜，清泉流过才会照出故人。我们把泉眼接来吧。'],
 ['长乐殿','李奉常','礼官','今夜设宴，来客里既有凡人也有山神。依礼，每份贺礼分量都要相同。'],
 ['归雁书阁','雁回','传书使','雁阵捎回两袋家信。信封受了潮，认准同样的印，才能找到附页。'],
 ['琉璃丹殿','宁素问','琉璃医师','这炉药装在琉璃盏里，火大了会裂开。看准火色再添柴。'],
 ['白虹剑堂','崔云袖','断云剑客','桥断以后，我在空中留了几处剑痕。借力踏过去，白虹的另一头就是出路。'],
 ['天河台','司徒朗','星槎使','那条横渡天河的船丢了航图。它走过的航迹，一夜之间全变成了星线。'],
 ['听涛水殿','鲤初晴','鲛珠商','客人要的珠露须一滴不差。别急着开坛，先拿两盏清水试一遍。'],
 ['玄都金殿','楚照玄','护灯使','灯芯里藏着北风。拨动一盏，邻灯就跟着翻转，倒是个磨性子的好法子。'],
 ['竹影阁','萧砚生','修竹散人','竹简断了绳，我还记得整句。若你能替我编好，就拿这卷带回去。'],
 ['太清丹殿','方归真','合丹真人','我走遍四海才凑齐药材。现在只缺一双肯仔细数清分量的手。'],
 ['横秋剑堂','穆霜','秋水剑师','你见过秋叶翻面吗？剑锋转向也只在一瞬，慢些看，稳些接。'],
 ['北辰台','秦观斗','定北使','北边的渡船一到夜里就迷路。调好这三重星轮，北辰会替它照路。'],
 ['云津龙宫','敖扶摇','司水令','通往上游的旧渠藏在云里。我已掀开云盖，余下的交给你了。'],
 ['万象殿','许平章','度支官','出海前，须把压舱石配足。船匠在等你的数，选好以后再交给他。'],
 ['洗砚阁','柳墨白','拓碑客','碑的正反两面各有一方印。我把拓片都摆在这里，劳你配回原处。'],
 ['青焰丹殿','陶小满','青焰使','我家的火有些脾气，每次都要换一换柴。守得住它，丹就成了。'],
 ['七峰剑堂','封万里','云游剑仙','七峰之间只许踏剑凌空。差一小步都会跌进雾里，先看好落脚处。'],
 ['织梦台','洛星沉','织梦官','孩子们的梦散在星海里。拿这根线，沿着旧路把它们串成一晚好梦。'],
 ['玉髓水殿','沐听澜','分泉使','山巅只剩最后一口清泉。取够一盏便停手，多余的还给山。']
]
const titles=['九灯归明','金衡称玉','残简复文','双印合卷','百草合方','文武候火','四方接剑','踏罡渡阵','三轮同辉','星河一笔','曲渠引泉','双壶分水']
export function persona(id){
 if(!Number.isInteger(id)||id<0||id>=masters.length)return null
 const [name,npc,role,story]=masters[id],type=id%6,game=type*2+(Math.floor(id/6)%2)
 return {id,type,name,npc,role,story,game,trial:titles[game]}
}
const instructions=[
 '点一盏灯，它和上下左右的邻灯会一起明灭。点亮全部九盏。',
 '挑出指定数量的玉块，让右盘总重等于左盘。再点一次就能取下。',
 '先点错位的字，再点它应在的位置，交换两字，复原诗句。',
 '每次翻两枚印。字相同就留在桌上，找齐所有成对的印章。',
 '用加减调节三味药的份数，药量、药力和寒性都要符合方子。',
 '看准游标进入金色火候区，点「收火」或按空格。三炉都要收准。',
 '剑光从哪一侧袭来，就点哪一侧格挡。也可用方向键。失手再接这一剑。',
 '依次踏过带编号的剑桩。每步走一个日字，亮起的格子都能落脚。',
 '把三颗星都转到正上方。每次转动还会牵动相邻外圈一步，先调内轮。',
 '从金星出发，点相连的下一颗星。走完所有星线，同一条线只能走一次。',
 '点击渠石顺时针转动，让水从左上入口流到右下出口。水流经过的渠石会亮起。',
 '装满、倒空或互倒两壶水。互倒时一倒到底，直到出水壶空或接水壶满。'
]
const poems=['一叶归舟入晚江','暮云收尽青山远','松间清露落书台','竹影随风过石桥']
const herbs=[['丹参','白芷','茯苓'],['灵芝','竹叶','赤芍'],['兰草','木香','山栀'],['黄芪','莲心','麦冬']]
const deltas=[[2,1],[1,2],[-2,1],[-1,2],[2,-1],[1,-2],[-2,-1],[-1,-2]]
const paths=[[0,1,5,4,8,9,10,6,2,3,7,11],[0,4,8,9,5,1,2,6,10,11],[0,4,5,1,2,3,7,6,10,11],[0,1,2,6,5,4,8,9,10,11]]
const trails=[[0,1,2,3,4,5,0,3],[1,0,5,4,3,2,1,4,2],[0,1,5,4,3,2,1,4,0,5],[5,0,1,2,3,4,5,1,3,5]]
export const directions=['上','右','下','左']
export const jugActions=['装满左壶','装满右壶','左倒入右','右倒入左','倒空左壶','倒空右壶']
const range=n=>Array.from({length:n},(_,i)=>i)
const valid=(n,len)=>Number.isInteger(n)&&n>=0&&n<len
const sum=arr=>arr.reduce((a,b)=>a+b,0)
const turn=mask=>((mask<<1)&15)|(mask>>3)
const sides=[-4,1,4,-1]
export function trot(pos){
 return deltas.map(([dx,dy])=>[pos%5+dx,Math.floor(pos/5)+dy]).filter(([x,y])=>valid(x,5)&&valid(y,5)).map(([x,y])=>x+5*y)
}
function lamp(map,ix){
 for(let j=0;j<9;j++)if(Math.abs(ix%3-j%3)+Math.abs(Math.floor(ix/3)-Math.floor(j/3))<=1)map[j]^=1
}
function stream(s){
 let i=0,d=3
 s.flow=[]
 while(!s.flow.includes(i)&&(s.tiles[i]&(1<<d))){
  s.flow.push(i)
  const next=[0,1,2,3].find(k=>k!==d&&(s.tiles[i]&(1<<k)))
  if(i===11&&next===1){s.done=true;return}
  if((next===1&&i%4===3)||(next===3&&i%4===0))return
  i+=sides[next];d=(next+2)%4
  if(!valid(i,12))return
 }
}
function fraction(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function prizes(type){
 const qi=[12,15,9,14,9,12][type],stone=type===4?1:0,herb=type===2?1:0
 return {qi,stone,herb,label:'修为 +'+qi+(stone?'　灵石 +1':herb?'　灵草 +1':'')}
}
// A player's life and hall determine one reproducible puzzle. The board and
// intermediate states are ephemeral. Only the validated completion is saved.
export function trialBoard(id,uid){
 const info=persona(id)
 if(!info)return null
 const {game}=info,tier=Math.floor(id/12),rng=fraction(Math.imul(uid,20639)^Math.imul(id+7,64781))
 const rand=n=>Math.floor(rng()*n)
 const mix=arr=>{
  for(let i=arr.length-1;i>0;i--){let j=rand(i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}
  return arr
 }
 let b={...info,rule:instructions[game],tier,done:false}
 switch(game){
  case 0:{
   b.lamps=Array(9).fill(1)
   for(const i of mix(range(9)).slice(0,3+tier))lamp(b.lamps,i)
   break
  }
  case 1:{
   b.k=3+tier%2
   b.weights=mix(range(13).map(i=>i+2)).slice(0,7+tier%2)
   b.goal=sum(mix(b.weights.slice()).slice(0,b.k))
   b.used=[];b.weight=0;break
  }
  case 2:{
   b.poem=poems[tier];b.chars=mix(Array.from(b.poem));b.selected=-1
   if(b.chars.join('')===b.poem)b.chars.reverse()
   break
  }
  case 3:{
   const symbols=Array.from(['月泉竹鹤','砚墨印松','书云江舟','梅兰竹菊'][tier])
   if(tier>1)symbols.push('雪','山')
   b.cards=mix(symbols.concat(symbols));b.matched=[];b.open=-1;b.miss=null;break
  }
  case 4:{
   b.herbs=herbs[tier];b.dose=[0,0,0]
   b.count=5+tier
   const x=1+rand(b.count-2),y=1+rand(b.count-x-1),z=b.count-x-y
   b.powers=[[3+tier,1],[1,4],[2,2]]
   b.target=[0,1].map(k=>x*b.powers[0][k]+y*b.powers[1][k]+z*b.powers[2][k])
   b.level=[0,0];break
  }
  case 5:{
   b.heat=range(3).map((_,i)=>({center:24+rand(53),width:13-i*2-tier,period:2850-i*254-tier*114}))
   b.stage=0;break
  }
  case 6:{
   b.cuts=range(5+tier).map(()=>rand(4));b.window=2380-tier*165;b.stage=0;break
  }
  case 7:{
   const walk=[rand(25)]
   while(walk.length<7+tier){
    const free=trot(walk.at(-1)).filter(i=>!walk.includes(i))
    if(!free.length){walk.length=1;continue}
    walk.push(free[rand(free.length)])
   }
   b.at=walk[0];b.marks=[walk[2],walk[4],walk.at(-1)];b.stage=0
   b.block=mix(range(25).filter(i=>!walk.includes(i))).slice(0,4+tier)
   break
  }
  case 8:{
   b.rings=[1+rand(7),1+rand(7),1+rand(7)]
   break
  }
  case 9:{
   const offset=rand(6),seq=trails[tier].map(i=>(i+offset)%6)
   b.edges=mix(seq.slice(1).map((end,i)=>[seq[i],end]))
   b.at=seq[0];b.start=b.at;b.used=[];break
  }
  case 10:{
   const path=paths[tier]
   b.tiles=range(12).map(i=>{
    const j=path.indexOf(i)
    if(j<0)return [3,5,6,9,10,12][rand(6)]
    const a=j===0?3:sides.indexOf(path[j-1]-i),c=j===path.length-1?1:sides.indexOf(path[j+1]-i)
    let v=(1<<a)|(1<<c)
    for(let k=rand(4);k>0;k--)v=turn(v)
    return v
   })
   b.tiles[0]=path[1]===1?5:3;stream(b);break
  }
  case 11:{
   const recipe=[[3,5,4],[4,7,5],[5,8,6],[3,7,5]][tier]
   b.cap=recipe.slice(0,2);b.goal=recipe[2];b.water=[0,0];break
  }
 }
 return b
}
export function heatPoint(b,ms){
 const r=b.heat[b.stage]
 return 50-50*Math.cos(2*Math.PI*ms/r.period)
}
export function playStep(b,i){
 if(!Number.isSafeInteger(i)||i<0||b.done)return '这一步不在阵中。'
 switch(b.game){
  case 0:
   if(i>8)return '未找到这盏灯。'
   lamp(b.lamps,i);b.done=sum(b.lamps)===9;break
  case 1:{
   if(i>=b.weights.length)return '未找到这块玉。'
   if(b.used.includes(i))b.used.splice(b.used.indexOf(i),1)
   else if(b.used.length===b.k)return '右盘放满了，点已选的玉取下一块。'
   else b.used.push(i)
   b.weight=sum(b.used.map(j=>b.weights[j]))
   b.done=b.weight===b.goal&&b.used.length===b.k;break
  }
  case 2:
   if(i>=b.chars.length)return '简文缺字。'
   if(b.selected<0)b.selected=i
   else {
    const j=b.selected
    ;[b.chars[j],b.chars[i]]=[b.chars[i],b.chars[j]]
    b.selected=-1;b.done=b.chars.join('')===b.poem
   }
   break
  case 3:
   if(i>=b.cards.length||b.matched.includes(i)||b.open===i)return '另翻一枚尚未配对的印。'
   b.miss=null
   if(b.open<0)b.open=i
   else {
    if(b.cards[i]===b.cards[b.open])b.matched.push(b.open,i)
    else b.miss=[b.open,i]
    b.open=-1
    b.done=b.matched.length===b.cards.length
   }
   break
  case 4:{
   const j=i%3
   if(i>5)return '方中没有这味药。'
   if(i>=3&&b.dose[j]===0)return '此药尚未入炉。'
   if(i<3&&sum(b.dose)>=b.count)return '药量已足，请先减去一份。'
   b.dose[j]+=i<3?1:-1
   b.level=b.target.map((_,k)=>sum(b.dose.map((n,j)=>b.powers[j][k]*n)))
   b.done=sum(b.dose)===b.count&&b.level.every((n,j)=>n===b.target[j])
   break
  }
  case 5:{
   if(i<100||i>120000)return '火候记录失效，请重试。'
   const {center,width}=b.heat[b.stage]
   if(Math.abs(heatPoint(b,i)-center)>width)return '火候未准，等游标进金区再收火。'
   b.stage++;b.done=b.stage===b.heat.length;break
  }
  case 6:{
   const ms=Math.floor(i/4)
   if(ms<60||ms>b.window)return '剑气已过，接稳下一招。'
   if(i%4!==b.cuts[b.stage])return '方位不对，留心亮起的剑锋。'
   b.stage++;b.done=b.stage===b.cuts.length;break
  }
  case 7:
   if(!trot(b.at).includes(i)||b.block.includes(i))return '这一步落空了，请踩亮起的剑桩。'
   b.at=i
   if(i===b.marks[b.stage])b.stage++
   b.done=b.stage===b.marks.length
   break
  case 8:{
   if(i>2)return '星轮止转。'
   for(let k=i;k<=Math.min(i+1,2);k++)b.rings[k]=(b.rings[k]+1)%8
   b.done=b.rings.every(n=>!n);break
  }
  case 9:{
   const j=b.edges.findIndex(e=>i!==b.at&&e.includes(i)&&e.includes(b.at))
   if(j<0)return '这里没有直达的星线。'
   if(b.used.includes(j))return '这条线走过了，换一条或撤回。'
   b.at=i;b.used.push(j);b.done=b.used.length===b.edges.length;break
  }
  case 10:
   if(i>11)return '渠石越界。'
   b.tiles[i]=turn(b.tiles[i]);stream(b);break
  case 11:{
   if(i>5)return '没有这只壶。'
   const a=i%2,c=1-a,w=b.water.slice()
   if(i>=4)w[a]=0
   else if(i<2)w[a]=b.cap[a]
   else {const n=Math.min(w[a],b.cap[c]-w[c]);w[a]-=n;w[c]+=n}
   if(w[0]===b.water[0]&&w[1]===b.water[1])return '水量没变，换一个动作试试。'
   b.water=w;b.done=w[1]===b.goal;break
  }
 }
 return ''
}
export function rite(s,p,id,v){
 const fail=msg=>({ok:false,msg})
 if(!p||p.dead)return fail('此生已结。')
 if(p.race)return fail('巡天途中暂不能受课。')
 if(!persona(id)||v?.uid!==p.uid||v?.id!==id)return fail('人或殿已变，请重新拜访。')
 if(p.rites?.[id])return fail('此殿本世已受印，重练不再发奖。')
 if(!Array.isArray(v.moves)||v.moves.length<1||v.moves.length>256)return fail('请完整演练一遍。')
 const b=trialBoard(id,p.uid)
 for(let m of v.moves){
  const error=playStep(b,m)
  if(error)return fail(error)
 }
 if(!b.done)return fail('试炼未完，尚不能受印。')
 const gift=prizes(b.type)
 const record=(s.rites??={})[id]??={count:0,first:{uid:p.uid,name:p.name}}
 record.count++
 ;(p.rites??={})[id]={t:s.time,moves:v.moves.length}
 p.qi+=gift.qi;p.stone+=gift.stone;p.herb+=gift.herb
 const {grass,hp,orbs,sha,effect}=benefit(s,b.type)
 if(grass){s.grass+=grass;if(s.grass===12)s.growth=0}
 if(hp){s.hp-=hp;if(!s.hp)s.nextBeast=s.time+40}
 for(const i of orbs)s.orbs[i]=s.time
 s.sha-=sha
 return {ok:true,msg:gift.label+'　·　'+effect,change:'在'+b.name+'通过「'+b.trial+'」，'+effect+'。'}
}

// Preview and settlement use the same rules. Re-evaluate at settlement in case
// another player has already planted the field or defeated the beast.
export function benefit(s,type){
 let effect='',grass=0,hp=0,sha=0
 const orbs=[]
 if(type===2&&s.grass<12){
  grass=Math.min(2,12-s.grass)
  effect='青枫渡增种灵草 '+grass+' 株'
 }else if(type===3&&s.hp>0){
  hp=Math.min(2,s.hp)
  effect=s.hp>hp?'伏魔峰山魈气血减少 '+hp:'山魈退避四十息'
 }else if(type===1||type===4){
  for(let i=0;i<(s.orbs?.length||0)&&orbs.length<(type===4?5:3);i++)if(s.orbs[i]>s.time)orbs.push(i)
  if(orbs.length)effect='山中重现 '+orbs.length+' 点灵光'
 }
 if(!effect){
  sha=Math.min(s.sha||0,type===5?6:type===0?4:2)
  effect=sha?'全境煞气减少 '+sha:'山河澄明，殿前留名'
 }
 return {effect,grass,hp,sha,orbs}
}
