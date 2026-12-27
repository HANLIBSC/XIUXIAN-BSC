import {newWorld,evolve} from '../../src/society.js'
const w=newWorld(),best=[0,0],first=[0,0]
for(let n=0;n<300;n++){
 evolve(w,120)
 for(const b of Object.values(w.dynasty.wars)){
  if(b.siege&&w.cells[b.site].city<2)continue
  const min=Math.min(...b.teams.map(a=>a.size))
  const k=+b.siege
  if(min>=150&&!first[k])first[k]=w.tick
  best[k]=Math.max(best[k],min)
 }
}
console.log(best,first)
