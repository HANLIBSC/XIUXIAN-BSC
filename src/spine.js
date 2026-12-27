// A single world-space height field forms the banks between the individual cliffs.
// These triangles are shared between the renderer and the flight controller.
const {abs,sin,cos,floor,max,min,pow}=Math
const L=448,half=L/2,scale=2.65
const heights=new Float32Array((L+1)*(L+1))
const passes=[[383,104,380,138,12],[-81,440,-83,410,17],[-94,-76,-72,-68,10],[-108,-450,-90,-435,11],[0,178,0,-172,13],[-6,5,-97,31,10],[2,2,81,39,8],[-65,-70,68,-74,10],[-74,30,-73,-67,8],[48,39,56,-71,7],
 [-77,28,-401,-56,13],[58,37,386,92,11],[0,-130,-58,-420,16],[-8,100,-89,411,19],[-10,173,-8,108,16],[-29,6,30,12,32],
 [-13,4,-6,180,11],[-394,-52,-394,-92,29],[383,91,382,61,35],[-86,409,-66,364,31],[-59,-412,-57,-446,33]]
const ways=passes.map(([x,z,u,v,w])=>[x,z,u-x,v-z,w,1/((u-x)**2+(v-z)**2)])
function hash(x,z){
 let n=Math.imul(x,1432397)^Math.imul(z,33208213)
 n=Math.imul(n^(n>>>15),0x735a2d97);n=Math.imul(n^(n>>>11),0x078d4553)
 return ((n^(n>>>16))>>>0)/4294967296
}
export function noise(x,z){
 let i=floor(x),j=floor(z);x-=i;z-=j
 x*=x*(3-2*x);z*=z*(3-2*z)
 return (hash(i,j)*(1-x)+hash(i+1,j)*x)*(1-z)+(hash(i,j+1)*(1-x)+hash(i+1,j+1)*x)*z
}
const ramp=x=>min(1,max(0,x))
function peak(x,z){
 let d=90
 for(let k=0;k<ways.length;k++){
  let w=ways[k],a=x-w[0],b=z-w[1],v=ramp((a*w[2]+b*w[3])*w[5])
  const f=a-w[2]*v,g=b-w[3]*v;d=min(d,Math.sqrt(f*f+g*g)-w[4])
 }
 if(d<0)return -2.4
 const u=x+.41*z+49*noise(x*.009,z*.01),v=z-.28*x+27*noise(x*.017,z*.009)
 const a=noise(u*.0093,v*.0057),b=noise(u*.025,v*.013)
 const ridge=1-abs(2*b-1)
 const detail=noise(u*.047,v*.036)*.34+noise(u*.131,v*.077)*.19+noise(u*.267,v*.15)*.09
 let h=pow(max(0,1.03*a+.37*b+.39*ridge+detail-.97),1.56)*53
 h*=.37+.63*ramp((abs(x)+abs(z)*.66-45)/165)
 return min(50.1,h*ramp(d*.066)*ramp(d*.104)*ramp((588-max(abs(x),abs(z)))/28)-2.3)
}
for(let j=0,k=0;j<=L;j++)for(let i=0;i<=L;i++)heights[k++]=peak((i-half)*scale,(j-half)*scale)
export function spineHeight(x,z){
 const u=x/scale+half,v=z/scale+half,i=floor(u),j=floor(v)
 if(i<0||j<0||i>=L||j>=L)return 0
 const k=j*(L+1)+i,s=u-i,t=v-j
 return max(0,s+t<=1?heights[k]*(1-s-t)+s*heights[k+1]+t*heights[k+L+1]:heights[k+1]*(1-t)+heights[k+L+1]*(1-s)+heights[k+L+2]*(s+t-1))
}
export function spines(emit){
 for(let j=0;j<L;j+=32)for(let i=0;i<L;i+=32){
  const idx=[],pos=[],color=[]
  for(let z=0;z<=32;z++)for(let x=0;x<=32;x++){
   let k=(j+z)*(L+1)+i+x,n=z*33+x,h=heights[k]
   pos.push((i+x-half)*scale,h,(z+j-half)*scale)
   color.push(.66+.32*hash(i+x,j+z)+h*.007)
   if(x<32&&z<32&&max(h,heights[k+1],heights[k+L+1],heights[k+L+2])>-.02)idx.push(n,n+33,n+1,n+1,n+33,n+34)
  }
  if(idx.length)emit({pos,idx,color})
 }
}
// Off-axis spurs around the celestial causeway are floating, with room underneath.
export const spurs=[
 [160,-306,23,17,161],[187,-391,19,25,184],[159,-418,15,20,163],
 [424,-393,19,23,165],[430,-343,19,26,184],[452,-308,12,15,159],
 [234,-232,13,17,149],[387,-230,16,14,173],[327,-600,16,22,177],
 [112,-430,29,21,177],[276,-600,30,28,171],[513,-492,33,21,185],
 [164,-199,16,21,148],[459,-208,19,17,146],[130,-283,15,19,162]
]
export function skyFloor(x,z,y,acc){
 if(y<98||x<105||z>-140)return acc
 for(const [a,b,u,v,h] of spurs){
  if(abs(x-a)>u||abs(z-b)>v)continue
  let q=Math.sqrt(((x-a)/u)**2+((z-b)/v)**2)
  if(q<1)acc=max(acc,98+(h-98)*pow(1-q,.64))
 }
 return acc
}
