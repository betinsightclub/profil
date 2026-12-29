import {chromium} from "playwright";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname} from "node:path";
const root=process.cwd(),server=createServer(async(req,res)=>{
 try{const p=resolve(root,"."+new URL(req.url,"http://localhost").pathname);if(!p.startsWith(root+"/"))return res.writeHead(403).end();const b=await readFile(p);res.setHeader("Content-Type",extname(p)===".js"?"application/javascript; charset=utf-8":extname(p)===".html"?"text/html; charset=utf-8":extname(p)===".json"?"application/json":"text/plain");res.end(b);}catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port,browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
try {
 const page=await browser.newPage(),errors=[],writes=[],requests=[];
 await page.clock.install({time:new Date()});
 page.on("pageerror",e=>{errors.push(e.message);console.log("PAGE_ERROR",e.message)});
 const future=new Date(Date.now()+86400000*2).toISOString(),updated=new Date(Date.now()-1000).toISOString(),until=new Date(Date.now()+600000).toISOString();
 const q={provider_id:"testbook",provider_name:"Mock bookmaker",country_code:"DE",market:"winner_2way",period:"game",updated_at:updated,checked_at:updated,valid_until:until,outcomes:[{side:"home",price:1.8},{side:"away",price:2.1}]};
 const q2={...q,provider_id:"secondbook",provider_name:"Second bookmaker",outcomes:[{side:"home",price:1.95},{side:"away",price:1.99}]};
 const reverseStart=new Date(Date.parse(future)+86400000).toISOString();
 let heldFocus=null;
 const catalog={ok:true,countries:["DE","AT"],provider_candidates:[{provider_id:"testbook",provider_name:"Mock bookmaker",country_code:"DE",registered_route:true,cricket_source_candidate:true,route_valid_until:until},{provider_id:"secondbook",provider_name:"Second bookmaker",country_code:"DE",registered_route:true,cricket_source_candidate:true,route_valid_until:until},{provider_id:"candidate",provider_name:"Candidate bookmaker",country_code:"DE",registered_route:true,cricket_source_candidate:true,route_valid_until:until},{provider_id:"at-general",provider_name:"AT general bookmaker",country_code:"AT",registered_route:true,cricket_source_candidate:false,route_valid_until:until},{provider_id:"expired",provider_name:"Expired bookmaker",country_code:"DE",registered_route:true,cricket_source_candidate:true,route_valid_until:updated}],coverage:[{sport_key:"cricket_big_bash",status:"ok"}],events:[
  {id:"fixture-current",home:"Mock Cricket Home",away:"Mock Cricket Away",start:future,sport_key:"cricket_big_bash",source:"mock_api",quotes:[q,q2],markets:[q,q2],specialist_selections:[{market:"top_batsman_team",player_id:"stable-home-a",player_name:"Same Name",team:"home"},{market:"top_batsman_team",player_id:"stable-home-b",player_name:"Same Name",team:"home"},{market:"top_batsman_team",player_id:"stable-away",player_name:"Same Name",team:"away"}]},
  // Synthetic return fixture: same teams in reverse order, distinct ID and start, no market evidence.
  {id:"fixture-return-synthetic",home:"Mock Cricket Away",away:"Mock Cricket Home",start:reverseStart,sport_key:"cricket_big_bash",source:"mock_api",quotes:[],markets:[],last_markets:[]},
  {id:"fixture-no-quote",home:"Other Cricket Home",away:"Other Cricket Away",start:future,sport_key:"cricket_test_match",source:"mock_api",quotes:[],markets:[],last_markets:[]}
 ]};
 await page.route("**/*",async route=>{
  const url=route.request().url();if(url.startsWith(origin+"/"))return route.continue();
  let p={};try{p=route.request().postDataJSON()||{}}catch{}
  requests.push({url,action:p.action,focus_event_id:p.focus_event_id,focus_sport_key:p.focus_sport_key,focus_market:p.focus_market});if(/tip-historical-publish|admin-tip-publish|jnj854h9aeg5iqny6prd3owgt4mpcd51/.test(url)||p.payload?.practice_operation==="submit")writes.push({url,p});
  let body={ok:true,session_valid:"JA",adminId:"ADM-001",admin_id:"ADM-001",role:"MASTER",master:"JA",name:"Local Cricket test",events:[]};
  if(p.action==="cricket_catalog"){assert.match(p.session_hash,/^[0-9a-f]{64}$/);body={...catalog,...(p.focus_event_id?{focus_refresh:{status:p.focus_market.startsWith("winner_")?"ok":"unsupported_market"}}:{})}}
  // Hold exactly one focused response from the first fixture until the return match is selected.
  if(heldFocus&&p.action==="cricket_catalog"&&p.focus_event_id==="fixture-current"){const h=heldFocus;heldFocus=null;h.started();await h.release;}
  return route.fulfill({status:200,contentType:"application/json",headers:{"access-control-allow-origin":"*"},body:JSON.stringify(body)});
 });
 await page.addInitScript(()=>sessionStorage.setItem("betinsight_admin_session_v1",JSON.stringify({token:"offline-test-not-a-real-token",adminId:"ADM-001",name:"Local Cricket test",expiresMs:Date.now()+3600000})));
 await page.goto(origin+"/admin-tipps/laliga2.html",{waitUntil:"domcontentloaded"});
 await page.locator("#app").waitFor({state:"visible",timeout:20000});
 console.log("FOOTBALL initial",await page.locator("#sportart").inputValue());
 const cricket=page.locator('[data-bi-sport-btn="Cricket"]');await cricket.waitFor({state:"visible"});await cricket.click();
 const fixture=page.locator('[data-cricket-fixture="cricket_big_bash|fixture-current"]');await fixture.waitFor({state:"visible",timeout:15000});
 assert.equal(await page.locator("#biCricketCountry").inputValue(),"");
 assert.equal(await page.locator("#biCricketHistory").evaluate(e=>e.open),false);
 assert.equal(await page.locator("#sportart").inputValue(),"Cricket");
 await page.locator("#biCricketPanel details").first().locator("summary").click();
 await page.selectOption("#biCricketCountry","AT");assert.equal(await page.locator("#biCricketFixtures button").count(),0);assert.equal(await page.locator("#biCricketHistory").evaluate(e=>e.open),false);assert.match(await page.locator("#biCricketCounts").textContent(),/Buchmacher: 0/);
 await page.selectOption("#biCricketCountry","");await fixture.waitFor({state:"visible"});
 assert.doesNotMatch(await page.locator("#biCricketPanel").textContent(),/Portuguese Pirate|CricketRadar|Academy/i);
 assert.equal(new URL(page.url()).pathname,"/admin-tipps/laliga2.html");
 await fixture.click();
 assert.equal(await page.locator("#homeTeam").inputValue(),"Mock Cricket Home");
 assert.equal(await page.locator("#awayTeam").inputValue(),"Mock Cricket Away");
 const expectedParts=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(future)).map(x=>[x.type,x.value]));
 assert.equal(await page.locator("#spielDatum").inputValue(),expectedParts.year+"-"+expectedParts.month+"-"+expectedParts.day);
 assert.equal(await page.locator("#anpfiff").inputValue(),expectedParts.hour+":"+expectedParts.minute);
 assert.match(await page.locator("#confirmedEvent").textContent(),/API-Spiel bestätigt/);
 assert.ok(await page.locator("#markt").isEnabled());
 assert.ok(await page.locator("#saveBtn").isDisabled());
 console.log("CRICKET fixture",await page.locator("#confirmedEvent").textContent());
 await page.selectOption("#markt","Cricket · Sieger (2 Ausgänge)");await page.selectOption("#selection","home");
 const bookmaker=page.locator("#biCricketBookmaker");await bookmaker.waitFor({state:"visible"});
 assert.equal(await page.locator("#referenceMode").inputValue(),"api");
 assert.equal(await bookmaker.inputValue(),"");assert.ok(await bookmaker.isEnabled());
 assert.deepEqual(await bookmaker.locator("option").evaluateAll(o=>o.map(x=>x.textContent)),["Konkreten Buchmacher auswählen","Mock bookmaker · DE · 1.80","Second bookmaker · DE · 1.95"]);
 await bookmaker.selectOption({label:"Mock bookmaker · DE · 1.80"});
 await page.selectOption("#referenceMode","own");assert.ok(await bookmaker.isDisabled());await page.fill("#manualSourceName","Manual source");await page.fill("#manualQuote","2.4");
 await page.click("#previewBtn");const own=JSON.parse(await page.locator("#preview").textContent());assert.equal(own.reference_quote,"2.4");assert.notEqual(own.odds_api_status,"CRICKET_EXACT_QUOTE_VERIFIED");
 await page.selectOption("#referenceMode","api");assert.ok(await bookmaker.isEnabled());assert.equal(await bookmaker.inputValue(),"");assert.equal(await bookmaker.locator("option").count(),3);
 await bookmaker.selectOption({label:"Second bookmaker · DE · 1.95"});await page.click("#previewBtn");assert.equal(JSON.parse(await page.locator("#preview").textContent()).reference_quote,"1.95");
 await bookmaker.selectOption({label:"Mock bookmaker · DE · 1.80"});
 await page.click("#oddsBtn");await page.waitForFunction(()=>document.getElementById("biCricketFocusStatus")?.textContent.includes("Aktueller Katalog"));
 const firstFocus=requests.find(x=>x.focus_event_id==="fixture-current");assert.deepEqual([firstFocus.focus_event_id,firstFocus.focus_sport_key,firstFocus.focus_market],["fixture-current","cricket_big_bash","winner_2way"]);
 assert.equal(await page.locator("#selection").inputValue(),"home");assert.match(await bookmaker.locator("option:checked").textContent(),/Mock bookmaker.*1.80/);

 await page.fill("#analyse","Synthetic internal preview");await page.selectOption("#previewState","unlocked");await page.click("#customerPreviewBtn");
 const unlocked=await page.locator("#customerPreview").textContent();assert.match(unlocked,/Mock Cricket Home/);assert.match(unlocked,/1\.8/);assert.match(unlocked,/Synthetic internal preview/);
 await page.selectOption("#previewState","locked");await page.click("#customerPreviewBtn");
 const locked=await page.locator("#customerPreview").textContent();assert.match(locked,/Cricket/);assert.match(locked,/Mock Cricket Home/);assert.doesNotMatch(locked,/Synthetic internal preview/);
 await page.selectOption("#previewState","telegram");await page.click("#customerPreviewBtn");assert.match(await page.locator("#customerPreview").textContent(),/🏏 Mock Cricket Home/);
 await page.click("#previewBtn");const preview=JSON.parse(await page.locator("#preview").textContent());
 assert.equal(preview.sportart,"Cricket");assert.equal(preview.published_to_live,"NEIN");assert.equal(preview.status,"VORSCHAU");assert.equal(preview.reference_quote,"1.8");assert.equal(preview.odds_api_status,"CRICKET_EXACT_QUOTE_VERIFIED");assert.equal(preview.api_event_id,"fixture-current");
 assert.ok(await page.locator("#saveBtn").isDisabled());
 const deny=await page.evaluate(async()=>{const r=await fetch("https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-admin-tip-publish",{method:"POST",body:JSON.stringify({sportart:"Cricket",tipp_id:"not-real"})});return r.json()});assert.equal(deny.error,"CRICKET_PREVIEW_ONLY_20261227");
 const practiceDeny=await page.evaluate(async()=>{const r=await fetch("https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-admin-tipster-access",{method:"POST",body:JSON.stringify({action:"contract-update",payload:{sport:"cricket",practice_operation:"submit"}})});return r.json()});assert.equal(practiceDeny.error,"CRICKET_PREVIEW_ONLY_20261227");
 console.log("CRICKET shared preview",preview.sportart,preview.reference_quote,preview.status);
 // Same-competition return fixture: an old selection and a late focused response must
 // not cross the exact fixture boundary even when teams are identical in reverse order.
 let releaseFocus,startFocus;
 const focusStarted=new Promise(r=>{startFocus=r}),focusRelease=new Promise(r=>{releaseFocus=r});
 heldFocus={started:startFocus,release:focusRelease};
 await page.click("#oddsBtn");
 let focusTimeout;try{await Promise.race([focusStarted,new Promise((_,reject)=>{focusTimeout=setTimeout(()=>reject(Error("Expected held focused request")),10000)})]);}finally{clearTimeout(focusTimeout)}
 assert.ok(await page.locator("#biCricketRefresh").isDisabled());
 await page.locator("#biCricketHistory summary").click();
 const returnFixture=page.locator('[data-cricket-fixture="cricket_big_bash|fixture-return-synthetic"]');
 await returnFixture.click();
 assert.equal(await page.locator("#homeTeam").inputValue(),"Mock Cricket Away");
 assert.equal(await page.locator("#awayTeam").inputValue(),"Mock Cricket Home");
 assert.equal(await page.locator("#markt").inputValue(),"");
 assert.equal(await bookmaker.inputValue(),"");
 assert.ok(await bookmaker.isDisabled());assert.ok(await page.locator("#referencePicked").isHidden());
 assert.doesNotMatch(await page.locator('#markt option[data-bi-cricket-market="winner_2way"]').textContent(),/✓/);
 await page.selectOption("#markt","Cricket · Sieger (2 Ausgänge)");await page.selectOption("#selection","home");
 await page.selectOption("#previewState","unlocked");await page.click("#customerPreviewBtn");await page.click("#previewBtn");
 const beforeLate=JSON.parse(await page.locator("#preview").textContent());
 assert.equal(beforeLate.api_event_id,"fixture-return-synthetic");assert.equal(beforeLate.api_commence_time,reverseStart);
 assert.equal(beforeLate.reference_quote,"");assert.equal(beforeLate.reference_bookmaker_key,"");assert.notEqual(beforeLate.odds_api_status,"CRICKET_EXACT_QUOTE_VERIFIED");
 assert.doesNotMatch(await page.locator("#customerPreview").textContent(),/Mock bookmaker|1\.8\b/);
 releaseFocus();await page.waitForFunction(()=>!document.getElementById("biCricketRefresh")?.disabled);
 assert.equal(await page.locator("#homeTeam").inputValue(),"Mock Cricket Away");
 assert.equal(await page.locator("#awayTeam").inputValue(),"Mock Cricket Home");
 assert.equal(await page.locator("#selection").inputValue(),"home");
 assert.equal(await bookmaker.inputValue(),"");assert.ok(await bookmaker.isDisabled());assert.ok(await page.locator("#referencePicked").isHidden());
 assert.doesNotMatch(await page.locator('#markt option[data-bi-cricket-market="winner_2way"]').textContent(),/✓/);
 assert.doesNotMatch(await page.locator("#biCricketFocusStatus").textContent(),/Aktueller Katalog/);
 await page.click("#customerPreviewBtn");await page.click("#previewBtn");const afterLate=JSON.parse(await page.locator("#preview").textContent());
 assert.equal(afterLate.api_event_id,"fixture-return-synthetic");assert.equal(afterLate.api_commence_time,reverseStart);
 assert.equal(afterLate.reference_quote,"");assert.equal(afterLate.reference_bookmaker_key,"");assert.notEqual(afterLate.odds_api_status,"CRICKET_EXACT_QUOTE_VERIFIED");
 assert.doesNotMatch(await page.locator("#customerPreview").textContent(),/Mock bookmaker|1\.8\b/);
 assert.ok(await page.locator("#saveBtn").isDisabled());
 // Restore the first fixture explicitly before continuing the specialist regressions.
 await fixture.click();await page.selectOption("#markt","Cricket · Sieger (2 Ausgänge)");await page.selectOption("#selection","home");
 assert.equal(await bookmaker.inputValue(),"");assert.ok(await bookmaker.isEnabled());
 if(await page.locator("#biCricketHistory").evaluate(e=>e.open))await page.locator("#biCricketHistory summary").click();
 console.log("Cricket same-competition reverse-fixture and delayed-focus regression passed");
 // Stable specialist identity is sourced only from explicitly supplied fixture-local rows;
 // it never converts an unsupported specialist market into an automatic quote.
 await page.selectOption("#markt","Cricket · Bester Batter je Team");
 assert.ok(await page.locator("#customSelectionWrap").isHidden());
 assert.equal(await page.locator("#biCricketTeam").inputValue(),"");
 await page.selectOption("#biCricketTeam","home");
 const playerOptions=await page.locator("#biCricketPlayer option").evaluateAll(o=>o.map(x=>x.value));
 assert.deepEqual(playerOptions,["",JSON.stringify(["stable-home-a","home"]),JSON.stringify(["stable-home-b","home"])]);
 await page.selectOption("#biCricketPlayer",JSON.stringify(["stable-home-b","home"]));
 assert.ok(await bookmaker.isDisabled());
 await page.click("#previewBtn");const stable=JSON.parse(await page.locator("#preview").textContent());
 assert.equal(stable.cricket_player_id,"stable-home-b");assert.equal(stable.cricket_team,"home");assert.equal(stable.selection_label,"Same Name · Mock Cricket Home");assert.equal(stable.reference_quote,"");assert.notEqual(stable.odds_api_status,"CRICKET_EXACT_QUOTE_VERIFIED");
 await page.click("#oddsBtn");await page.waitForFunction(()=>document.getElementById("biCricketFocusStatus")?.textContent.includes("Spezialmarkt"));
 assert.ok(requests.some(x=>x.focus_market==="top_batsman_team"&&x.focus_event_id==="fixture-current"));assert.equal(await page.locator("#biCricketPlayer").inputValue(),JSON.stringify(["stable-home-b","home"]));
 await page.selectOption("#biCricketTeam","away");assert.equal(await page.locator("#biCricketPlayer").inputValue(),"");assert.deepEqual(await page.locator("#biCricketPlayer option").evaluateAll(o=>o.map(x=>x.value)),["",JSON.stringify(["stable-away","away"])]);
 await page.selectOption("#markt","Cricket · Run-outs gesamt");await page.selectOption("#selection","over");await page.fill("#line","2.5");await page.click("#previewBtn");const line1=JSON.parse(await page.locator("#preview").textContent());assert.equal(line1.selection_label,"Über 2.5 Run-outs");assert.equal(line1.api_line,"2.5");assert.equal(line1.reference_quote,"");
 await page.fill("#line","3.5");await page.click("#previewBtn");const line2=JSON.parse(await page.locator("#preview").textContent());assert.equal(line2.api_line,"3.5");assert.notEqual(line1.selection_key,line2.selection_key);assert.ok(await bookmaker.isDisabled());
 await page.locator("#biCricketHistory summary").click();
 await page.locator('[data-cricket-fixture="cricket_test_match|fixture-no-quote"]').click();
 await page.selectOption("#markt","Cricket · Sieger (3 Ausgänge)");await page.selectOption("#selection","home");
 await page.selectOption("#previewState","unlocked");await page.click("#customerPreviewBtn");assert.match(await page.locator("#customerPreview").textContent(),/Other Cricket Home/);
 await page.click("#previewBtn");
 const incomplete=JSON.parse(await page.locator("#preview").textContent());assert.equal(incomplete.reference_quote,"");assert.equal(incomplete.sportart,"Cricket");assert.equal(incomplete.published_to_live,"NEIN");assert.ok(await page.locator("#saveBtn").isDisabled());
 assert.match(await page.locator("#status").textContent(),/Unvollständige Cricket-Vorschau/);
 assert.ok(await bookmaker.isDisabled());assert.equal(await bookmaker.locator("option").count(),1);
 await page.locator("#biCricketCandidates summary").click();const candidateText=await page.locator("#biCricketCandidateList").textContent();
 assert.match(candidateText,/Candidate bookmaker/);assert.match(candidateText,/AT general bookmaker.*Cricket nicht bestätigt/);assert.doesNotMatch(candidateText,/Expired bookmaker/);
 await page.selectOption("#markt","Cricket · Bester Batter je Team");
 await page.selectOption("#biCricketTeam","home");assert.ok(await page.locator("#biCricketPlayerWrap").isHidden());assert.ok(await page.locator("#biCricketManualPlayer").isEnabled());
 await page.fill("#biCricketManualPlayer","Manual Batter");await page.click("#previewBtn");const manual=JSON.parse(await page.locator("#preview").textContent());
 assert.equal(manual.selection_label,"Manual Batter · Other Cricket Home");assert.equal(manual.selection_key,"manual_unverified");assert.equal(manual.api_selection_key,"");assert.equal(manual.reference_quote,"");assert.ok(await bookmaker.isDisabled());
 await page.locator('[data-bi-sport-btn="Fussball"]').click();assert.equal(await page.locator("#sportart").inputValue(),"Fussball");
 assert.ok(await page.locator("#biCricketPanel").isHidden());assert.ok(await page.locator('#markt option[value="1X2"]').count());assert.equal(await page.locator('#markt option[value="Cricket · Sieger (2 Ausgänge)"]').count(),0);
 assert.equal(await page.locator("#biCricketGuard").isHidden(),true);assert.ok(await bookmaker.isHidden());assert.ok(await page.locator("#biCricketSpecialFields").isHidden());
 await page.goto(origin+"/admin-tipps/cricket-preflight.html?v=old",{waitUntil:"domcontentloaded"});
 await page.waitForURL(/laliga2\.html\?sport=cricket/);await page.locator('[data-cricket-fixture="cricket_big_bash|fixture-current"]').waitFor({state:"visible",timeout:20000});
 assert.equal(await page.locator("#sportart").inputValue(),"Cricket");
 // A country change and clock expiry must remove every positive UI signal without another API call.
 await page.locator("#biCricketPanel details").first().locator("summary").click();
 await fixture.click();await page.selectOption("#markt","Cricket · Sieger (2 Ausgänge)");await page.selectOption("#selection","home");
 await bookmaker.selectOption({label:"Mock bookmaker · DE · 1.80"});await page.click("#oddsBtn");
 await page.waitForFunction(()=>document.getElementById("biCricketFocusStatus")?.textContent.includes("Aktueller Katalog"));
 const winnerOption=page.locator('#markt option[data-bi-cricket-market="winner_2way"]');
 assert.match(await winnerOption.textContent(),/✓/);
 await page.selectOption("#biCricketCountry","AT");assert.ok(await bookmaker.isDisabled());
 assert.doesNotMatch(await winnerOption.textContent(),/✓/);
 assert.doesNotMatch(await page.locator("#biCricketFocusStatus").textContent(),/Aktueller Katalog/);
 await page.selectOption("#biCricketCountry","DE");assert.match(await winnerOption.textContent(),/✓/);
 assert.equal(await bookmaker.inputValue(),"");await bookmaker.selectOption({label:"Mock bookmaker · DE · 1.80"});
 await page.click("#oddsBtn");await page.waitForFunction(()=>document.getElementById("biCricketFocusStatus")?.textContent.includes("Aktueller Katalog"));
 await page.click("#previewBtn");
 assert.equal(JSON.parse(await page.locator("#preview").textContent()).reference_quote,"1.8");
 const beforeExpiry=requests.filter(x=>x.action==="cricket_catalog").length;
 await page.clock.fastForward(620000);
 assert.ok(await bookmaker.isDisabled());assert.equal(await bookmaker.inputValue(),"");
 assert.doesNotMatch(await winnerOption.textContent(),/✓/);
 assert.doesNotMatch(await page.locator("#biCricketFocusStatus").textContent(),/Aktueller Katalog/);
 await page.selectOption("#previewState","unlocked");await page.click("#customerPreviewBtn");
 assert.doesNotMatch(await page.locator("#customerPreview").textContent(),/Mock bookmaker|1\.8\b/);
 await page.click("#previewBtn");const expired=JSON.parse(await page.locator("#preview").textContent());
 assert.equal(expired.reference_quote,"");assert.notEqual(expired.odds_api_status,"CRICKET_EXACT_QUOTE_VERIFIED");
 assert.equal(requests.filter(x=>x.action==="cricket_catalog").length,beforeExpiry);
 console.log("Cricket filter and expiry regression passed");
 const guest=await browser.newPage();await guest.route("**/*",route=>route.request().url().startsWith(origin+"/")?route.continue():route.abort());
 await guest.goto(origin+"/admin-tipps/laliga2.html?sport=cricket",{waitUntil:"domcontentloaded"});assert.equal(await guest.locator(".load a").getAttribute("href"),"/admin/?next=cricket");await guest.close();
 assert.equal(writes.length,0);assert.deepEqual(errors,[]);
 console.log("Shared Cricket terminal synthetic browser regression passed",JSON.stringify({catalogCalls:requests.filter(x=>x.action==="cricket_catalog").length,writes:0}));
}finally{await browser.close();await new Promise(r=>server.close(r))}

