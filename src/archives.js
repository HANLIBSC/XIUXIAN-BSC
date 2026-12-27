// Standard JSON throughout, including the original compact saves. Keep both
// conversion directions below V8's per-string limit as the ledger grows.
import fs from 'node:fs'
import {StringDecoder} from 'node:string_decoder'

const block=1024*1024, rows=512
function* encode(value,branch=true){
 if(!value||typeof value!=='object'){yield JSON.stringify(value);return}
 const array=Array.isArray(value)
 yield array?'[':'{'
 let sep=''
 if(array){
  for(let i=0;i<value.length;i+=rows){
   yield sep+JSON.stringify(value.slice(i,i+rows)).slice(1,-1)
   sep=',\n'
  }
 }else if(branch){
  // Recurse through the world headers, then batch the individual ledgers.
  for(const k of Object.keys(value)){
   const v=value[k]
   if(v===undefined||typeof v==='function'||typeof v==='symbol')continue
   yield sep+JSON.stringify(k)+':'
   yield* encode(v,k==='frontier'||k==='ink'||k==='dynasty')
   sep=','
  }
 }else{
  let batch=Object.create(null),n=0
  for(const k in value)if(Object.hasOwn(value,k)){
   batch[k]=value[k]
   if(++n===rows){
    const part=JSON.stringify(batch).slice(1,-1)
    if(part){yield sep+part;sep=',\n'}
    batch=Object.create(null);n=0
   }
  }
  if(n){
   const part=JSON.stringify(batch).slice(1,-1)
   if(part)yield sep+part
  }
 }
 yield array?']':'}'
}

export function writeArchive(file,data){
 const tmp=file+'.new'
 const fd=fs.openSync(tmp,'w')
 try{
  try{
   let buf=''
   for(const part of encode(data)){
    buf+=part
    if(buf.length>=block){fs.writeFileSync(fd,buf);buf=''}
   }
   if(buf)fs.writeFileSync(fd,buf)
  }finally{fs.closeSync(fd)}
  fs.renameSync(tmp,file)
 }catch(e){fs.rmSync(tmp,{force:true});throw e}
}

// At each level, parse complete runs of siblings with the native parser.
// If the first child spans a block, descend into it instead of accumulating
// the whole subtree. No reliance on newlines or dictionary key ordering.
export function readArchive(file,size=block){
 if(fs.statSync(file).size<=size)return JSON.parse(fs.readFileSync(file,'utf8'))
 const bytes=Buffer.allocUnsafe(size),decoder=new StringDecoder('utf8')
 const fd=fs.openSync(file,'r')
 let raw='',pos=0,eof=false
 function more(){
  const n=fs.readSync(fd,bytes,0,size,null)
  eof=!n
  raw=raw.slice(pos)+(n?decoder.write(bytes.subarray(0,n)):decoder.end())
  pos=0
 }
 function peek(){
  while(true){
   while(pos<raw.length&&' \t\n\r'.includes(raw[pos]))pos++
   if(pos<raw.length||eof)return raw[pos]
   more()
  }
 }
 function expect(char){
  if(peek()!==char)throw new SyntaxError('存档 JSON 不完整或分隔符错误')
  pos++
 }
 function scalar(key=false){
  const quoted=peek()==='"'
  if(key&&!quoted)throw new SyntaxError('存档缺少字段名')
  if(quoted)pos++
  let start=quoted?pos-1:pos,s='',escape=false
  for(;;){
   if(pos===raw.length){
    s+=raw.slice(start)
    if(eof)return JSON.parse(s)
    more();start=0;continue
   }
   const c=raw[pos]
   if(!quoted&&',]} \t\r\n'.includes(c))return JSON.parse(s+raw.slice(start,pos))
   pos++
   if(escape)escape=false
   else if(c==='\\')escape=true
   else if(quoted&&c==='"')return JSON.parse(s+raw.slice(start,pos))
  }
 }
 function value(){
  const open=peek()
  if(open!=='{'&&open!=='[')return scalar()
  const array=open==='[',close=array?']':'}',out=array?[]:Object.create(null)
  pos++
  let first=true
  while(peek()!==close){
   if(!first)expect(',')
   first=false
   peek()
   let end=pos,depth=0,quoted=false
   for(let i=pos;i<raw.length;i++){
    const c=raw[i]
    if(quoted){
     if(c==='\\')i++
     else if(c==='"')quoted=false
    }else if(c==='"')quoted=true
    else if(c==='['||c==='{')depth++
    else if(c===']'||c==='}'){
     if(!depth){end=i;break}
     depth--
    }else if(c===','&&!depth)end=i
   }
   if(end>pos){
    const group=JSON.parse(open+raw.slice(pos,end)+close)
    if(array){for(const item of group)out.push(item)}
    else Object.assign(out,group)
    pos=end
   }else if(array)out.push(value())
   else{
    const key=scalar(true);expect(':')
    out[key]=value()
   }
  }
  pos++
  return array?out:Object.setPrototypeOf(out,Object.prototype)
 }
 try{
  const data=value()
  if(peek()!==undefined)throw new SyntaxError('存档 JSON 尾部有多余内容')
  return data
 }finally{fs.closeSync(fd)}
}
