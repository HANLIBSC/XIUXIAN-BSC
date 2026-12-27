module.exports=async(p,snap)=>{
 const k=a=>p.keyboard.press(a),b=a=>p.locator('#modal [data-go="'+a+'"]').click({timeout:4000})
 const performanceCheck=async()=>console.log('fps',await p.evaluate(async()=> {
  const begin=performance.now();let count=0
  await new Promise(resolve=>{function run(t){count++;if(t-begin>1800)resolve();else requestAnimationFrame(run)}requestAnimationFrame(run)})
  return count*1000/(performance.now()-begin)
 }))
 await k('Enter');await p.locator('#stats').waitFor({timeout:5500});await performanceCheck()
 await k('f');await p.locator('#action [data-go=interact]').waitFor({timeout:15000});await p.waitForTimeout(350);await k('e')
 await snap('three');await performanceCheck()
 for(let i=0;i<3;i++){
  await b('role'+i);await p.waitForTimeout(595);await snap('role'+i)
  console.log('Scroll px',await p.locator('dialog').evaluate(e=>[e.scrollHeight,e.clientHeight]))
 }
 await b('all');await snap('backall')
}
