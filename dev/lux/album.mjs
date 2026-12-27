import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const home='dev/lux/',out=home+'release/',shots=out+'光影实机/'
mkdirSync(shots,{recursive:true})
const scenes={sky:'九阙天廷',god:'仙尊石像',stair:'太宸长阶',street:'太微宫',gate:'宗门山门',night:'山门夜灯',valley:'南浦河道',river:'天枢港',twilight:'落霞',lane:'宗门长街',green:'南浦远眺',rain:'夜雨',high:'云上俯瞰',chamber:'内廷',face:'御剑',hall:'殿前'}
let lines=[],num=0
for (const [key,label] of Object.entries(scenes)){
 const stats=t=>JSON.parse(readFileSync(home+t+'/'+key+'.json'))
 const a=stats('ref'),b=stats('final')
 assert.deepEqual(a.cam,b.cam,key)
 assert.deepEqual([a.width,b.width,a.height,b.height],[1440,1440,880,880])
 copyFileSync(home+'final/'+key+'.png',shots+String(++num).padStart(2,'0')+'-'+label+'.png')
 if (num<=8) {
  const img=t=>'data:image/png;base64,'+readFileSync(home+t+'/'+key+'.png').toString('base64')
  lines.push('select('+[key,label,img('ref'),img('final')].map(x=>JSON.stringify(x)).join(',')+')')
 }
}
writeFileSync(out+'光影对照.html',readFileSync(home+'compare.html','utf8').replace('// INSERT FRAMES',()=>lines.join('\n')))
console.log('PASS',num,'paired cameras and',lines.length,'embedded sets')
