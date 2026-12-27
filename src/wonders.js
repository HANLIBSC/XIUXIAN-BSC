import {hitsRelief} from './titanSites.js'
import {ridgeHit,foundation} from './ranges.js'
// Mountain sanctuaries occupy the space between provinces. Local terrain and
// collision lookup are independent of generation order and the live census.
const {abs,cos,sin,hypot,min,max,floor,imul}=Math
export const names=['万剑雪山','太古佛国','归墟深渊','百草丹谷','星罗天台','沧龙海峡','扶桑古林','千帆水城','海底龙宫','地心灵窟','天外虚空']
// One favoured destination for each doctrine, indexed by terrain.
export const affinities=[0,6,5,1,3,7,2,4]
export const badges=['剑心','莲灯','镇魂铃','玉露','星图','龙鳞','树灵','航印']
const ports=[[5,-1],[-2,-7],[-7,1],[3,5],[-7,-5],[7,-6],[-4,6],[9,4]]
export const gatesTo=[-1,-1,1,-1,2,0,-1,-1]
const look=[
 [-35,277,685,-.184,.20],[117,159,552,.366,.251],[-68,249,512,-.246,.08],
 [-32,119,309,-.235,-.01],[54,288,526,.246,.044],[77,123,381,.371,.10],[-123,137,554,-.37,.265],[26,98,352,.202,-.103]]
const plateau=[86,78,36,34,85,9,47,12]
export const smooth01=x=>{const a=min(1,max(0,x));return a*a*(3-2*a)}
const cache=new Map()
function at(i,j){
 const id=i+'~'+j
 if(cache.has(id))return cache.get(id)
 let k=ports.findIndex(([a,b])=>a===i&&b===j)
 // No second monument in the same catchment, no wrap to the original realm.
 if(k<0&&max(abs(i),abs(j))>=15&&i%7===0&&j%7===0){
  let h=imul(i,941017)^imul(j,16069)^imul(floor(i/4294967296),2100007)^imul(floor(j/4294967296),413771)
  h=imul(h^h>>>14,0x7feb352d);h=imul(h^h>>>13,0x846ca68b)
  if((h&7)<5)k=(h>>>9)%8
 }
 const o=k<0?null:{id,k,x:640*i+320,z:640*j+320,y:plateau[k],name:names[k]}
 if(cache.size>420)cache.delete(cache.keys().next().value)
 cache.set(id,o);return o
}
export const landmark=k=>at(...ports[k])
export const regionAt=(x,z)=>at(floor(x/640),floor(z/640))
export function nearby(x,z,limit=840){
 const i=floor(x/640),j=floor(z/640)
 for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++){
  const q=at(a,b)
  if(q&&hypot(q.x-x,q.z-z)<limit)return q
 }
 return null
}
export function overlookSite(k){
 const q=landmark(k),[x,y,z,yaw,pitch]=look[k]
 return {x:q.x+x,y,z:q.z+z,yaw,pitch,walk:false,hidden:false,room:null,overlook:true,zoom:9.1}
}
export function seal(q){
 return {x:q.x,z:q.z+144,y:q.y+5,name:badges[q.k],id:'m'+q.k}
}
export function carve(site,X,Z,y){
 if(!site)return y
 const x=X-site.x,z=Z-site.z,r=hypot(x,z)
 if(r>315)return y
 const k=site.k,base=site.y
 // Keep the approach valley and seal on the same triangles as the ground.
 const cliff=abs(x)+max(0,-z*.74)
 const jag=sin(.078*x+.012*z)*5+7*cos(z*.059)+sin(.15*z+.08*x)*4
 const flank=smooth01((cliff-72)*.009)*smooth01((173-z)/107)
 const wall=[145,67,173,48,75,94,60,43][k]
 let h=base+flank*(wall*(.77+.24*cos(.038*z-.01*x))+.89*jag)
 if(k===2)h-=smooth01((131-r)/40)*33
 if(k===5||k===7)h-=smooth01((140-abs(x))/65)*(k===5?19:14)
 if(k===7&&abs(z)<168&&abs(x)>54)h=min(h,base-6)
 if(k===3)h+=5*sin(.08*x)*sin(.046*z)
 if(k===6)h+=.85*jag
 h+=smooth01((r-85)/94)*.54*jag
 h=base+foundation(k,x,z,h-base)
 h+=(base-h)*smooth01((43-hypot(x,z-144))/17)
 // The broad lotus nearly reaches the rear of its tile. Hold the
 // terrace level behind it and still meet the unmodified tile edge.
 return y+(h-y)*smooth01((314-r)/(k===1?33:67))
}
// The visible whirl in the chasm throws a rising column of hot air.
export function updraft(x,y,z){
 const q=regionAt(x,z)
 if(q?.k!==2)return 0
 const h=y-q.y
 return 24*smooth01((83-hypot(x-q.x,z-q.z))/43)*smooth01((79-h)/59)
}
export function obstruction(q,x,y,z,pad=.45){
 if(!q)return false
 const a=x-q.x,b=z-q.z,h=y-q.y,d=hypot(a,b)
 if(ridgeHit(q.k,a,h,b,pad))return true
 if(hitsRelief(q.k,a,h,b,pad))return true
 if(d>275)return false
 if(hypot(a,b-144)<2+pad&&h<5.7)return true
 const k=q.k
 if(k===0)return h<617&&h>=-3&&abs(a+.108*h)<(h>369&&h<460?114:h>460?19:32)+pad&&abs(b)<16+pad
 if(k===1){
  const j=Math.round((134-b)/55),x=abs(a)
  if(j>=0&&j<=3){
   const y=8+j*16
   if(h<y+[39,52,44,84][j]&&hypot(x-207,b-134+j*55)<(h<y?21:13)+pad)return true
  }
  if(h<16&&hypot(x-68,b-126)<3+pad)return true
 }
 if(k===2)return h>94&&h<400&&abs(a)<(h>218?120:78)+pad&&abs(b)<78+pad
 if(k===3){
  if(h<152&&d<59+pad)return true
  if(d>52&&d<178&&h<96)for(let j=0;j<17;j++){
   const t=j*2.399,r=79+j*4.4,u=r*sin(t),v=r*cos(t)
   if(v>61&&abs(u)<36)continue
   const base=max(2,abs(u)-66)*.56
   if(h<base+31&&hypot(a-u,b-v)<(h<base?18:14)+pad)return true
  }
 }
 if(k===4){
  if(h<255&&d<34+pad||h>187&&h<321&&d<65+pad)return true
  if(abs(d-156)<14+pad){
   const j=Math.round(Math.atan2(a,b)*6/Math.PI)
   const t=j*Math.PI/6
   if(j&&h<111-32*cos(t)&&hypot(a-156*sin(t),b-156*cos(t))<13+pad)return true
  }
 }
 if(k===5){
  if(h<228&&d<49+pad||h<129&&hypot(abs(a)-133,b-74)<29+pad)return true
  for(let j=1;j<7&&h<83;j++)if(hypot(a-112*sin(j*Math.PI*2/7),b-122*cos(j*Math.PI*2/7))<9+pad)return true
 }
 if(k===7){
  if(abs(b)<172+pad){
   const j=Math.round(b/38)
   if(abs(abs(a)-89-17*cos(j*.85))<21+pad&&h<((j===-1?66:33)+pad))return true
  }
 }

 return false
}
