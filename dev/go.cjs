module.exports=async(p,snap)=>{
 const k=a=>p.keyboard.press(a),b=a=>p.locator('#modal [data-go="'+a+'"]').click({timeout:2400})
 const hud=async()=>console.log((await p.locator('main').innerText()).replaceAll('\n',' / ').slice(0,190))
 const near=async()=>{try{await p.locator('#action [data-go=interact]').waitFor({timeout:11000});await p.waitForTimeout(640);await hud();await k('e');await p.waitForTimeout(280)}catch(e){await hud();await snap("stuck");throw e}}
 await k('Enter');await p.locator('#stats').waitFor({timeout:5000});await snap('start');await hud()
 await k('v');await k('v');await snap('face');await k('v')
 await k('f');await near();await snap('town');await b('seal');await b('role1');await snap('kol')
 await k('Escape');await k('m');await snap('map');await b('to0');await near();await snap('green')
 await b('strip');await b('plant');await b('to3');await near();await b('furnace');await snap('furnace');await k('Space');await p.waitForTimeout(300);await snap('pill')
 await k('Escape');await k('r');await snap('qi');await b('break');await p.waitForTimeout(400);await k('j');await snap('karma');await k('Escape')
 await k('m');await b('to6');await near();await p.locator('input').fill('山中岁月长，诸君珍重。');await b('write');await b('retire');await b('rest');await snap('end');await b('next');await snap('next');await hud()
}
