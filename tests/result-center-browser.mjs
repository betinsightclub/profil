import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const html=await readFile('admin/backoffice/index-core-20260905.html','utf8');
const server=createServer((req,res)=>{
  if(req.url.startsWith('/admin/backoffice/index-core-20260905.html')){
    res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);
  }else res.writeHead(404).end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true});
const date='2026-12-09';
const now=Date.now();
const fixture={spiel:'Synthetic A – B',liga:'Test League',sportart:'Fußball',spiel_datum:date,quote:1.85,preis_units:2,tipp_quelle:'TIPPGEBER',ergebnis_status:'OFFEN',bestaetigungsstatus:'OFFEN',listen_status:'AKTIV'};
const a={...fixture,tipp_id:'CI-A',tippgeber:'Synthetic Martin',tippgeber_id:'ADM-002',tipp:'1X',markt:'Doppelte Chance'};
const b={...fixture,tipp_id:'CI-B',tippgeber:'Synthetic Salem',tippgeber_id:'ADM-004',tipp:'über 1,5 Karten',markt:'Karten'};
const c={...fixture,tipp_id:'CI-C',tippgeber:'Synthetic Antonio',tippgeber_id:'ADM-005',spiel:'Synthetic C – D',tipp:'Handicap -0,25',markt:'Handicap'};
const proposal={proposal_id:'123',proposed_status:'GEWONNEN',event_status:'FINAL',score:'2:0',reason:'Synthetic evidence only',checked_at:new Date(now-60000).toISOString(),valid_until:new Date(now+3600000).toISOString(),evidence:[{url:'https://example.org/synthetic',label:'Testquelle',observation:'2:0'}]};
const metadata=[{tipp_id:'CI-A',anpfiff:'18:45',sheet_status:'PENDING',story_status:'READY',editorial_status:'FAILED',proposal},{tipp_id:'CI-B',anpfiff:'18:45'},{tipp_id:'CI-C',anpfiff:'21:00',proposal:{...proposal,proposal_id:'124',proposed_status:'HALB_GEWONNEN'}}];
async function scenario(master){
  const page=await browser.newPage();
  const writes=[],errors=[],rows=[{...a},{...b},{...c}];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({master})=>sessionStorage.setItem('betinsight_admin_session_v1',JSON.stringify({token:'synthetic-only',adminId:master?'ADM-001':'ADM-002',name:'Synthetic user',role:master?'MASTER':'ADMIN',master:master?'JA':'NEIN',expiresMs:Date.now()+3600000})),{master});
  await page.route('**/*',async route=>{
    const url=route.request().url();
    if(url.startsWith(origin+'/'))return route.continue();
    // All other requests are fulfilled locally; no real Supabase traffic.
    let p={};try{p=route.request().postDataJSON()||{}}catch{}
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST,GET,OPTIONS','access-control-allow-headers':'content-type'}});
    const admin_id=master?'ADM-001':'ADM-002',role=master?'MASTER':'ADMIN';
    let body={ok:true,admin_id,role,name:'Synthetic user',session_valid:'JA',master:master?'JA':'NEIN',expires_ms:Date.now()+3600000};
    if(url.includes('/betinsight-admin-backoffice'))body={...body,master:master?{}:undefined,tip_results:master?rows:rows.filter(x=>x.tippgeber_id===admin_id),tipsters:[],balances:[],wallets:[],provisions:[],payout_history:[],...(master?{master_result_review_context_v1:metadata}:{})};
    if(url.includes('/betinsight-admin-tipster-access'))body={...body,contracts:[]};
    if(url.includes('/betinsight-admin-tip-result')&&p.action==='confirm_tip_result'){
      writes.push(p);
      assert.equal(master,true);
      const row=rows.find(x=>x.tipp_id===p.tipp_id);
      assert.ok(row);
      row.ergebnis_status=p.ergebnis_status;
      row.bestaetigungsstatus='BESTAETIGT';
      body={ok:true,master_admin_id:admin_id,tipp_id:p.tipp_id,ergebnis_status:p.ergebnis_status,review_proposal_id:p.review_proposal_id,message:'Synthetic confirmed'};
    }
    return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)});
  });
  await page.goto(origin+'/admin/backoffice/index-core-20260905.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.getElementById('apiStatusText')?.textContent.includes('Backoffice-Daten geladen'),{},{timeout:15000});
  if(!master){
    assert.equal(await page.locator('#masterTabButton').isVisible(),false);
    assert.equal(await page.locator('.result-proposal-select').count(),0);
    assert.equal(writes.length,0);
    assert.deepEqual(errors,[]);
    await page.close();return;
  }
  await page.locator('#masterTabButton').click();
  const table=page.locator('#masterResultsTableBody');
  await table.locator('[data-tip-id="CI-A"]').first().waitFor();
  assert.match(await table.innerText(),/2 Tipps – einzeln bewerten/);
  assert.match(await table.innerText(),/18:45/);
  assert.match(await table.innerText(),/über 1,5 Karten/);
  assert.match(await table.innerText(),/Halb gewonnen/);
  assert.equal(await table.locator('.result-proposal-select').count(),1);
  await page.locator('[data-result-view="REVIEW_READY"]').click();
  assert.equal(await table.locator('.result-confirm-button').count(),1);
  await table.locator('.result-proposal-select[data-tip-id="CI-A"]').click();
  assert.equal(writes.length,0,'selecting a proposal must not book anything');
  await table.locator('.result-confirm-button[data-tip-id="CI-A"]').click();
  await page.waitForFunction(()=>document.getElementById('masterResultReadyTotal')?.textContent==='0');
  assert.equal(writes.length,1);
  assert.equal(writes[0].tipp_id,'CI-A');
  assert.equal(writes[0].ergebnis_status,'GEWONNEN');
  assert.equal(writes[0].review_proposal_id,'123');
  await page.locator('[data-result-view="CONFIRMED"]').click();
  assert.equal(await table.locator('.result-confirm-button[data-tip-id="CI-A"]').count(),1);
  await page.locator('[data-result-view="PENDING"]').click();
  assert.equal(await table.locator('.result-confirm-button').count(),2);
  assert.equal(await table.locator('.result-confirm-button[data-tip-id="CI-A"]').count(),0);
  assert.deepEqual(errors,[]);
  await page.close();
}
try{await scenario(true);await scenario(false);console.log('Chromium: master result grouping, source proposal selection, exactly one mocked confirmation, reload and role isolation passed.');}
finally{await browser.close();await new Promise(r=>server.close(r));}
