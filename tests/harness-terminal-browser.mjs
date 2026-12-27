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
 const startDate=new Date(Date.now()+86400000*3).toISOString();
 const romeDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(startDate));
 const calendar=JSON.parse(await readFile('admin-tipps/harness-calendar-it-v1.json','utf8'));
 const napoli=calendar.courses.find(c=>c.city==='Napoli');
 calendar.meetings=[{date:romeDate,key:napoli.key}];
 let oddsCalls=0,empty=false,harnessEmpty=false,harnessCalls=0;const publishes=[],privatePractices=[];
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.text().startsWith('BI_PARSE'))console.log(m.text())});
 await page.route('**/*',async route=>{
  if(route.request().url().startsWith(origin+'/admin-tipps/harness-calendar-it-v1.json'))return route.fulfill({json:calendar});
  if(route.request().url().startsWith(origin+'/'))return route.continue();
  let p={};try{p=route.request().postDataJSON()||{}}catch{}
  let body={ok:true,session_valid:'JA',adminId:'ADM-001',admin_id:'ADM-001',role:'MASTER',master:'JA',name:'Local integration test',events:[]};
  if(route.request().url().includes('betinsight-basketball-admin')){
    if(p.action==='harness-races'){harnessCalls++;assert.match(p.session_hash,/^[0-9a-f]{64}$/);body={ok:true,source:'PulseScore/SNAI',fetched_at:new Date().toISOString(),races:harnessEmpty?[]:[{id:'test-it',country:'IT',active:true,onlySP:false,name:'NAPOLI TR R4 TEST',startDate,horses:[{number:5,name:'Test horse',jockey:'Test driver',active:true,markets:[{type:'WIN',places:1,decimal:2.5}]},{number:3,name:'Second horse',active:true},{number:8,name:'Scratched horse',active:false}]},{id:'test-roma',country:'IT',name:'ROMA R2',startDate,horses:[]},{id:'test-fr',country:'FR',name:'FRANCE R2 TEST',startDate,horses:[]}]};}
    if(p.action==='leagues')body={ok:true,leagues:[{sport_key:basketEvent.sport_key,title:'EuroLeague'}]};
    if(p.action==='events')body={ok:true,events:[basketEvent]};
    if(p.action==='odds')body={ok:true,odds:{...basketEvent,bookmakers:[{key:'mock',title:'Mock book',markets:[{key:'totals',outcomes:[{name:'Over',point:160.5,price:1.92},{name:'Under',point:160.5,price:1.99},{name:'Over',point:161.5,price:3.5}]}]}]}};
  }
  if(route.request().url().includes('betinsight-admin-tipster-access')&&p.payload?.practice_operation==='submit'){privatePractices.push(p.payload);body={ok:true,practice_id:'test-private-only',mode:'PRACTICE_ONLY'};}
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

 await page.goto(origin+'/admin-tipps/laliga2.html?v=harness-test',{waitUntil:'domcontentloaded'});
 await page.locator('#app').waitFor({state:'visible',timeout:20000});
 const sport=page.locator('[data-bi-sport-btn="Trabrennen"]');await sport.waitFor({state:'visible'});
 assert.match(await sport.textContent(),/Trabrennen Italien/);
 await sport.click();
 await page.waitForFunction(()=>document.getElementById('biRaceCourseList')?.options.length===23);
 await page.waitForFunction(()=>document.getElementById('biRaceLive')?.options.length===3);
 assert.equal(harnessCalls,1);
 await page.selectOption('#biRaceMeeting',romeDate+'|'+napoli.key);
 assert.deepEqual(await page.locator('#biRaceLive option').evaluateAll(o=>o.map(x=>x.value)),['','test-it']);
 await page.selectOption('#biRaceLive','test-it');
 assert.match(await page.locator('#biRaceLiveRunners').textContent(),/Test horse.*2.50/);
 assert.equal(await page.locator('#biRaceNumber').inputValue(),'4');
 assert.equal(await page.locator('#biRaceTrack').inputValue(),'NAPOLI');
 assert.equal(await page.locator('#biRaceDate').inputValue(),romeDate);
 assert.equal(await page.locator('#biRaceTrack').evaluate(e=>e.readOnly),true);
 assert.deepEqual(await page.locator('#biRaceRunner1 option').evaluateAll(o=>o.map(x=>x.value)),['','5','3']);
 await page.selectOption('#biRaceMarket','win');
 await page.selectOption('#biRaceRunner1','5');await page.click('#biRaceApply');
 await page.click('#biRaceQuoteFetch');
 assert.match(await page.locator('#biRaceQuoteOption').textContent(),/SNAI.*2.5/);
 await page.click('#biRaceQuoteOption');
 assert.equal(await page.locator('#manualSourceName').inputValue(),'SNAI');
 assert.equal(await page.locator('#manualQuote').inputValue(),'2.5');
 assert.equal(harnessCalls,1);
 await page.selectOption('#biRaceMarket','exacta');
 assert.equal(await page.locator('#manualQuote').inputValue(),'');
 await page.selectOption('#biRaceRunner1','5');await page.selectOption('#biRaceRunner2','5');
 await page.click('#biRaceApply');assert.equal(await page.locator('#customSelectionName').inputValue(),'');
 await page.selectOption('#biRaceRunner2','3');
 await page.click('#biRaceApply');
 assert.equal(await page.locator('#customSelectionName').inputValue(),'#5 – #3');
 assert.ok(await page.locator('#biRaceQuoteFetch').isDisabled());
 assert.match(await page.locator('#biRaceQuoteStatus').textContent(),/keine bestätigte feste Quote/);
 assert.match(await page.locator('#confirmedEvent').textContent(),/Rennen 4.*Trabrennen/);
 await page.selectOption('#bi-tipster-language','en');
 await page.waitForFunction(()=>document.querySelector('#confirmedEvent')?.textContent.includes('Harness racing'));
 assert.match(await page.locator('#confirmedEvent').textContent(),/Race 4/);
 assert.equal(await page.locator('#biRaceRunner2').inputValue(),'3');
 await page.selectOption('#bi-tipster-language','de');
 harnessEmpty=true;await page.click('#biRaceLiveRefresh');
 await page.waitForFunction(()=>document.getElementById('biRaceLiveStatus').textContent.includes('Aktuell keine'));
 assert.equal(await page.locator('#biRaceLive option').count(),1);
 assert.equal(harnessCalls,2);
 assert.equal(await page.locator('#biRaceNumber').inputValue(),'');
 assert.equal(await page.locator('#customSelectionName').inputValue(),'');
 assert.ok(await page.locator('#biRaceHorse1').isVisible());
 await page.locator('[data-bi-sport-btn="Fussball"]').click();await sport.click();
 await page.selectOption('#bi-tipster-language','en');
 await page.waitForFunction(()=>document.querySelector('[data-bi-sport-btn="Trabrennen"]').textContent.includes('Italian harness racing'));
 assert.equal(await page.locator('#biRaceMarket option[value="win"]').textContent(),'Win (Vincente)');
 assert.match(await page.locator('#biRaceStatus').textContent(),/Only single ordered bets/);
 const meeting=page.locator('#biRaceMeeting option').nth(1);
 if(await meeting.count()){const val=await meeting.getAttribute('value');await page.selectOption('#biRaceMeeting',val);assert.equal(await page.locator('#biRaceDate').inputValue(),val.split('|')[0]);assert.notEqual(await page.locator('#biRaceTrack').inputValue(),'');}
 await page.selectOption('#bi-tipster-language','de');
 await page.waitForFunction(()=>document.querySelector('[data-bi-sport-btn="Trabrennen"]').textContent.includes('Trabrennen Italien'));
 assert.equal(await page.locator('#biRaceMarket option[value="win"]').textContent(),'Sieg (Vincente)');
 const future=new Date(Date.now()+86400000*3).toISOString().slice(0,10);
 await page.fill('#biRaceTrack','Napoli');
 await page.fill('#biRaceNumber','4');
 await page.fill('#biRaceDate',future);
 await page.fill('#biRaceTime','15:30');
 await page.fill('#biRaceHorse1','5');
 await page.selectOption('#biRaceMarket','exacta');
 await page.fill('#biRaceHorse2','3');
 await page.click('#biRaceApply');
 assert.equal(await page.locator('#sportart').inputValue(),'Trabrennen');
 assert.equal(await page.locator('#customMarketName').inputValue(),'Trabrennen · Zweierwette / Exacta');
 assert.equal(await page.locator('#customSelectionName').inputValue(),'#5 – #3');
 assert.match(await page.locator('#confirmedEvent').textContent(),/Rennen 4.*Trabrennen/);
 await page.selectOption('#bi-tipster-language','en');
 await page.waitForFunction(()=>document.querySelector('#confirmedEvent')?.textContent.includes('Harness racing'));
 assert.match(await page.locator('#confirmedEvent').textContent(),/Race 4/);
 assert.doesNotMatch(await page.locator('#confirmedEvent').textContent(),/Rennen|Trabrennen/);
 assert.equal(await page.locator('#awayTeam').inputValue(),'Rennen 4');
 assert.equal(await page.locator('#awayTeam option').textContent(),'Race 4');
 await page.selectOption('#bi-tipster-language','de');
 await page.waitForFunction(()=>document.querySelector('#confirmedEvent')?.textContent.includes('Trabrennen'));
 assert.match(await page.locator('#confirmedEvent').textContent(),/Rennen 4/);
 await page.fill('#manualSourceName','Mock bookmaker');
 await page.fill('#manualQuote','12.5');
 await page.selectOption('#previewState','unlocked');await page.click('#customerPreviewBtn');
 const unlocked=await page.locator('#customerPreview').textContent();assert.ok(unlocked.includes('#5 – #3'),unlocked);
 await page.selectOption('#previewState','locked');await page.click('#customerPreviewBtn');
 const locked=await page.locator('#customerPreview').textContent();assert.ok(!locked.includes('#5 – #3'),locked);
 // With no verified practice access, the wrapper must not transmit a private prediction.
 const sendPractice=()=>page.evaluate(async ({future})=>{
  const url='https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-admin-tipster-access';
  const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'contract-update',session_hash:'a'.repeat(64),request_id:'offline-practice-test',payload:{practice_operation:'submit',sport:'harness_racing',event_date:future,event_time:'15:30:00',event_timezone:'Europe/Rome',event_start_utc:future+'T14:30:00Z',units:1.25,analysis:'Mock'}})});
  return res.json();
 },{future});
 assert.equal((await sendPractice()).error,'HARNESS_PREVIEW_ONLY_V1');assert.equal(privatePractices.length,0);
 // Simulate the verified V6_SELF response; no real account or external requests.
 await page.evaluate(()=>{document.documentElement.dataset.biHarnessAccess='practice'});
 const privateResult=await sendPractice();assert.equal(privateResult.mode,'PRACTICE_ONLY');assert.equal(privatePractices.length,1);
 assert.equal(privatePractices[0].market,'Trabrennen · Zweierwette / Exacta');assert.equal(privatePractices[0].pick,'#5 – #3');assert.equal(privatePractices[0].odds,12.5);
 await page.evaluate(()=>{delete document.documentElement.dataset.biHarnessAccess});
 await page.selectOption('#biRaceMarket','trifecta');await page.fill('#biRaceHorse2','3');await page.fill('#biRaceHorse3','8');await page.click('#biRaceApply');
 assert.equal(await page.locator('#customSelectionName').inputValue(),'#5 – #3 – #8');
 await page.fill('#biRaceHorse3','5');await page.click('#biRaceApply');assert.ok(!(await page.locator('#customSelectionName').inputValue()).includes('#5 – #3 – #8'));
 await page.locator('[data-bi-sport-btn="Fussball"]').click();assert.ok(await page.locator('#biHarnessPanel').isHidden());
 assert.deepEqual(errors,[]);assert.equal(publishes.length,0);console.log('Harness terminal browser integration and locked preview validated without publication.');
}finally{await browser.close();server.close();}
