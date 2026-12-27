import {newWorld,evolve} from '../../src/society.js'
import {report} from '../../src/sects.js'
import fs from 'node:fs'
function study(w){
 let t=w.tick
 for(const n of [4,8,24,24,60,120,240,480]){
  const then=performance.now()
  evolve(w,n*30)
  let f=report(w)
  console.log(w.tick-t,f.rows.length, f.factions.length,Object.values(f.tally).join('/'),f.rows.filter(a=>a[3]>0).length,f.factions[0]?.lands,round(performance.now()-then))
 }
 console.log(w.dynasty.annals.slice(0,4))
}
const round=Math.round
study(newWorld())
if(process.argv[2])study(JSON.parse(fs.readFileSync(process.argv[2])).frontier)

