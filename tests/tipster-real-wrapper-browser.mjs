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
 const prop=id=>page.locator('[data-prop="'+id+'"]');
 await prop('category').selectOption('team');await prop('market').selectOption('corners');await prop('team').selectOption('home');await prop('outcome').selectOption('over');await prop('line').fill('6.5');await prop('apply').click();
 assert.equal(await page.locator('#markt').inputValue(),'Ecken einer Mannschaft');assert.equal(await page.locator('#selection').inputValue(),'home_over');assert.equal(await page.locator('#referenceMode').inputValue(),'api');
 await page.click('#oddsBtn');await page.locator('#oddsResults [data-quote-index]').first().waitFor({state:'visible'});assert.equal(oddsCalls,1);assert.match(await page.locator('#oddsResults').textContent(),/1\.94/);assert.doesNotMatch(await page.locator('#oddsResults').textContent(),/8\.90/);
 await page.selectOption('#bi-tipster-language','en');await page.waitForFunction(()=>document.querySelector('#oddsStatus').getAttribute('data-bi-ui-copy')==='Original odds found. Bookmaker availability for customers is not yet confirmed.');assert.equal(await page.locator('#oddsResults [data-quote-index]').first().getAttribute('data-bi-ui-copy'),'Use as reference odds');
 await page.locator('#oddsResults [data-quote-index]').first().click();assert.match(await page.locator('#referencePicked').textContent(),/1\.94/);
 for(const value of ['0.25','0.5','0.75','1.25','4.75','5','6','10','3']){
   await price.selectOption(value);
   assert.equal(await price.inputValue(),value);
   assert.equal(await page.locator('#saveBtn').isEnabled(),true,'save must remain available at '+value);
 }
 console.log('Actual Chromium terminal: 25 selectable price values, default 3, valid fractional prices enable save');

 empty=true;await prop('line').fill('7.5');await prop('apply').click();await page.click('#oddsBtn');await page.waitForFunction(()=>document.getElementById('referenceMode').value==='own');assert.equal(oddsCalls,2);assert.equal(await page.locator('#manualQuote').inputValue(),'');assert.equal(await page.locator('#manualSourceBox').isVisible(),true);await page.waitForFunction(()=>document.querySelector('#biSpecialOddsNotice')?.getAttribute('data-bi-ui-copy')==='No exact original odds found. Enter the bookmaker and odds manually.');
 await page.selectOption('#bi-tipster-language','de');assert.match(await page.locator('#biSpecialOddsNotice').textContent(),/Keine exakt passende Originalquote/);assert.equal(await page.locator('#biSpecialOddsNotice').getAttribute('data-bi-ui-copy'),null);
 assert.deepEqual(errors,[]);console.log('Original terminal: authenticated mock session, match confirmation, exact team corners lookup, reference selection and empty-result manual fallback passed.');
 await page.locator('[data-bi-sport-btn="Basketball"]').click();
 await page.locator('#biBasketballPanel').waitFor({state:'visible'});
 assert.equal(await page.locator('#bi-props').isVisible(),false);
 assert.equal(await page.locator('#sportart').inputValue(),'Basketball');
 await page.waitForFunction(()=>[...document.querySelector('#biBasketApiLeague').options].some(o=>o.value==='basketball_euroleague'));
 await page.selectOption('#biBasketApiLeague','basketball_euroleague');await page.waitForFunction(()=>[...document.querySelector('#biBasketApiHome').options].some(o=>o.value==='Auto Home'));
 await page.selectOption('#biBasketApiHome','Auto Home');await page.selectOption('#biBasketApiAway','Auto Away');await page.click('#biBasketConfirm');
 assert.equal(await page.locator('#biBasketHome').inputValue(),'Auto Home');assert.equal(await page.locator('#biBasketAway').inputValue(),'Auto Away');
 await page.selectOption('#biBasketMarket','total');await page.selectOption('#biBasketPeriod','full');await page.selectOption('#biBasketChoice','over');await page.fill('#biBasketLine','160.5');await page.click('#biBasketApply');await page.click('#biBasketFetch');
 await page.waitForFunction(()=>document.querySelector('#biBasketQuotes').options.length===2);
 await page.selectOption('#biBasketQuotes','0');assert.equal(await page.locator('#manualQuote').inputValue(),'1.92');assert.equal(await page.locator('#manualSourceName').inputValue(),'Mock book');
 await page.selectOption('#bi-tipster-language','en');
 assert.match(await page.locator('#biBasketballPanel [data-basket-copy="note"]').textContent(),/API games and original odds/);
 assert.equal(await page.locator('#quoteClassBox strong').getAttribute('data-bi-ui-copy'),'Existing odds range:');
 assert.match(await page.locator('#quoteClassBox').textContent(),/1\.60–2\.00 · Tipster reference odds 1\.92/);
 assert.match(await page.locator('.hint').filter({hasText:'The tipster’s odds determine'}).textContent(),/5 selected providers with event links/);
 assert.equal(await page.locator('#manualQuote').inputValue(),'1.92');
 await page.selectOption('#bi-tipster-language','de');
 assert.match(await page.locator('#quoteClassBox').textContent(),/1,60–2,00 · Tippgeber-Referenz 1\.92/);
 assert.equal(await page.locator('#quoteClassBox strong').getAttribute('data-bi-ui-copy'),null);
 console.log('Basketball DE/EN: quote range, premium explanation and unchanged source odds passed.');
 // Both customer states and the local Telegram preview.
 await page.selectOption('#bi-tipster-language','en');
 assert.equal(await page.locator('#previewMembership').count(),0);
 {
   await page.selectOption('#previewState','locked');await page.click('#customerPreviewBtn');
   await page.waitForFunction(()=>document.querySelector('#customerPreview .customer-badge')?.textContent.includes('ANALYSIS'));
   let preview=await page.locator('#customerPreview').textContent();
   assert.match(preview,/Basketball/);assert.match(preview,/Tipster/);assert.match(preview,/Visible after unlocking/);assert.match(preview,/Unlock pick for/);
   assert.doesNotMatch(preview,/EXPERTENTIPP|Fussball|Tippgeber:|Anpfiff:|Nach Freischaltung sichtbar|Begegnung:|Preis:|freischalten/);
   await page.selectOption('#previewState','unlocked');await page.click('#customerPreviewBtn');
   await page.waitForFunction(()=>document.querySelector('#customerPreview .customer-badge')?.textContent.includes('UNLOCKED PICK'));
   preview=await page.locator('#customerPreview').textContent();
   for(const word of ['Match:','League:','Market:','Pick:','Reference odds:','Start time:','Tipster:','Analysis:','No additional analysis.','Total points over / under','Full game including overtime','Over 160.5 points'])assert.ok(preview.includes(word),word+' missing in '+preview);
   assert.doesNotMatch(preview,/FREIGESCHALTETER|Gesamtpunkte|Verlängerung|Spiel:|Liga:|Markt:|Tipp:|Referenzquote:|Anpfiff:|Tippgeber:|Analyse:|Keine zusätzliche|Anbieter|Quote folgt|Direktlink/);
   assert.doesNotMatch(preview,/Odds & providers/);
 }
 await page.selectOption('#previewState','telegram');await page.click('#customerPreviewBtn');
 const telegram=await page.locator('#customerPreview .bi-telegram-preview').textContent();
 assert.match(telegram,/BETINSIGHT LIVE ALERT/);
 assert.match(telegram,/NEUER TIPP/);assert.match(telegram,/NEW PICK/);
 assert.match(telegram,/Local integration test/);
 assert.match(telegram,/🏀/);assert.match(telegram,/Jetzt entdecken \/ Discover now/);
 assert.doesNotMatch(telegram,/Over 160.5 points|Über 160.5 Punkte|1\.92|1,92/);
 await page.selectOption('#previewState','unlocked');await page.click('#customerPreviewBtn');
 await page.fill('#analyse','Eigener deutscher Analysetext');await page.click('#customerPreviewBtn');
 assert.match(await page.locator('#customerPreview').textContent(),/Eigener deutscher Analysetext/);await page.fill('#analyse','');
 await page.selectOption('#bi-tipster-language','de');await page.click('#customerPreviewBtn');
 await page.waitForFunction(()=>document.querySelector('#customerPreview .customer-badge')?.textContent.includes('FREIGESCHALTETER TIPP'));
 assert.match(await page.locator('#customerPreview').textContent(),/Gesamtpunkte Über \/ Unter/);
 assert.equal(await page.locator('#manualQuote').inputValue(),'1.92');
 console.log('Both customer states and Telegram preview, analysis preservation and DE/EN restoration passed.');
 await page.fill('#biBasketLine','162.5');assert.equal(await page.locator('#manualQuote').inputValue(),'');
 await page.click('#biBasketMode');
 console.log('Basketball API mocked: league, teams, event, exact line/side odds and quote invalidation passed.');
 await page.fill('#biBasketLeague','Basketball Test League');
 await page.fill('#biBasketHome','Test Home');await page.fill('#biBasketAway','Test Away');
 const future=new Date(Date.now()+86400000*3).toISOString().slice(0,10);
 await page.fill('#biBasketDate',future);await page.fill('#biBasketTime','20:00');
 await page.selectOption('#biBasketMarket','total');await page.selectOption('#biBasketPeriod','h1');
 await page.selectOption('#biBasketChoice','over');await page.fill('#biBasketLine','80.5');
 await page.click('#biBasketApply');
 assert.equal(await page.locator('#markt').inputValue(),'Eigener Markt');
 assert.equal(await page.locator('#customMarketName').inputValue(),'Basketball · Gesamtpunkte Über / Unter · 1. Halbzeit');
 assert.equal(await page.locator('#customSelectionName').inputValue(),'Über 80.5 Punkte');
 assert.equal(await page.locator('#manualQuote').inputValue(),'');
 await page.fill('#manualSourceName','Mock bookmaker');await page.fill('#manualQuote','1.95');
 await page.selectOption('#preisUnits','0.5');
 assert.equal(await page.locator('#saveBtn').isEnabled(),true);
 await page.fill('#biBasketLine','81.5');assert.equal(await page.locator('#manualQuote').inputValue(),'');assert.equal(await page.locator('#saveBtn').isEnabled(),false);
 await page.click('#biBasketApply');await page.fill('#manualSourceName','Mock bookmaker');await page.fill('#manualQuote','1.95');
 await page.selectOption('#bi-tipster-language','en');assert.match(await page.locator('#biBasketballPanel h3').textContent(),/Basketball game/);
 await page.selectOption('#bi-tipster-language','de');assert.equal(await page.locator('#customSelectionName').inputValue(),'Über 81.5 Punkte');
 await page.locator('#biLiveAlarmOne').waitFor({state:'visible'});await page.uncheck('#biLiveAlarmOne');
 page.on('dialog',d=>d.accept());
 await page.click('#saveBtn');
 await page.waitForFunction(()=>true); // all non-local requests are intercepted above
 await page.waitForTimeout(100);
 assert.equal(publishes.length,1);
 const b=publishes[0];assert.equal(b.sportart,'Basketball');assert.equal(b.spiel,'Test Home – Test Away');assert.equal(b.liga,'Basketball Test League');assert.equal(b.markt,'Basketball · Gesamtpunkte Über / Unter · 1. Halbzeit');assert.equal(b.tipp,'Über 81.5 Punkte');assert.equal(Number(b.preis_units),0.5);assert.equal(b.live_alarm_1,'NEIN');assert.equal(b.event_source,'MANUAL_BASKETBALL');
 await page.locator('[data-bi-sport-btn="Fussball"]').click();assert.equal(await page.locator('#biBasketballPanel').isVisible(),false);assert.equal(await page.locator('#sportart').inputValue(),'Fussball');assert.equal(await page.locator('#marketFieldset').evaluate(el=>el.disabled),true,'football fieldset must require a newly confirmed match');assert.equal(await page.locator('#saveBtn').isEnabled(),false,'football save must require a newly confirmed match');assert.equal(await page.locator('#manualQuote').inputValue(),'');assert.equal(await page.locator('#homeTeam').inputValue(),'');
 console.log('Basketball real wrapper: manual event, exact period/line, invalidation, language, 0.5 units, mock publish and football reset passed.');

}finally{await browser.close();server.close()}
