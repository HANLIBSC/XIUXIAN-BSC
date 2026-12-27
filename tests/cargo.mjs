import assert from 'node:assert/strict'
import {newWorld,found,evolve,visibleWorld} from '../src/society.js'
import {attend,dispatch,office,freight,simulate,shipPose,loadText,workPose} from '../src/cargo.js'
import {plan,skyStep,wallParts} from '../src/geography.js'
import {create,exchange} from '../src/session.js'
const fresh=()=>{
 const w=newWorld()
 for(const [i,j] of [[3,0],[2,1],[0,3],[3,1]])found(w,plan(i,j))
 return w
}
{
 const w=fresh(),m=office(w).money
 for(const side of ['buy','sell'])assert.equal(simulate(w,side,100000),1000)
 assert.equal(m.levy,2000);assert.equal(m.works,700)
 assert.equal(m.world+m.works+m.creators+m.operations+m.reserve,m.levy)
 const before=structuredClone(m)
 for(const x of [-10,NaN,Infinity,.1])simulate(w,'buy',x)
 assert.deepEqual(m,before)
}
{
 const w=fresh(),g=office(w),a=w.cells['2,0'],b=w.cells['3,0']
 const p=plan(2,0)
 Object.assign(a,{food:90,wood:19});Object.assign(b,{food:30,wood:40})
 for(const k in w.cells)if(![a,b].includes(w.cells[k]))w.cells[k].blocked=20
 dispatch(w,[[a,p]],()=>{})
 assert.equal(g.ships.length,2);assert.equal(a.food,82);assert.equal(b.wood,36)
 assert.equal(b.food,30);assert.equal(a.wood,19)
 const q=structuredClone(w)
 q.cells['2,0'].blocked=20;q.tick=2
 dispatch(q,[],()=>{})
 assert.equal(q.cells['2,0'].food,90);assert.equal(q.cells['3,0'].wood,40)
 assert.equal(q.guild.traffic,0);assert.equal(q.guild.ships.length,0)
 const ship=g.ships[0]
 ship.risk=100
 const abandoned=structuredClone(w)
 abandoned.tick=2;dispatch(abandoned,[],()=>{})
 assert.equal(abandoned.cells['3,0'].food,34)
 const actor={uid:99,qi:1,stone:3,x:1,y:1,z:1}
 const help={id:ship.id,move:'help'}
 assert(!freight(w,actor,help).ok)
 Object.assign(actor,shipPose(ship,0))
 assert(freight(w,actor,help).ok)
 for(let i=0;i<20;i++)attend(w,actor)
 assert.equal(ship.guard[99].seconds,0)
 for(let i=1;i<=6;i++){w.carry=i;Object.assign(actor,shipPose(ship,i));attend(w,actor)}
 assert.equal(ship.guard[99].seconds,6)
 w.tick=2;w.carry=0;dispatch(w,[],()=>{});attend(w,actor);attend(w,actor)
 assert.equal(b.food,38);assert.equal(actor.stone,4);assert.equal(actor.qi,2)
 assert(actor.deed.what.includes(loadText(ship.load)));assert(!freight(w,actor,help).ok)
}
{
 const data=create(),w=data.frontier=fresh(),users=new Map()
 let n=0
 const send=(act,v,nonce=String(++n),key='helper')=>exchange(data,users,{key,act,v,nonce,present:true},n)
 send('enter','远行');send('enter','行者','new','other')
 evolve(w,244)
 const g=office(w),bridge=Object.values(g.bridges).find(b=>b.stage&&b.stock.wood>=4&&b.stock.ore>=2&&b.stock.food>=2)
 const prev=bridge.stage,old=structuredClone(bridge.stock)
 const help={id:bridge.id,move:'help'}
 assert(!send('freight',help).result.ok)
 assert(send('freight',{...help,move:'go'}).result.warp)
 assert(send('freight',help,'one').result.ok)
 const r=send('freight',help,'one')
 assert(r.result.ok&&r.p.deed.what.includes('铺'))
 assert.equal(bridge.stage,prev+1)
 assert.equal(bridge.stock.wood,old.wood-4);assert.equal(bridge.stock.food,old.food-2);assert.equal(bridge.stock.ore,old.ore-2)
 assert(!send('freight',help).result.ok)
 const edge=workPose(bridge),atlas=visibleWorld(w,edge)
 assert.equal(skyStep(edge.x,edge.y+1,edge.z,atlas),edge.y)
 assert.equal(skyStep(edge.x+9*bridge.dx,edge.y+1,edge.z+9*bridge.dz,atlas),0)
 const r2=w.cells[g.cities[0]],c=r2.raising,ore=r2.ore
 assert(send('freight',{id:c.id,move:'go'},'two','other').result.ok)
 assert(send('freight',{id:c.id,move:'help'},'three','other').result.ok)
 assert.equal(r2.ore,ore-1);assert.equal(c.stage,1)
 assert(wallParts(r2.city,c).length)
 const q=JSON.parse(JSON.stringify(w))
 evolve(w,30*60)
 for(let i=0;i<60;i++)evolve(q,30)
 assert.deepEqual(JSON.parse(JSON.stringify(w.guild)),JSON.parse(JSON.stringify(q.guild)))
 assert(Object.values(g.bridges).some(b=>b.done))
 assert(g.money.spent>0&&g.money.spent<=g.money.works)
 const dry=fresh();office(dry).dry=true
 evolve(dry,30*60)
 assert.equal(dry.guild.money.spent,0)
 assert(Object.values(dry.guild.bridges).some(b=>b.done))
}
console.log('PASS buy/sell levy, stock debits, embargo return, risk, escorted payout, site reach, retry, collision, two participants, reload and a zero-budget bridge')
