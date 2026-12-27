// The two atlases are bundled into the standalone file. An id keeps the same
// appearance in a letter, the public history, and the private family tree.
const portraits=[1,15,2,14,12,8,5,9,7,13,4,11,6,3,10]
export const face=(id=0,cls='',older=false)=>{
 const i=id?portraits[((id*7)^(id>>4))%(older||id<=4?15:9)]:0
 const pos=(v:number)=>(v*100+1.5)/3.03+'%'
 return `<i class="likeness ${cls}" aria-hidden="true" style="background-position:${pos(i%4)} ${pos(Math.floor(i/4))}"></i>`
}
export const item=(i:number,cls='')=>{
 const y=[0,317,611,907,1245],x=[0,316,632,953,1263],r=Math.floor(i/4),c=i%4
 const w=x[c+1]-x[c],h=y[r+1]-y[r]
 return `<i class="tokenPic ${cls}" aria-hidden="true" style="background-size:${126300/w}% ${124500/h}%;background-position:${100*x[c]/(1263-w)}% ${100*y[r]/(1245-h)}%"></i>`
}
export const money=(p)=>`<div class="inv jewels"><span>${item(5)}修为 ${p.qi}</span><span>${item(4)}灵石 ${p.stone}</span><span>${item(6)}灵草 ${p.herb}</span></div>`
export const escapeText=(x:any)=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const iconFor=(op:string)=>{
 const i=({break:15,spend:4,plant:6,strip:6,harvest:6,furnace:12,pill:12,mentor:3,found:10,learn:3,repair:2,seal:2,thunder:15,write:11,rest:9,retire:9,next:15,lightWay:5,strike:0,cast:0,to3:12,to2:10,to6:9,cultivate:5,mail:8,journal:10,school:14,annals:10})[op]
 return i!=null?item(i,'choiceArt'):''
}
export const equipment=(p,hero,post)=>`<section class="outfit">
 <div class="worn">${item(0)}<div><b>御剑</b><small>${hero.hidden||hero.walk?'已收剑':'使用中'}　P</small></div></div>
 <div class="worn">${item(1)}<div><b>云纹道袍</b><small>已穿戴</small></div></div>
 <div class="worn">${item(3)}<div><b>${escapeText(post?.method||'师门功法')}</b><small>${post?.method?'已接回':'暂未接回'}</small></div></div>
</section>`
