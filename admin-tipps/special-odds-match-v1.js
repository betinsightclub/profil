/* Strict matching for the first automatic special-market pilot.
 * Only team corners, regulation time, half-number lines. No player matching
 * until a verified team roster and market settlement rules are available.
 */
(function(root){
 'use strict';
 function request(spec,event){
   if(!spec||!event||spec.category!=='team'||spec.key!=='corners')return null;
   const team=spec.team,line=spec.line;
   if(!['home','away'].includes(spec.side)||team!==(spec.side==='home'?event.home_team:event.away_team))return null;
   if(!Number.isFinite(line)||line<0||!Number.isInteger(line*2)||Number.isInteger(line)||!['over','under'].includes(spec.outcome))return null;
   if(!/^soccer_[a-z0-9_]+$/.test(event.sport_key||'')||!/^[a-f0-9]{32}$/i.test(event.id||''))return null;
   return {eventId:event.id,sportKey:event.sport_key,home:event.home_team,away:event.away_team,market:'alternate_team_totals_corners',description:team,name:spec.outcome==='over'?'Over':'Under',point:line};
 }
 function exactRows(body,wanted){
   if(!body||!wanted||body.id!==wanted.eventId||body.sport_key!==wanted.sportKey||body.home_team!==wanted.home||body.away_team!==wanted.away)return [];
   const rows=[];
   for(const b of Array.isArray(body.bookmakers)?body.bookmakers:[]){
     if(!b.key||!b.title)continue;
     const matches=(Array.isArray(b.markets)?b.markets:[]).filter(m=>m.key===wanted.market).flatMap(m=>(Array.isArray(m.outcomes)?m.outcomes:[]).filter(o=>o.name===wanted.name&&o.description===wanted.description&&typeof o.point==='number'&&o.point===wanted.point&&typeof o.price==='number'&&Number.isFinite(o.price)&&o.price>1).map(o=>({o,m})));
     if(matches.length!==1)continue; // conflicting or duplicate outcomes are not silently chosen
     const {o,m}=matches[0],raw=o.link||m.link||b.link||'';
     rows.push({bookmaker_key:b.key,bookmaker:b.title,price:o.price,link:/^https:\/\//i.test(raw)?raw:'',last_update:m.last_update||b.last_update||''});
   }
   return rows;
 }
 root.BetInsightSpecialOdds=Object.freeze({request,exactRows});
})(typeof window==='undefined'?globalThis:window);
