import {heart,outlying,coastHeight} from './geography.js'
import {heavenGround} from './heavenground.js'
import {relicGround} from './relicground.js'
import {throneGround} from './throneground.js'
import {spineHeight,skyFloor} from './spine.js'
import {courtGround} from './citadel.js'
// Coordinates in metres, +y is up, the south cove opens to the north.
export const sites=[
 ['青枫渡',-12,2,6,'渡','种灵草，采药，留一株给后来人'],
 ['玄天观',54,3,-74,'观','修复云阵，接引同道前往悬空山'],
 ['听松书院',-75,2,29,'宗','开宗立派，立碑授法'],
 ['丹霞谷',57,2,37,'丹','用两株灵草开炉炼丹'],
 ['洗心泉',-62,2,-70,'泉','涤去煞气，滋养地脉'],
 ['伏魔峰',0,3,-133,'魔','找到山魈，用剑气降伏它'],
 ['长明祠',-8,2,96,'祠','在山中留下姓名与心愿'],
 ['悬空山',94,81,-125,'仙','云阵直达，悟剑、引天雷与飞升'],
 ['币安天枢港',4,2.6,2,'港','点亮四方金印，开启全境御风加速'],
 ['万剑汀',-394,4,-52,'剑','鸣响古剑，让西海的剑阵重新升空'],
 ['桃溪坞',382,4,89,'桃','放出花灯，让四方旅人循光而来'],
 ['九叠瀑',-58,7,-414,'瀑','唤醒北境水脉，驱散谷中浊气'],
 ['归潮海',-86,5,406,'潮','点亮海上星环，接引远客'],
 ['云上京',309,143,-354,'京','玄天云阵开启后可登临，点亮天城']

].map(([name,x,y,z,tag,hint],i)=>({name,x,y,z,tag,hint,i}))
// Map extents used by the original hand-authored route and place index.
export const bounds=heart
export const skySite=i=>i===7||i===13
export const ceiling=()=>Infinity
export const bridge={x:-4.7,z:136}
export const regions=['唤起剑阵','放出花灯','疏通水脉','唤醒潮门','点亮天城']
export const realms=['炼气','筑基','金丹','元婴','化神','飞升']
export const hoops=[[0,2.86,42],[1.6,3.2,22],[-11,3.2,7],[1,8,-18],[14,9,-40],[36,7,-58],[54,6,-74],[59,7,-10],[57,5.5,21],[24,9,58],[-37,10,67],[-67,7,42],[-61,8,-37],[-55,7,-69],[-29,13,-112],[0,6,-133],[70,22,-138],[-95,27,-100],[-97,12,4]]
// Centre, base elevation, scale, asset and rotation. Used by both placement and clearance.
export const buildings=[
 [-24.3,4.02,.5,1,'Sanctum',.94],[71,8.78,-82,1,'Pagoda',-1.13],[-89,5.48,15,1,'Pagoda',.84],
 [75,4.37,46,1,'Sanctum',-1.98],[-83.4,6.18,-76,1,'Lodge',1.29],[-4,9.88,-156,1.12,'Pagoda',.17],
 [-19,4.49,111,1,'Sanctum',2.55],[95.4,80.87,-141,1.07,'Sanctum',-.067],
 [-26,3.15,-10,.65,'Lodge',.22],[-36,3.3,-3,.73,'Lodge',.87],[22,4.11,23,.76,'Lodge',-.91],[27,3.42,36,.69,'Lodge',-.72],[36,2.61,31,.57,'Lodge',1.48],
 [-99,4.78,13,.73,'Lodge',.4],[-28,3.12,106,.66,'Lodge',1.76],[106.6,80.45,-140,.76,'Pagoda',-.26],
 [83,80.28,-142,.74,'Pagoda',.16],[-14,-.29,-13,1.08,'Pagoda',.03],[22,-.26,-13,1.17,'Pagoda',-.13],
 [16,-.412,-30,1.38,'Pagoda',-.19],[-9,-.411,-28.9,1.01,'Lodge',.13],
 [10.5,4.18,146,.807,'Lodge',-.87],[23,13.7,125,.95,'Pagoda',-.48],[-34.3,7.8,136,.82,'Lodge',1.39],
 [359,4.2,74,1.09,'Sanctum',.84],[397,5.07,76,1,'Lodge',-.54],[418,8.95,62,1.08,'Pagoda',-.4],
 [-102,6.4,-444,1.21,'Lodge',.93],[-362,7,-86,.96,'Sanctum',-.71],

]
export const hills=[
 [-26,0,15.4,18,4.3],[-24,56,11.6,11,4.1],[26,27,13,19,4.55],[-19,110,16,14,4.7],
 [71,-82,16,17,9],[-90,14,19,17,5.8],[76,46,18,21,6],[-84,-76,21,22,6.4],[-4,-157,16,21,10],
 [-39,16,10,11,13],[33,19,9,9,8],[-48,-29,14,16,46],[-50,-48,12,11,31],[37,-47,11,11,24],[83,-21,13,20,42],
 [-91,-22,8,12,27],[34,88,11,14,27],[55,90,12,14,22],[-71,101,12,15,31],[20,-106,11,11,16],
 [106,-105,11,7,31],[-23,-87,8,13,17],[-116,44,15,12,37],[95,0,9,12,19],
 [4,-189,26,21,51],[-122,-128,28,16,77],[-131,-76,17,20,58],[132,-78,22,17,37],
 [42,167,26,26,46],[-165,-34,20,18,52],[139,81,31,27,63],[-144,112,23,18,48],
 [-22.9,169,9.4,12,3.12],[13,160,10.3,14,4.72],[10.5,146,10.25,10,4.42],
 [-28,150,10,13,6],[-34.3,136,17,17,8.21],[23,125,13,17,14.3],
 [-46,156,16,22,35],[45,111,19,19,42],[-43,99,16,14,27],[12,90,9,13,7.5],
 [-43,196,22,21,41],[50,217,27,26,32],[-100,258,21,21,42],[107,176,25,25,42],
 [-430,-56,10,11,18],[-362,-86,15,15,7.36],[-417,-104,16,14,36],
 [359,74,16,17,4.58],[397,76,15,13,5.34],[418,62,14,15,9.24],[381,58,11,9,4],
 [-102,-444,16,15,6.71],[-57,-465,33,27,49],[-92,-450,16,21,32],[-21,-440,18,17,32],[-106,-405,21,22,47],[-7,-391,22,25,42],
 [-133,398,26,30,23],[-48,370,17,16,14],[-113,447,18,21,11]]
// Low ridges leave navigable straits between the outer islands.
for(let i=0;i<83;i++){
 const t=i*2.4,r=208+Math.abs(Math.sin(i*1.145))*268
 const x=Math.cos(t)*r,z=Math.sin(t)*r
 if(Math.abs(x)<75&&z>0||sites.some(q=>Math.hypot(x-q.x,z-q.z)<76))continue
 const k=i%9
 hills.push([x,z,9+k*1.91,12+k*1.46,9+Math.abs(Math.cos(i*.76))*40])
}
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const lerp=(x,y,a)=>x+(y-x)*a
export const bearing=(p,q)=>Math.atan2(p.x-q.x,p.z-q.z)
export const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)
export const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export function height(x,z,altitude=0,structuresOnly=false){
 if(outlying(x,z)>0)return structuresOnly?0:coastHeight(x,z)
 const portR=Math.hypot(x-4,z+4)
 let h=portR<9.95?1.77:0
 if(portR>8.97&&portR<9.94&&Math.abs(x-4)>1.8)h=2.91
 if(!structuresOnly){
  h=Math.max(h,spineHeight(x,z))
  h=skyFloor(x,z,altitude,h)
  for(let s of sites)if(s.i!==7&&Math.abs(x-s.x)<2.41&&Math.abs(z-s.z)<3.6)h=Math.max(h,.7)
  for(const [cx,cz,w,d,v] of hills){
   if(Math.abs(x-cx)>w*1.17||Math.abs(z-cz)>d*1.17)continue
   const r=((x-cx)/w)**2+((z-cz)/d)**2
   if(r<1.3)h=Math.max(h,v*Math.max(0,1-r*.79)**.45)
  }
 }
 if(altitude>108&&((x-309)/46)**2+((z+381)/32)**2<1.02)h=Math.max(h,142)
 h=courtGround(x,z,altitude,h)
 if(z< -427){
  if(altitude>65)h=relicGround(x,z,altitude,h)
  h=heavenGround(x,z,altitude,h)
  h=throneGround(x,z,altitude,h)
 }
 const end=Math.abs(x-bridge.x),cross=Math.abs(z-bridge.z)
 if(cross<3.95&&Math.abs(end-16.43)<3.24)h=Math.max(h,17.19)
 if(cross<3.14&&end<29&&(end>10.2||altitude>9.31))h=Math.max(h,13.29+Math.max(0,1-end/18)*1.2)
 for(const [cx,y,cz,k,kind,a]of buildings)if((y<72||altitude>(y>120?108:66))&&Math.abs(x-cx)<13&&Math.abs(z-cz)<13){
  const dx=x-cx,dz=z-cz,c=Math.cos(a),s=Math.sin(a)
  const u=Math.abs(c*dx-s*dz)/k,v=Math.abs(s*dx+c*dz)/k
  if(kind==='Pagoda'){
   const r=Math.hypot(u,v)
   if(r<6.4)h=Math.max(h,y+k*Math.max(0,Math.min(21.98,(6.42-r)*5.11)))
  }else{
   const large=kind==='Sanctum',edge=Math.min((large?7.56:5.88)-u,(large?5.78:4.9)-v)
   if(edge>-.93)h=Math.max(h,y+k*Math.min(large?11.24:8.52,Math.max(0,(edge+.93)*4.42)))
  }
 }
 const portX=Math.abs(x-4)
 if(portX>3.9&&portX<9.12&&Math.abs(z+4.54)<.77)h=Math.max(h,5.45+.28*(portX-4.32)**2)
 for(const cx of [-6.62,14.62]){
   const r=Math.max(Math.abs(cx-x),Math.abs(z+4))
   if(r<5.07)h=Math.max(h,Math.min(18.13,(5.07-r)*10.94))
 }
 return h
}
// Optional time trial starting under the gold seal, then turning west at the mouth of the gorge.
export const course=[[4,3.8,-20],[4,6,-43],[0,10,-65],[-26,8,-69],[-54,4.7,-70]].map(([x,y,z],i)=>({x,y,z,i,name:'第 '+(i+1)+' 道金环'}))
// Preserve the first nineteen indices for older saves. Trail lights follow each strait from the inner mountains.
export const originalLights=hoops.length
for(const [from,to,sections,loft]of [[2,9,9,7],[3,10,9,7],[5,11,9,10],[6,12,8,7],[7,13,9,61]]){
 const a=sites[from],b=sites[to]
 for(let j=1;j<sections;j++){
  const f=j/sections,side=3.18*Math.sin(f*Math.PI*2)
  const x=lerp(a.x,b.x,f)+side,z=lerp(a.z,b.z,f)-side*.53
  const y=lerp(a.y,b.y,f)+Math.sin(Math.PI*f)*loft*.31
  hoops.push([x,Math.max(y,height(x,z,y)+2.66),z])
 }
}

