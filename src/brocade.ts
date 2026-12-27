import * as T from 'three'

// One continuous loom repeat over eight risers. Canvas is drawn once per
// renderer and mipmapped. World-space UVs keep the pattern on the nosings.
export function terraceSilk(){
 const sheet=document.createElement('canvas')
 sheet.width=1024;sheet.height=960
 const c=sheet.getContext('2d')!
 const fill=c.createLinearGradient(0,0,1024,0)
 for(const [x,col] of [[0,'#641824'],[.12,'#9f2920'],[.5,'#b33424'],[.88,'#9f2920'],[1,'#641824']] as const)fill.addColorStop(x,col)
 c.fillStyle=fill;c.fillRect(0,0,1024,960)
 c.lineJoin='round';c.lineCap='round'
 const gold='#f2c46d',bronze='#c06d35',red='#751d1b'
 function path(d:string,color:string,w:number,f?:string){
  const p=new Path2D(d)
  if(f){c.fillStyle=f;c.fill(p)}
  c.strokeStyle=color;c.lineWidth=w;c.stroke(p)
 }
 function round(x:number,y:number,r:number,color:string,w:number){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
 }
 // Small lozenges and a dark-red woven ground
 for(let i=0;i<32;i++)for(let j=-1;j<17;j++){
  const x=(j+i%2*.5)*64,y=i*30
  c.save();c.translate(x,y)
  path('M-32 0L0 -30 32 0 0 30Z M-5 0L0 -5 5 0 0 5Z','#ffbd6b21',1.5)
  c.restore()
 }
 c.save();c.translate(512,480)
 for(const [r,w] of [[86,7],[95,2],[220,3],[228,7],[264,3],[282,2]])round(0,0,r,bronze,w)
 for(let i=0;i<16;i++){
  c.rotate(Math.PI/8)
  path('M0 -209 Q-70 -132 0 -101 Q70 -132 0 -209 Z M0 -195 Q-27 -151 0 -119 Q27 -151 0 -195Z',bronze,4,red)
  for(let j=0;j<5;j++){
   c.save();c.rotate(j*Math.PI/40)
   path('M-9 -244 L0 -258 9 -244 0 -234Z',bronze,2)
   c.restore()
  }
  if(i%2===0)path('M0 -78Q-33 -47 0 -10 Q33 -47 0 -78Z',gold,3)
 }
 for(let i=0;i<4;i++){
  c.rotate(Math.PI*.5)
  path('M-111 -296 Q-45 -324 -90 -360 C-116 -389 -159 -338 -127 -338 Q-119 -338 -120 -350 M111 -296 Q45 -324 90 -360 C116 -389 159 -338 127 -338 Q119 -338 120 -350 M0 -304 Q-91 -338 0 -425 Q91 -338 0 -304 Z M0 -320 L-16 -355 0 -392 16 -355 Z',bronze,4)
 }
 c.restore()
 for(const side of [-1,1]){
  c.save()
  if(side<0){c.translate(1024,0);c.scale(-1,1)}
  c.fillStyle=red;c.fillRect(8,0,86,960)
  for(const [x,w] of [[12,6],[22,2],[86,2],[96,5],[107,2],[113,2]]){
   c.fillStyle=gold;c.fillRect(x,0,w,960)
  }
  for(let k=0;k<12;k++){
   c.save();c.translate(54,40+k*80)
   path('M0 -40 L25 0 0 40 -25 0Z M-11 0 L0 -17 11 0 0 17Z',gold,3,bronze)
   c.restore()
  }
  for(let k=0;k<2;k++){
   c.save();c.translate(130,k*480+240)
   if(k)c.scale(1,-1)
   path('M0 133C178 91 35 11 145 9C232 3 178 -68 135 -53 C159 -135 44 -143 52 -72 C-7 -94 -12 -10 47 -30 Q68 -37 62 -51 M105 -47 C99 -1 31 -8 45 44 Q52 79 0 110',bronze,5)
   c.restore()
  }
  c.restore()
 }
 const surface=new T.CanvasTexture(sheet)
 surface.colorSpace=T.SRGBColorSpace;surface.wrapT=T.RepeatWrapping;surface.anisotropy=8
 const silk=new T.MeshLambertMaterial({map:surface})
 silk.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   vec3 loom=(instanceMatrix*vec4(position,1.)).xyz;
   vMapUv=vec2(.5+loom.x/8.,(6.-loom.z+loom.y-220.)*136./1000.);`)
 }
 return silk
}

