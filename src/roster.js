import {randomAt} from './geography.js'
const {floor,min}=Math
const names='苏闻顾白萧崔洛陆祁谢齐陈叶沈江容祝卫云许林秦宋温'
const middle='云疏听映沐照逐若暮知清长孤流鹤无临修月应归青'
const end='川风澜笙雪尘音雨遥岚鸿舟山渊柳歌霜鲤镜秋星岫'
// Keep a stable slot for every surviving captain. Auto-raised local troops
// use the same roster when a player first assumes command.
export function muster(r){
 if(r.lineage!==r.owner){r.lineage=r.owner;r.cadres=[]}
 const list=r.cadres??=[]
 list.length=min(list.length,r.guard)
 while(list.length<r.guard){
  const n=r.serial=(r.serial||0)+1
  const toss=(tag,len)=>floor(randomAt(r.i*197+n,r.j+r.owner*13,tag)*len)
  const name=names[toss(3,names.length)]+middle[toss(4,middle.length)]+end[toss(5,end.length)]
  list.push([name,toss(6,3),0])
 }
 return list
}
