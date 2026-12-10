import assert from 'node:assert/strict';
const base='https://lszlaglwlixejzytrurg.supabase.co/functions/v1/';
const origin='https://betinsight.club';
async function get(url){
 const res=await fetch(url,{headers:{Origin:origin},cache:'no-store',signal:AbortSignal.timeout(25000)});
 console.log('GET',new URL(url).pathname,'HTTP',res.status);
 assert.equal(res.ok,true,'Public read endpoint not available');
 return res;
}
const stats=await (await get(base+'betinsight-tip-performance?view=statistics-v2')).json();
assert.equal(stats.ok,true);
assert.equal(stats.version,2);
assert.equal(stats.count,stats.results.length);
assert.equal(new Set(stats.results.map(x=>x.tipp_id)).size,stats.results.length);
assert.ok(stats.results.every(x=>x.bestaetigungsstatus==='BESTAETIGT'&&x.sichtbar_fuer_teilnehmer==='JA'&&x.qualitaetsrelevant==='JA'&&['GEWONNEN','VERLOREN'].includes(x.ergebnis_status)));
assert.ok(stats.results.every(x=>!('master_result_review_context_v1' in x)&&!('proposal' in x)));
const counts=new Map();
for(const r of stats.results)counts.set(r.tippgeber_id,(counts.get(r.tippgeber_id)||0)+1);
console.log('Public statistics confirmed count:',stats.count,'Distinct result owners:',counts.size,'Roster:',stats.tipsters.length);
for(const id of ['ADM-002','ADM-003','ADM-004','ADM-005']){
 assert.ok(counts.has(id),'Missing existing tipster '+id);
 assert.ok(stats.tipsters.some(x=>x.id===id),'Missing dynamic roster entry '+id);
}
const legacy=await (await get(base+'betinsight-member-gateway?route=tip-results')).json();
assert.ok(Array.isArray(legacy),'Existing report feed must be array');
const legacyIds=new Set(legacy.filter(x=>x.qualitaetsrelevant==='JA'&&x.sichtbar_fuer_teilnehmer==='JA'&&['GEWONNEN','VERLOREN'].includes(x.ergebnis_status)).map(x=>x.tipp_id));
const recent=stats.results.filter(x=>['ADM-002','ADM-003','ADM-004','ADM-005'].includes(x.tippgeber_id)).slice(0,8);
assert.ok(recent.length>0);
const missing=recent.filter(x=>!legacyIds.has(x.tipp_id));
console.log('Recent public stats/report feed overlap:',recent.length-missing.length,'/',recent.length);
assert.equal(missing.length,0,'Some recent confirmed results absent from report feed');
const statsPage=await (await get(origin+'/de/statistik-vorschau/')).text();
assert.match(statsPage,/stats-preview\.js/);
const reportPage=await (await get(origin+'/de/tipps/bericht/')).text();
assert.match(reportPage,/tip-report-live\.js/);
const appOrigin='https://app.betinsight.club';
const listResponse=await fetch(base+'betinsight-tips-api?action=list',{headers:{Origin:appOrigin},cache:'no-store',signal:AbortSignal.timeout(25000)});
assert.equal(listResponse.status,200);
const list=await listResponse.json();
assert.ok(Array.isArray(list)&&list.length>0);
assert.ok(list.every(x=>x.spiel==='████████████ – ████████████'&&x.bookmaker_access!==undefined&&!('tipp' in x)&&!('analyse_text' in x)&&!('quote' in x)));
console.log('Public tip list:',list.length,'rows; all protected selections masked and bookmaker metadata present');
const unauthorized=await fetch(base+'betinsight-tips-api?action=unlock',{headers:{Origin:appOrigin},cache:'no-store',signal:AbortSignal.timeout(25000)});
assert.equal(unauthorized.status,401);
assert.equal((await unauthorized.json()).error,'TOKEN_REQUIRED');
console.log('Missing-token unlock rejected before any charge');
// Unauthenticated negative tests: no valid token, no production tip ID,
 // no grade or other authenticated write can be accepted.
const fake={action:'confirm_tip_result',session_hash:'0'.repeat(64),tipp_id:'CI-NONEXISTENT',ergebnis_status:'GEWONNEN',request_id:'result-center-live-denial-test'};
for(const proposal of [{},{review_proposal_id:'1'},{review_proposal_id:'invalid'}]){
 const response=await fetch(base+'betinsight-admin-tip-result',{method:'POST',headers:{Origin:appOrigin,'Content-Type':'application/json'},body:JSON.stringify({...fake,...proposal}),signal:AbortSignal.timeout(25000)});
 const data=await response.json();
 assert.equal(data.ok,false);
 assert.ok([400,401,403].includes(response.status),'Unexpected denial HTTP '+response.status);
 assert.ok(!('master_result_review_context_v1' in data)&&!('review_proposal_id' in data));
 console.log('Admin result negative contract:',response.status,data.error);
}
const invalidSnapshot=await fetch(base+'betinsight-admin-backoffice',{method:'POST',headers:{Origin:appOrigin,'Content-Type':'application/json'},body:JSON.stringify({session_hash:'0'.repeat(64)}),signal:AbortSignal.timeout(25000)});
const invalidData=await invalidSnapshot.json();
assert.equal(invalidData.ok,false);
assert.ok(!('master_result_review_context_v1' in invalidData));
console.log('Invalid master snapshot has no review data');
console.log('Public live read contracts passed; no changes or provider refreshes requested.');
