// The gate has traversable air below its lintel. A floor field cannot
// distinguish this opening from a roof by itself. Keep the two tests separate.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const abs=Math.abs
function ridge(u,v){
 const main=381-Math.max(0,u-31)*.304-v*.717
 const peak=332-Math.max(0,abs(u-132)-6)*.771-v*.83
 if(u<76)return Math.max(334,main)
 if(u<93&&v<54)return 334
 if(u<94)return 257
 if(abs(u-132)<26&&v<28)return Math.max(297,peak)
 return v<36&&abs(u-132)<32?294:267
}
export function heavenGround(x,z,y,h){
 const v=z+735,u=abs(x-309)
 if(v< -68||v>209||u>180||y<100)return h
 const w=abs(v)
 let level=h
 // Approach gradient for crossing the lower rim of the stairs.
 if(v>45&&u<35){
  level=Math.max(level,174+15*clamp((165-v)/108,0,1)-Math.max(0,v-165)*1.15-Math.max(0,u-20)*2.4)
 }
 if(w<66&&u<177){
  const core=189-clamp((u-78)*1.8,0,15)
  level=Math.max(level,core-2.1*Math.max(0,w-(v>0?61:51),u-166))
  if(y>253&&w<55&&u<167){
   const top=ridge(u,w)
   if(y>top-6)level=Math.max(level,top)
  }
 }
 // When climbing alongside or from below, never teleport to a roof.
 return Math.max(h,Math.min(level,y+.62))
}
export function heavenAvoid(p){
 const x=p.x-309,z=p.z+735,u=abs(x),w=abs(z)
 if(w>167||u>170||p.y>390||p.y<80)return
 const sx=x<0?-1:1,sz=z<0?-1:1
 // A loaded save can start inside newly built masonry. Ease that case
 // out over several frames instead of a one-frame horizontal relocation.
 const slide=(key,target)=>{p[key]+=clamp(target-p[key],-3.4,3.4)}
 if(z>57&&u<21&&p.y<175+15*clamp((165-z)/108,0,1)-4){
  if(p.y<149)return
  if(z>153)slide('z',-567.6)
  else slide('x',309+sx*21.1)
  return
 }
 if(w>56||u>=167||p.y>=ridge(u,w)-.1)return
 // Restrict ascent to the intrados only after entering the vault.
 const opening=abs(x)<38.7&&p.y>185&&p.y<=295
 if(opening){
  const eave=254+Math.sqrt(40.33**2-u*u)
  if(w<42&&p.y>eave&&p.y-eave<4)p.y=eave
  if(p.y<=eave+.05)return
 }
 // Column and facade impacts slide along the closest face.
 const half=(p.y>307&&u<93)?55:u>76?44:46
 if(w>=half)return
 const gateWidth=p.y>185&&p.y<293?Math.min(38.7,Math.sqrt(Math.max(0,40.33**2-Math.max(0,p.y-254)**2))):0
 if(gateWidth>0&&u-gateWidth<half-w)slide('x',309+sx*gateWidth)
 else if(167-u<half-w)slide('x',309+sx*167)
 else slide('z',-735+sz*half)
}

