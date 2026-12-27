// Outlines are in local radii. Both meshes and flight use these same
// faceted rings. The terrace has a broad lip at the base of the stairs.
const {sin,cos,PI,max,min,abs}=Math
export const rim=[
 [-.63,-1],[.63,-1],[.91,-.82],[1,-.52],[1,.52],[.91,.82],
 [.63,1],[-.63,1],[-.91,.82],[-1,.52],[-1,-.52],[-.91,-.82]
]
export const ledge=[
 [-.6,-.83],[-.22,-.98],[.24,-.83],[.52,-.92],[.88,-.58],[1,-.25],
 [.81,.15],[.9,.53],[.4,.97],[.06,.88],[-.34,1],[-.77,.77],[-.92,.34],
 [-.82,-.08],[-1,-.41]
]
// Height fraction, scale and lateral shift. Faults interrupt the columns,
// leaving a shear face and a broken shelf instead of a single apex.
export const cuts=[
 [0,.97,0,0],[.12,1,0,0],[.19,.91,.03,0],[.34,.94,.03,-.02],
 [.37,.8,.09,-.04],[.52,.82,.09,-.04],[.6,.72,.12,-.03],
 [.78,.69,.11,.01],[.81,.55,.16,.07],[.94,.47,.19,.08],[1,.28,.1,.06]
]
export const keel=w=>min(85,14+w*.62)
export function fracture(p,{kind,seed}){
 const f=(t)=>.5+.5*sin((seed%7127)*.04+17.3*t+.72*p.x+.19*p.z)
 const roots=[]
 const depth=keel(p.w)*[1.11,.77,.99,1.14,.72,1.06][kind]
 function split(x,z,r,s,h,a){
  roots.push({x:p.x+x*p.w,z:p.z+z*p.d,rx:p.w*r,rz:p.d*s,h,a,c:cos(a),s:sin(a)})
 }
 // Asymmetric bedrock. Descending pillars lean out of the fractured face.
 split(0,0,.515,.514,depth*.64,0)
 const count=p.w>100?15:p.threshold?5:9
 for(let i=0;i<count;i++){
  const a=PI*2*(i+f(i)*.53)/count,layer=f(i+25)
  const x=cos(a),z=sin(a),k=.32+.069*layer
  const r=.127+.079*f(i+31)
  split(x*k,z*k,r,r*(.81+.33*f(i+13)),depth*(.32+.56*f(i+7)),PI*(i%2)+.18*x)
 }
 split(.14*f(15),-.055,.22,.245,depth,.45*f(4))
 split(-.176,.08,.15,.18,depth*(.74+.4*f(50)),PI)
 return roots
}
// Point in a nonconvex ring, expanded by the rider radius along each edge.
function inside(poly,x,z,rx,rz,r){
 let result=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const ax=poly[j][0]*rx,az=poly[j][1]*rz,bx=poly[i][0]*rx,bz=poly[i][1]*rz
  const dx=bx-ax,dz=bz-az
  if((az>z)!==(bz>z)&&x<ax+dx*(z-az)/dz)result=!result
  const t=min(1,max(0,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
  if((x-ax-dx*t)**2+(z-az-dz*t)**2<r*r)return true
 }
 return result
}
export function islandBlock(p,u,v,top,a,r){
 if(a>p.y+.12||top<p.bottom||abs(u-p.x)>p.w*.7+r||abs(v-p.z)>p.d*.7+r)return false
 if(top>p.y-2.8&&inside(rim,u-p.x,v-p.z,p.w*.5,p.d*.5,r))return true
 for(const b of p.roots){
  const d=p.y-2-top
  if(d>b.h||a>p.y-2)continue
  const X=u-b.x,Z=v-b.z,x=X*b.c-Z*b.s,z=X*b.s+Z*b.c
  if(abs(x)>b.rx*1.04+r||abs(z)>b.rz*1.04+r)continue
  for(let i=1;i<cuts.length;i++){
   const [lo,w,x0,z0]=cuts[i-1],[hi,q,x1,z1]=cuts[i]
   if(hi*b.h<d||lo*b.h>p.y-2-a)continue
   const t=max(0,(d/b.h-lo)/(hi-lo)),s=w+(q-w)*t
   if(inside(ledge,x-b.rx*(x0+(x1-x0)*t),z-b.rz*(z0+(z1-z0)*t),b.rx*s,b.rz*s,r+.18))return true
  }
 }
 return false
}
