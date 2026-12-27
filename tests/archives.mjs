import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import {join} from 'node:path'
import {readArchive,writeArchive} from '../src/archives.js'

const dir=fs.mkdtempSync(join(os.tmpdir(),'wenshan-archive-')),file=join(dir,'mock.json')
try{
 const text='江湖🗻 \t\r\n " ] } { ,[ : \\ \\" \u0000 \ud801'
 const row={name:text,[text]:true,events:[null,-2.3e-24,13,false,'\\'],empty:[],item:{},['__proto__']:{test:1}}
 const sample={s:{t:43},frontier:{ink:{people:{1:row},older:[row]},order:['3,-2'],cells:{'3,-2':{i:3,j:-2}}},players:{},acks:{}}
 for(const fmt of [0,2]){
  fs.writeFileSync(file,JSON.stringify(sample,null,fmt))
  for(const size of [1,3,7,17,35,65,123,1024*1024])assert.deepEqual(readArchive(file,size),sample)
 }
 const dead={},older=[]
 for(let i=0;i<4800;i++){
  dead[i]={...row,id:i}
  older.push({i,title:text})
 }
 const large={...sample,frontier:{...sample.frontier,ink:{dead,older,people:{1:row},names:{},skip:undefined}}}
 const expected=JSON.parse(JSON.stringify(large))
 fs.writeFileSync(file,JSON.stringify(large))
 assert.deepEqual(readArchive(file),expected)
 writeArchive(file,large)
 const good=fs.readFileSync(file,'utf8')
 assert.ok(good.includes(',\n')&&good.length>1024*1024)
 assert.deepEqual(JSON.parse(good),expected)
 assert.deepEqual(readArchive(file),expected)
 assert.deepEqual(readArchive(file,491),expected)
 assert.equal({}.test,undefined)
 assert.throws(()=>writeArchive(file,{...large,invalid:1n}),TypeError)
 assert.equal(fs.readFileSync(file,'utf8'),good)
 assert.ok(!fs.existsSync(file+'.new'))
 for(const bad of ['{"k":"未结束','[1,]','[1,2','{"x":1 "x":2}','{"x":}', '{"x":[]]','[true]{}','{"a":2,}','{"x":[1,2]} garbage']){
  fs.writeFileSync(file,bad)
  for(const size of [1,3,5,9])assert.throws(()=>readArchive(file,size),SyntaxError)
 }
 writeArchive(file,sample)
 assert.deepEqual(readArchive(file),sample)
 console.log('PASS old & new JSON, batched archives, UTF-8 boundaries, failed writes and damaged input')
}finally{fs.rmSync(dir,{recursive:true,force:true})}
