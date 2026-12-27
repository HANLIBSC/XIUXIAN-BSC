// A front crosses the valley in one day. Its phase is shared by every traveller.
export const weatherNames=['晴空','晚霞','云雨','雷暴','飘雪','云雾']
export const fields=['cloud','dusk','rain','storm','snow','fog','wind']
const conditions=[
 [.22,0,0,0,0,0,.19],
 [.41,1,0,0,0,.03,.27],
 [.83,0,.72,0,0,.15,.59],
 [1,0,1,1,0,.14,1],
 [.71,0,0,0,1,.19,.41],
 [.52,0,0,0,0,1,.16]
]
const day=2*Math.PI*69
const events=[[0,0],[.17,0],[.21,1],[.31,1],[.367,2],[.44,2],[.478,3],[.546,3],[.59,2],[.615,2],[.68,4],[.768,4],[.836,5],[.89,5],[.962,0],[1,0]]
const smooth=x=>x*x*(3-2*x)
export function illumination(w,t){
 // Two brief return strokes and the slower diffuse light inside the anvil.
 const i=Math.floor((t+4.16)/5.86)
 const u=t+4.16-5.86*i
 const pulse=(start,decay)=>u<start?0:Math.min(1,(u-start)*38)*Math.exp((start-u)/decay)
 w.strike=i
 w.flash=Math.min(1,pulse(0,.132)+pulse(.24,.25)*.72+pulse(.48,.31)*.32)*w.storm
 w.light=1-.62*w.rain-.17*w.storm-.41*w.snow-.36*w.fog+.08*w.dusk+1.23*w.flash
 w.ambient=1-.17*w.rain-.14*w.storm+.19*w.snow-.12*w.dusk+.44*w.flash
 w.haze=1+.47*w.rain+.13*w.storm+.55*w.snow+1.86*w.fog
 return w
}
export function climate(t,override=-1){
 t=Number.isFinite(t)?t:0
 let a=override,b=override,k=0
 if(!Number.isInteger(a)||a<0||a>=conditions.length){
  const q=((t%day)+day)%day/day
  let i=1
  while(i<events.length-1&&q>events[i][0])i++
  const [x,l]=events[i-1],[y,r]=events[i]
  a=l;b=r;k=smooth((q-x)/(y-x))
 }
 const id=k<.5?a:b
 const w={id,name:weatherNames[id]}
 for(let i=0;i<fields.length;i++)w[fields[i]]=conditions[a][i]+(conditions[b][i]-conditions[a][i])*k
 return illumination(w,t)
}
