'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
function runResultCenterTests(html, assert) {
  const start=html.indexOf("    function masterResultTipsterKey(item)");
  const end=html.indexOf("    function refreshMasterResultOptions",start);
  assert(start>=0 && end>start,"Expected result-center code");
  const code=html.slice(start,end);
  const normalizeText=x=>String(x??"").trim();
  const firstDefined=(obj,keys,fallback)=>keys.map(k=>obj[k]).find(x=>x!==undefined&&x!==null&&x!=="")??fallback;
  const canonicalTipResultStatus=x=>["GEWONNEN","VERLOREN","VOID","ABGESAGT"].includes(x)?x:"OFFEN";
  const f=new Function("normalizeText","firstDefined","canonicalTipResultStatus",code+";return {masterResultBerlinDay,masterResultEventDay,masterResultSchedule,masterResultGroupKey,masterResultView,masterResultPending,masterResultContextMap,masterResultWithContext,masterResultProcessingLabels,masterResultProposal,masterResultCurrentProposal,masterResultProposalReady,masterResultProposalFinal,masterResultProposalSignature,masterResultSafeSource};")(normalizeText,firstDefined,canonicalTipResultStatus);
  const today=f.masterResultBerlinDay(new Date());
  const prev=new Date(today+"T12:00:00Z");prev.setUTCDate(prev.getUTCDate()-1);
  const yesterday=prev.toISOString().slice(0,10);
  const fixture={spiel:"Real Betis – Como",liga:"Champions League",spiel_datum:today,tipp_quelle:"TIPPGEBER",ergebnis_status:"OFFEN",bestaetigungsstatus:"OFFEN"};
  const a={...fixture,tipp_id:"A",tippgeber_id:"ADM-002",tippgeber:"Martin",tipp:"1X",markt:"Doppelte Chance"};
  const b={...fixture,tipp_id:"B",tippgeber_id:"ADM-004",tippgeber:"Salem",tipp:"Como über 1,5 gelbe Karten",markt:"Karten"};
  const c={...fixture,tipp_id:"C",spiel_datum:yesterday};
  const d={...fixture,tipp_id:"D",spiel_datum:"",veroeffentlicht_am:today};
  const e={...fixture,tipp_id:"E",ergebnis_status:"GEWONNEN",bestaetigungsstatus:"BESTAETIGT"};
  const g={...fixture,tipp_id:"F",ergebnis_status:"GEWONNEN",bestaetigungsstatus:"OFFEN"};
  const rows=[a,b,c,d,e,g];
  const filter=(options={})=>f.masterResultView(rows,{search:"",tipster:"",source:"",status:"PENDING",proof:"",sort:"NEWEST",period:"",day:"",quickView:"PENDING",...options});
  const ids=items=>items.map(x=>x.tipp_id).sort().join(",");
  const metadata=f.masterResultContextMap([{tipp_id:"A",anpfiff:"18:45",sheet_status:"SYNCED",story_status:"READY",editorial_status:"FAILED",ergebnis_status:"VERLOREN",sichtbar_fuer_teilnehmer:"JA",tippgeber_id:"WRONG"},{tipp_id:"B",anpfiff:"99:99"},{tipp_id:"D",anpfiff:"21:00"},{tipp_id:"D",anpfiff:"20:00"}]);
  const enriched=f.masterResultWithContext(a,metadata);
  const processing=f.masterResultProcessingLabels(enriched.result_review_context);
  const unknown=f.masterResultProcessingLabels(undefined);
  const now=Date.now();
  const proposal={proposal_id:"123",proposed_status:"GEWONNEN",event_status:"FINAL",score:"2:0",reason:"Auswahl stimmt mit Endstand überein",checked_at:new Date(now-60000).toISOString(),valid_until:new Date(now+3600000).toISOString(),evidence:[{url:"https://example.org/result",label:"Testquelle",observation:"Endstand 2:0"}]};
  const proposed={...a,result_review_context:{proposal}};
  const half={...a,result_review_context:{proposal:{...proposal,proposed_status:"HALB_GEWONNEN"}}};
  const live={...a,result_review_context:{proposal:{...proposal,proposed_status:"UNKLAR",event_status:"LIVE"}}};
  const selectRows=[proposed,half,live,e];
  const reviewFilter=quickView=>f.masterResultView(selectRows,{search:"",tipster:"",source:"",status:"PENDING",proof:"",sort:"NEWEST",period:"",day:"",quickView});
  const checks=[
    [f.masterResultProposalReady(proposed),"Verified full result suggestion selectable"],
    [!f.masterResultProposalReady({...proposed,result_review_context:{proposal:{...proposal,proposal_id:""}}}),"No server-issued proposal ID cannot be accepted"],
    [!f.masterResultProposalReady({...proposed,result_review_context:{proposal:{...proposal,proposal_id:"0"}}}),"Invalid proposal ID cannot be accepted"],
    [f.masterResultProposal(proposal,now).proposal_id==="123","Proposal ID preserved"],
    [f.masterResultProposalFinal(proposed),"Verified final status"],
    [f.masterResultProposalFinal(half) && !f.masterResultProposalReady(half),"Partial outcome visible but not selectable"],
    [!f.masterResultProposalFinal(live) && !f.masterResultProposalReady(live),"Live game is not settled"],
    [f.masterResultProposal({...proposal,evidence:[]},now)===null,"Final result without sources rejected"],
    [f.masterResultProposal({...proposal,score:""},now)===null,"Final result without score rejected"],
    [f.masterResultProposal({...proposal,event_status:"LIVE"},now)===null,"Live result cannot suggest win"],
    [f.masterResultProposal({...proposal,proposed_status:"ABGESAGT"},now)===null,"Cancellation must match source event state"],
    [f.masterResultProposal({...proposal,valid_until:new Date(now-1).toISOString()},now)===null,"Expired suggestion rejected"],
    [f.masterResultProposal({...proposal,checked_at:new Date(now+60000).toISOString()},now)===null,"Future verification rejected"],
    [f.masterResultProposal({...proposal,evidence:[{...proposal.evidence[0],url:"javascript:alert(1)"}]},now)===null,"Unsafe URL rejected"],
    [f.masterResultProposal({...proposal,evidence:[{...proposal.evidence[0],url:"https://name:password@example.org"}]},now)===null,"Credentials in URL rejected"],
    [f.masterResultCurrentProposal({...e,result_review_context:{proposal}})===null,"Confirmed result cannot be selected"],
    [f.masterResultCurrentProposal({...g,result_review_context:{proposal}})===null,"Already assigned result cannot be selected"],
    [f.masterResultProposalSignature(proposed)!==f.masterResultProposalSignature({...proposed,result_review_context:{proposal:{...proposal,reason:"changed"}}}),"Changed evidence invalidates selection signature"],
    [reviewFilter("REVIEW_READY").length===1,"Ready filter includes only selectable result"],
    [reviewFilter("VERIFIED_FINAL").length===2,"Final filter includes partial result"],
    [reviewFilter("NEEDS_EVIDENCE").length===2,"Manual review filter retains unsupported and live cases"],
    [html.includes("await confirmTipResult(button, reviewProposalId);"),"Existing result writer still used"],
    [!html.slice(html.indexOf("    function selectMasterResultProposal"),html.indexOf("    async function confirmReviewedTipResult")).includes("postBackofficeAction("),"Proposal selection does not book results"],
    [html.includes("signature !== masterResultProposalSelections.get(id)"),"Stale proposal confirmation guard"],
    [enriched.anpfiff==="18:45","Match kickoff enriched by exact ID"],
    [enriched.ergebnis_status===a.ergebnis_status && enriched.tippgeber_id===a.tippgeber_id && enriched.sichtbar_fuer_teilnehmer===a.sichtbar_fuer_teilnehmer,"Metadata cannot change result, tipster or visibility"],
    [a.anpfiff===undefined,"Source result not mutated"],
    [metadata.get("B").anpfiff==="","Invalid kickoff is not displayed"],
    [!metadata.has("D"),"Ambiguous duplicate metadata ignored"],
    [f.masterResultWithContext(c,metadata)===c,"Unmatched tip unchanged"],
    [processing.sheet==="Synchronisiert" && processing.story==="Fertig" && processing.editorial==="Fehler","Independent downstream status labels"],
    [Object.values(unknown).every(v=>v==="Unbekannt / kein Eintrag"),"Missing downstream status is not success"],
    [f.masterResultContextMap(null).size===0,"Absent metadata works with old API"],
    [f.masterResultBerlinDay(new Date("2026-12-09T23:30:00Z"))==="2026-12-10","Berlin midnight"],
    [f.masterResultBerlinDay(new Date("2026-07-09T22:30:00Z"))==="2026-07-10","Berlin DST midnight"],
    [f.masterResultEventDay({spiel_datum:"09.12.2026"})==="2026-12-09","German date"],
    [f.masterResultEventDay({spiel_datum:"31.02.2026"})==="","Impossible date"],
    [f.masterResultEventDay(d)==="","Publication date is not match date"],
    [f.masterResultEventDay({tipp_id:"BI-20261209-000000-MAR"})==="","ID date is not match date"],
    [f.masterResultGroupKey(a)===f.masterResultGroupKey(b),"Same match with distinct markets"],
    [f.masterResultGroupKey(a)!==f.masterResultGroupKey(c),"Different match date"],
    [f.masterResultGroupKey(a)!==f.masterResultGroupKey({...b,liga:"Serie A"}),"Different competition"],
    [f.masterResultGroupKey(d)!==f.masterResultGroupKey({...d,tipp_id:"X"}),"Missing date never merges tips"],
    [f.masterResultGroupKey({...a,anpfiff:"18:45"})!==f.masterResultGroupKey({...b,anpfiff:"21:00"}),"Different kickoff"],
    [ids(filter())==="A,B,C,D,F","Default pending retains older and unknown dates"],
    [ids(filter({period:"TODAY"}))==="A,B,F","Today filter"],
    [ids(filter({period:"YESTERDAY"}))==="C","Yesterday filter"],
    [ids(filter({day:yesterday}))==="C","Explicit date filter"],
    [ids(filter({quickView:"PAST"}))==="C","Past schedule not verified final"],
    [ids(filter({quickView:"UNKNOWN"}))==="D","Unknown schedule"],
    [ids(filter({tipster:"ADM-004"}))==="B","Tipster filter"],
    [ids(filter({search:"gelbe Karten"}))==="B","Market search"],
    [ids(filter({status:"CONFIRMED",quickView:"CONFIRMED"}))==="E","Confirmed filter"],
    [ids(filter({status:"",quickView:"ALL"}))==="A,B,C,D,E,F","All tips"],
    [f.masterResultPending(g),"Unconfirmed result remains pending"],
    [f.masterResultSchedule(a,today)==="UPCOMING","Date is not proof of final whistle"],
    [html.includes('postBackofficeAction("confirm_tip_result", { tipp_id: tipId, ergebnis_status: status,') && html.includes('review_proposal_id:reviewProposalId'),"Existing per-tip confirmation"],
    [html.includes("pendingResultSelections.set(tipId, status)"),"Separate pending selection by tip ID"],
    [html.includes("await loadBackofficeData();"),"Existing post-confirm reload"],
    [!html.slice(html.indexOf("    function renderFilteredMasterResults()"),html.indexOf("    function chooseTipResultStatus(button)")).includes("postBackofficeAction("),"Rendering cannot post results"],
  ];
  for(const [ok,name] of checks)assert(ok,name);
  return checks.length;
}
const html=fs.readFileSync(path.join(__dirname,'../admin/backoffice/index-core-20260905.html'),'utf8');
console.log('Result center: '+runResultCenterTests(html,assert)+' assertions passed');
