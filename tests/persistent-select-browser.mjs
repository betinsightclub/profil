import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
const path=resolve('admin-tipps/persistent-select-v1.js');
for(const [name,engine,opts] of [['Chromium',chromium,{}],['Firefox',firefox,{}],['WebKit',webkit,{}],['Mobile Chromium',chromium,{viewport:{width:390,height:844},isMobile:true,hasTouch:true}]]){
 const browser=await engine.launch({headless:true});
 try{
 const page=await browser.newPage(opts);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setContent('<body style="background:#123;color:white;padding:18px"><label for="s">League</label><select id="s" style="display:block;width:320px;max-width:100%;height:40px"><option value="">Choose</option><optgroup label="Greece"><option value="1">Super League 1</option><option value="2">Super League 2</option><option value="hidden" hidden>Hidden</option><option disabled value="disabled">Disabled</option></optgroup><optgroup label="More">'+Array.from({length:40},(_,i)=>'<option value="x'+i+'">League '+i+'</option>').join('')+'</optgroup></select><input id="other" style="position:fixed;bottom:8px;right:8px;width:110px"><select id="blocked" disabled><option>Disabled select</option></select></body>');
 await page.addScriptTag({path});
 await page.evaluate(()=>{window.events=[];document.querySelector('#s').addEventListener('input',e=>events.push('input:'+e.target.value));document.querySelector('#s').addEventListener('change',e=>events.push('change:'+e.target.value));});
 const select=page.locator('#s'),pop=page.locator('#bi-persistent-select-popup');
 const b=await select.boundingBox();
 for(const frac of [.05,.5,.95]){
  if(opts.hasTouch)await page.touchscreen.tap(b.x+b.width*frac,b.y+b.height/2);
  else await page.mouse.click(b.x+b.width*frac,b.y+b.height/2);
  await pop.waitFor({state:'visible'});
  assert.equal(await pop.getByText('Hidden',{exact:true}).count(),0);
  await page.keyboard.press('Escape');await pop.waitFor({state:'detached'});
 }
 await select.click();await pop.waitFor({state:'visible'});
 await page.evaluate(()=>document.querySelector('#s').append(new Option('New league','new')));
 await pop.getByText('New league',{exact:true}).waitFor({state:'attached'});
 assert.equal(await pop.isVisible(),true);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 assert.equal(await pop.isVisible(),true);
 await pop.evaluate(e=>e.scrollTop=200);
 assert.equal(await pop.isVisible(),true);
 await pop.getByText('Super League 2',{exact:true}).click();
 assert.equal(await select.inputValue(),'2');assert.deepEqual(await page.evaluate(()=>events),['input:2','change:2']);
 await pop.waitFor({state:'detached'});
 await select.focus();await page.keyboard.press('ArrowDown');await pop.waitFor({state:'visible'});
 await page.keyboard.press('ArrowUp');await page.keyboard.press('Enter');assert.equal(await select.inputValue(),'1');
 await select.click();await pop.waitFor({state:'visible'});await page.locator('#other').click();await pop.waitFor({state:'detached'});
 await select.click();await pop.waitFor({state:'visible'});await page.evaluate(()=>document.querySelector('#s').disabled=true);await pop.waitFor({state:'detached'});
 assert.deepEqual(errors,[]);console.log(name+': persistent select, full-field click, keyboard, dynamic options and events passed');
 }finally{await browser.close();}
}