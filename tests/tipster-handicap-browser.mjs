import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const root=process.cwd();
const server=createServer(async(req,res)=>{
 try{
  const p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!p.startsWith(root+'/')){res.writeHead(403).end();return}
  const buf=await readFile(p);
  res.setHeader('Content-Type',extname(p)==='.js'?'application/javascript; charset=utf-8':extname(p)==='.html'?'text/html; charset=utf-8':'text/plain');
  res.end(buf);
 }catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();
 const event={id:'836ad618789e171f7357649ce8e62b49',sport_key:'soccer_epl',sport_title:'EPL',home_team:'Chelsea',away_team:'Crystal Palace',commence_time:new Date(Date.now()+86400000).toISOString()};
 const basketEvent={id:'basket-test-001',sport_key:'basketball_euroleague',home_team:'Auto Home',away_team:'Auto Away',commence_time:new Date(Date.now()+86400000*3).toISOString()};
 let oddsCalls=0,empty=false;const publishes=[];
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.text().startsWith('BI_PARSE'))console.log(m.text())});
 await page.route('**/*',async route=>{
  if(route.request().url().startsWith(origin+'/'))return route.continue();
  let p={};try{p=route.request().postDataJSON()||{}}catch{}
  let body={ok:true,session_valid:'JA',adminId:'ADM-001',admin_id:'ADM-001',role:'MASTER',master:'JA',name:'Local integration test',events:[]};
  if(route.request().url().includes('betinsight-basketball-admin')){
    if(p.action==='leagues')body={ok:true,leagues:[{sport_key:basketEvent.sport_key,title:'EuroLeague'}]};
    if(p.action==='events')body={ok:true,events:[basketEvent]};
    if(p.action==='odds')body={ok:true,odds:{...basketEvent,bookmakers:[{key:'mock',title:'Mock book',markets:[{key:'totals',outcomes:[{name:'Over',point:160.5,price:1.92},{name:'Under',point:160.5,price:1.99},{name:'Over',point:161.5,price:3.5}]}]}]}};
  }
  if(p.tipp_id&&(/route=tip-historical-publish|betinsight-admin-tip-publish|jnj854h9aeg5iqny6prd3owgt4mpcd51/.test(route.request().url()))){publishes.push(p);body={ok:true,status:'success',tipp_id:p.tipp_id,message:'Mock published'};}

  if(p.action==='odds_events'||route.request().url().includes('betinsight_odds_event_search_admin'))body.events=[event];
  if(p.action==='odds_event_odds'||route.request().url().includes('betinsight_odds_event_odds_admin')){
    oddsCalls++;assert.equal(p.market_key||p.p_market_key,'alternate_team_totals_corners');assert.equal(p.event_id||p.p_event_id,event.id);
    body.odds={...event,bookmakers:empty?[]:[{key:'testbook',title:'Test provider',markets:[{key:'alternate_team_totals_corners',outcomes:[{name:'Over',description:'Chelsea',point:6.5,price:1.94},{name:'Over',description:'Crystal Palace',point:6.5,price:8.9},{name:'Under',description:'Chelsea',point:6.5,price:1.82}]}]}]};
  }
  return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)});
 });
 await page.addInitScript(()=>{
 sessionStorage.setItem('betinsight_admin_session_v1',JSON.stringify({token:'offline-test-not-a-real-token',adminId:'ADM-001',name:'Local integration test',expiresMs:Date.now()+3600000}));
 const write=document.write.bind(document);
 document.write=function(...args){for(const text of args){for(const m of String(text).matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)){try{new Function(m[1])}catch(e){console.log('BI_PARSE '+e.message+' script starts: '+m[1].slice(0,300));const lines=m[1].split('\n');for(let i=0;i<lines.length;i++)if(lines[i].includes('^')||lines[i].includes('function')){if(lines[i].length<250)console.log('BI_PARSE line '+(i+1)+' '+lines[i].slice(0,200))}}}}return write(...args)};
 });
 await page.goto(origin+'/admin-tipps/laliga2.html?v=integration',{waitUntil:'domcontentloaded'});
 await page.waitForSelector('#markt',{state:'attached',timeout:15000});
 await page.waitForSelector('#bi-tipster-language',{state:'attached',timeout:10000});
 const info=await page.evaluate(()=>({helper:!!document.getElementById('bi-props'),required:['markt','customMarketName','customSelectionName','referenceMode','manualQuote','manualSourceName','manualSourceUrl','marketFieldset'].map(id=>[id,!!document.getElementById(id)]),scripts:[...document.scripts].map(s=>s.getAttribute('src')).filter(s=>s&&/special-markets|tipster-i18n/.test(s)),fieldsetTag:document.getElementById('marketFieldset')?.tagName,grid:!!document.getElementById('marketFieldset')?.querySelector('.grid')}));
 console.log('ACTUAL WRAPPER:',JSON.stringify(info),'pageErrors:',JSON.stringify(errors));
 assert.equal(info.helper,true,'special market helper did not mount in actual terminal');
 assert.equal(info.required.every(([,v])=>v),true);assert.equal(await page.locator('#markt option[value="Ecken einer Mannschaft"]').count(),1);assert.equal(await page.evaluate(()=>typeof window.BetInsightSpecialOdds?.exactRows),'function');assert.deepEqual(errors,[]);
 await page.locator('#app').waitFor({state:'visible',timeout:15000});
 const price=page.locator('#preisUnits');
 assert.equal(await price.inputValue(),'3');
 assert.equal(await price.locator('option').count(),25);
 const priceValues=await price.locator('option').evaluateAll(opts=>opts.map(o=>Number(o.value)));
 assert.deepEqual(priceValues,[...Array.from({length:20},(_,i)=>(i+1)/4),...Array.from({length:5},(_,i)=>i+6)]);
 assert.equal(await price.locator('option[value="1.33"]').count(),0);
 assert.equal(await price.locator('option[value="5.25"]').count(),0);
 assert.equal(await price.locator('option[value="11"]').count(),0);

 const liga=page.locator('#liga');
 const league=await liga.locator('option').evaluateAll(opts=>opts.find(o=>/Premier League/.test(o.textContent))?.value);
 assert.ok(league,'Premier League must be available');await liga.selectOption(league);
 await page.waitForFunction(()=>[...document.querySelector('#homeTeam').options].some(o=>o.value==='Chelsea'));
 await page.selectOption('#homeTeam','Chelsea');await page.selectOption('#awayTeam','Crystal Palace');await page.click('#lookupBtn');
 await page.getByRole('button',{name:'Dieses Spiel verwenden',exact:true}).click();
 // Signed handicap is part of the customer-visible pick, not only an API field.
 await page.selectOption('#markt','Handicap');
 const teamOption=await page.locator('#selection option').evaluateAll(os=>os.find(o=>o.textContent.includes('Crystal Palace')&&o.value)?.value);
 assert.ok(teamOption);await page.selectOption('#selection',teamOption);
 await page.selectOption('#referenceMode','own');
 for(const [raw,expected] of [['-0.25','-0.25'],['0.25','+0.25'],['0.75','+0.75'],['0','0']]){
   await page.fill('#line',raw);await page.fill('#manualSourceName','Mock provider');await page.fill('#manualQuote','1.95');
   await page.selectOption('#previewState','unlocked');await page.click('#customerPreviewBtn');
   const card=await page.locator('#customerPreview').textContent();
   assert.ok(card.includes('Crystal Palace · '+expected),card);
   assert.ok(card.includes('Local integration test'),card);
   await page.click('#previewBtn');
   const payload=JSON.parse(await page.locator('#preview').textContent());
   assert.equal(payload.tipp,'Crystal Palace · '+expected);
   assert.equal(payload.selection_label,payload.tipp);
   assert.equal(Number(payload.api_line),Number(raw));assert.equal(payload.selection_key,teamOption);
   await page.selectOption('#previewState','locked');
   assert.ok((await page.locator('#customerPreview').textContent()).includes('Local integration test'));
   assert.ok(!(await page.locator('#customerPreview').textContent()).includes('Crystal Palace · '+expected));
 }
 await page.selectOption('#previewState','unlocked');
 await page.selectOption('#referenceMode','api');
 console.log('Signed handicap and verified tipster identity checked; no real publication');
 assert.deepEqual(errors,[]);assert.equal(publishes.length,0);console.log('Handicap preview and payload verified without publication.');
}finally{await browser.close();server.close();}
