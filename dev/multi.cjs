const {chromium}=require(process.env.N+'/playwright'),assert=require('node:assert/strict')
;(async()=>{
const br=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal','--no-default-browser-check']})
const entry='http://127.0.0.1:'+(process.env.PORT||5830)+'/'
try{
const setup=async name=>{
 const page=await br.newPage({viewport:{width:1280,height:800}})
 page.setDefaultTimeout(19000)
 page.on('pageerror',e=>console.log('ERROR',e.message))
 await page.goto(entry);await page.waitForSelector('#loading',{state:'detached'})
 let press=k=>page.keyboard.press(k),click=a=>page.locator('dialog [data-go="'+a+'"]').click()
 await page.locator('[data-go=name]').click()
 await page.locator('input').fill(name);await click('choose');await press('Enter')
 await page.waitForSelector('#stats')
 const go=async n=>{
  if(await page.locator('dialog').isVisible())await press('Escape')
  await press('m');await click('to'+n)
  await page.locator('#action [data-go=interact]').waitFor()
  await page.waitForTimeout(500);await press('e')
  await page.locator('dialog h2').waitFor()
  console.log(name,n,await page.locator('dialog h2').innerText())
 }
 return {page,press,click,go,snap:n=>page.screenshot({path:'dev/'+n+'.png'})}
}
const a=await setup('甲长空'),b=await setup('乙临川')
await a.page.waitForFunction(()=>document.querySelector('.invite')?.innerText.includes('2'))
console.log('Both clients visible')
await a.go(1);await a.click('repair');await a.page.waitForSelector('[data-go=lift]');await b.go(1)
assert((await b.page.locator('#modal').innerText()).includes('甲长空'));await b.click('lift')
await b.page.waitForFunction(()=>!document.querySelector('dialog').open);await b.page.waitForTimeout(1000);await b.snap('sky')
await b.press('e');await b.click('bless');await b.page.waitForTimeout(350)
await a.press('Escape');await a.press('j')
await a.page.locator('article').filter({hasText:'乙临川'}).first().waitFor()
await a.snap('journal2');let txt=await a.page.locator('#modal').innerText();console.log(txt.slice(0,240))
assert(txt.includes('借云阵抵达悬空山'));assert(txt.includes('缘起　甲长空'))
await b.go(0);await b.click('strip');await b.page.waitForTimeout(380);await a.go(0)
console.log('FIELD A',await a.page.locator('#modal p').first().innerText())
assert(!(await a.page.locator('#modal p').first().innerText()).includes('10 / 12'))
await a.click('pick');await a.page.waitForTimeout(290)
console.log('FIELD B',await b.page.locator('#modal p').first().innerText())
console.log('PASS two browsers')
}finally{await br.close()}
})()
