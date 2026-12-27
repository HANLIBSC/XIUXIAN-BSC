export const wings=[[234,150,-357,45,38],[384,150,-357,45,38],[192,154,-264,48,45],[426,154,-264,48,45],[254,137,-292,28,26],[364,137,-292,28,26]]
// Two hillside academies and the paired courtyards beside the lunar gate.
// House data also drives roof clearances for a side or rear approach.
export const districts=[]
for(const side of [-1,1]){
 const add=(dx,y,z,w,d,houses)=>{
  const x=309+side*dx
  districts.push({x,y,z,w,d,houses:houses.map(([kind,a,b,width,angle])=>
   [kind,x+side*a,y,z+b,width,side*angle])})
 }
 // Lower courts overlook the sea of clouds. Keep the three doorways
 // in stable order, with planting at the edges and a clear aisle.
 add(192,155,-355,76,60,[
  ['Hall',0,-13,28,-.04],['Hall',-26,13,15.2,1.42],['Hall',26,13,15.2,-1.42]
 ])
 add(89,173,-504,61,42,[
  ['Hall',-20,-7,17.5,.29],['Hall',20,-7,17.5,-.29]
 ])
}
const spans=[]
for(let i=0;i<2;i++){
 const [x,y,z]=wings[i],s=i?1:-1
 spans.push([309+52.8*s,-365,309+s*33,-383,y,142],[309+79*s,-338.34,309+109*s,-286.2,y,154],[309+5.83*s,-276,309+41.4*s,-292,132.5,137])
}
// Shared drawing and clearance coordinates of the links between secondary courts.
// Each entry supplies endpoints, deck width and arch count.
export const outerLinks=[]
export const outerCourts=[]
for(const sign of [-1,1]){
 const link=(x,y,z,X,Y,Z,width,n)=>outerLinks.push([[309+sign*x,y,z],[309+sign*X,Y,Z],width,n])
 link(56,132,-204.5,55,137,-279.5,5.3,4)
 link(70,132,-191,95,135,-177,5.3,2)
 link(129,135,-177,154,138,-163,5.3,2)
 link(112,135,-192.7,117,154,-241.7,6.4,3)
 link(75,150,-375.8,69,152,-398.4,5.8,1)
 link(74,152,-441.7,36,173,-462.2,6.1,3)
 link(147,178,-485.6,142,191,-531.3,5.3,3)
 link(31,173,-511.8,31,173,-523.3,6,1)
 link(52.8,173,-538,69.2,182,-542,5.5,1)
 link(102.8,182,-544,120.3,191,-547,5.5,1)
 for(let i=0;i<3;i++){
  // x, altitude, z, terrace width/depth, building width and height, setback, building type
  // A single pagoda marks the high western path. Leave the eastern
  // crossing and the first landing open all the way to the sky.
  const west=sign<0,high=i===1
  outerCourts.push([309+sign*(63+42*i),152+i*13,-420-i*22,high?30:43,high?32:44,high?0:37,high?0:22.6,high?0:-4,high?'Garden':'Hall'])
  const eastBeacon=!west&&i===2
  outerCourts.push([309+sign*(56+56*i),132+i*3,-191+i*14,high?34.4:28.3,high?32:27.8,high?27:eastBeacon?16:0,high?19.2:eastBeacon?27.7:0,0,high?'Hall':eastBeacon?'Tower':'Garden'])
  outerCourts.push([309+sign*(31+55*i),173+i*9,-543-i*4,high?34:44,high?34:40,high?(west?25:0):38,high?(west?47.5:0):23.4,0,high?(west?'Tower':'Garden'):'Hall'])
 }
}
outerLinks.push([[309,148,-433],[309,173,-462.5],9.6,3])
for(const [[a,y,c],[b,Y,d],w] of outerLinks)spans.push([a,c,b,d,y,Y,w])
// Views from the moon gate are open to the water. A garden is a full
// terrace, with no pagoda-shaped roof collision or decorative false doorway.
export const courtyards=[
 ...wings.slice(0,2),
 ...outerCourts.filter(c=>c[8]==='Garden')
]
export const courtTrees=[]
for(const [i,[x,y,z,w,d]] of courtyards.entries()){
 const side=x>309?1:-1
 courtTrees.push([x+side*w*.286,y,z-d*.228,w*.316,i%3,i<2?1:0,.245*side],
                 [x-side*w*.242,y,z+d*.214,w*.178,i%2?0:2,0,-.24*side])
}
for(const s of [-1,1]){
 courtTrees.push([309+s*31.5,145,-373,9.7,s<0?0:1,1,.17*s],[309+s*41,142,-388,7.2,0,0,-.21*s],
                 [309+s*48.2,173,-473,12.9,s<0?2:0,1,-.18*s])
}
for(const {x,y,z,w,d} of districts){
 const tall=w>70
 for(const s of [-1,1])courtTrees.push([x+s*w*.366,y,z+(tall?-.31:.28)*d,tall?10.5:7.3,s>0?0:2,0,.19*s])
}
export const bridgeLevel=z=>123+(-198-z)*19/156
export function courtGround(x,z,y,h){
 if(y<99||x<72||z>-146)return h
 let q=Math.abs(x-309),v=-z
 if(v>=197&&v<=355&&q<6.4)h=Math.max(h,bridgeLevel(z)+(q>5.4?1.6:0))
 if(Math.abs(v-234.4)<3.8&&Math.abs(q-12)<3.8)h=Math.max(h,135.5)
 if(v>350&&v<425&&q<46)h=Math.max(h,142)
 if(v>362&&v<425&&q<39)h=Math.max(h,142+Math.min(6,(v-362)*.24))
 if(v>378&&v<434&&q<37)h=Math.max(h,148)
 if(v>379&&v<430&&q<39)h=Math.max(h,148+Math.min(44.6,Math.min(v-379,430-v,39-q)*4.9))
 if(v>308&&v<322&&q<20.4){
  h=Math.max(h,bridgeLevel(z))
  if((q>4.46&&q<18.6||y>149)&&v>310&&v<320)h=Math.max(h,138+Math.min(29.4,(19.1-q)*4.6))
 }

 if(v>462&&v<512&&q<55.6){
  h=Math.max(h,173)
  if(v>470.1&&v<503.9&&q<42&&(Math.hypot(q,y-186.5)>9.35))h=Math.max(h,173+(q<26?55.9:39))

 }
 for(const district of districts){
  if(Math.abs(x-district.x)>district.w*.5||Math.abs(z-district.z)>district.d*.5)continue
  h=Math.max(h,district.y)
  for(const [kind,a,b,c,w,angle] of district.houses){
   const co=Math.cos(angle),si=Math.sin(angle)
   const u=Math.abs((x-a)*co-(z-c)*si),v=Math.abs((z-c)*co+(x-a)*si)
   const cap=kind==='Tower'?1.53:kind==='Hall'?.62:kind==='Bell'?.83:.79
   if(kind==='Gate'&&u<2.23&&y<b+6.1)continue
   const e=kind==='Tower'?w*.5-Math.hypot(u,v):Math.min(w*.5-u,w*(kind==='Gate'?.144:.41)-v)
   if(e>0)h=Math.max(h,b+Math.min(w*cap,e*7.71))
  }
 }
 for(const [cx,b,cz,w,d,k,r,shift,kind] of outerCourts){
  const a=Math.abs(x-cx),t=Math.abs(z-cz)
  if(a>w*.5||t>d*.5)continue
  const edge=kind==='Tower'?k*.5-Math.hypot(a,z-cz-shift):Math.min(k*.5-a,k*.39-Math.abs(z-cz-shift))
  h=Math.max(h,b+Math.max(0,Math.min(r,edge*(kind==='Tower'?7:4.7))))
 }
 for(let i=0;i<wings.length;i++){
  const [a,b,c,w,d]=wings[i],u=Math.abs(x-a),t=Math.abs(z-c)
  if(u<w*.5&&t<d*.5){
   const edge=Math.min(w*(i<4?.32:.302)-u,d*.324-Math.abs(z-c+(i<4?4.88:1.22)))
   h=Math.max(h,i<2?b:b+Math.max(0,Math.min(i<=3?20:14,edge*6.1)))
  }
 }
 for(let k=0;k<spans.length;k++){
  const [a,b,c,d,l,r,width=7.68]=spans[k],u=x-a,w=z-b,m=c-a,n=d-b
  const t=(u*m+w*n)/(m*m+n*n)
  if(t>0&&t<1&&(u-t*m)**2+(w-t*n)**2<(width*.5+.14)**2)h=Math.max(h,l+(r-l)*t+4*t*(1-t)+.51)
 }
 return h
}
