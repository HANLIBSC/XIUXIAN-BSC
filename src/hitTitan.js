import {size as n,hulls} from './hulls.js'

// No renderer or mesh dependencies. The server and the offline game use
// identical data. Column index zero points at an empty sentinel.
function decode(text){
 const raw=atob(text),bytes=new Uint8Array(raw.length+1),columns=new Uint32Array(n*n)
 for(let i=0;i<raw.length;i++)bytes[i+1]=raw.charCodeAt(i)
 let col=0
 for(let i=1;i<bytes.length;){
  const count=bytes[i]
  if(count>=128){col+=count-127;i++}
  else{columns[col++]=i;i+=1+2*count}
 }
 if(col!==columns.length)throw Error('Invalid titan hull')
 return {columns,bytes}
}
const cache=Object.create(null)
for(const [id,text] of Object.entries(hulls))cache[id]=decode(text)

// Model coordinates: X/Z centred, ground Y=0, longest dimension=1.
// Test a sphere against actual occupied intervals, not a square dilation.
export function hitTitan(id,u,v,w,pad=0){
 const hull=cache[id]
 if(!hull||Math.abs(u)>.5+pad||Math.abs(w)>.5+pad||v< -pad||v>1+pad)return false
 const {columns,bytes}=hull
 const x=(u+.5)*n,y=v*n,z=(w+.5)*n,r=Math.max(0,pad)*n
 const x0=Math.max(0,Math.ceil(x-r)-1),x1=Math.min(n-1,Math.floor(x+r))
 const z0=Math.max(0,Math.ceil(z-r)-1),z1=Math.min(n-1,Math.floor(z+r))
 for(let j=z0;j<=z1;j++){
  const dz=Math.max(0,j-z,z-j-1)
  for(let i=x0;i<=x1;i++){
   const start=columns[j*n+i]
   if(!start)continue
   const dx=Math.max(0,i-x,x-i-1),free=r*r-dx*dx-dz*dz
   if(free<0)continue
   const end=start+2*bytes[start]
   for(let k=start+1;k<end;k+=2){
    if(bytes[k]>y+r)break
    const dy=Math.max(0,bytes[k]-y,y-bytes[k+1])
    if(dy*dy<=free)return true
   }
  }
 }
 return false
}
