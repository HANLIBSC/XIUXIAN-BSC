import * as T from 'three'
import {workShape} from './works.js'

// The stone carries the owner's name after the dynasty itself disappears.
// Only the texture and material belong to the lot. The terrain release path
// disposes both via userData.board, just like a standing gate sign.
const tablet=new T.PlaneGeometry(3.72,1.42)
function inscription(parent,a,x,y,z,sign){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=192
 const pen=canvas.getContext('2d')
 pen.fillStyle='#282c2b';pen.fillRect(0,0,512,192)
 pen.strokeStyle='#a48051';pen.lineWidth=5;pen.strokeRect(5,5,502,182)
 pen.lineWidth=2;pen.strokeRect(15,15,482,162)
 pen.textAlign='center';pen.textBaseline='middle'
 pen.fillStyle='#e2ce91';pen.font='74px Brush,"Songti SC",serif'
 pen.fillText(a.name,256,75,449)
 pen.fillStyle='#bdad8a';pen.font='35px "Songti SC",serif'
 pen.fillText((a.relic?'旧山门':'旧址')+' · 第 '+a.ruined+' 候',256,144,445)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 const plate=new T.Mesh(tablet,new T.MeshBasicMaterial({map:texture}))
 plate.userData.board=true;plate.position.set(x,y+1.78,z+sign*.529)
 plate.rotation.y=sign>0?0:Math.PI
 parent.add(plate)
}

export function mountWorks({center,r,model,land,homes,shadows,lanterns,standards}){
 for(const a of r.outposts||[]){
  const {x,z,y,sign:s,style,id,w,h}=workShape(r,a)
  const {roof,wood,stone,gold,accent}=style
  const ruined=a.ruined!=null
  const slab=(u,v,d,width,height,depth,c,angle=0)=>
   land.push([x+u,y+v,z+d*s,width,height,depth,angle,c,1])
  // Terraced footings follow the real plateau. Do not shift the street.
  slab(0,-(y+1)*.5-.14,0,10.5,y+.72,8.4,0x565a59)
  slab(0,-.26,0,10.18,.21,8.2,ruined?0x837c71:roof)
  slab(0,-.095,0,10.38,.19,8.33,ruined?0x757870:stone)
  shadows.push([x+.34,y+.022,z+.26,11.6,1,9.24,0,0xffffff,.84])
  if(ruined){
   // A salvaged lintel and the broken post bases keep the previous colours.
   slab(0,.19,0,4.84,.38,1.88,0x55564e)
   slab(0,.52,0,4.24,.3,1.44,stone)
   slab(0,1.78,0,3.94,2.22,1.01,0x424842)
   slab(0,2.96,0,4.4,.23,1.25,roof)
   slab(-.38,3.2,0,3.52,.27,1.09,stone,.042)
   inscription(center,a,x,y,z,s)
   for(let j=0;j<4;j++){
    const u=j%2?3.88:-3.88,d=j>1?2.62:-2.62
    const k=.46+((style.seed>>>(4*j))&15)*.121
    slab(u,.22,d,1.32,.44,1.26,0x535953)
    slab(u,.44+k*.5,d,.68,k,.68,wood)
    slab(u,k+.51,d,.78,.13,.74,roof,.11*j)
   }
   for(let j=0;j<19;j++){
    const u=(j*43%89)*.095-4.15,d=(j&1?-1:1)*(1.43+(j*19%21)*.103)
    const h=.16+(j*17%11)*.038
    slab(u,h*.5,d,.38+(j%4)*.19,h,.45,j%5===0?roof:j%3===0?stone:0x64615b,j*2.39)
   }
   slab(0,.47,-2.51,5.32,.32,.45,wood,.128)
   continue
  }
  if(!a.level){
   // Exposed trusses and timber waiting to be raised.
   for(const sign of [-1,1]){
    for(const u of [-3.64,0,3.64]){
     slab(u,.18,2.73*sign,.81,.36,.79,stone)
     slab(u,2.12,2.73*sign,.32,3.56,.32,wood)
     slab(u,3.61,2.73*sign,.62,.31,.62,gold)
    }
    slab(0,3.99,2.73*sign,8.61,.38,.34,wood)
    slab(3.64*sign,3.3,0,.26,.36,6.37,wood)
   }
   for(let j=0;j<5;j++)slab(-1,.15+j*.28,1.12,4.57,.28,.58,j%2?wood:0x96735c,j*.016)
   continue
  }
  const house=model(center,id,x,y+.04,z,w,h,s>0?0:Math.PI,style)
  if(house)homes.push(house)
  for(const sign of [-1,1]){
   const u=sign*4.79
   slab(u,.27,3.45,.51,.54,.54,stone)
   slab(u,2.76,3.45,.105,4.58,.105,wood)
   slab(u,4.92,3.45,.87,.105,.11,gold)
   standards.push([x+u, y+3.78,z+s*3.45,.75,2.19,1,.19*sign,accent,1])
   lanterns.push([x+u,y+5.17,z+s*3.45,.21,.32,.21,0,0xffd099,1.17])
   if(a.level===2){
    slab(u,.42,0,.23,.84,7.1,stone)
    slab(u,.92,0,.29,.17,7.3,gold)
    for(let j=-3;j<4;j++)slab(u,1.02,j,.32,.68,.32,stone)
   }
  }
 }
}
