import * as T from 'three'

// Packed, seamless ground cover, generated once. One small patch holds
// mixed blades, pebble edges, cast shadows and fallen leaves.
let shared:T.DataTexture
export function litterMap(){
 if(shared)return shared
 let seed=483119
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const n=512,m=n-1,rgba=new Uint8Array(n*n*4)
 const index=(x,y)=>4*((x&m)+n*(y&m))
 for(let k=0;k<rgba.length;k+=4)rgba[k]=82+rand()*80
 function stroke(x,y,a,len,width,c,value,shadow=0){
  const dx=Math.cos(a),dy=Math.sin(a)
  for(let i=0;i<len;i++){
   const u=i/len,r=width*(1-Math.abs(u*2-1)**1.64)
   for(let j=-r;j<=r;j+=.73){
    const px=Math.floor(x+i*dx-j*dy),py=Math.floor(y+i*dy+j*dx)
    const k=index(px,py)
    if(shadow)rgba[index(px+1,py+1)]*=shadow
    rgba[k+c]=value*(j>0?.81:1)
    if(c)rgba[k]=j>0?91:163
   }
  }
 }
 for(let i=0;i<5300;i++){
  const x=rand()*n,y=rand()*n,a=rand()*6.28,s=rand()
  for(let j=0;j<5;j++){
   const len=4+rand()*9
   stroke(x+rand()*3,y+rand()*3,a+rand()*2,len,.38+rand()*.5,0,53+s*97+rand()*100)
  }
 }
 for(let i=0;i<880;i++)stroke(rand()*n,rand()*n,rand()*6.28,2+rand()*5,.75+rand()*1.48,2,82+rand()*161,.51)
 for(let i=0;i<95;i++){
  const x=rand()*n,y=rand()*n
  for(let j=0;j<4;j++){
   const u=x+rand()*33,v=y+rand()*28,a=rand()*6.28,size=4+rand()*10
   stroke(u,v,a,size,size*.194,3,133+rand()*120,.58)
   stroke(u,v,a,size,.22,0,201)
  }
 }
 const map=new T.DataTexture(rgba,n,n)
 map.name='林下 · 枯叶与细草'
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=4;map.generateMipmaps=true;map.needsUpdate=true
 return shared=map
}
