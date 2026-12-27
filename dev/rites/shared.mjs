import assert from 'node:assert/strict'
import {create,exchange} from '../../src/session.js'
import {halls} from '../../src/rooms.js'
import {solve} from './solve.mjs'
let game=create(),connections=new Map(),seq=0
function send(key,act,v,position,nonce=++seq){
 return exchange(game,connections,{key,act,v,position,active:false,present:true,nonce},0)
}
const peers=['听风','看云']
for(let key of peers)send(key,'enter',key)
for(let h of halls){
 const id=h.id
 for(let key of peers){
  const {uid}=game.players[key],v={id,uid,moves:solve(id,uid)}
  assert.ok(send(key,'visitHall',id).result.ok)
  assert.ok(!send(key,'rite',v).result.ok)
  const inside={room:id,x:0,z:4,y:0,yaw:0}
  assert.ok(!send(key,'rite',v,inside).result.ok)
  inside.z=-7
  const before=game.s.seq
  const reply=send(key,'rite',v,inside)
  assert.ok(reply.result.ok,reply.result.msg)
  assert.equal(reply.s.seq,before+1)
  const last=reply.s.events[0]
  assert.ok(last.what.includes(h.name)&&last.what.includes(h.trial))
  assert.equal(last.who.name,key)
  assert.equal(reply.others.length,key===peers[0]?0:1)
  const frozen=JSON.stringify(game)
  assert.ok(send(key,'rite',v,inside,seq).result.ok)
  assert.equal(JSON.stringify(game),frozen)
  game=JSON.parse(frozen)
  const snapshot=JSON.stringify([game.s,game.players])
  assert.ok(!send(key,'rite',v,inside).result.ok)
  assert.equal(JSON.stringify([game.s,game.players]),snapshot)
 }
 assert.equal(game.s.rites[id].count,2)
 assert.equal(game.s.rites[id].first.name,peers[0])
}
console.log('PASS',halls.length,'halls, alive/position validation, 2 lives, shared journal, reconnect, duplicate sends.')
