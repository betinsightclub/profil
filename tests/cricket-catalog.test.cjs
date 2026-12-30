const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
require("../admin-tipps/cricket-core-v1.js");
const c=globalThis.BetInsightCricket;
const legacy=fs.readFileSync(path.join(__dirname,"../admin-tipps/cricket-preflight.html"),"utf8");
const html=fs.readFileSync(path.join(__dirname,"../admin-tipps/cricket-terminal-v1.js"),"utf8");
const terminal=fs.readFileSync(path.join(__dirname,"../admin-tipps/laliga2.html"),"utf8");
const sport=fs.readFileSync(path.join(__dirname,"../admin-tipps/sport-terminal-v1.js"),"utf8");
const NOW=Date.parse("2026-12-27T19:00:00Z");
const iso=ms=>new Date(ms).toISOString();
const fixture=(id,quotes=[],start=NOW+3600000,sport_key="cricket_big_bash")=>({id,home:"A",away:"B",sport_key,start:iso(start),quotes});
const winner=(extra={})=>({provider_id:"tipico",country_code:"DE",provider_name:"Tipico",market:"winner_2way",period:"game",updated_at:iso(NOW-1000),valid_until:iso(NOW+60000),outcomes:[{side:"home",price:1.8},{side:"away",price:2.1}],...extra});
const scope={allowedCountries:["DE","AT"]};
test("line identity is exact and normalizes only finite nonnegative numbers",()=>{
 assert.equal(c.outcomeIdentity("runouts_total",{side:"over",line:"2.50"}),c.outcomeIdentity("runouts_total",{side:"over",line:2.5}));
 assert.notEqual(c.outcomeIdentity("runouts_total",{side:"over",line:2.5}),c.outcomeIdentity("runouts_total",{side:"over",line:3.5}));
 assert.notEqual(c.outcomeIdentity("runouts_total",{side:"over",line:2.5}),c.outcomeIdentity("runouts_total",{side:"under",line:2.5}));
 for(const line of [undefined,null,"",-1,"garbage",Infinity,true,false,[2.5],[],{},"0x3","2.5e0","2.50000000000000001","9007199254740993"]){
  assert.equal(c.outcomeIdentity("runouts_total",{side:"over",line}),null);
  assert.ok(c.validate({competition:"bbl",home:"A",away:"B",start:iso(NOW+3600000).replace(".000Z","Z"),market:"runouts_total",selection:"over",line,decimalOdds:1.8,referenceSource:"Example"},NOW).errors.includes("line"));
 }
 assert.equal(c.outcomeIdentity("runouts_total",{side:"over",line:"002.500"}),c.outcomeIdentity("runouts_total",{side:"over",line:2.5}));
 assert.notEqual(c.outcomeIdentity("runouts_total",{side:"over",line:2.25}),c.outcomeIdentity("runouts_total",{side:"over",line:2.75}));
});
test("same-name player IDs and team scopes never collide; missing identity fails closed",()=>{
 const a={player_id:"p1",player_name:"Same Name",team:"home"},b={player_id:"p2",player_name:"Same Name",team:"home"};
 assert.notEqual(c.outcomeIdentity("player_of_match",a),c.outcomeIdentity("player_of_match",b));
 assert.notEqual(c.outcomeIdentity("top_batsman_team",a),c.outcomeIdentity("top_batsman_team",{...a,team:"away"}));
 assert.equal(c.outcomeIdentity("player_of_match",{player_name:"Same Name"}),null);
 assert.equal(c.outcomeIdentity("top_bowler_team",{player_id:"p1"}),null);
});
test("fingerprints distinguish identical price at two lines, event, country and capture time",()=>{
 const f=fixture("one"),q=winner({market:"runouts_total"}),o={side:"over",line:2.5,price:1.8},fp=c.quoteFingerprint(f,q,o);
 assert.notEqual(fp,c.quoteFingerprint(f,q,{...o,line:3.5}));
 assert.notEqual(fp,c.quoteFingerprint(fixture("two"),q,o));
 assert.notEqual(fp,c.quoteFingerprint(f,{...q,country_code:"AT"},o));
 assert.notEqual(fp,c.quoteFingerprint(f,{...q,updated_at:iso(NOW)},o));
 assert.equal(c.quoteFingerprint(f,q,{side:"over",price:1.8}),null);
});
test("current API contract permits exact winner selection and three-way draw only",()=>{
 const f=fixture("one",[winner()]);
 assert.equal(c.verifiedQuoteItems(f,{market:"winner_2way",side:"home"},scope,NOW)[0].o.price,1.8);
 assert.equal(c.verifiedQuoteItems(f,{market:"winner_2way",side:"away"},scope,NOW)[0].o.price,2.1);
 assert.equal(c.verifiedQuoteItems(f,{market:"winner_2way",side:"draw"},scope,NOW).length,0);
 const f3=fixture("two",[winner({market:"winner_3way",outcomes:[{side:"home",price:2},{side:"away",price:3},{side:"draw",price:2.9}]})]);
 assert.equal(c.verifiedQuoteItems(f3,{market:"winner_3way",side:"draw"},scope,NOW)[0].o.price,2.9);
});
test("unsupported specialist records do not become verified even with exact line or player ID",()=>{
 const f=fixture("one",[winner({market:"runouts_total",outcomes:[{side:"over",line:2.5,price:1.8},{side:"over",line:3.5,price:2.1}]}),winner({market:"top_batsman_team",outcomes:[{player_id:"p1",team:"home",price:2.5}]})]);
 assert.equal(c.verifiedQuoteItems(f,{market:"runouts_total",side:"over",line:3.5},scope,NOW).length,0);
 assert.equal(c.verifiedQuoteItems(f,{market:"top_batsman_team",player_id:"p1",team:"home"},scope,NOW).length,0);
 assert.equal(c.catalogRows([f],scope,NOW).verified.length,0);
});
test("expired, started, malformed, duplicate-contradictory and wrong-period evidence cannot verify",()=>{
 const contradictory=winner({outcomes:[{side:"home",price:3},{side:"away",price:2.1}]});
 for(const f of [fixture("a",[winner({valid_until:iso(NOW)})]),fixture("b",[winner()],NOW),fixture("c",[winner({period:"innings"})]),fixture("d",[winner({outcomes:[{side:"home",price:1.8},{side:"home",price:2.1}]})]),fixture("e",[winner(),contradictory])]){
  assert.equal(c.verifiedQuotes(f,scope,NOW).length,0);
 }
});
test("catalog separates future confirmed from secondary schedule rows, with scoped counts",()=>{
 const fresh=fixture("fresh",[winner()]),stale=fixture("stale",[winner({valid_until:iso(NOW-1)})]),started=fixture("started",[winner()],NOW-1),other=fixture("other",[winner({provider_id:"betano",country_code:"AT"})],NOW+7200000,"cricket_test_match");
 const rows=c.catalogRows([stale,started,fresh,other],scope,NOW);
 assert.deepEqual(rows.verified.map(x=>x.fixture.id),["fresh","other"]);
 assert.deepEqual(rows.unverified.map(x=>x.fixture.id),["stale"]);
 assert.equal(rows.upcoming,3);assert.equal(rows.providerCount,2);
 const at=c.catalogRows([stale,started,fresh,other],{...scope,country:"AT"},NOW);
 assert.deepEqual(at.verified.map(x=>x.fixture.id),["other"]);
 assert.equal(at.providerCount,1);assert.equal(at.upcoming,3);
 const deCompetition=c.catalogRows([stale,started,fresh,other],{...scope,sportKey:"cricket_big_bash",country:"AT"},NOW);
 assert.equal(deCompetition.verified.length,0);assert.equal(deCompetition.upcoming,2);
 assert.deepEqual(deCompetition.unverified.map(x=>x.fixture.id),["stale","fresh"]);
 assert.equal(c.catalogRows([fresh],{...scope,allowedCountries:["AT"]},NOW).verified.length,0);
});
test("same selected side at changed price or edition cannot preserve old fingerprint",()=>{
 const a=fixture("one",[winner()]),b=fixture("one",[winner({outcomes:[{side:"home",price:2},{side:"away",price:2.1}]})]);
 const selection={market:"winner_2way",side:"home"};
 const older=c.verifiedQuoteItems(a,selection,scope,NOW)[0].fingerprint;
 assert.notEqual(older,c.verifiedQuoteItems(b,selection,scope,NOW)[0].fingerprint);
 assert.equal(c.verifiedQuoteItems(a,selection,{...scope,country:"AT"},NOW).length,0);
 assert.equal(c.verifiedQuoteItems(a,{market:"winner_2way",side:"away"},scope,NOW).some(x=>x.fingerprint===older),false);
});
test("integrated adapter, exact common terminal, redirect and guards",()=>{
 assert.doesNotThrow(()=>new Function(html));
 assert.doesNotThrow(()=>new Function(sport));
 assert.doesNotThrow(()=>new Function(terminal.slice(terminal.indexOf("<script>")+8,terminal.lastIndexOf("</script>"))));
 assert.match(html,/<details id="biCricketHistory" hidden>/);
 assert.doesNotMatch(html,/<details id="biCricketHistory"[^>]*\bopen\b[^>]*>/);
 assert.match(html,/for\(const r of \[\.\.\.rows\.verified,\.\.\.rows\.reported\]\)card\(r,list\)/);
 assert.match(html,/for\(const r of rows\.unverified\)card\(r,other\)/);
 assert.match(html,/if\(selected&&!c\.isUpcoming\(selected\)\)/);
 assert.match(html,/freshItems\(\)\.some\(x=>x\.fingerprint===activeQuote\.fingerprint\)/);
 assert.match(html,/action:"cricket_catalog"/);
 assert.match(html,/CRICKET_PREVIEW_ONLY_20261227/);
 assert.match(terminal,/if\(window\.__biCricketPreviewOnly\|\|/);
 assert.match(sport,/data-bi-sport-btn="Cricket"/);
 assert.doesNotMatch(sport,/cricket-preflight\.html/);
 assert.match(legacy,/laliga2\.html\?sport=cricket/);
 assert.match(legacy,/\/admin\/\?next=cricket/);
 assert.doesNotMatch(legacy,/Portuguese Pirate|CricketRadar|Academy/i);
});
test("current reported market, fresh odds, historical report, and schedule-only stay distinct",()=>{
 const quote=winner({checked_at:iso(NOW-1000)});
 const stalePrice=winner({checked_at:iso(NOW-1000),updated_at:iso(NOW-3600000)});
 const fresh={...fixture("fresh",[quote]),markets:[quote]};
 const report={...fixture("reported"),markets:[stalePrice]};
 const last={provider_id:"betano",provider_name:"Betano",country_code:"DE",market:"winner_2way",period:"game",checked_at:iso(NOW-3600000),updated_at:iso(NOW-7200000),history_until:iso(NOW+60000)};
 const history={...fixture("history"),last_markets:[last]};
 const scheduled=fixture("schedule");
 const rows=c.catalogRows([history,scheduled,report,fresh],scope,NOW);
 assert.deepEqual(rows.verified.map(x=>x.fixture.id),["fresh"]);
 assert.deepEqual(rows.reported.map(x=>x.fixture.id),["reported"]);
 assert.deepEqual(rows.unverified.map(x=>x.fixture.id),["history","schedule"]);
 assert.equal(rows.providerCount,1);
 assert.equal(rows.verified[0].markets.length,0);
 assert.equal(rows.unverified[0].history.length,1);
 assert.equal(c.catalogRows([history],{...scope,country:"AT"},NOW).unverified[0].history.length,0);
 assert.equal(c.historicalMarkets(history,scope,NOW+60000).length,0);
 assert.equal(c.historicalMarkets({...history,last_markets:[{...last,history_until:undefined}]},scope,NOW).length,0);
 assert.equal(c.historicalMarkets({...history,last_markets:[{...last,checked_at:iso(NOW-86400001)}]},scope,NOW).length,0);
 assert.equal(c.verifiedQuoteItems(history,{market:"winner_2way",side:"home"},scope,NOW).length,0);
 assert.equal(c.reportedReferenceItems(history,{market:"winner_2way",side:"home"},scope,NOW).length,0);
});
test("stale market-only reference is exact, never a verified quote; older price is not offered",()=>{
 const q=winner({checked_at:iso(NOW-1000),updated_at:iso(NOW-3600000)});
 const f={...fixture("ref"),markets:[q]},selection={market:"winner_2way",side:"home"};
 assert.equal(c.verifiedQuoteItems(f,selection,scope,NOW).length,0);
 assert.equal(c.reportedReferenceItems(f,selection,scope,NOW)[0].o.price,1.8);
 assert.equal(c.reportedReferenceItems(f,{market:"winner_2way",side:"away"},scope,NOW)[0].o.price,2.1);
 assert.notEqual(c.reportedReferenceItems(f,selection,scope,NOW)[0].fingerprint,c.reportedReferenceItems(f,{market:"winner_2way",side:"away"},scope,NOW)[0].fingerprint);
 const older={...f,markets:[{...q,updated_at:iso(NOW-86400001)}]};
 assert.equal(c.reportedReferenceItems(older,selection,scope,NOW)[0].o,null);
 assert.equal(c.reportedReferenceItems({...f,markets:[{...q,outcomes:[]}]},selection,scope,NOW)[0].o,null);
 assert.equal(c.reportedReferenceItems(f,{market:"winner_2way",side:"draw"},scope,NOW).length,0);
 assert.equal(c.reportedReferenceItems(f,selection,{...scope,country:"AT"},NOW).length,0);
 assert.equal(c.reportedReferenceItems(f,selection,scope,NOW+60000).length,0);
});
test("freshness identity includes checked time while price change remains distinct",()=>{
 const f=fixture("one"),q=winner({checked_at:iso(NOW-1000)}),o=q.outcomes[0];
 assert.notEqual(c.quoteFingerprint(f,q,o),c.quoteFingerprint(f,{...q,checked_at:iso(NOW-2000)},o));
 assert.notEqual(c.quoteFingerprint(f,q,o),c.quoteFingerprint(f,{...q,updated_at:iso(NOW-2000)},o));
 assert.equal(c.verifiedQuoteItems({...f,quotes:[{...q,checked_at:iso(NOW-900001)}]},{market:"winner_2way",side:"home"},scope,NOW).length,0);
 assert.match(html,/API geprüft: /);
 assert.match(html,/Preis geändert: /);
 assert.match(html,/Referenz unbestätigt/);
 assert.match(html,/Letzter Nachweis \(abgelaufen\)/);
 assert.match(html,/activeStale=item/);
});

test("fixture-scoped specialist options require stable IDs, exact market and team, not names",()=>{
 const start=html.indexOf("function specialistChoices("),end=html.indexOf("const playerKey=",start);
 assert.ok(start>=0&&end>start);
 const choose=new Function("const clean=x=>String(x??'').trim();const teamMarket=m=>['top_batsman_team','top_bowler_team'].includes(m);"+html.slice(start,end)+";return specialistChoices;")();
 const f={specialist_selections:[
 {market:"top_batsman_team",player_id:"a",player_name:"Same Name",team:"home"},
 {market:"top_batsman_team",player_id:"b",player_name:"Same Name",team:"home"},
 {market:"top_batsman_team",player_id:"away",player_name:"Same Name",team:"away"},
 {market:"top_batsman_team",player_name:"No stable ID",team:"home"},
 {market:"top_bowler_team",player_id:"bowler",player_name:"Different market",team:"home"},
 {market:"top_batsman_team",player_id:"conflict",player_name:"First",team:"home"},
 {market:"top_batsman_team",player_id:"conflict",player_name:"Second",team:"home"}
 ]};
 assert.deepEqual(choose(f,"top_batsman_team","home").map(x=>x.player_id),["a","b"]);
 assert.deepEqual(choose(f,"top_batsman_team","away").map(x=>x.player_id),["away"]);
 assert.deepEqual(choose(f,"top_bowler_team","home").map(x=>x.player_id),["bowler"]);
 assert.deepEqual(choose({},"top_batsman_team","home"),[]);
 assert.match(html,/manual_unverified/);
 assert.match(html,/Keine bestätigte API-Spielerliste/);
});
test("registered provider candidates are informational, scoped and expired routes excluded",()=>{
 const start=html.indexOf("function candidateRows("),end=html.indexOf("function renderBookmakerSelect(",start);
 const make=new Function("providerCandidates","allowedCountries","quoteScope","now","const clean=x=>String(x??'').trim();const Date={now:()=>now,parse:globalThis.Date.parse};"+html.slice(start,end)+";return candidateRows;");
 const candidate=(provider_id,country_code,route_valid_until,cricket_source_candidate=true)=>({provider_id,provider_name:provider_id,country_code,registered_route:true,route_valid_until,cricket_source_candidate});
 const items=[candidate("fresh","DE",iso(NOW+60000)),candidate("other","DE",iso(NOW+60000)),candidate("last","DE",iso(NOW+60000)),candidate("expired","DE",iso(NOW-1)),candidate("at","AT",iso(NOW+60000),false),candidate("blocked","IN",iso(NOW+60000))];
 const rows=make(items,["DE","AT"],()=>({country:"",provider:""}),NOW)([{q:{provider_id:"fresh",country_code:"DE"}}],[],[{provider_id:"last",country_code:"DE"}]);
 assert.deepEqual(rows.map(q=>q.provider_id),["at","other"]);
 assert.equal(rows[0].cricket_source_candidate,false);
 assert.deepEqual(make(items,["DE","AT"],()=>({country:"AT",provider:""}),NOW)([],[],[]).map(q=>q.provider_id),["at"]);
 assert.match(html,/nur allgemeine Anbindung, Cricket nicht bestätigt/);
 assert.match(html,/Keine aktuell bestätigte Quote für dieses Spiel/);
});
test("exact bookmaker picker is separate from generic source and focus refresh is explicit",()=>{
 assert.match(html,/id="biCricketBookmaker"/);
 assert.match(html,/id="biCricketCandidateList"/);
 assert.match(html,/if\(item\)useFresh\(item\)/);
 assert.match(html,/selectedKey=selectedVerified\(\)\?activeQuote\.fingerprint/);
 assert.match(html,/focus_event_id:selected\.id,focus_sport_key:selected\.sport_key,focus_market:market\(\)/);
 assert.match(html,/load\(\{focus:true\}\)/);
 assert.doesNotMatch(html,/setInterval\(\(\)=>\{[^\n]*load\(/);
});

test("all player markets bind stable ID plus team; missing or opposite team never shares identity",()=>{
 for(const m of ["top_batsman_team","top_bowler_team","player_of_match","player_50","player_100"]){
  const a={player_id:"fixture-player-1",player_name:"Same name",team:"home"};
  assert.notEqual(c.outcomeIdentity(m,a),c.outcomeIdentity(m,{...a,team:"away"}));
  assert.equal(c.outcomeIdentity(m,{...a,team:undefined}),null);
  assert.equal(c.outcomeIdentity(m,{...a,player_id:undefined}),null);
  assert.notEqual(c.outcomeIdentity(m,a),c.outcomeIdentity(m,{...a,player_id:"fixture-player-2"}));
 }
});
test("requested period and stale capture fail closed, while a recent winner remains selectable",()=>{
 const f=fixture("period",[winner()]);
 assert.equal(c.verifiedQuoteItems(f,{market:"winner_2way",side:"home",period:"game"},scope,NOW).length,1);
 assert.equal(c.verifiedQuoteItems(f,{market:"winner_2way",side:"home",period:"innings_1"},scope,NOW).length,0);
 assert.equal(c.verifiedQuoteItems(f,{market:"winner_2way",side:"home"},{...scope,period:"innings_1"},NOW).length,0);
 const stale=winner({updated_at:iso(NOW-900001)});
 assert.equal(c.verifiedQuotes(fixture("stale",[stale]),scope,NOW).length,0);
 assert.equal(c.verifiedQuotes(fixture("fresh",[winner({updated_at:iso(NOW-3600000),checked_at:iso(NOW-1000)})]),scope,NOW).length,1);
 const report={...fixture("report"),markets:[winner({updated_at:iso(NOW-1800000),checked_at:iso(NOW-1000)})]};
 assert.equal(c.reportedReferenceItems(report,{market:"winner_2way",side:"home",period:"innings_1"},scope,NOW).length,0);
});
test("result suggestions require matching event, edition, market and period; never automatic",()=>{
 const p={eventId:"fixture1",competition:"bbl",market:"winner_2way",selection:"home",provider_id:"p1",country_code:"DE",period:"game",referenceSource:"Example"};
 const r={eventId:"fixture1",competition:"bbl",verified:true,source:"official-result-test",period:"game",status:"final",outcome:"home"};
 const rule={competition:"bbl",verified:true,source:"official-rule-test",market:"winner_2way",bookmaker:"Example",provider_id:"p1",country_code:"DE",period:"game",draw:"void",tie:"void",abandoned:"void",no_result:"void",invalid:"void"};
 const status=(a,b,d)=>{const result=c.propose(a,b,d);assert.equal(result.automatic,false);return result.status;};
 assert.equal(status(p,r,rule),"GEWONNEN");
 assert.equal(status(p,{...r,outcome:"away"},rule),"VERLOREN");
 assert.equal(status(p,{...r,outcome:"draw"},rule),"VOID");
 assert.equal(status(p,{...r,outcome:"tie"},rule),"VOID");
 for(const s of ["abandoned","no_result","invalid"]){assert.equal(status(p,{...r,status:s},rule),"VOID");assert.equal(status(p,{...r,status:s},{...rule,[s]:undefined}),"OFFEN");}
 for(const a of [{...rule,country_code:"AT"},{...rule,provider_id:"p2"},{...rule,period:"innings_1"},{...rule,market:"winner_3way"},{...rule,competition:"test"},{...rule,verified:false}])assert.equal(status(p,r,a),"OFFEN");
 assert.equal(status(p,{...r,period:"innings_1"},rule),"OFFEN");
 assert.equal(status(p,{...r,eventId:"fixture2"},rule),"OFFEN");
 assert.equal(status({...p,country_code:undefined},r,rule),"OFFEN");
 const p3={...p,market:"winner_3way",selection:"draw"};
 assert.equal(status(p3,{...r,outcome:"draw"},{...rule,market:"winner_3way",draw:"settle"}),"GEWONNEN");
});
test("synthetic specialty result requires exact player and team or exact runout line, never automatic",()=>{
 const p={eventId:"fixture1",competition:"bbl",stat_scope:"match_total_runs",market:"player_50",selection:"player1",team:"home",provider_id:"p1",country_code:"DE",period:"game",referenceSource:"Example"};
 const r={eventId:"fixture1",competition:"bbl",stat_scope:"match_total_runs",verified:true,source:"official-result-test",period:"game",market:"player_50",marketVerified:true,scopeVerified:true,status:"final",playerId:"player1",team:"home",runs:51,participationPlayerId:"player1",participationTeam:"home",playerDidNotParticipate:false,deadHeat:false};
 const rule={competition:"bbl",stat_scope:"match_total_runs",verified:true,source:"official-rule-test",market:"player_50",bookmaker:"Example",provider_id:"p1",country_code:"DE",period:"game"};
 const status=(a,b,d)=>{const result=c.propose(a,b,d);assert.equal(result.automatic,false);return result.status;};
 assert.equal(status(p,r,rule),"GEWONNEN");
 assert.equal(status(p,{...r,runs:49},rule),"VERLOREN");
 assert.equal(status(p,{...r,team:"away"},rule),"OFFEN");
 assert.equal(status(p,{...r,playerId:"player2"},rule),"OFFEN");
 assert.equal(status({...p,team:undefined},r,rule),"OFFEN");
 assert.equal(status(p,{...r,market:"player_100"},rule),"OFFEN");
 assert.equal(status(p,{...r,stat_scope:"first_innings"},rule),"OFFEN");
 assert.equal(status(p,r,{...rule,stat_scope:"either_innings_milestone"}),"OFFEN");
 assert.equal(status(p,{...r,playerDidNotParticipate:true},rule),"OFFEN");
 for(const record of [
  {...r,playerDidNotParticipate:undefined},{...r,playerDidNotParticipate:"false"},
  {...r,participationPlayerId:undefined},{...r,participationPlayerId:"player2"},
  {...r,participationTeam:"away"},{...r,marketVerified:"true"},{...r,scopeVerified:1},
  {...r,verified:"false"}
 ])assert.equal(status(p,record,rule),"OFFEN");
 assert.equal(status(p,r,{...rule,verified:"false"}),"OFFEN");
 const pm={...p,market:"player_of_match",stat_scope:"official_player_award"},pr={...r,market:"player_of_match",stat_scope:pm.stat_scope,winnerIds:["player1"]},pu={...rule,market:"player_of_match",stat_scope:pm.stat_scope};
 assert.equal(status(pm,pr,pu),"GEWONNEN");
 assert.equal(status(pm,{...pr,team:"away"},pu),"OFFEN");
 assert.equal(status(pm,{...pr,winnerIds:["player2"],team:"away"},pu),"VERLOREN");
 assert.equal(status(pm,{...pr,deadHeat:true},pu),"OFFEN");
 assert.equal(status(pm,{...pr,deadHeat:undefined},pu),"OFFEN");
 assert.equal(status(pm,{...pr,deadHeat:"false"},pu),"OFFEN");
 assert.equal(status(pm,{...pr,winnerIds:["player2"],team:"away",participationPlayerId:"player2"},pu),"OFFEN");
 for(const market of ["top_batsman_team","top_bowler_team"]){
  const a={...pm,market},b={...pr,market},d={...pu,market};
  assert.equal(status(a,b,d),"GEWONNEN");
  assert.equal(status(a,{...b,winnerIds:["player2"]},d),"VERLOREN");
  assert.equal(status(a,{...b,deadHeat:undefined},d),"OFFEN");
  assert.equal(status(a,{...b,playerDidNotParticipate:undefined},d),"OFFEN");
 }
 const p100={...p,market:"player_100"},r100={...r,market:"player_100",runs:100},rule100={...rule,market:"player_100"};
 assert.equal(status(p100,r100,rule100),"GEWONNEN");
 assert.equal(status(p100,{...r100,runs:99},rule100),"VERLOREN");
 assert.equal(status(p100,{...r100,participationTeam:undefined},rule100),"OFFEN");
 const ro={...p,market:"runouts_total",stat_scope:"regulation_runouts",selection:"over",line:2.5},rr={...r,market:"runouts_total",stat_scope:ro.stat_scope,runouts:3},ru={...rule,market:"runouts_total",stat_scope:ro.stat_scope,push:"void"};
 assert.equal(status(ro,rr,ru),"GEWONNEN");
 assert.equal(status(ro,{...rr,participationPlayerId:undefined,participationTeam:undefined,playerDidNotParticipate:undefined,deadHeat:undefined},ru),"GEWONNEN");
 assert.equal(status({...ro,line:3.5},rr,ru),"VERLOREN");
 assert.equal(status({...ro,line:3},rr,ru),"VOID");
 assert.equal(status({...ro,line:"2.50"},rr,ru),"GEWONNEN");
 assert.equal(status({...ro,line:3.5,selection:"under"},rr,ru),"GEWONNEN");
 assert.equal(status({...ro,line:3},rr,{...ru,push:undefined}),"OFFEN");
 for(const line of [2.25,2.75,2.1])for(const selection of ["over","under"]){
  assert.equal(status({...ro,line,selection},rr,ru),"OFFEN");
  assert.equal(c.propose({...ro,line,selection},rr,ru).reason,"runout_line_rule_required");
 }
 for(const line of [true,[2.5],"0x3","2.50000000000000001"])assert.equal(status({...ro,line},rr,ru),"OFFEN");
});
