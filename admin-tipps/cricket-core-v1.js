/* BetInsight Cricket preflight — deterministic suggestions, never writes results or Units. */
(function(root){
"use strict";
const competitions=Object.freeze([
{id:"test",label:"Test matches",odds:"cricket_test_match",dino:"test_match"},
{id:"t20i",label:"T20 Internationals",odds:"cricket_international_t20",dino:"international_t20"},
{id:"odi",label:"One Day Internationals",odds:"cricket_odi",dino:"odi"},
{id:"bbl",label:"Big Bash League",odds:"cricket_big_bash",dino:"big_bash"},
{id:"sa20",label:"SA20",odds:null,dino:null},
{id:"ipl",label:"Indian Premier League",odds:"cricket_ipl",dino:"ipl"},
{id:"hundred",label:"The Hundred",odds:"cricket_the_hundred",dino:null}
]);
const markets=Object.freeze([
{id:"winner_2way",de:"Sieger – 2 Ausgänge",en:"Winner – two-way"},
{id:"winner_3way",de:"Sieger – 3 Ausgänge",en:"Winner – three-way"},
{id:"top_batsman_team",de:"Bester Batter je Team",en:"Top batter by team"},
{id:"top_bowler_team",de:"Bester Bowler je Team",en:"Top bowler by team"},
{id:"player_of_match",de:"Spieler des Spiels",en:"Player of the match"},
{id:"player_50",de:"Spieler erzielt 50+ Runs",en:"Player to score 50+ runs"},
{id:"player_100",de:"Spieler erzielt 100+ Runs",en:"Player to score 100+ runs"},
{id:"runouts_total",de:"Run-outs gesamt",en:"Total run-outs"}
]);
const clean=x=>String(x??"").trim();
const num=x=>x!==null&&x!==undefined&&String(x).trim()!==""&&Number.isFinite(Number(x));
// Do not let JS coercion or loss of decimal precision turn unrelated input into an exact line.
function runoutLine(x){
 if(typeof x!=="number"&&typeof x!=="string")return null;
 const raw=typeof x==="string"?x.trim():String(x);
 if(!/^\d+(?:\.\d+)?$/.test(raw))return null;
 const n=Number(raw);
 if(!Number.isFinite(n)||n<0||!Number.isSafeInteger(Math.floor(n)))return null;
 const [whole,fraction=""]=raw.split(".");
 const canonicalWhole=whole.replace(/^0+(?=\d)/,"");
 const canonicalFraction=fraction.replace(/0+$/,"");
 if(String(n)!==canonicalWhole+(canonicalFraction?"."+canonicalFraction:""))return null;
 return n;
}
function validate(p,now=Date.now()){
 let errors=[];
 if(!competitions.some(x=>x.id===p.competition))errors.push("competition");
 if(!clean(p.home)||!clean(p.away)||clean(p.home).toLowerCase()===clean(p.away).toLowerCase())errors.push("teams");
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?Z$/.test(clean(p.start))||!Number.isFinite(Date.parse(p.start))||Date.parse(p.start)<=now)errors.push("start");
 if(!markets.some(x=>x.id===p.market))errors.push("market");
 if(!clean(p.selection))errors.push("selection");
 if(p.market==="winner_2way"&&!["home","away"].includes(p.selection))errors.push("winner_selection");
 if(p.market==="winner_3way"&&!["home","away","draw"].includes(p.selection))errors.push("winner_selection");
 if(["top_batsman_team","top_bowler_team"].includes(p.market)&&!["home","away"].includes(p.team))errors.push("team");
 if(p.market==="runouts_total"&&(runoutLine(p.line)===null||!["over","under"].includes(p.selection)))errors.push("line");
 if(!num(p.decimalOdds)||Number(p.decimalOdds)<=1||!clean(p.referenceSource))errors.push("reference");
 return {ok:errors.length===0,errors};
}
const hold=reason=>({status:"OFFEN",reason,automatic:false});
const suggest=(status,reason)=>({status,reason,automatic:false});
function propose(p,r,rule){
 // Separate source confirmation and reference bookmaker rules. Never infer either from a score.
 if(!p||!r||!rule||r.verified!==true||rule.verified!==true||!clean(r.source)||!clean(rule.source)||!clean(p.eventId)||p.eventId!==r.eventId||rule.market!==p.market||!clean(rule.bookmaker)||rule.bookmaker!==p.referenceSource)return hold("evidence_required");
 // A rule for another regional edition or period cannot settle this reference.
 // Only the full-game scope is implemented until verified specialist rules exist.
 if(!clean(p.provider_id)||rule.provider_id!==p.provider_id||!clean(p.country_code)||rule.country_code!==p.country_code||p.period!=="game"||rule.period!==p.period||r.period!==p.period)return hold("rule_scope_mismatch");
 if(!markets.some(x=>x.id===p.market))return hold("unknown_market");
 if(!competitions.some(x=>x.id===p.competition)||r.competition!==p.competition||rule.competition!==p.competition)return hold("competition_mismatch");
 if(p.market==="winner_2way"&&!["home","away"].includes(p.selection)||p.market==="winner_3way"&&!["home","away","draw"].includes(p.selection))return hold("selection_invalid");
 if(p.market==="runouts_total"&&outcomeIdentity(p.market,{side:p.selection,line:p.line})===null)return hold("selection_invalid");
 // Full-match period alone does not specify a statistic's calculation scope.
 // E.g. total match runs, first innings, and reaching a milestone in either
 // innings are distinct. This value must originate from the verified rule.
 if(!p.market.startsWith("winner_")&&(!clean(p.stat_scope)||r.stat_scope!==p.stat_scope||rule.stat_scope!==p.stat_scope))return hold("stat_scope_mismatch");
 if(p.market.startsWith("player_")||p.market.startsWith("top_")){
  if(outcomeIdentity(p.market,{player_id:p.selection,team:p.team})===null)return hold("player_identity_missing");
 }
 if(!["final","abandoned","no_result","invalid"].includes(r.status))return hold("not_final");
 if(r.status!=="final")return rule[r.status]==="void"?suggest("VOID","verified_void_rule"):hold("special_case_review");
 if(p.market==="winner_2way"||p.market==="winner_3way"){
  if(!["home","away","draw","tie"].includes(r.outcome))return hold("winner_missing");
  if(r.outcome==="tie")return rule.tie==="void"?suggest("VOID","verified_tie_void"):hold("tie_review");
  if(r.outcome==="draw"&&p.market==="winner_2way")return rule.draw==="void"?suggest("VOID","verified_draw_void"):hold("draw_review");
  if(r.outcome==="draw"&&rule.draw!=="settle")return hold("draw_rule_missing");
  if(!["home","away","draw"].includes(p.selection)||p.market==="winner_2way"&&p.selection==="draw")return hold("selection_invalid");
  return suggest(p.selection===r.outcome?"GEWONNEN":"VERLOREN","verified_match_result");
 }
 // Player participation, dead heats, innings scope and run-out accounting need explicit evidence.
 if(r.market!==p.market||r.marketVerified!==true||r.scopeVerified!==true)return hold("special_market_review");
 // Participation belongs to the selected player, not the statistic's winner.
 // Unknown flags or a report for another player are never a verified loss.
 if(p.market.startsWith("player_")||p.market.startsWith("top_")){
  if(r.participationPlayerId!==p.selection||r.participationTeam!==p.team||r.playerDidNotParticipate!==false)return hold("participation_review");
 }
 if(["top_batsman_team","top_bowler_team","player_of_match"].includes(p.market)&&r.deadHeat!==false)return hold("winner_or_dead_heat_review");
 if(p.market==="runouts_total"){
  const line=runoutLine(p.line);
  if(!Number.isSafeInteger(r.runouts)||r.runouts<0||line===null||!["over","under"].includes(p.selection))return hold("runouts_missing");
  // Non-whole/half lines can have split or other special settlement rules.
  if(!Number.isSafeInteger(line*2))return hold("runout_line_rule_required");
  if(r.runouts===line)return rule.push==="void"?suggest("VOID","verified_push_rule"):hold("push_review");
  return suggest((p.selection==="over"?r.runouts>line:r.runouts<line)?"GEWONNEN":"VERLOREN","verified_runouts");
 }
 if(["player_50","player_100"].includes(p.market)){
  if(r.playerId!==p.selection||r.team!==p.team||!Number.isInteger(r.runs)||r.runs<0)return hold("player_stats_missing");
  return suggest(r.runs>=(p.market==="player_50"?50:100)?"GEWONNEN":"VERLOREN","verified_runs");
 }
 if(["top_batsman_team","top_bowler_team","player_of_match"].includes(p.market)){
  if(!Array.isArray(r.winnerIds)||r.winnerIds.length!==1||!clean(r.winnerIds[0])||!clean(p.selection))return hold("winner_or_dead_heat_review");
  if(!["home","away"].includes(r.team))return hold("team_mismatch");
  if(p.market!=="player_of_match"&&r.team!==p.team)return hold("team_mismatch");
  if(r.winnerIds[0]===p.selection&&r.team!==p.team)return hold("player_identity_mismatch");
  return suggest(r.winnerIds[0]===p.selection&&r.team===p.team?"GEWONNEN":"VERLOREN","verified_player_result");
 }
 return hold("unknown_market");
}
// Quote identity is exact and never inferred from a display name or a price.
function outcomeIdentity(market,o){
 if(!o||typeof o!=="object")return null;
 if(["winner_2way","winner_3way"].includes(market)){
  const sides=market==="winner_3way"?["home","away","draw"]:["home","away"];
  return sides.includes(o.side)?JSON.stringify([o.side]):null;
 }
 if(market==="runouts_total"){
  const line=runoutLine(o.line);
  if(!["over","under"].includes(o.side)||line===null)return null;
  return JSON.stringify([o.side,line]);
 }
 if(!["top_batsman_team","top_bowler_team","player_of_match","player_50","player_100"].includes(market))return null;
 // Every player identity requires the stable ID and the exact fixture team.
 // Neither field is inferred from a display name or hidden side control.
 if(typeof o.player_id!=="string"||!clean(o.player_id)||!["home","away"].includes(o.team))return null;
 return JSON.stringify([o.player_id,o.team]);
}
function isUpcoming(f,now=Date.now()){return Boolean(f&&Number.isFinite(Date.parse(f.start))&&Date.parse(f.start)>now);}
function quoteFingerprint(f,q,o){
 const identity=outcomeIdentity(q?.market,o);
 if(identity===null||!clean(f?.id)||!clean(f?.sport_key)||!clean(q?.provider_id)||!clean(q?.country_code)||q.period!=="game"||!Number.isFinite(Date.parse(q.updated_at))||!Number.isFinite(o?.price)||o.price<=1)return null;
 return JSON.stringify([f.sport_key,f.id,q.provider_id,q.country_code,q.market,q.period,identity,q.updated_at,q.checked_at||q.updated_at,o.price]);
}
function isFreshVerifiedQuote(f,q,now=Date.now()){
 // Current server cricket_catalog contract exposes only complete winner markets.
 // Specialized quote identities above are deterministic but remain unverified until
 // the server implements and validates the exact line/player/team/outcome contract.
 if(!isUpcoming(f,now)||!clean(f.id)||!q||!["winner_2way","winner_3way"].includes(q.market)||q.period!=="game"||!(Date.parse(q.valid_until)>now)||!Number.isFinite(Date.parse(q.updated_at))||Date.parse(q.updated_at)>now+300000||!(Date.parse(q.checked_at??q.updated_at)>=now-900000&&Date.parse(q.checked_at??q.updated_at)<=now+300000)||!Array.isArray(q.outcomes))return false;
 const required=q.market==="winner_3way"?["home","away","draw"]:["home","away"];
 return q.outcomes.length===required.length&&required.every(side=>q.outcomes.filter(o=>o?.side===side&&quoteFingerprint(f,q,o)!==null).length===1);
}
function verifiedQuotes(f,scope={},now=Date.now()){
 const candidates=(Array.isArray(f?.quotes)?f.quotes:[]).filter(q=>isFreshVerifiedQuote(f,q,now)&&(!scope.provider||String(q.provider_id)===String(scope.provider))&&(!scope.country||q.country_code===scope.country)&&(!Array.isArray(scope.allowedCountries)||scope.allowedCountries.includes(q.country_code)));
 const groups=new Map();
 for(const q of candidates){
  const key=JSON.stringify([q.provider_id,q.country_code,q.market,q.period,q.updated_at]);
  const identity=JSON.stringify(q.outcomes.map(o=>quoteFingerprint(f,q,o)).sort());
  if(!groups.has(key))groups.set(key,new Map());
  groups.get(key).set(identity,q);
 }
 // Do not count a bookmaker as verified if the same capture contradicts itself.
 return [...groups.values()].filter(x=>x.size===1).map(x=>[...x.values()][0]);
}
function verifiedQuoteItems(f,selection,scope={},now=Date.now()){
 const market=selection?.market, target=outcomeIdentity(market,selection);
 if(target===null||selection?.period!=null&&selection.period!=="game"||scope.period!=null&&scope.period!=="game")return [];
 const items=verifiedQuotes(f,scope,now).filter(q=>q.market===market).flatMap(q=>q.outcomes.filter(o=>outcomeIdentity(market,o)===target).map(o=>({q,o,fingerprint:quoteFingerprint(f,q,o)})));
 // Ignore contradictory duplicate records for an identical provider and capture.
 const groups=new Map();
 for(const item of items){
  const group=JSON.stringify([item.q.provider_id,item.q.country_code,item.q.updated_at,target]);
  if(!groups.has(group))groups.set(group,new Map());
  groups.get(group).set(item.fingerprint,item);
 }
 return [...groups.values()].filter(x=>x.size===1).map(x=>[...x.values()][0]);
}
const marketKey=q=>JSON.stringify([q.provider_id,q.country_code,q.market,q.period]);
function reportedMarkets(f,scope={},now=Date.now()){
 const candidates=(Array.isArray(f?.markets)?f.markets:[]).filter(q=>{
  if(!isUpcoming(f,now)||!clean(f.id)||!q||!clean(q.provider_id)||!clean(q.country_code)||!["winner_2way","winner_3way"].includes(q.market)||q.period!=="game"||!(Date.parse(q.valid_until)>now)||!(Date.parse(q.checked_at)>=now-900000&&Date.parse(q.checked_at)<=now+300000)||!Number.isFinite(Date.parse(q.updated_at))||Date.parse(q.updated_at)>now+300000||!Array.isArray(q.outcomes)||scope.provider&&String(q.provider_id)!==String(scope.provider)||scope.country&&q.country_code!==scope.country||Array.isArray(scope.allowedCountries)&&!scope.allowedCountries.includes(q.country_code))return false;
  // The server may omit stale prices from a current market-only report.
  if(!q.outcomes.length)return true;
  const sides=q.market==="winner_3way"?["home","away","draw"]:["home","away"];
  return q.outcomes.length===sides.length&&sides.every(side=>q.outcomes.filter(o=>o?.side===side&&quoteFingerprint(f,q,o)!==null).length===1);
 });
 const freshKeys=new Set(verifiedQuotes(f,scope,now).map(marketKey)),groups=new Map();
 for(const q of candidates){
  const key=marketKey(q);
  if(freshKeys.has(key))continue;
  const capture=JSON.stringify([q.checked_at,q.updated_at,q.outcomes.map(o=>quoteFingerprint(f,q,o)).sort()]);
  if(!groups.has(key))groups.set(key,new Map());
  groups.get(key).set(capture,q);
 }
 // Current catalog emits one market report per bookmaker+country+market.
 // Conflicting reports are not evidence for a safe reference.
 return [...groups.values()].filter(g=>g.size===1).map(g=>[...g.values()][0]);
}
function reportedReferenceItems(f,selection,scope={},now=Date.now()){
 const target=outcomeIdentity(selection?.market,selection);
 if(target===null||selection?.period!=null&&selection.period!=="game"||scope.period!=null&&scope.period!=="game")return [];
 return reportedMarkets(f,scope,now).filter(q=>q.market===selection.market).map(q=>{
  const o=Date.parse(q.updated_at)>=now-86400000?q.outcomes.find(o=>outcomeIdentity(q.market,o)===target):null;
  return {q,o:o||null,fingerprint:o?quoteFingerprint(f,q,o):null};
 });
}
function historicalMarkets(f,scope={},now=Date.now()){
 return (Array.isArray(f?.last_markets)?f.last_markets:[]).filter(q=>isUpcoming(f,now)&&clean(f.id)&&q&&clean(q.provider_id)&&clean(q.country_code)&&["winner_2way","winner_3way"].includes(q.market)&&q.period==="game"&&Date.parse(q.history_until)>now&&Date.parse(q.checked_at)>now-86400000&&Date.parse(q.checked_at)<=now+300000&&(!scope.provider||String(q.provider_id)===String(scope.provider))&&(!scope.country||q.country_code===scope.country)&&(!Array.isArray(scope.allowedCountries)||scope.allowedCountries.includes(q.country_code)));
}
function catalogRows(fixtures,scope={},now=Date.now()){
 const upcoming=(Array.isArray(fixtures)?fixtures:[]).filter(f=>isUpcoming(f,now)&&(!scope.sportKey||f.sport_key===scope.sportKey));
 const rows=upcoming.map(f=>({fixture:f,quotes:verifiedQuotes(f,scope,now),markets:reportedMarkets(f,scope,now),history:historicalMarkets(f,scope,now)})).sort((a,b)=>Date.parse(a.fixture.start)-Date.parse(b.fixture.start));
 const verified=rows.filter(r=>r.quotes.length),reported=rows.filter(r=>!r.quotes.length&&r.markets.length),unverified=rows.filter(r=>!r.quotes.length&&!r.markets.length).sort((a,b)=>Number(Boolean(b.history.length))-Number(Boolean(a.history.length))||Date.parse(a.fixture.start)-Date.parse(b.fixture.start));
 return {verified,reported,unverified,upcoming:upcoming.length,providerCount:new Set(rows.flatMap(r=>[...r.quotes,...r.markets].map(q=>q.provider_id))).size};
}
root.BetInsightCricket=Object.freeze({competitions,markets,validate,propose,isUpcoming,outcomeIdentity,quoteFingerprint,isFreshVerifiedQuote,verifiedQuotes,verifiedQuoteItems,reportedMarkets,reportedReferenceItems,historicalMarkets,catalogRows});
})(globalThis);
