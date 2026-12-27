import {sealOffice,verify65} from './src/seal65.js'
import {createServer} from 'node:http'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {readArchive,writeArchive} from './src/archives.js'
import {create,clock,exchange} from './src/session.js'
const port=Number(process.env.PORT||5828)
const loc=process.env.WORLD||fileURLToPath(new URL('./山河存档.json',import.meta.url))
const rootHTML=new URL('./问山.html',import.meta.url)
const html=fs.existsSync(rootHTML)?rootHTML:new URL('./play/index.html',import.meta.url)
const page=Buffer.from(fs.readFileSync(html,'utf8').replace('<html lang=','<html data-shared lang='))
let data=fs.existsSync(loc)?readArchive(loc):create()
const sign=sealOffice(data,'shared')
let dirty=false,last=performance.now()
const connections=new Map()
function save(){
 if(!dirty)return
 writeArchive(loc,data);dirty=false
}
function advance(){
 const t=performance.now(),dt=Math.min(.45,(t-last)*.001);last=t
 if(clock(data,connections,t,dt,Date.now()))dirty=true
}
advance()
setInterval(advance,100)
setInterval(save,1600)
process.on('SIGINT',()=>{advance();dirty=true;save();process.exit()})
process.on('SIGTERM',()=>{advance();dirty=true;save();process.exit()})
const server=createServer(async(req,res)=>{
 try{
  if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host))return res.writeHead(403).end()
  const path=req.url.split('?')[0]
  if(path==='/wenshan'&&req.method==='GET')return res.writeHead(200,{'Content-Type':'text/plain'}).end('WENSHAN-56')
  if(path==='/'&&req.method==='GET'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'})
   return res.end(page)
  }
  if((path==='/seal65'||path==='/verify65')&&req.method==='POST'&&req.headers['content-type']==='application/json'&&req.headers.origin==='http://'+req.headers.host){
   let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>16000)return res.writeHead(413).end()}
   const body=JSON.parse(raw)
   res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store')
   try{
    if(path==='/verify65')return res.end(JSON.stringify(await verify65(body.chain,body.proof)))
    if(typeof body.key!=='string'||!/^[a-f0-9-]{32,40}$/.test(body.key)||!data.players[body.key])throw Error('请先入山')
    const result=await sign(body.key,body)
    if(body.step==='finish'){dirty=true;save()}
    return res.end(JSON.stringify(result))
   }catch(e){res.statusCode=400;return res.end(JSON.stringify({error:e.message}))}
  }
  if(path==='/state'&&req.method==='POST'&&req.headers['content-type']==='application/json'&&(!req.headers.origin||req.headers.origin==='http://'+req.headers.host)){
   let raw='';for await(let chunk of req){raw+=chunk;if(raw.length>4096)return res.writeHead(413).end()}
   const body=JSON.parse(raw)
   if(typeof body.key!=='string'||!/^[a-f0-9-]{32,40}$/.test(body.key))throw Error()
   if(body.act&&(typeof body.act!=='string'||typeof body.nonce!=='string'))throw Error()
   advance()
   const reply=exchange(data,connections,body,performance.now())
   if(body.act){dirty=true;save()}
   res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
   return res.end(JSON.stringify(reply))
  }
  res.writeHead(404).end()
 }catch(e){if(!res.headersSent)res.writeHead(400);res.end()}
})
server.listen(port,'127.0.0.1',()=>console.log('问山  http://127.0.0.1:'+port+'/'))

