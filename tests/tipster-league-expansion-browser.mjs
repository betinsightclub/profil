import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
const root=process.cwd();
const server=createServer(async(req,res)=>{
  try{
    const p=resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
    if(!p.startsWith(root+'/'))return res.writeHead(403).end();
    const buf=await readFile(p);
    res.setHeader('Content-Type',extname(p)==='.js'?'application/javascript; charset=utf-8':extname(p)==='.html'?'text/html; charset=utf-8':'text/plain');
    res.end(buf);
  }catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
const native=[['Bundesliga','soccer_germany_bundesliga'],['Polen · Ekstraklasa','soccer_poland_ekstraklasa'],['Schweden · Allsvenskan','soccer_sweden_allsvenskan'],['Norwegen · Eliteserien','soccer_norway_eliteserien'],['Argentinien · Liga Profesional Argentina','soccer_argentina_primera_division'],['England · Championship','soccer_efl_champ'],['England · League One','soccer_england_league1']];
try{
 for(const file of ['index.html','laliga2.html']){
  const page=await browser.newPage();const errors=[],calls=[],publishes=[],notices=[];
  const kickoff=new Date(Date.now()+3*86400000).toISOString();
  const event=k=>({id:'mock-'+k,sport_key:k,home_team:'Mock Home',away_team:'Mock Away',commence_time:kickoff});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',async d=>{notices.push(d.message());await d.accept()});
  await page.route('**/*',async route=>{
    const url=route.request().url();if(url.startsWith(origin+'/'))return route.continue();
    let p={};try{p=route.request().postDataJSON()||{}}catch{}
    let body={ok:true,session_valid:'JA',adminId:'ADM-002',admin_id:'ADM-002',role:'ADMIN',master:'NEIN',name:'Offline regression',events:[]};
    if(p.tipp_id||/route=tip-historical-publish|betinsight-admin-tip-publish/.test(url)){publishes.push(p);return route.abort()}
    if(p.action==='odds_events'||url.includes('betinsight_odds_event_search_admin')){
      const k=p.sport_key||p.p_sport_key;calls.push(k);body.events=[event(k)];
    }
    if(url.includes('betinsight-women-fixtures')){
      calls.push(p.source_key==='af-1033'?'fixture:1033':'women:'+p.source_key);
      const row={source_key:p.source_key,provider:'API_FOOTBALL',fixture_id:'99103',league_id:1033,league_name:'Ekstraliga Women',home_team:'Women Home',away_team:'Women Away',date:kickoff,status:'NS'};
      if(p.source_key==='af-1033')body={ok:true,source_key:p.source_key,fixtures:[row,{...row,fixture_id:'99106',league_id:106,home_team:'Wrong Men Home',away_team:'Wrong Men Away'}]};
      else if(p.source_key==='ol-ffb1')body={ok:true,source_key:p.source_key,fixtures:[{...row,provider:'OPENLIGADB',fixture_id:'OLDB-90001',league_id:undefined,home_team:'German Women Home',away_team:'German Women Away'},{...row,source_key:'ol-WCL',provider:'OPENLIGADB',fixture_id:'OLDB-90002'}]};
      else if(p.source_key==='af-549')body={ok:false,error:'PLAN_RESTRICTED'};
      else body={ok:true,source_key:p.source_key,fixtures:[]};
    }
    if(url.includes('betinsight-football-admin')&&p.action==='fixtures'){
      calls.push('fixture:'+p.league_id);body={ok:true,fixtures:p.league_id===107?[{fixture_id:99001,league_id:107,league_name:'I Liga',home_team:'Polish Home',away_team:'Polish Away',date:kickoff,status:'NS'}]:p.league_id===1033?[{fixture_id:99103,league_id:1033,league_name:'Ekstraliga Women',home_team:'Women Home',away_team:'Women Away',date:kickoff,status:'NS'},{fixture_id:99106,league_id:106,league_name:'Ekstraklasa',home_team:'Wrong Men Home',away_team:'Wrong Men Away',date:kickoff,status:'NS'}]:[]};
    }
    if(url.includes('betinsight-football-admin')&&p.action==='alternative_fixtures'){
      calls.push('alternative:'+p.competition+':'+p.provider);
      const base={provider:'PROPLINE',status:'NS',date:kickoff,home_team:'Greek Home',away_team:'Greek Away'};
      body=p.competition==='af-494'&&p.provider==='propline'?{ok:true,fixtures:[{...base,fixture_id:'PROP-77701'},{...base,fixture_id:'PROP-77702',home_team:'Other Home'},{...base,fixture_id:'PROP-77703',status:'PST'},{...base,fixture_id:'PROP-77704',provider:'PITCHAPI'}]}:p.competition==='af-283'&&p.provider==='pitchapi'?{ok:true,fixtures:[{provider:'PITCHAPI',fixture_id:'PITCH-m_mock',home_team:'Romanian Home',away_team:'Romanian Away',date:kickoff,status:'NS'}]}:{ok:false,error:'SOURCE_NOT_MAPPED'};
    }
    return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)});
  });
  await page.addInitScript(()=>sessionStorage.setItem('betinsight_admin_session_v1',JSON.stringify({token:'offline-test-not-a-real-token',adminId:'ADM-001',name:'Offline regression',expiresMs:Date.now()+3600000})));
  await page.goto(origin+'/admin-tipps/'+file+'?v=league-test',{waitUntil:'domcontentloaded'});
  await page.locator('#app').waitFor({state:'visible',timeout:15000});
  await page.waitForFunction(()=>[...document.querySelector('#liga').options].some(o=>o.value==='__BI_EXTRA_PL-107__'));
  assert.equal(await page.locator('#preisUnits option').count(),25);
  // A fake cached master identity must not override the actual server role.
  await page.locator('#biCommunityAlertNotice').waitFor({state:'visible'});
  assert.equal(await page.locator('#biLiveAlarmOne').count(),0);
  assert.equal(await page.locator('#liveAlarmToggle').isVisible(),false);
  assert.equal(await page.locator('#liveAlarmToggle').isEnabled(),false);
  assert.equal(await page.evaluate(()=>window.__biCanManageLiveAlarm()),false);
  await page.selectOption('#bi-tipster-language','en');
  await page.waitForFunction(()=>document.querySelector('#biCommunityAlertNotice h3').getAttribute('data-bi-ui-copy')?.includes('Automatically active'));
  await page.selectOption('#bi-tipster-language','de');

  await page.waitForFunction(()=>['Polen','Algerien','Bolivien','Europa'].every(k=>document.querySelector('#liga optgroup[data-bi-country="'+k+'"]')?.children.length),{},{timeout:10000});
  const display=await page.locator('#liga').evaluate(el=>Array.from(el.options).filter(o=>o.value).map(o=>({value:o.value,text:o.textContent,group:o.parentElement.dataset.biCountry})));
  assert.equal(new Set(display.map(o=>o.value)).size,display.length);
  for(const [country,flag] of [['Algerien','🇩🇿'],['Bolivien','🇧🇴'],['Polen','🇵🇱'],['Europa','🇪🇺']]){
    const options=display.filter(o=>o.group===country);assert.ok(options.length,country);
    for(const o of options){assert.ok(o.text.startsWith(flag+' '),o.text);assert.doesNotMatch(o.text.slice(flag.length).trim(),/^[\p{Regional_Indicator}\p{Extended_Pictographic}]/u);}
  }
  await page.selectOption('#bi-tipster-language','en');
  await page.waitForFunction(()=>document.querySelector('#liga optgroup[data-bi-country="Polen"]').label==='Poland');
  assert.match(await page.locator('#liga option[value="__BI_EXTRA_EU-880__"]').evaluate(o=>o.label),/Women’s World Cup/);
  await page.selectOption('#bi-tipster-language','de');
  await page.waitForFunction(()=>document.querySelector('#liga optgroup[data-bi-country="Polen"]').label==='Polen');

  // Every configured competition must exist exactly once as its explicit entry or native route.
  const aliases={'NL-89':['Eerste Divisie','Niederlande · Eerste Divisie'],'PL-106':['Polen · Ekstraklasa'],'SE-113':['Schweden · Allsvenskan'],'SE-114':['Schweden · Superettan'],'NO-103':['Norwegen · Eliteserien'],'AR-128':['Argentinien · Liga Profesional Argentina'],'EN-40':['England · Championship','Championship'],'EN-41':['England · League One']};
  const auditCatalogue=async gender=>{
    await page.waitForFunction(({gender,aliases})=>window.BetInsightAdditionalCompetitions.every(r=>{
      const matches=[...document.querySelector('#liga').options].filter(o=>o.value==='__BI_EXTRA_'+r.key+'__'||(aliases[r.key]||[]).includes(o.value));
      return matches.length===1&&matches[0].hidden===(r.gender!==gender)&&matches[0].disabled===(r.gender!==gender)&&(r.gender!==gender||!matches[0].parentElement.hidden);
    }),{gender,aliases});
    const missing=await page.evaluate(({gender,aliases})=>window.BetInsightAdditionalCompetitions.filter(r=>r.gender===gender).filter(r=>![...document.querySelector('#liga').options].some(o=>(o.value==='__BI_EXTRA_'+r.key+'__'||(aliases[r.key]||[]).includes(o.value))&&!o.hidden&&!o.disabled&&!o.parentElement.hidden)).map(r=>r.key),{gender,aliases});
    assert.deepEqual(missing,[]);
  };
  await auditCatalogue('men');
  for(const [key,country] of [['RO-283','Rumänien'],['GR-494','Griechenland']]){
    const opt=page.locator('#liga option[value="__BI_EXTRA_'+key+'__"]');
    assert.equal(await opt.evaluate(o=>o.parentElement.dataset.biCountry),country);
    assert.equal(await opt.evaluate(o=>o.hidden||o.disabled||o.parentElement.hidden),false);
  }
  // Simulate a late DOM refresh that removes catalog options after initial mount.
  await page.evaluate(()=>{for(const key of ['RO-283','GR-494'])document.querySelector('#liga option[value="__BI_EXTRA_'+key+'__"]').remove()});
  await auditCatalogue('men');
  // The searchable league picker is DOM-rendered, not a native OS popup.
  await page.locator('#liga').press('Enter');
  await page.locator('#biLeaguePicker[open]').waitFor({state:'visible'});
  await page.fill('#biLeaguePickerSearch','Griechenland');
  assert.equal(await page.locator('#biLeaguePicker button[data-league-value]').count(),13);
  assert.equal(await page.locator('#biLeaguePicker button[data-league-value="__BI_EXTRA_GR-197__"]').count(),1);
  assert.equal(await page.locator('#biLeaguePicker button[data-league-value="__BI_EXTRA_GR-494__"]').count(),1);
  await page.fill('#biLeaguePickerSearch','Rumänien');
  assert.equal(await page.locator('#biLeaguePicker button[data-league-value]').count(),12);
  await page.locator('#biLeaguePicker').getByRole('button',{name:'Schließen',exact:true}).click();
  const selectShared=async(home,away,requiresTime=false)=>{
    await page.locator('#homeTeam option').filter({hasText:home}).first().waitFor({state:'attached'});
    assert.equal(await page.locator('#biIntlTopPanel').isVisible(),false);
    assert.equal(await page.locator('#homeTeam').isEnabled(),true);
    assert.equal(await page.locator('#lookupBtn').isEnabled(),false);
    await page.selectOption('#homeTeam',home);
    await page.selectOption('#awayTeam',away);
    assert.equal(await page.locator('#lookupBtn').isEnabled(),true);
    assert.notEqual(await page.locator('#spielDatum').inputValue(),'');
    if(requiresTime)assert.equal(await page.locator('#anpfiff').inputValue(),'');else assert.notEqual(await page.locator('#anpfiff').inputValue(),'');
    assert.equal(await page.evaluate(()=>window.__biManualEventMeta),null);
    assert.equal(await page.locator('#marketFieldset').evaluate(e=>e.disabled),true);
    await page.click('#lookupBtn');
  };
  // Gender isolation, provider league-ID mismatch, locale and clean mode switching.
  const womens=page.locator('#liga option[value="__BI_EXTRA_PL-1033__"]');
  const mens=page.locator('#liga option[value="Bundesliga"]');
  assert.equal(await womens.evaluate(o=>o.hidden&&o.disabled),true);
  assert.equal(await mens.evaluate(o=>!o.hidden&&!o.disabled),true);
  await page.locator('[data-bi-sport-btn="FussballFrauen"]').click();
  await page.waitForFunction(()=>document.querySelector('#liga option[value="__BI_EXTRA_PL-1033__"]')?.disabled===false);
  await auditCatalogue('women');
  assert.equal(await mens.evaluate(o=>o.hidden&&o.disabled),true);
  assert.equal(await page.locator('#biManualGameWrap').isVisible(),false);
  await page.selectOption('#bi-tipster-language','en');
  await page.waitForFunction(()=>document.querySelector('[data-bi-sport-btn="FussballFrauen"]').getAttribute('data-bi-ui-copy')?.includes("Women's football"));
  assert.equal(await page.locator('#bi-sport-display').textContent(),"Women's football");
  await page.selectOption('#liga','__BI_EXTRA_DE-women-ffb1__');
  await page.locator('#biIntlFixture option[value="OLDB-90001"]').waitFor({state:'attached'});
  assert.equal(await page.locator('#biIntlFixture option[value="OLDB-90002"]').count(),0);
  assert.equal(await page.locator('#biWomenSourceCredit').isVisible(),true);
  await selectShared('German Women Home','German Women Away');
  await page.click('#previewBtn');
  await page.waitForFunction(()=>{const e=document.getElementById('status');return e?.textContent.trim()==='Markt auswählen.'&&e.getAttribute('data-bi-ui-copy')==='Select a market.'&&getComputedStyle(e,'::before').content.includes('Select a market.')});
  const ol=await page.evaluate(()=>window.__biManualEventMeta);
  assert.equal(ol.manual_event_id,'OLDB-90001');assert.equal(ol.api_event_id,'');assert.equal(ol.event_source,'MANUAL');assert.equal(ol.football_gender,'women');
  await page.click('#biIntlReset');
  await page.selectOption('#liga','__BI_EXTRA_SE-549__');
  await page.locator('#biFixtureDialog[open]').waitFor({state:'visible'});
  assert.match(await page.locator('#biFixtureDialog').textContent(),/Automatic fixture selection unavailable/);
  assert.doesNotMatch(await page.locator('#biFixtureDialog').textContent(),/free API-Football plan|PLAN_RESTRICTED/);
  assert.match(await page.locator('#biFixtureTrace').textContent(),/API-Football – currently unavailable/);
  await page.click('#biFixtureManual');await page.locator('#biIntlManual').waitFor({state:'visible'});
  await page.waitForFunction(()=>document.querySelector('#biIntlMComp').value.startsWith('Sweden ·')&&document.querySelector('#biIntlMComp').value.endsWith('Women’s football'));
  await page.waitForFunction(()=>document.querySelector('#biIntlMApply').getAttribute('data-bi-ui-copy')==='Use this match');
  await page.click('#biIntlReset');
  await page.waitForFunction(()=>document.querySelector('#biSportApiLabel').getAttribute('data-bi-ui-copy')==='Sports · API');
  await page.selectOption('#bi-tipster-language','de');
  await page.selectOption('#liga','__BI_EXTRA_PL-1033__');
  await page.locator('#biIntlFixture option[value="99103"]').waitFor({state:'attached'});
  assert.equal(calls.at(-1),'fixture:1033');
  assert.equal(await page.locator('#biIntlFixture option[value="99106"]').count(),0);
  await selectShared('Women Home','Women Away');
  assert.equal(await page.locator('#homeTeam').inputValue(),'Women Home');
  const womensMeta=await page.evaluate(()=>window.__biManualEventMeta);
  assert.equal(womensMeta.football_gender,'women');assert.equal(womensMeta.api_event_id,'99103');
  assert.match(womensMeta.wettbewerb,/Frauenfußball$/);
  await page.evaluate(async()=>{try{await fetch('https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-admin-gateway?route=tip-historical-publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tipp_id:'MOCK-WOMEN',sportart:'Fussball',status:'veröffentlicht'})})}catch(_){}});
  assert.equal(publishes.length,1);const w=publishes.pop();assert.match(w.liga,/Frauenfußball$/);assert.equal(w.api_event_id,'99103');assert.equal(w.sportart,'Fussball');
  await page.click('#biIntlReset');
  await page.selectOption('#liga','__BI_EXTRA_PL-women-manual-1__');
  await page.locator('#biFixtureDialog[open]').waitFor({state:'visible'});await page.click('#biFixtureManual');
  await page.locator('#biIntlManual').waitFor({state:'visible'});
  await page.fill('#biIntlMHome','Women Manual Home');await page.fill('#biIntlMAway','Women Manual Away');
  await page.fill('#biIntlMDate',kickoff.slice(0,10));await page.fill('#biIntlMTime','20:00');
  await page.click('#biIntlMApply');
  const manualWomen=await page.evaluate(()=>window.__biManualEventMeta);
  assert.equal(manualWomen.football_gender,'women');assert.match(manualWomen.wettbewerb,/Frauenfußball$/);
  await page.locator('[data-bi-sport-btn="Fussball"]').click();
  assert.equal(await page.evaluate(()=>window.__biManualEventMeta),null);
  assert.equal(await page.locator('#liga').inputValue(),'');
  assert.equal(await page.locator('#saveBtn').isEnabled(),false);
  assert.equal(await womens.evaluate(o=>o.hidden&&o.disabled),true);
  assert.equal(await mens.evaluate(o=>!o.hidden&&!o.disabled),true);
  await auditCatalogue('men');
  for(const [label,key] of native){
    assert.equal(await page.locator('#liga option').evaluateAll((opts,v)=>opts.filter(o=>o.value===v).length,label),1,label);
    await page.selectOption('#liga',label);
    await page.waitForFunction(()=>[...document.querySelector('#homeTeam').options].some(o=>o.value==='Mock Home'));
    assert.equal(calls.at(-1),key,label);
  }
  // Existing combo flow must resolve new native provider keys.
  await page.selectOption('#homeTeam','Mock Home');await page.selectOption('#awayTeam','Mock Away');await page.click('#lookupBtn');
  await page.getByRole('button',{name:'Dieses Spiel verwenden',exact:true}).click();
  await page.selectOption('#markt','Kombi-Wette');
  const leg=page.locator('#comboLegs [data-combo-leg]').nth(1);
  await leg.locator('[data-c="liga"]').selectOption('Polen · Ekstraklasa');
  await leg.locator('[data-c="home"] option[value="Mock Home"]').waitFor({state:'attached'});
  await leg.locator('[data-c="home"]').selectOption('Mock Home');await leg.locator('[data-c="away"]').selectOption('Mock Away');
  assert.equal(calls.at(-1),'soccer_poland_ekstraklasa');
  // Test actual visible combo fields and their canonical values after DOM updates.
  const first=page.locator('#comboLegs [data-combo-leg]').nth(0);
  const select=first.locator('[data-bi-combo-choice]');
  await first.locator('[data-c="markt"]').selectOption('1X2');
  await select.waitFor({state:'visible'});
  assert.deepEqual(await select.locator('option').allTextContents(),['Bitte auswählen','Mock Home gewinnt','Unentschieden','Mock Away gewinnt']);
  await select.selectOption('Mock Home gewinnt');
  assert.equal(await first.locator('[data-c="tipp"]').inputValue(),'Mock Home gewinnt');
  await first.locator('[data-c="quote"]').fill('1.20');
  await leg.locator('[data-c="markt"]').selectOption('Doppelte Chance');
  const secondSelect=leg.locator('[data-bi-combo-choice]');
  await secondSelect.waitFor({state:'visible'});
  await secondSelect.selectOption('12 · Mock Home oder Mock Away');
  assert.equal(await leg.locator('[data-c="tipp"]').inputValue(),'12 · Mock Home oder Mock Away');
  await leg.locator('[data-c="quote"]').fill('1.30');
  await page.locator('#addComboLeg').click();
  const third=page.locator('#comboLegs [data-combo-leg]').nth(2);
  await third.locator('[data-c="liga"]').selectOption('Polen · Ekstraklasa');
  await third.locator('[data-c="home"] option[value="Mock Home"]').waitFor({state:'attached'});
  await third.locator('[data-c="home"]').selectOption('Mock Home');
  await third.locator('[data-c="away"]').selectOption('Mock Away');
  await third.locator('[data-c="markt"]').selectOption('Doppelte Chance');
  await third.locator('[data-bi-combo-choice]').selectOption('X2 · Unentschieden oder Mock Away');
  await third.locator('[data-c="quote"]').fill('1.19');
  await page.waitForFunction(()=>document.getElementById('comboTotal').textContent.includes('1.86'));
  await page.waitForTimeout(300);
  for(const [row,expected] of [[first,'Mock Home gewinnt'],[leg,'12 · Mock Home oder Mock Away'],[third,'X2 · Unentschieden oder Mock Away']]){
    assert.equal(await row.locator('[data-bi-combo-choice]').isVisible(),true);
    assert.equal(await row.locator('[data-c="tipp"]').inputValue(),expected);
    assert.equal(await row.locator('[data-bi-selection-helper]').count(),0);
  }
  await third.locator('[data-c="markt"]').selectOption('Eigener Markt');
  assert.equal(await third.locator('[data-c="tipp"]').isVisible(),true);
  assert.equal(await third.locator('[data-c="tipp"]').inputValue(),'');
  assert.equal(await third.locator('[data-c="quote"]').inputValue(),'');
  await page.selectOption('#markt','1X2');
  for(const v of ['__BI_INTL_FRIENDLY__','__BI_INTL_QUALIFICATION__','__BI_INTL_NATIONS__','__BI_INTL_OTHER__'])assert.equal(await page.locator('#liga option').evaluateAll((opts,v)=>opts.filter(o=>o.value===v).length,v),1);
  await page.selectOption('#liga','__BI_INTL_NATIONS__');
  await page.waitForFunction(()=>[...document.querySelector('#homeTeam').options].some(o=>o.value==='Mock Home'));
  assert.equal(calls.at(-1),'soccer_uefa_nations_league');
  await page.selectOption('#liga','__BI_EXTRA_PL-107__');
  await page.locator('#biIntlFixture option[value="99001"]').waitFor({state:'attached'});
  await selectShared('Polish Home','Polish Away');
  assert.equal(await page.locator('#homeTeam').inputValue(),'Polish Home');
  assert.equal(await page.locator('#referenceMode').inputValue(),'own');
  assert.equal(await page.evaluate(()=>window.__biManualEventMeta.api_event_id),'99001');
  await page.click('#biIntlReset');
  await page.selectOption('#liga','__BI_EXTRA_GR-494__');
  await page.locator('#biIntlFixture option[value="PROP-77701"]').waitFor({state:'attached'});
  assert.equal(await page.locator('#biIntlFixture option').count(),3);
  assert.match(await page.locator('#biIntlStatus').textContent(),/möglicherweise unvollständig/);
  await selectShared('Greek Home','Greek Away',true);
  await page.locator('#biIntlManual').waitFor({state:'visible'});
  assert.equal(await page.locator('#biIntlMTime').inputValue(),'');
  await page.fill('#biIntlMTime','20:00');await page.click('#biIntlMApply');
  assert.equal(await page.locator('#homeTeam').inputValue(),'Greek Home');
  assert.equal(await page.locator('#referenceMode').inputValue(),'own');
  const meta=await page.evaluate(()=>window.__biManualEventMeta);
  assert.equal(meta.manual_event_id,'PROP-77701');assert.equal(meta.api_event_id,'');assert.equal(meta.event_source,'MANUAL');
  await page.click('#biIntlReset');
  await page.selectOption('#liga','__BI_EXTRA_PL-manual-8__');
  await page.locator('#biFixtureDialog[open]').waitFor({state:'visible'});await page.click('#biFixtureManual');
  await page.locator('#biIntlManual').waitFor({state:'visible'});
  await page.fill('#biIntlMHome','Regional Home');await page.fill('#biIntlMAway','Regional Away');
  await page.fill('#biIntlMDate',new Date(Date.now()+3*86400000).toISOString().slice(0,10));
  await page.fill('#biIntlMTime','20:00');await page.click('#biIntlMApply');
  assert.equal(await page.evaluate(()=>window.__biManualEventMeta.event_source),'MANUAL');
  await page.selectOption('#markt','Kombi-Wette');assert.equal(await page.locator('#saveBtn').isEnabled(),false);await page.selectOption('#markt','1X2');
  assert.equal(await page.locator('#homeTeam').inputValue(),'Regional Home');
  await page.click('#biIntlReset');
  await page.selectOption('#liga','__BI_EXTRA_DZ-186__');
  await page.locator('#biFixtureDialog[open]').waitFor({state:'visible'});
  assert.match(await page.locator('#biFixtureDialog').textContent(),/keine passenden bevorstehenden Spiele/);
  assert.equal(await page.locator('#biIntlFixture').isEnabled(),false);
  await page.click('#biFixtureManual');await page.locator('#biIntlManual').waitFor({state:'visible'});
  await page.click('#biIntlReset');
  await page.selectOption('#bi-tipster-language','en');
  await page.waitForFunction(()=>[...document.querySelector('#liga').options].some(o=>o.value==='England · League One'&&o.label.includes('League One')));
  await page.selectOption('#bi-tipster-language','de');
  await page.selectOption('#liga','Bundesliga');
  await page.waitForFunction(()=>[...document.querySelector('#homeTeam').options].some(o=>o.value==='Mock Home'));
  assert.equal(calls.at(-1),'soccer_germany_bundesliga');
  await page.selectOption('#liga','__BI_EXTRA_RO-283__');
  await selectShared('Romanian Home','Romanian Away');
  assert.equal(await page.evaluate(()=>window.__biManualEventMeta.manual_event_id),'PITCH-m_mock');
  assert.equal(await page.evaluate(()=>window.__biManualEventMeta.api_event_id),'');
  await page.click('#biIntlReset');
  assert.equal(notices.length,0,'No browser alerts for fixture failures');
  // No actual network: the route mock aborts the two publication attempts.
  for(const url of ['https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-admin-tip-publish','https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-admin-gateway?route=tip-historical-publish']){
    await page.evaluate(async url=>{try{await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tipp_id:'MOCK-ALARM',status:'veröffentlicht',live_alarm_1:'NEIN',live_alarm:'JA',live_spielstand:'1:0'})})}catch(_){}},url);
  }
  assert.equal(publishes.length,2);
  for(const p of publishes){assert.equal(p.live_alarm_1,'JA');assert.equal(p.live_alarm,'NEIN');assert.equal(p.live_spielstand,'');assert.equal(p.live_alert_id,'LOG-MOCK-ALARM');}
  assert.deepEqual(errors,[]);
  console.log(file+': native league routing, original league preservation, API fixture, manual entry, empty API response, language switching and zero publication passed');
  await page.close();
 }
}finally{await browser.close();server.close()}
