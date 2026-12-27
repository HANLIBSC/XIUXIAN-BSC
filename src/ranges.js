// The renderer and flight solver share precisely the same triangles, including
// the small scree fans where the side valleys open on to the pilgrim route.
const {abs,sin,cos,hypot,max,min,floor,imul}=Math
const extent=315,step=2.625,cols=241,rows=201,sea=-118
const cache=[]
const scale=[343,196,219,107,194,172,121,116]
const hollow=[117,147,132,141,154,133,109,130]
const uplift=[.11,.28,.19,.095,.24,.2,.155,.14]
function smooth(t){
 const v=max(0,min(1,t))
 return v*v*(3-2*v)
}
function hash(i,j){
 let a=imul(i,0x243f6a89)^imul(j,0x498ac7a5)
 a=imul(a^a>>>16,0x45d9f3b)
 return ((a^a>>>16)>>>0)/2147483648-1
}
// A piecewise linear noise basis, sampled in several different rock axes.
// Linear interpolation keeps the strike of a bedding plane under erosion.
function field(x,z){
 const a=floor(x),b=floor(z),u=x-a,v=z-b
 const c=hash(a,b),d=hash(a+1,b+1)
 return u>v?c*(1-u)+d*v+hash(a+1,b)*(u-v):c*(1-v)+d*u+hash(a,b+1)*(v-u)
}
// Foundation and quay clearances are shared by the distant land mesh
// (8-unit steps) and the close cliff mesh. The latter sinks an extra 9
// units underneath the pads, so their two surfaces are never coplanar.
export const lotusPad={x:0,z:-127,r:188},fusangPad={x:0,z:-69,r:65}
const pads=Array.from({length:8},()=>[])
for(const side of [-1,1]){
 pads[0].push([side*77,77,8,14],[side*168,-69,92,17])
 for(let j=0;j<4;j++)pads[1].push([side*207,134-55*j,8+16*j,21])
 pads[5].push([side*133,74,83,30])
}
for(let j=0;j<17;j++){
 const a=j*2.399,r=79+j*4.4,x=r*sin(a),z=r*cos(a)
 if(z<=61||abs(x)>=36)pads[3].push([x,z,max(2,abs(x)-66)*.56,18])
}
for(let j=1;j<12;j++){
 const a=j*Math.PI/6
 pads[4].push([156*sin(a),156*cos(a),22+32*(1-cos(a)),13])
}
for(let j=1;j<7;j++){
 const a=j*Math.PI*2/7
 pads[5].push([112*sin(a),122*cos(a),-10,11])
}
export function foundation(k,x,z,y,ridge=false){
 const gap=ridge?9:0
 if(k===1){
  const apron=smooth((hypot(x-lotusPad.x,z-lotusPad.z)-lotusPad.r)/50)
  // Blend down the old province-scale flank before the tower terraces.
  // This avoids an isolated bump where their two slopes cross.
  const flank=.19+.81*smooth((abs(x)-117)/102)
  y=ridge?sea+(y-sea)*apron:y*apron*flank
 }
 if(k===6){
  const apron=smooth((hypot(x-fusangPad.x,z-fusangPad.z)-fusangPad.r)/61)
  const flank=.6+.4*smooth((abs(x)-160)/76)
  y=ridge?sea+(y-sea)*apron:y*(.17+.83*apron)*flank
 }
 if(k===7){
  const bank=smooth(max(abs(x)-130,abs(z)-177)/36)
  return min(y,-6-gap)+max(0,y+6+gap)*bank
 }
 const bevel=k===1&&ridge?20:37
 for(const lot of pads[k]){
  const limit=lot[2]-4-gap
  if(y<=limit)continue
  const dx=x-lot[0],dz=z-lot[1],r=lot[3]+8
  if(abs(dx)>r+bevel||abs(dz)>r+bevel)continue
  const d=hypot(dx,dz)-r
  if(d<bevel)y=limit+(y-limit)*smooth(d/bevel)
 }
 return y
}
function landscape(k,x,z){
 const r=hypot(x,z)
 if(r>313||r<hollow[k]-31||z>191)return sea
 const opening=smooth((abs(x)+max(0,-z)-(k===3?141:103))/53)
 const gate=smooth((191-z)/104)*smooth((313-r)/53)*opening
 if(!gate)return sea
 const X=x+157.3*k,Z=z-114.8*k
 const fold=field(.014*X,.014*Z)
 const spur=field(.026*X+.009*Z,.012*Z-.013*X)
 const wash=field(.061*Z-.033*X,.071*X+.029*Z)
 const wx=X+21*fold+6*spur+1.7*wash
 const wz=Z+17*field(X*.017-4,Z*.014)+5*field(Z*.038,X*.047)
 // Erosion cuts narrow chutes along two extensive fault systems. Their
 // intersections leave broad flat buttresses, not isolated conical peaks.
 const strike=wx*.009+wz*.014,cross=wx*.017-wz*.008
 const broad=field(wx*.012,wz*.01)
 const scarp=field(strike,cross)
 const crack=abs(field(strike*2.7,cross*1.6))
 const flute=abs(field(cross*4.6,strike*2.2))
 const fault=(1-smooth((crack-.03)*4.4))*.13+(1-smooth(flute*6.6))*.073
 const detritus=field(.127*X+.067*Z,.107*Z-.047*X)
 const fractured=.095*spur+.045*wash+.025*detritus-fault
 const b=r+16*fold+5.3*spur+2.8*wash
 const wall=smooth((b-hollow[k])/65)
 const ridge=1-.52*min(1,abs(b-237+21*scarp+14*fold)/98)
 const cleft=abs(field(.008*wz,.012*wx+.004*wz))
 const massif=.91+.248*broad+.164*scarp+.13*fold-.126*flute+.087*smooth(cleft*4)-.22*(1-smooth(cleft*6))
 const bed=scale[k]*uplift[k]
 const tilt=.103*X+.061*Z+2.76*spur
 const raised=scale[k]*(massif*ridge+fractured)
 const h=(raised+tilt)/bed,level=floor(h)
 // The lower layers wear back faster than the beds above. Only a portion
 // is terraced so that the gaps between outcrops remain sloping talus.
 const bench=(level+smooth((h-level-.36)*3.95))*bed-tilt
 const clay=.41+.22*fold
 const crest=raised+(bench-raised)*clay
 const shoulder=smooth((b-hollow[k]+8)/39)
 const floorHeight=max(0,scale[k]*(.18+.076*fold+.043*spur+.031*detritus))
 let y=floorHeight+(crest-floorHeight)*wall
 if(k===6)y*=.67+.27*smooth((abs(x)-52)/99)
 if(k===1){
  // The stele galleries sit on the sheltered side of the older cliffs.
  // Knock down the exposed spurs at the entrance to make room for them.
  y*=.32+.52*smooth((122-z+12*fold)/119)
  y*=.29+.71*smooth((abs(x)-132)/75)
 }
 const total=sea+(min(scale[k]*1.42,y)-sea)*shoulder*gate
 let rock=foundation(k,x,z,total,true)
 if((k===1||k===6)&&rock>0){
  // Weather each bench back into the slope, including the margins left
  // by the cuts for the buildings. The boundary wanders along the fault.
  const band=k===1?24:17
  const dip=8.2*spur+4.1*wash+1.31*detritus+.058*X-.032*Z
  const s=(rock+dip)/band
  const lip=floor(s)+smooth((s-floor(s)-.58)*4.8)
  rock+=min(.78,rock/band)*(lip-s)*band
 }
 return rock
}
function anchors(H){
 // Eleven anchors drive both the chain endpoints and the fluted spurs.
 for(let i=1;i<12;i++){
  const a=Math.PI*i/6,r=204+24*cos(i*3),x=r*sin(a),z=r*cos(a)
  const top=247+71*sin(22.7*i)+i*9
  const u=floor((x+extent)/step),v=floor((z+extent)/step)
  for(let j=max(0,v-28);j<=min(v+28,rows-1);j++)for(let l=max(0,u-28);l<=min(cols-1,u+28);l++){
   const X=l*step-extent,Z=j*step-extent,dx=X-x,dz=Z-z
   const d=max(abs(dx)*.91+abs(dz)*.52,abs(dz)*.97+abs(dx)*.36)
   const split=field(.14*X,.073*Z)+.79*field(.063*X,.032*Z)
   const broad=field(.047*X,.024*Z)
   const w=(Z>110?34:51)+broad*7+split*5
   const outer=smooth((w+9-d)/26)
   const inner=smooth((.78*w-d)/12)
   const broken=min(1,d/10)*(21*broad+17*split-29*abs(field(X*.137,Z*.041)))
   const level=top+10+broken-(1-inner)*(72+29*broad)
   const gate=smooth((abs(X)-67)/18+max(0,(119-Z)/24))*smooth((209-Z)/14)
   const h=sea+outer*gate*(level-sea)
   H[j*cols+l]=max(H[j*cols+l],h)
  }
 }
}
export function ridgeGrid(k){
 if(cache[k])return cache[k]
 const heights=new Float32Array(cols*rows)
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)
  heights[j*cols+i]=landscape(k,i*step-extent,j*step-extent)
 // An unsupported tip loses some material to its adjacent slopes.
 // Leave the floors of the washes and the chain sockets undisturbed.
 const surface=heights.slice()
 for(let i=cols;i<surface.length-cols;i++){
  const v=surface[i]
  if(v<26)continue
  const rest=.25*(surface[i-1]+surface[i+1]+surface[i-cols]+surface[i+cols])
  heights[i]-=.61*max(0,v-rest-3.6)
 }
 if(k===2)anchors(heights)
 return cache[k]={cols,rows,step,extent,heights,scale:scale[k],sea}
}
export function topAt(grid,x,z){
 const u=(x+extent)/step,v=(z+extent)/step
 if(u<0||v<0||u>=cols-1||v>=rows-1)return sea
 const i=floor(u),j=floor(v),a=u-i,b=v-j,p=i+j*cols,h=grid.heights
 return a+b<=1?h[p]*(1-a-b)+h[p+1]*a+h[p+cols]*b:
  h[p+cols+1]*(a+b-1)+h[p+1]*(1-b)+h[p+cols]*(1-a)
}
export function ridgeHit(k,a,h,b,pad=.45){
 if(k<0||k>=8||h<=sea||h>(k===2?498:scale[k]*1.45)||abs(a)>extent+pad||b>210+pad||b< -extent-pad)return false
 if(b>=0&&abs(a)+pad<64)return false
 const map=ridgeGrid(k)
 return topAt(map,a,b)>=h||topAt(map,a-pad,b)>=h||topAt(map,a+pad,b)>=h||
  topAt(map,a,b-pad)>=h||topAt(map,a,b+pad)>=h
}
