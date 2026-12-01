/* Internal shadow evaluation only. Never used to authorize a debit or publication.
 * Input must come from trusted server-side provider adapters and current country rules.
 * No network calls, credentials, DB mutations or changes to existing unlock logic.
 */
(function(root){
 'use strict';
 const str=v=>typeof v==='string'&&v.trim()!==''; 
 const countryCode=v=>typeof v==='string'&&/^[A-Z]{2}$/.test(v);
 const finiteTime=v=>typeof v==='number'&&Number.isFinite(v);
 function validSelection(s){
   return !!s&&['sport','eventId','market','period','settlement','outcome'].every(k=>str(s[k])) &&
   ['match','team','player'].includes(s.subjectType) &&
   (s.subjectType==='match'?s.subjectId===null:str(s.subjectId)) &&
   (s.line===null||(typeof s.line==='number'&&Number.isFinite(s.line)));
 }
 function fingerprint(s){
   if(!validSelection(s))return null;
   return JSON.stringify([s.sport,s.eventId,s.market,s.period,s.settlement,s.subjectType,s.subjectId,s.outcome,s.line]);
 }
 function scopeKey(provider,s,country){
   if(!str(provider)||!countryCode(country))return null;
   const key=fingerprint(s);
   return key?JSON.stringify([provider,country,key]):null;
 }
 function fresh(t,now,ttl){
   return finiteTime(t)&&finiteTime(now)&&finiteTime(ttl)&&ttl>0&&t<=now&&now-t<=ttl;
 }
 function evaluate({selection,country,rules,evidence=[],now,maxAgeMs=300000}={}){
   const result=(status,count=0)=>Object.freeze({status,confirmedBookmakerCount:count,shadowOnly:true});
   if(!countryCode(country))return result('country_required');
   // Never infer a country or a licensed domain from a language, general region or brand name.
   if(rules?.country!==country)return result('country_unverified');
   if(rules.blocked===true)return result('country_blocked');
   if(rules.blocked!==false||!fresh(rules.verifiedAt,now,rules.maxAgeMs))return result('country_unverified');
   const key=fingerprint(selection);
   if(!key)return result('selection_unmapped');
   // Each permission must apply to this exact country, bookmaker domain AND market.
   const legal=new Set((Array.isArray(rules.permissions)?rules.permissions:[]).filter(p=>
     p.country===country&&p.allowed===true&&str(p.bookmakerId)&&str(p.domain)&&p.market===selection.market&&p.period===selection.period&&p.settlement===selection.settlement
   ).map(p=>JSON.stringify([p.bookmakerId,p.domain])));
   const found=new Set();
   for(const row of Array.isArray(evidence)?evidence:[]){
     if(row?.country!==country||row.level!=='exact_outcome'||row.available!==true||row.mappingVerified!==true||!str(row.provider)||!fresh(row.observedAt,now,maxAgeMs)||!fresh(row.retrievedAt,now,maxAgeMs)||fingerprint(row.selection)!==key)continue;
     const book=JSON.stringify([row.bookmakerId,row.domain]);
     if(legal.has(book))found.add(book);
   }
   // Empty results, partial catalogues and provider failures are not proof of absence.
   return found.size?result('confirmed',found.size):result('unconfirmed');
 }
 root.BetInsightAvailabilityShadow=Object.freeze({fingerprint,scopeKey,evaluate});
})(typeof window==='undefined'?globalThis:window);
