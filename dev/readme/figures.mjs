// Run at the repository root with Node 24. No browser, download or player save.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {newWorld, evolve} from '../../src/society.js'
import {headline} from '../../src/history.js'
import {person} from '../../src/lives.js'
import {office, simulate} from '../../src/cargo.js'
import {plan, span, coastHeight} from '../../src/geography.js'
import {costs} from '../../src/world.js'
import {realms} from '../../src/land.js'

const w = newWorld()
const series = []
for (let tick=0; tick<=136; tick+=4) {
  if (tick) evolve(w, 120)
  const province = w.cells['2,1']
  const label = id => w.dynasty.groups[id]?.name
  series.push({tick, living:Object.keys(w.ink.people).length,
    known:Object.keys(w.cells).length, city:label(province?.owner),
    vein:label(province?.keeper), squads:province?.guard})
}
const last = series.at(-1)
const chapter = headline(w)
const founder = person(w,chapter.who)
const house = w.ink.houses[founder.founded]
const conflict = series.filter(s=>s.tick>=house.born)
assert.equal(chapter.kind, '覆灭')
assert.deepEqual([founder.name, founder.rebel, house.born, house.end],['洛心琴',32,112,136])
assert.equal(conflict[0].city,'丹月剑宗')
assert.equal(last.city,'照阙剑宗')
assert.equal(conflict.find(row=>row.vein!==row.city)?.tick,128)
console.log(chapter.title, chapter.text)
console.table(conflict)
console.log('Living roster',series[0].living,last.living,'events',w.ink.count)
const experiment={}
for(const side of ['buy','sell']) simulate(experiment,side,100000)
const {money}=office(experiment)
assert.deepEqual([money.levy,money.works],[2000,700])
const check=process.argv.includes('--check')
const dir=new URL('../../docs/figures/',import.meta.url)
if (!check) mkdirSync(dir,{recursive:true})

const ink='#151a28', paper='#fff6df', gold='#f7c373', pale='#c6cde0', fire='#ff9176', rule='#424c61', lilac='#b7ade4'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
for(const lang of ['zh','en']){
  const t=(zh,en)=>lang==='zh'?zh:en
  let body=''
  const rect=(x,y,width,height,fill)=>body+=`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${fill}"/>\n`
  const path=(d,stroke=rule,width=1,fill='none',extra='')=>body+=`<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}" ${extra}/>\n`
  const dot=(x,y,r,fill)=>body+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>\n`
  const text=(x,y,s,size=21,color=paper,anchor='start',bold=400)=>body+=`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${bold}" fill="${color}">${esc(s)}</text>\n`
  const center=(x,y,s,size,color,weight)=>text(x,y,s,size,color,'middle',weight)
  function plate(name,height,title,subtitle,draw){
    body=''
    rect(0,0,1000,height,ink)
    text(40,52,title,30,paper,'start',650)
    text(40,88,subtitle,20,pale)
    draw()
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${height}" viewBox="0 0 1000 ${height}" role="img" aria-labelledby="title desc">
<title id="title">${esc(title)}</title><desc id="desc">${esc(subtitle)}</desc>
<g font-family="Arial, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif">
${body}</g>
</svg>
`
    const dest=new URL(name+'.'+lang+'.svg',dir)
    if(check) assert.equal(readFileSync(dest,'utf8'),svg,'Stale diagram '+dest.pathname.split('/').at(-1))
    else writeFileSync(dest,svg)
  }

  plate('qianshan',407,t('千山洲 · 灵脉先失，城池后破','Qianshan lost its vein before the city fell'),
    t('每四候记录一次归属。下排是城内驻守的队数，每队十人。','One snapshot every four turns. Each garrison squad has ten members.'),()=>{
    const x=i=>194+i*118
    const labels=[t('候','Turn'),t('灵脉','Vein'),t('城池','City'),t('驻军','Squads')]
    labels.forEach((s,i)=>text(40,144+62*i,s,21,pale))
    for(const [i,row] of conflict.entries()){
      center(x(i)+54,144,row.tick,22,paper)
      for(const [j,owner] of [row.vein,row.city].entries()){
        const original=owner===house.name
        rect(x(i),169+j*62,108,51,original?gold:fire)
        center(x(i)+54,202+j*62,original?t('丹月','Danyue'):t('照阙','Zhaoque'),19,ink,600)
      }
      center(x(i)+54,330,row.squads,23,paper)
    }
    text(40,378,t('第 128 至 132 候的两次议事，城门和矿口分别掌握在不同门派手里。','At turns 128 and 132, the gate and the mine answered to different sects.'),20,gold)
  })

  plate('relief',602,t('千山洲 · 从坐标重建地形','Qianshan reconstructed from coordinates'),
    t('北方在上。每隔 2 个世界单位采样一次，只画地形，城墙和树木另算。','North is up. Terrain sampled every 2 world units, excluding buildings and trees.'),()=>{
    const m=plan(2,1)
    const colors=['#283247','#61576a','#926558','#be865c','#edb875','#fff0c7']
    const cells=Array.from({length:colors.length},()=>[])
    const x0=m.i*span-span/2, z0=m.j*span-span/2
    const size=span/2
    // One compact path per height band. Runs within a scanline share edges.
    for(let j=0;j<size;j++){
      let band=0,start=0
      for(let i=0;i<=size;i++){
        const next=i===size?-1:Math.ceil(coastHeight(x0+2*i,z0+2*j)/25)
        if(next===band) continue
        if(band) cells[band].push(`M${start} ${j}h${i-start}v1h${start-i}Z`)
        band=next
        start=i
      }
    }
    body+='<g transform="translate(42 116) scale(1.4)" shape-rendering="crispEdges">\n'
    rect(0,0,size,size,colors[0])
    for(let i=1;i<colors.length;i++)path(cells[i].join(''),'none',0,colors[i])
    body+='</g>\n'
    const cx=42+(m.x-x0)*.7,cy=116+(m.z-z0)*.7
    dot(cx,cy,10,ink)
    dot(cx,cy,5,paper)
    text(546,155,t('洲格 (2, 1)   ·   丹枫群峰','Cell (2, 1)   ·   Maple Peaks'),24,gold,'start',600)
    dot(554,201,7,paper)
    text(576,208,t('聚落中心','Town center')+'   ('+m.x+', '+m.z+')',21,paper)
    text(546,269,t('地面高度','Ground elevation'),21,pale)
    const labels=[t('海面','Water'),'0 – 25','25 – 50','50 – 75','75 – 100','> 100']
    colors.forEach((c,i)=>{
      rect(546,294+i*36,52,21,c)
      text(619,312+i*36,labels[i],20)
    })
    rect(546,541,112,3,paper)
    path('M546 535v14M658 535v14',paper,2)
    text(676,550,t('160 个世界单位','160 world units'),19,pale)
  })


  plate('roster',425,t('修士名册 · 前 136 候','Living cultivators over the first 136 turns'),
    t('每四候统计一次在世修士，含招募、补员和新登记的人物。','A count every four turns, including new recruits, replacements and new registrations.'),()=>{
    const X=row=>98+row.tick*6, Y=row=>350-row.living*.132
    for(const n of [0,400,800,1200,1600]){
      const y=Y({living:n})
      path(`M98 ${y}H914`)
      text(79,y+6,n,19,pale,'end')
    }
    const curve=series.map(row=>`${X(row)} ${Y(row)}`).join(' L')
    path(`M98 350 L${curve} L914 350Z`,'none',0,'#463932')
    path('M'+curve,gold,4)
    for(const i of [0,32,64,96,136]){
      const row=series[i/4],x=X(row),y=Y(row)
      dot(x,y,6,gold)
      center(x+(i===0?21:0),y-16,row.living,21,paper,600)
      center(x,389,t('第 '+i+' 候','T'+i),19,pale)
    }
  })

  plate('realms',442,t('修行 · 每一步需要多少修为','Cultivation cost of each step'),
    t('每条显示单次消耗。右侧是从炼气开始的累计消耗。','Bars show the cost of one step. Totals include all preceding steps.'),()=>{
    let cumulative=0
    const names=['Foundation','Golden Core','Nascent Soul','Spirit Transformation','Ascension']
    text(948,128,t('累计','Total'),19,pale,'end')
    costs.forEach((cost,i)=>{
      cumulative+=cost
      const y=165+i*55, width=cost*4.65
      text(42,y,t('进入'+realms[i],names[i]),21,paper)
      rect(275,y-21,width,23,i===4?fire:gold)
      text(292+width,y,cost,20,paper,'start',600)
      text(948,y,cumulative,22,pale,'end')
    })
  })

  // The four stages illustrate a bridge shipment. Only the tax chart below
  // uses mock volume. The convoy and protocol schematics are explanatory.
  plate('cargo',417,t('一船桥材怎样变成一跨天桥','How one shipment becomes a bridge span'),
    t('一跨用四木、两矿、两粮。下图按足额送达、完成施工绘制。','A span takes 4 timber, 2 ore and 2 grain. This example arrives intact.'),()=>{
    for(const x of [206,451,696])path(`M${x} 188h91m-10 -8l10 8 -10 8`,pale,2.5)
    // Warehouse, junk, crane, bridge. Coordinates are local to the figure.
    path('M70 168L129 138 188 168 173 170H82Z',gold,3,'#493827')
    path('M85 173V221H173V173M74 222H184M116 221V184H144V221',gold,4)
    path('M314 205Q370 217 436 203L419 226H340Z',gold,3,'#493827')
    path('M372 207V126M376 131Q402 149 413 190L376 198ZM363 151L329 192H363Z',fire,3,'#663730')
    path('M548 220H640M574 220V136L654 153H554M592 220L575 163M631 154V181',gold,4)
    rect(611,181,39,30,fire)
    path('M792 164H934M802 169V221H813C816 164 907 164 912 221H924V169M798 154H929',gold,4)
    for(const x of [804,834,864,894,924])path(`M${x} 146v18`,gold,3)
    const states=[t('两岸出仓','Dispatch'),t('御剑护送','Escort'),t('工地入库','Delivery'),t('铺设桥面','Build')]
    const notes=[t('先扣库存','Stock debited'),t('跟船满 6 秒','Stay for 6 s'),t('仍须凑齐用料','Check all supplies'),t('进度增加一跨','Add one span')]
    states.forEach((s,i)=>{center(129+245*i,274,s,25,paper,600);center(129+245*i,310,notes[i],20,pale)})
    for(let i=0;i<8;i++)rect(42+115*i,348,108,11,i===0?gold:rule)
    text(42,392,t('八跨合龙后，同一条航线的后续航程从 60 秒缩短到 30 秒。','After eight spans, the next voyage on this route takes 30 seconds instead of 60.'),20,gold)
  })

  plate('levy',394,t('两笔模拟成交，工程账上多了多少','How much reaches the works fund?'),
    t('买入 1,000，卖出 1,000，各收 1%。图中合计 20 个模拟单位。','A buy of 1,000 and a sale of 1,000 at 1% each yield 20 simulated units.'),()=>{
    const parts=[['works',gold,t('天桥工钱','Bridge wages')],['world','#97b1e0',t('世界资金','World fund')],
      ['creators',fire,t('创作者','Creators')],['operations',lilac,t('运营','Operations')],['reserve','#c1ca99',t('储备','Reserve')]]
    let x=42
    parts.forEach(([key,color,label],i)=>{
      const value=money[key], share=value/money.levy, width=916*share
      rect(x,128,width-3,64,color)
      center(x+width/2-1,169,Math.round(share*100)+'%',24,ink,650)
      x+=width
      const column=46+184*i
      text(column,246,label,20,color)
      text(column,290,(value/100).toFixed(2),30,paper,'start',650)
    })
    text(44,350,t('支付一跨需要 8。若起初余额为零，这两笔还差 1，桥材另计。','One paid span costs 8. Starting at zero leaves a shortfall of 1, plus materials.'),20,gold)
  })

  plate('seal',558,t('山河印 · 一次签发的往返过程','What happens when you issue a seal'),
    t('正式同游流程。只有签印或主动复验才需要连接主网。','Shared mode. Issuance and online rechecks contact BSC mainnet.'),()=>{
    const X=[130,493,866]
    ;[t('浏览器','Browser'),t('本机服务','Local server'),t('主网节点','BSC node')].forEach((s,i)=>{
      center(X[i],147,s,24,gold,650)
      path(`M${X[i]} 165V505`,rule,2,'none','stroke-dasharray="5 6"')
    })
    function message(i,j,y,label,color=paper){
      const a=X[i], b=X[j], back=i<j?-10:10
      path(`M${a} ${y}H${b}m${back} -7l${-back} 7 ${back} 7`,color,2.5)
      center((a+b)/2,y-12,label,20,color)
    }
    message(0,1,209,t('请求签印 · 公钥','Request with public key'))
    message(1,0,265,t('事由与挑战 · 120 秒','Event and 120 s challenge'))
    message(0,1,321,t('本机签名后提交','Return local signature'),gold)
    message(1,2,373,t('检查链 56，锁定区块','Check chain 56 and pin block'))
    message(1,2,429,t('原签名与改动后的对照','Original and changed signature'))
    message(2,1,477,t('必须分别返回 1 和 0','Require results 1 and 0'),gold)
    message(1,0,514,t('复核事件，返回回执','Recheck event and issue receipt'),gold)
  })
}
console.log(check?'Verified all bilingual figures.':'Wrote all bilingual figures.')
