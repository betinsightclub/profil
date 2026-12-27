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
 if(p.market==="runouts_total"&&(!num(p.line)||Number(p.line)<0||!["over","under"].includes(p.selection)))errors.push("line");
 if(!num(p.decimalOdds)||Number(p.decimalOdds)<=1||!clean(p.referenceSource))errors.push("reference");
 return {ok:errors.length===0,errors};
}
const hold=reason=>({status:"OFFEN",reason,automatic:false});
const suggest=(status,reason)=>({status,reason,automatic:false});
function propose(p,r,rule){
 // Separate source confirmation and reference bookmaker rules. Never infer either from a score.
 if(!p||!r||!rule||!r.verified||!rule.verified||!clean(r.source)||!clean(rule.source)||!clean(p.eventId)||p.eventId!==r.eventId||rule.market!==p.market||!clean(rule.bookmaker)||rule.bookmaker!==p.referenceSource)return hold("evidence_required");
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
 if(!r.marketVerified||!r.scopeVerified||r.deadHeat||r.playerDidNotParticipate)return hold("special_market_review");
 if(p.market==="runouts_total"){
  if(!Number.isInteger(r.runouts)||r.runouts<0||!num(p.line)||!["over","under"].includes(p.selection))return hold("runouts_missing");
  if(r.runouts===Number(p.line))return rule.push==="void"?suggest("VOID","verified_push_rule"):hold("push_review");
  return suggest((p.selection==="over"?r.runouts>Number(p.line):r.runouts<Number(p.line))?"GEWONNEN":"VERLOREN","verified_runouts");
 }
 if(["player_50","player_100"].includes(p.market)){
  if(r.playerId!==p.selection||!Number.isInteger(r.runs)||r.runs<0)return hold("player_stats_missing");
  return suggest(r.runs>=(p.market==="player_50"?50:100)?"GEWONNEN":"VERLOREN","verified_runs");
 }
 if(["top_batsman_team","top_bowler_team","player_of_match"].includes(p.market)){
  if(!Array.isArray(r.winnerIds)||r.winnerIds.length!==1||!clean(r.winnerIds[0])||!clean(p.selection))return hold("winner_or_dead_heat_review");
  if(p.market!=="player_of_match"&&(!["home","away"].includes(p.team)||r.team!==p.team))return hold("team_mismatch");
  return suggest(r.winnerIds[0]===p.selection?"GEWONNEN":"VERLOREN","verified_player_result");
 }
 return hold("unknown_market");
}
root.BetInsightCricket=Object.freeze({competitions,markets,validate,propose});
})(globalThis);
