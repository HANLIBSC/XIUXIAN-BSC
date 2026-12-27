import assert from 'node:assert/strict'
import {fresh,age,apply,birth,tide,live,moveTo,costs,year} from '../src/world.js'
import {hoops,sites,course} from '../src/land.js'
import {clock,create,exchange} from '../src/session.js'
let s=fresh(),a=birth(s,'甲'),b=birth(s,'乙')
function at(p,i){Object.assign(p,{x:sites[i].x,y:sites[i].y,z:sites[i].z})}
function yes(p,id,v){let r=apply(s,p,id,v);assert(r.ok,id+' '+r.msg);return r}
function no(p,id,v){assert(!apply(s,p,id,v).ok,id)}
function light(p,n){let [x,y,z]=hoops[n];Object.assign(p,{x,y,z});yes(p,'orb',n)}
no(a,'repair');no(a,'lift');moveTo(b,{x:94,y:87,z:-125,yaw:0},s);assert.equal(b.y,87)
at(a,1);at(b,1);no(b,'lift');yes(a,'repair');no(b,'repair');assert.equal(b.stone,1)
yes(b,'lift');yes(b,'bless');no(b,'bless');assert.equal(s.events[0].from.uid,a.uid)
at(a,0);at(b,0);yes(a,'strip');yes(a,'strip');yes(b,'pick');no(a,'pick');assert.equal(s.grass,0)
let copy=structuredClone(s);copy.sha=0;tide(copy,10.01);tide(s,10.01)
assert.equal(copy.grass,1);assert.equal(s.grass,0)
yes(a,'plant');yes(b,'pick');assert.equal(s.events[0].from.uid,a.uid)
at(b,3);yes(b,'pill',true);at(a,4);yes(a,'wash');no(a,'wash')
light(a,0);no(a,'orb',0);light(a,1);light(a,2);yes(a,'break');at(a,2);yes(a,'found','听雪宗')
let world=structuredClone(s);at(b,2);yes(b,'learn');assert.equal(s.sect.students,1);no(b,'learn')
at(a,6);yes(a,'write','鹤归故里');yes(a,'rest');no(a,'plant')
let c=birth(s,'丙',a);assert.equal(s.sect.by.uid,a.uid);assert.equal(c.rank,0);assert.equal(c.life,2)
at(c,2);yes(c,'learn');let before=c.qi;light(c,3);assert.equal(c.qi-before,14)
at(c,8);yes(c,'mentor',2);yes(c,'beacon');light(b,4);assert.equal(s.events[0].from.uid,c.uid)
yes(c,'seal');no(c,'seal');assert.equal(s.seals,1)
for(let i=0;i<4;i++){
 at(c,8);yes(c,'beginRace');no(c,'cross',0);no(c,'seal')
 for(let [j,g] of course.entries()){
  Object.assign(c,{x:g.x,y:g.y,z:g.z});live(s,c,1.9);no(c,'cross',j+1);yes(c,'cross',j);no(c,'cross',j)
 }
 assert.equal(s.seals,Math.min(4,2+i));assert.equal(c.race,null)
}
assert.equal(s.donors.length,4);assert.equal(c.stone,1)
at(c,8);yes(c,'beginRace');live(s,c,56.1);no(c,'cross',0);assert(!c.race);no(c,'seal')
at(c,5);while(s.hp){tide(s,.51);yes(c,'strike');no(c,'strike')}
assert.equal(c.stone,2)
let previous=s.grass;s.growth=0;tide(s,(10+s.sha*.32)/2+.001);assert.equal(s.grass,previous+1)
live(s,b,b.limit*year);assert.equal(b.dead,'寿元已尽')
let d=birth(s,'丁',b)
for(let i=0;i<5;i++){
 while(d.qi<costs[i]){tide(s,12);light(d,(d.seen+8)%hoops.length)}
 if(i<4)yes(d,'break')
}
at(d,7);no(d,'ascend',2);yes(d,'ascend',3);assert.equal(d.dead,'渡劫飞升')
let db=create(),links=new Map(),cmd=(act,nonce,position={...sites[8],yaw:0})=>({key:'a',active:true,present:true,act,nonce,position})
exchange(db,links,cmd('enter','1'),0)
exchange(db,links,cmd('seal','2'),0);exchange(db,links,cmd('seal','2'),1)
assert.equal(db.s.seals,1);assert.equal(db.players.a.qi,10)
clock(db,links,2500,10);assert.equal(db.s.time,10);assert.equal(db.players.a.days,0)
assert.deepEqual(JSON.parse(JSON.stringify(db)).s.donors,db.s.donors)
console.log('PASS access, ecology, temple, signal, sect, shared flight, expiry, combat, rebirth, ascension, retries and empty world')
