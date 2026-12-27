/* Cricket API fixture catalogue in the existing shared Tipp-Terminal.
 * Internal preview only. Never publishes, stores practice tips, books Units, or sends alarms.
 */
(()=>{
"use strict";
const $=id=>document.getElementById(id),c=window.BetInsightCricket,clean=x=>String(x??"").trim();
if(!c)return;
const L=(de,en)=>$("bi-tipster-language")?.value==="en"?en:de,emit=(el,e="change")=>el?.dispatchEvent(new Event(e,{bubbles:true}));
const set=(id,value,event="change")=>{const el=$(id);if(el){el.value=String(value??"");emit(el,event)}};
const opt=(value,label)=>new Option(label,value);
const marketLabels={winner_2way:"Cricket · Sieger (2 Ausgänge)",winner_3way:"Cricket · Sieger (3 Ausgänge)",top_batsman_team:"Cricket · Bester Batter je Team",top_bowler_team:"Cricket · Bester Bowler je Team",player_of_match:"Cricket · Spieler des Spiels",player_50:"Cricket · Spieler erzielt 50+ Runs",player_100:"Cricket · Spieler erzielt 100+ Runs",runouts_total:"Cricket · Run-outs gesamt"};
let active=false,host=null,seq=0,fixtures=[],allowedCountries=[],coverage=[],selected=null,originalMarket=null,originalReference=null,activeQuote=null,activeStale=null,locked=[],expiryTimer=null,loading=false;
const key=f=>f&&f.id?f.sport_key+"|"+f.id:"";
const market=()=>Object.keys(marketLabels).find(k=>marketLabels[k]===$("markt")?.value)||"";
const competition=f=>c.competitions.find(x=>(x.odds||"cricket_sa20")===f?.sport_key);
const scope=()=>({allowedCountries,provider:$("biCricketProvider")?.value||"",country:$("biCricketCountry")?.value||"",sportKey:$("biCricketCompetition")?.value||""});
const quoteScope=()=>({allowedCountries,provider:scope().provider,country:scope().country});
const selection=()=>({market:market(),side:$("selection")?.value||"",line:$("line")?.value||"",team:""});
const status=(de,en)=>{if($("biCricketStatus"))$("biCricketStatus").textContent=L(de,en)};
const quoteStatus=(de,en)=>{if($("oddsStatus"))$("oddsStatus").textContent=L(de,en)};
const fmt=v=>{try{return new Intl.DateTimeFormat(L("de-DE","en-GB"),{timeZone:"Europe/Berlin",dateStyle:"short",timeStyle:"short"}).format(new Date(v))}catch(_){return "–"}};
const berlinParts=v=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(v)).map(x=>[x.type,x.value]));return {date:p.year+"-"+p.month+"-"+p.day,time:p.hour+":"+p.minute}};
const infoNames=qs=>[...new Map(qs.map(q=>[q.provider_id+"|"+q.country_code,q.provider_name+" · "+q.country_code])).values()].join(", ");
function disabled(el){if(el){locked.push([el,el.disabled]);el.disabled=true}}
function clearReference(){
 activeQuote=null;activeStale=null;
 for(const id of ["manualSourceName","manualQuote","manualSourceUrl"]){const el=$(id);if(el)el.value=""}
 if(typeof window.__biSetExternalReference==="function")window.__biSetExternalReference(null);
 if($("referencePicked")){$("referencePicked").classList.add("hidden");$("referencePicked").replaceChildren()}
}
function clearSelected(){
 selected=null;clearReference();window.__biClearManualEvent?.();for(const id of ["liga","homeTeam","awayTeam","lookupBtn"]){if($(id))$(id).disabled=true}
 set("sportart","Cricket");set("markt","");set("referenceMode","api");$("marketFieldset").disabled=true;
 if($("biCricketChosen"))$("biCricketChosen").textContent=L("Noch keine Begegnung ausgewählt.","No match selected.");
}
function sessionHash(){
 let token;try{token=JSON.parse(sessionStorage.getItem("betinsight_admin_session_v1")||"null")?.token}catch(_){}
 if(!token)throw Error("session_missing");
 return crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)).then(buf=>[...new Uint8Array(buf)].map(x=>x.toString(16).padStart(2,"0")).join(""));
}
async function load(){
 const generation=++seq;loading=true;$("biCricketRefresh").disabled=true;
 status("Cricket-Begegnungen und bestätigte Märkte werden geladen …","Loading cricket fixtures and confirmed markets …");
 try{
  const session_hash=await sessionHash();
  const res=await fetch("https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-football-admin",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",credentials:"omit",body:JSON.stringify({action:"cricket_catalog",session_hash,refresh:true})});
  const data=await res.json();
  if(!active||generation!==seq)return;
  if(!res.ok||!data.ok)throw Error(data.error||"catalog_unavailable");
  allowedCountries=Array.isArray(data.countries)?data.countries:[];
  coverage=Array.isArray(data.coverage)?data.coverage:[];
  fixtures=Array.isArray(data.events)?data.events.filter(f=>competition(f)&&c.isUpcoming(f)&&clean(f.id)&&clean(f.home)&&clean(f.away)):[];
  if(!allowedCountries.length){fixtures=[];clearSelected();status("Keine Länderfreigabe für Cricket verfügbar.","No country approval available for cricket.");return}
  const previous=selected?fixtures.find(f=>key(f)===key(selected)&&f.home===selected.home&&f.away===selected.away&&Date.parse(f.start)===Date.parse(selected.start)):null;
  fillFilters();
  if(previous){selected=previous;applyFixture(previous)}else if(selected)clearSelected();
  loading=false;renderCatalog();
 }catch(e){
  if(!active||generation!==seq)return;fixtures=[];allowedCountries=[];loading=false;clearSelected();renderCatalog();
  status(e.message==="master_required"?"Cricket ist vorerst nur im Master-Vorschaumodus verfügbar.":e.message==="session_missing"||e.message==="invalid_session"?"Bitte über das Admin Center neu anmelden.":"Cricket-Katalog momentan nicht erreichbar. Bitte später aktualisieren.",e.message==="master_required"?"Cricket is currently available only in master preview mode.":e.message==="session_missing"||e.message==="invalid_session"?"Please sign in again through the admin centre.":"Cricket catalogue currently unavailable. Refresh later.");
 }finally{if(active&&generation===seq){loading=false;$("biCricketRefresh").disabled=false;}}
}
function setOptions(el,rows,prior){el.replaceChildren(...rows.map(([v,l])=>opt(v,l)));if(rows.some(([v])=>v===prior))el.value=prior;}
function fillFilters(){
 const pe=$("biCricketProvider"),ce=$("biCricketCountry"),se=$("biCricketCompetition"),previous=[pe.value,ce.value,se.value],qscope={allowedCountries};
 const providers=new Map();
 for(const f of fixtures)for(const q of [...c.historicalMarkets(f,qscope),...c.reportedMarkets(f,qscope),...c.verifiedQuotes(f,qscope)])providers.set(String(q.provider_id),q.provider_name);
 if(previous[0]&&!providers.has(previous[0]))providers.set(previous[0],L("Gewählter Anbieter (kein aktueller Nachweis)","Selected provider (no current evidence)"));
 setOptions(pe,[["",L("Alle Buchmacher","All bookmakers")],...[...providers].sort((a,b)=>a[1].localeCompare(b[1]))],previous[0]);
 setOptions(ce,[["",L("Alle freigegebenen Länder","All approved countries")],...allowedCountries.map(x=>[x,x])],previous[1]);
 setOptions(se,[["",L("Alle Wettbewerbe","All competitions")],...c.competitions.map(x=>[x.odds||"cricket_sa20",x.label])],previous[2]);
}
function renderCatalog(){
 if(!active)return;
 const rows=c.catalogRows(fixtures,scope()),list=$("biCricketFixtures"),other=$("biCricketOthers"),details=$("biCricketHistory");
 list.replaceChildren();other.replaceChildren();details.hidden=!rows.unverified.length;if(details.hidden)details.open=false;
 $("biCricketHistoryTitle").textContent=L("Weitere Spielplandaten / ältere Nachweise: ","Other schedule data / older evidence: ")+rows.unverified.length;
 const labels=[L("Frische Quote: ","Fresh odds: ")+rows.verified.length,L("Nur Markt gemeldet: ","Market reported only: ")+rows.reported.length,L("Buchmacher: ","Bookmakers: ")+rows.providerCount];
 $("biCricketCounts").textContent=labels.join(" · ");
 function card(row,target){
  const f=row.fixture,q=row.quotes,m=row.markets,h=row.history,b=document.createElement("button");
  b.type="button";b.className="bi-cricket-fixture";b.dataset.cricketFixture=key(f);b.setAttribute("aria-pressed",String(key(f)===key(selected)));
  const name=document.createElement("strong");name.textContent=f.home+" – "+f.away;
  const when=document.createElement("small");when.textContent=competition(f).label+" · "+fmt(f.start);
  const note=document.createElement("small");note.textContent=q.length?L("✓ Frische Quote: ","✓ Fresh odds: ")+infoNames(q):m.length?L("Markt gemeldet, Quote unbestätigt: ","Market reported, odds unverified: ")+infoNames(m):h.length?L("Letzter Nachweis (abgelaufen): ","Last evidence (expired): ")+infoNames(h):L("Keine aktuelle Marktmeldung","No current market report");
  b.append(name,when,note);b.addEventListener("click",()=>applyFixture(f));target.append(b);
 }
 for(const r of [...rows.verified,...rows.reported])card(r,list);
 for(const r of rows.unverified)card(r,other);
 const restricted=coverage.filter(x=>["fixture_only_quota_or_route","odds_source_unavailable","fixture_source_unavailable"].includes(x.status)).length;
 if(!loading)status(rows.verified.length||rows.reported.length?"Spiel antippen. Mannschaften, Datum und Anpfiff werden automatisch übernommen.":"Keine aktuelle Marktmeldung im Filter. Spielplandaten sind kein Buchmacherangebot.",rows.verified.length||rows.reported.length?"Select a match. Teams, date and start time are filled in automatically.":"No current market report in this filter. Schedule data is not a bookmaker offer.");
 $("biCricketCoverage").textContent=(restricted?L("Quotenabruf eingeschränkt (Kontingent/Anbindung): ","Restricted odds retrieval (quota/route): ")+restricted+" · ":"")+L("API-Spiele im Wettbewerb: ","API fixtures in competition: ")+rows.upcoming;
}
function marketOptions(){
 const f=selected,qs=c.verifiedQuotes(f,quoteScope()),ms=c.reportedMarkets(f,quoteScope()),rank=id=>qs.some(q=>q.market===id)?2:ms.some(q=>q.market===id)?1:0;
 const list=[...c.markets].sort((a,b)=>rank(b.id)-rank(a.id));
 const el=$("markt");el.replaceChildren(opt("",L("Bitte Markt auswählen","Select market")));
 for(const m of list){
  const label=marketLabels[m.id];
  window.__biRegisterExternalMarket?.(label,{key:m.id,sport:"Cricket",kind:m.id==="winner_2way"?"teams":m.id==="winner_3way"?"threeway":m.id==="runouts_total"?"ou":"external",line:m.id==="runouts_total",customSelection:!m.id.startsWith("winner_")&&m.id!=="runouts_total"});
  const item=opt(label,(L(m.de,m.en))+(rank(m.id)===2?" ✓":rank(m.id)===1?L(" · Markt gemeldet"," · Market reported"):L(" · manuelle Vorschau"," · manual preview")));item.dataset.biCricketMarket=m.id;el.append(item);
 }
 el.value=list[0]&&rank(list[0].id)?marketLabels[list[0].id]:"";emit(el);
}
function applyFixture(f){
 if(!active||!c.isUpcoming(f)||!fixtures.some(x=>key(x)===key(f)))return;
 selected=f;clearReference();const d=berlinParts(f.start);
 const meta={manual_event_id:"",api_event_id:f.id,sport_key:f.sport_key,api_sport_key:f.sport_key,api_commence_time:f.start,event_source:"ODDS_API_CRICKET",spielart:"Cricket",sportart:"Cricket",wettbewerb:competition(f).label,home_team:f.home,away_team:f.away,spiel_datum:d.date,anpfiff:d.time};
 if(!window.__biUseManualEvent?.(meta)){status("Spielübernahme nicht verfügbar.","Match selection unavailable.");return}
 set("sportart","Cricket");set("referenceMode","api");marketOptions();
 $("marketFieldset").disabled=false;$("biCricketChosen").textContent=f.home+" – "+f.away+" · "+competition(f).label+" · "+fmt(f.start);
 $("biCricketChosen").classList.add("summary");$("biCricketChosen").scrollIntoView({block:"nearest"});
 renderCatalog();showQuotes();$("customerPreviewBtn")?.click();
}
function freshItems(){return selected?c.verifiedQuoteItems(selected,selection(),quoteScope()):[]}
function staleItems(){return selected?c.reportedReferenceItems(selected,selection(),quoteScope()):[]}
function selectedVerified(){return activeQuote&&freshItems().some(x=>x.fingerprint===activeQuote.fingerprint)}
function useFresh(item){
 if(!active||!freshItems().some(x=>x.fingerprint===item.fingerprint))return;
 activeQuote=item;activeStale=null;set("referenceMode","api"); // source mode clears native reference; restore exact quote afterward
 activeQuote=item;window.__biSetExternalReference?.({mode:"api",source_name:item.q.provider_name+" · "+item.q.country_code,bookmaker_key:item.q.provider_id,quote:item.o.price,link:"",last_update:item.q.updated_at});
 const picked=$("referencePicked");picked.classList.remove("hidden");picked.textContent=L("✓ Tippgeber-Referenz: ","✓ Reference odds: ")+item.q.provider_name+" · "+item.q.country_code+" · "+item.o.price.toFixed(2);$("customerPreviewBtn")?.click();
}
function useStale(item){
 if(!active||!item.fingerprint||!staleItems().some(x=>x.fingerprint===item.fingerprint))return;
 clearReference();set("referenceMode","own");activeStale=item;
 for(const [id,v] of [["manualSourceName",item.q.provider_name+" · "+item.q.country_code],["manualQuote",item.o.price]]){const el=$(id);el.value=String(v);emit(el,"input")}
 quoteStatus("Ältere Referenz übernommen – nicht bestätigt.","Older reference selected – unverified.");$("customerPreviewBtn")?.click();
}
function showQuotes(){
 if(!active)return;
 const box=$("oddsResults");if(!box)return;
 box.replaceChildren();const fresh=freshItems(),stale=staleItems();
 if(activeQuote&&!selectedVerified())clearReference();
 if($("oddsBtn"))$("oddsBtn").disabled=!selected||!market()||!selection().side;
 if(!selected)return;
 if($("referenceMode")?.value!=="api")return;
 box.classList.remove("hidden");
 quoteStatus(!market()||!selection().side?"Markt und Auswahl festlegen.":fresh.length?"Frische Originalquoten – exakte Auswahl.":stale.length?"Markt gemeldet. Ältere Referenz bleibt unbestätigt.":"Keine verifizierte Quote. Eigene Quelle möglich; Vorschau auch ohne Quote.",!market()||!selection().side?"Choose market and selection.":fresh.length?"Fresh original odds – exact outcome.":stale.length?"Market reported. Older reference remains unverified.":"No verified odds. Manual source possible; preview also works without odds.");
 for(const [items,verified] of [[fresh,true],[stale,false]]){
  for(const item of items){
   const b=document.createElement("button");b.type="button";b.className="btn secondary bi-cricket-quote";b.disabled=!item.o||!item.fingerprint;b.dataset.cricketQuote=verified?"fresh":"reference";
   b.textContent=item.q.provider_name+" · "+item.q.country_code+" · "+(item.o?item.o.price.toFixed(2):L("Nur Markt","Market only"))+(verified?" ✓":L(" · Referenz unbestätigt"," · unverified reference"));
   b.title=L("API geprüft: ","API checked: ")+fmt(item.q.checked_at||item.q.updated_at)+" · "+L("Preis geändert: ","Price changed: ")+fmt(item.q.updated_at);
   b.addEventListener("click",()=>verified?useFresh(item):useStale(item));box.append(b);
  }
 }
 if(!fresh.length&&!stale.length){const old=c.historicalMarkets(selected,quoteScope()).filter(q=>q.market===market());if(old.length){const p=document.createElement("p");p.textContent=L("Letzter Nachweis, nicht aktuell: ","Last evidence, not current: ")+infoNames(old);box.append(p)}}
}
function decoratePreview(p){
 const f=selected;const verified=selectedVerified(),scopeNow=quoteScope(),status=verified?"CRICKET_EXACT_QUOTE_VERIFIED":f&&c.reportedMarkets(f,scopeNow).some(q=>q.market===market())?"CRICKET_MARKET_REPORTED":"CRICKET_REFERENCE_UNVERIFIED";
 Object.assign(p,{sportart:"Cricket",spielart:"Cricket",event_source:"ODDS_API_CRICKET",api_sport_key:f?.sport_key||"",api_event_id:f?.id||"",api_commence_time:f?.start||"",odds_api_status:status,premium_quote_ready:"NEIN",status:"VORSCHAU",published_to_live:"NEIN",live_alarm:"NEIN",live_alert_id:"",live_zielgruppe:"",kombi:"NEIN"});
 if(!verified&&($("referenceMode")?.value==="api"||!(Number(p.reference_quote)>1)))Object.assign(p,{quote:"",reference_quote:"",reference_source_name:"",reference_bookmaker_key:"",reference_last_update:"",manuelle_quote:"",quote_klasse:""});
 if(activeStale&&$("referenceMode")?.value==="own"&&Number($("manualQuote")?.value)===activeStale.o.price&&$("manualSourceName")?.value===activeStale.q.provider_name+" · "+activeStale.q.country_code)p.reference_last_update=activeStale.q.updated_at;
 return p;
}
function enter(){
 if(active||!host)return;active=true;window.__biCricketPreviewOnly=true;document.body.classList.add("bi-cricket-active");host.hidden=false;
 originalMarket=$("markt").innerHTML;originalReference=$("referenceMode").value;
 set("sportart","Cricket");window.__biCricketDisableAlarm?.(); // force the shared alarm state off before hiding controls
 for(const id of ["liveAlarmToggle","addComboLeg"])disabled($(id));
 clearSelected();$("markt").replaceChildren(opt("",L("Zuerst Begegnung auswählen","Select a match first")));$("saveBtn").disabled=true;
 if($("biCricketGuard"))$("biCricketGuard").hidden=false;
 fixtures=[];allowedCountries=[];fillFilters();renderCatalog();load();expiryTimer=setInterval(()=>{if(!active)return;if(selected&&!c.isUpcoming(selected)){clearSelected();$("customerPreviewBtn")?.click()}renderCatalog();if(activeQuote&&!selectedVerified()){clearReference();$("customerPreviewBtn")?.click()}if(selected&&$("referenceMode")?.value==="api")showQuotes()},15000);
}
function leave(){
 if(!active)return;seq++;clearInterval(expiryTimer);clearSelected();active=false;loading=false;window.__biCricketPreviewOnly=false;document.body.classList.remove("bi-cricket-active");host.hidden=true;
 for(const [el,state] of locked)el.disabled=state;locked=[];
 if(originalMarket!=null)$("markt").innerHTML=originalMarket;$("markt").value="";emit($("markt"));
 set("sportart","Fussball");set("referenceMode",originalReference||"api");$("biCricketGuard").hidden=true; $("saveBtn").textContent=L("🚀 Tipp veröffentlichen","🚀 Publish prediction");$("biCricketRefresh").disabled=false;
}
function mount(panel){
 host=panel;const style=document.createElement("style");style.textContent=".bi-cricket-active #biManualGameWrap,.bi-cricket-active #lookupBtn,.bi-cricket-active #comboSection,.bi-cricket-active #liveAlarmSection,.bi-cricket-active #biCommunityAlertNotice{display:none!important}#biCricketPanel[hidden],#biCricketPanel [hidden]{display:none!important}#biCricketPanel{padding-top:16px;margin-top:12px;border-top:1px solid #31566a}.bi-cricket-fixtures{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:9px}.bi-cricket-fixture{background:#0c3042;border:1px solid #337084;border-radius:12px;padding:12px;color:#e8f6ff;text-align:left;cursor:pointer}.bi-cricket-fixture strong,.bi-cricket-fixture small{display:block;margin-bottom:4px}.bi-cricket-fixture[aria-pressed=true]{outline:2px solid #49d6b6;background:#104b50}.bi-cricket-quote{margin:4px}#biCricketGuard{border:1px solid #d3a756;padding:10px;border-radius:10px;color:#ffe1a6;margin-bottom:12px}";document.head.append(style);
 host.innerHTML='<h3>🏏 Cricket · '+L("Begegnung wählen","Select fixture")+'</h3><div id="biCricketCounts" class="summary"></div><p id="biCricketStatus" role="status"></p><button id="biCricketRefresh" type="button" class="btn secondary">↻ '+L("Aktualisieren","Refresh")+'</button><details><summary>'+L("Optionale Filter","Optional filters")+'</summary><div class="grid"><label>'+L("Buchmacher","Bookmaker")+'<select id="biCricketProvider"></select></label><label>'+L("Land","Country")+'<select id="biCricketCountry"></select></label><label>'+L("Wettbewerb","Competition")+'<select id="biCricketCompetition"></select></label></div></details><div id="biCricketFixtures" class="bi-cricket-fixtures"></div><details id="biCricketHistory" hidden><summary id="biCricketHistoryTitle"></summary><p>'+L("Nur Spielplandaten oder abgelaufene Nachweise; aktuelle Verfügbarkeit nicht bestätigt.","Schedule data or expired evidence only; current availability is not confirmed.")+'</p><div id="biCricketOthers" class="bi-cricket-fixtures"></div></details><div id="biCricketChosen" class="summary"></div><small id="biCricketCoverage"></small>';
 const guard=document.createElement("p");guard.id="biCricketGuard";guard.hidden=true;guard.textContent=L("Cricket · interne Vorschau. Veröffentlichung, Übungsspeicherung, Kombi und Live-Alarm sind bis zur Freigabe gesperrt.","Cricket · internal preview. Publishing, practice saving, combos and live alerts are disabled until approval.");$("saveBtn").parentElement.insertAdjacentElement("beforebegin",guard);
 $("biCricketRefresh").addEventListener("click",load);for(const id of ["biCricketProvider","biCricketCountry","biCricketCompetition"])$(id).addEventListener("change",()=>{if(selected){clearReference();if(scope().sportKey&&selected.sport_key!==scope().sportKey)clearSelected();else showQuotes()}renderCatalog()});
 for(const id of ["markt","selection","line","customSelectionName"]){const el=$(id);el?.addEventListener(id==="line"||id==="customSelectionName"?"input":"change",()=>{if(active){clearReference();showQuotes();$("customerPreviewBtn")?.click()}})}
 $("referenceMode")?.addEventListener("change",()=>{if(active){activeQuote=null;activeStale=null;showQuotes()}});
 // Stop the football odds request; use only the existing authorised Cricket catalogue.
 $("oddsBtn")?.addEventListener("click",e=>{if(active){e.preventDefault();e.stopImmediatePropagation();showQuotes()}},true);
 for(const id of ["saveBtn","liveAlarmToggle","addComboLeg"])$(id)?.addEventListener("click",e=>{if(active){e.preventDefault();e.stopImmediatePropagation()}},true);
}
const prior=window.fetch.bind(window);
window.fetch=async(input,init)=>{
 const url=typeof input==="string"?input:input?.url||"";
 let p={};try{if(typeof init?.body==="string")p=JSON.parse(init.body)}catch(_){}
 const cricket=active||String(p.sportart||p.payload?.sport||"").toLowerCase()==="cricket"||/^cricket_/.test(String(p.api_sport_key||""));
 if(cricket&&(/route=tip-historical-publish|betinsight-admin-tip-publish|jnj854h9aeg5iqny6prd3owgt4mpcd51/.test(url)||/betinsight-admin-tipster-access/.test(url)&&(p.payload?.practice_operation==="submit"||active&&p.action!=="contract-list")))return new Response(JSON.stringify({ok:false,error:"CRICKET_PREVIEW_ONLY_20261227",message:L("Cricket: nur interne Vorschau, keine Speicherung.","Cricket: internal preview only, no saving.")}),{status:403,headers:{"Content-Type":"application/json"}});
 return prior(input,init);
};
window.BetInsightCricketTerminal={mount,enter,leave,showQuotes,decoratePreview};
})();
