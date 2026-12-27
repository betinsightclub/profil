const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
require("../admin-tipps/cricket-core-v1.js");
const c=globalThis.BetInsightCricket;
const html=fs.readFileSync(path.join(__dirname,"../admin-tipps/cricket-preflight.html"),"utf8");
const NOW=Date.parse("2026-12-27T19:00:00Z");
const iso=ms=>new Date(ms).toISOString();
const fixture=(id,quotes=[],start=NOW+3600000,sport_key="cricket_big_bash")=>({id,home:"A",away:"B",sport_key,start:iso(start),quotes});
const winner=(extra={})=>({provider_id:"tipico",country_code:"DE",provider_name:"Tipico",market:"winner_2way",period:"game",updated_at:iso(NOW-1000),valid_until:iso(NOW+60000),outcomes:[{side:"home",price:1.8},{side:"away",price:2.1}],...extra});
const scope={allowedCountries:["DE","AT"]};
test("line identity is exact and normalizes only finite nonnegative numbers",()=>{
 assert.equal(c.outcomeIdentity("runouts_total",{side:"over",line:"2.50"}),c.outcomeIdentity("runouts_total",{side:"over",line:2.5}));
 assert.notEqual(c.outcomeIdentity("runouts_total",{side:"over",line:2.5}),c.outcomeIdentity("runouts_total",{side:"over",line:3.5}));
 assert.notEqual(c.outcomeIdentity("runouts_total",{side:"over",line:2.5}),c.outcomeIdentity("runouts_total",{side:"under",line:2.5}));
 for(const line of [undefined,null,"",-1,"garbage",Infinity])assert.equal(c.outcomeIdentity("runouts_total",{side:"over",line}),null);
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
test("page syntax and explicit separate secondary disclosure, no auto-show, no publication",()=>{
 const script=html.split('<script src="/admin-tipps/cricket-core-v1.js"></script><script>')[1].split("</script>")[0];
 assert.doesNotThrow(()=>new Function(script));
 assert.match(html,/<details id="unverifiedSection"[^>]* hidden>/);
 assert.doesNotMatch(html,/<details id="unverifiedSection"[^>]*\bopen\b[^>]*>/);
 assert.match(html,/for\(const row of rows\.verified\)renderRow\(row,\$\("fixtureList"\)\)/);
 assert.match(html,/for\(const row of rows\.unverified\)renderRow\(row,\$\("unverifiedList"\)\)/);
 assert.doesNotMatch(html,/showUnverified|unverifiedLabel/);
 assert.match(html,/if\(selected&&!c\.isUpcoming\(selected\)\)clearSelection\(\)/);
 assert.match(html,/chosenQuote\.fingerprint&&quoteItems\(\)\.some\(item=>item\.fingerprint===chosenQuote\.fingerprint\)/);
 assert.match(html,/Interner Testmodus · Keine Veröffentlichung oder Buchung/);
 assert.match(html,/action:"cricket_catalog"/);
 assert.doesNotMatch(html,/action:"(?:publish|book|settle)"/);
});
