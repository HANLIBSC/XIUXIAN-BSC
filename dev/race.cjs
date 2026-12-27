const fs=require('fs')
module.exports=async(p,snap)=>{
 const k=a=>p.keyboard.press(a),b=a=>p.locator('#modal [data-go="'+a+'"]').click({timeout:5000})
 await k('Enter');await p.locator('#stats').waitFor({timeout:5000})
 await k('f');await p.locator('#action [data-go=interact]').waitFor({timeout:16000});await p.waitForTimeout(420);await k('e')
 await snap('city');await b('beginRace');await p.waitForTimeout(300);await snap('race')
 const pts=[[4,3.8,-20],[4,6,-43],[0,10,-65],[-26,8,-69],[-54,4.7,-70]]
 const keys=new Set()
 const hold=async (a,on)=>{if(on&&!keys.has(a)){keys.add(a);await p.keyboard.down(a)}else if(!on&&keys.has(a)){keys.delete(a);await p.keyboard.up(a)}}
 let last=-1,started=Date.now(),trail=[]
 while(Date.now()-started<22000){
  const db=JSON.parse(fs.readFileSync(process.env.WORLD||'dev/testdata2.json','utf8'))
  const me={...Object.values(db.players).at(-1)}
  const data=await fetch(new URL('/state',p.url()),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:'ccaa'.repeat(8)})}).then(r=>r.json())
  if(data.others.length)Object.assign(me,data.others.at(-1))
  if(!me.race){console.log('result',db.s.seals,db.s.best);if(db.s.best&&db.s.seals)break;throw Error('Race not active')}
  const [x,y,z]=pts[me.race.leg]
  const a=Math.atan2(me.x-x,me.z-z)-me.yaw,dist=Math.hypot(me.x-x,me.z-z),da=Math.atan2(Math.sin(a),Math.cos(a))
  if(last!==me.race.leg){console.log('leg',me.race.leg,'at',me.race.elapsed.toFixed(2));last=me.race.leg}
  await hold('a',da>.178);await hold('d',da<-.178)
  await hold('w',Math.abs(da)<.62&&dist>1.95)
  await hold('Space',y-me.y>2.13);await hold('q',me.y-y>2.13)
  trail.push([me.x,me.y,me.z,da].map(x=>x.toFixed(1)))
  await p.waitForTimeout(55)
 }
 for(const a of keys)await hold(a,false)
 await snap('afterRace')
 const db=JSON.parse(fs.readFileSync(process.env.WORLD||'dev/testdata2.json','utf8'))
 if(!db.s.best){console.log(trail.slice(-8));throw Error('Finish not reached')}
 console.log('PASS racing through keyboard')
}
