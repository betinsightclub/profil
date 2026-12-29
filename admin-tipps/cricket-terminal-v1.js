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
let active=false,host=null,seq=0,fixtures=[],allowedCountries=[],providerCandidates=[],candidateStatus="",coverage=[],selected=null,originalMarket=null,originalReference=null,activeQuote=null,activeStale=null,locked=[],expiryTimer=null,loading=false,bookmakerSignature="",originalLine=null,focusPositive=false;
const key=f=>f&&f.id?f.sport_key+"|"+f.id:"";
const market=()=>Object.keys(marketLabels).find(k=>marketLabels[k]===$("markt")?.value)||"";
const competition=f=>c.competitions.find(x=>(x.odds||"cricket_sa20")===f?.sport_key);
const scope=()=>({allowedCountries,provider:$("biCricketProvider")?.value||"",country:$("biCricketCountry")?.value||"",sportKey:$("biCricketCompetition")?.value||""});
const quoteScope=()=>({allowedCountries,provider:scope().provider,country:scope().country});
const playerMarket=m=>["top_batsman_team","top_bowler_team","player_of_match","player_50","player_100"].includes(m);
const teamMarket=m=>["top_batsman_team","top_bowler_team"].includes(m);
const teamName=team=>team==="home"?selected?.home||"":team==="away"?selected?.away||"":"";
// Only an explicitly normalized, fixture-local specialist selection list is accepted.
// A display name, historic market, or registered provider is not a player identity.
function specialistChoices(f,m,team=""){
 const items=(Array.isArray(f?.specialist_selections)?f.specialist_selections:[]).filter(x=>x&&x.market===m&&typeof x.player_id==="string"&&clean(x.player_id)&&typeof x.player_name==="string"&&clean(x.player_name)&&["home","away"].includes(x.team)&&(!team||x.team===team));
 const groups=new Map();
 for(const x of items){const id=teamMarket(m)?JSON.stringify([x.player_id,x.team]):x.player_id;if(!groups.has(id))groups.set(id,new Map());groups.get(id).set(JSON.stringify([x.player_name,x.team]),x);}
 return [...groups.values()].filter(g=>g.size===1).map(g=>[...g.values()][0]);
}
const playerKey=x=>JSON.stringify([x.player_id,x.team]);
function selectedPlayer(){
 const m=market(),team=$("biCricketTeam")?.value||"",value=$("biCricketPlayer")?.value||"";
 return specialistChoices(selected,m,team).find(x=>playerKey(x)===value)||null;
}
function selection(){
 const m=market(),player=selectedPlayer(),team=teamMarket(m)?$("biCricketTeam")?.value||"":player?.team||"";
 return {market:m,side:playerMarket(m)?"":$("selection")?.value||"",line:m==="runouts_total"?$("line")?.value||"":"",team,player_id:player?.player_id||"",player_name:player?.player_name||clean($("biCricketManualPlayer")?.value)};
}
function selectionReady(){
 const x=selection();if(playerMarket(x.market))return Boolean(x.player_name&&(!teamMarket(x.market)||["home","away"].includes(x.team)));
 return c.outcomeIdentity(x.market,x)!==null;
}
function selectionText(){
 const x=selection();if(playerMarket(x.market))return selectionReady()?x.player_name+(teamName(x.team)?" · "+teamName(x.team):""):"";
 if(x.market==="runouts_total")return selectionReady()?L(x.side==="over"?"Über":"Unter",x.side==="over"?"Over":"Under")+" "+Number(x.line)+" Run-outs":"";
 return "";
}
const status=(de,en)=>{if($("biCricketStatus"))$("biCricketStatus").textContent=L(de,en)};
const quoteStatus=(de,en)=>{if($("oddsStatus"))$("oddsStatus").textContent=L(de,en)};
function setFocusStatus(de="",en="",positive=false){
 focusPositive=positive;if($("biCricketFocusStatus"))$("biCricketFocusStatus").textContent=L(de,en);
}
const fmt=v=>{try{return new Intl.DateTimeFormat(L("de-DE","en-GB"),{timeZone:"Europe/Berlin",dateStyle:"short",timeStyle:"short"}).format(new Date(v))}catch(_){return "–"}};
const berlinParts=v=>{const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(v)).map(x=>[x.type,x.value]));return {date:p.year+"-"+p.month+"-"+p.day,time:p.hour+":"+p.minute}};
const infoNames=qs=>[...new Map(qs.map(q=>[q.provider_id+"|"+q.country_code,q.provider_name+" · "+q.country_code])).values()].join(", ");
function disabled(el){if(el){locked.push([el,el.disabled]);el.disabled=true}}
function clearReference(){
 activeQuote=null;activeStale=null;bookmakerSignature="";
 for(const id of ["manualSourceName","manualQuote","manualSourceUrl"]){const el=$(id);if(el)el.value=""}
 if(typeof window.__biSetExternalReference==="function")window.__biSetExternalReference(null);
 if($("referencePicked")){$("referencePicked").classList.add("hidden");$("referencePicked").replaceChildren()}
}
function clearSelected(){
 selected=null;setFocusStatus();clearReference();window.__biClearManualEvent?.();for(const id of ["liga","homeTeam","awayTeam","lookupBtn"]){if($(id))$(id).disabled=true}
 set("sportart","Cricket");set("markt","");set("referenceMode","api");syncSpecialFields(true);$("marketFieldset").disabled=true;
 if($("biCricketChosen"))$("biCricketChosen").textContent=L("Noch keine Begegnung ausgewählt.","No match selected.");
}
function sessionHash(){
 let token;try{token=JSON.parse(sessionStorage.getItem("betinsight_admin_session_v1")||"null")?.token}catch(_){}
 if(!token)throw Error("session_missing");
 return crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)).then(buf=>[...new Uint8Array(buf)].map(x=>x.toString(16).padStart(2,"0")).join(""));
}
async function load({focus=false}={}){
 if(loading)return;
 const focused=focus&&selected&&market()?{focus_event_id:selected.id,focus_sport_key:selected.sport_key,focus_market:market()}:null;
 const focusSignature=focused?JSON.stringify([key(selected),selection(),quoteScope()]):"";const sameFocus=()=>focusSignature===JSON.stringify([key(selected),selection(),quoteScope()]);
 const generation=++seq;loading=true;$("biCricketRefresh").disabled=true;if($("oddsBtn"))$("oddsBtn").disabled=true;
 if(focused)setFocusStatus("Auswahl wird gezielt geprüft …","Checking the selected market …");
 status("Cricket-Begegnungen und bestätigte Märkte werden geladen …","Loading cricket fixtures and confirmed markets …");
 try{
  const session_hash=await sessionHash();
  const res=await fetch("https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-football-admin",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",credentials:"omit",body:JSON.stringify({action:"cricket_catalog",session_hash,refresh:true,...(focused||{})})});
  const data=await res.json();
  if(!active||generation!==seq)return;
  if(!res.ok||!data.ok)throw Error(data.error||"catalog_unavailable");
  allowedCountries=Array.isArray(data.countries)?data.countries:[];
  providerCandidates=Array.isArray(data.provider_candidates)?data.provider_candidates:[];candidateStatus=clean(data.provider_candidates_status);
  coverage=Array.isArray(data.coverage)?data.coverage:[];
  fixtures=Array.isArray(data.events)?data.events.filter(f=>competition(f)&&c.isUpcoming(f)&&clean(f.id)&&clean(f.home)&&clean(f.away)):[];
  if(!allowedCountries.length){fixtures=[];clearSelected();status("Keine Länderfreigabe für Cricket verfügbar.","No country approval available for cricket.");return}
  const previous=selected?fixtures.find(f=>key(f)===key(selected)&&f.home===selected.home&&f.away===selected.away&&Date.parse(f.start)===Date.parse(selected.start)):null;
  fillFilters();
  if(previous){selected=previous;updateMarketEvidenceLabels();syncSpecialFields();if(activeQuote&&!selectedVerified())clearReference();showQuotes();$("customerPreviewBtn")?.click()}else if(selected)clearSelected();
  loading=false;renderCatalog();
  if(focused&&sameFocus()){const result=data.focus_refresh||{},code=clean(result.status);const fresh=freshItems();if(code==="unsupported_market")setFocusStatus("Für diesen Spezialmarkt gibt es keine bestätigte automatische Quelle. Kein weiterer Abruf.","This specialist market has no verified automatic source. No additional feed request.");else if(fresh.length)setFocusStatus("Aktueller Katalog: passende bestätigte Quoten verfügbar.","Current catalogue: matching verified odds available.",true);else setFocusStatus("Keine bestätigte Quote nach gezielter Prüfung. Kontingent, Abrufpause oder fehlender Anbieter können den Abruf begrenzen.","No verified odds after focused check. Quota, cooldown or provider availability may limit retrieval.");}
 }catch(e){
  if(!active||generation!==seq)return;
  if(focused){loading=false;if(sameFocus())setFocusStatus("Quotenprüfung nicht verfügbar. Vorhandene Daten werden nicht als frisch erneuert.","Odds check unavailable. Existing data has not been renewed.");showQuotes();return;}
  fixtures=[];allowedCountries=[];providerCandidates=[];candidateStatus="";loading=false;clearSelected();renderCatalog();
  status(e.message==="master_required"?"Cricket ist vorerst nur im Master-Vorschaumodus verfügbar.":e.message==="session_missing"||e.message==="invalid_session"?"Bitte über das Admin Center neu anmelden.":"Cricket-Katalog momentan nicht erreichbar. Bitte später aktualisieren.",e.message==="master_required"?"Cricket is currently available only in master preview mode.":e.message==="session_missing"||e.message==="invalid_session"?"Please sign in again through the admin centre.":"Cricket catalogue currently unavailable. Refresh later.");
 }finally{if(active&&generation===seq){loading=false;$("biCricketRefresh").disabled=false;if(selected)showQuotes();}}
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
function resetSpecialFields(){
 const wrap=$("biCricketSpecialFields");if(!wrap)return;
 $("biCricketTeam").replaceChildren(opt("",L("Team auswählen","Select team")));
 $("biCricketPlayer").replaceChildren(opt("",L("Spieler auswählen oder Name eingeben","Select player or enter name")));
 $("biCricketManualPlayer").value="";
 if($("customSelectionName"))$("customSelectionName").value="";
}
function syncSpecialFields(reset=false){
 if(!active)return;
 const m=market(),isPlayer=playerMarket(m),requiresTeam=teamMarket(m),wrap=$("biCricketSpecialFields");
 if(reset)resetSpecialFields();
 wrap.hidden=!selected||!isPlayer;
 if(m==="runouts_total"){
  $("line").step="0.5";$("line").min="0";$("line").placeholder=L("z. B. 2,5","e.g. 2.5");
 }else if(originalLine){for(const k of ["step","min","placeholder"]){if(originalLine[k]===null)$("line").removeAttribute(k);else $("line").setAttribute(k,originalLine[k]);}}
 if(!isPlayer)return;
 const team=$("biCricketTeam"),prevTeam=team.value;
 $("biCricketTeamWrap").hidden=!requiresTeam;
 if(requiresTeam)setOptions(team,[["",L("Team auswählen","Select team")],["home",selected?.home||L("Heimteam","Home team")],["away",selected?.away||L("Auswärtsteam","Away team")]],prevTeam);
 else team.value="";
 const available=requiresTeam&&!team.value?[]:specialistChoices(selected,m,requiresTeam?team.value:"");
 const player=$("biCricketPlayer"),previous=player.value;
 setOptions(player,[["",L("Spieler auswählen oder Name eingeben","Select player or enter name")],...available.map(x=>[playerKey(x),x.player_name+" · "+teamName(x.team)])],previous);
 $("biCricketPlayerWrap").hidden=!available.length;
 player.disabled=!available.length;
 $("biCricketManualPlayerWrap").hidden=Boolean(selectedPlayer());
 $("biCricketManualPlayer").disabled=requiresTeam&&!team.value||Boolean(selectedPlayer());
 if(selectedPlayer())$("biCricketManualPlayer").value="";
 $("biCricketSpecialNote").textContent=requiresTeam&&!team.value?L("Zuerst das tatsächliche Team wählen.","Choose the actual team first."):available.length?L("Spielerliste aus den gelieferten IDs. Für Spezialmärkte derzeit keine bestätigte API-Quote.","Player list from supplied IDs. Specialist markets currently have no verified API odds."):L("Keine bestätigte API-Spielerliste. Spielernamen manuell eintragen; diese Auswahl und Quote bleiben unbestätigt.","No verified API player list. Enter the player name manually; this selection and quote remain unverified.");
 // Keep the shared native payload bridge in sync, but never allow a generic
 // football Ja/Nein value into a Cricket specialist preview.
 $("customSelectionName").value=selectionText();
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
 el.value=list[0]&&rank(list[0].id)?marketLabels[list[0].id]:"";emit(el);syncSpecialFields(true);
}
function updateMarketEvidenceLabels(){
 const qs=c.verifiedQuotes(selected,quoteScope()),ms=c.reportedMarkets(selected,quoteScope());
 for(const option of $("markt").options){const id=option.dataset.biCricketMarket,m=c.markets.find(x=>x.id===id);if(!m)continue;option.textContent=L(m.de,m.en)+(qs.some(q=>q.market===id)?" ✓":ms.some(q=>q.market===id)?L(" · Markt gemeldet"," · Market reported"):L(" · manuelle Vorschau"," · manual preview"))}
}
function applyFixture(f){
 if(!active||!c.isUpcoming(f)||!fixtures.some(x=>key(x)===key(f)))return;
 selected=f;clearReference();setFocusStatus();const d=berlinParts(f.start);
 const meta={manual_event_id:"",api_event_id:f.id,sport_key:f.sport_key,api_sport_key:f.sport_key,api_commence_time:f.start,event_source:"ODDS_API_CRICKET",spielart:"Cricket",sportart:"Cricket",wettbewerb:competition(f).label,home_team:f.home,away_team:f.away,spiel_datum:d.date,anpfiff:d.time};
 if(!window.__biUseManualEvent?.(meta)){status("Spielübernahme nicht verfügbar.","Match selection unavailable.");return}
 set("sportart","Cricket");set("referenceMode","api");marketOptions();
 $("marketFieldset").disabled=false;$("biCricketChosen").textContent=f.home+" – "+f.away+" · "+competition(f).label+" · "+fmt(f.start);
 $("biCricketChosen").classList.add("summary");$("biCricketChosen").scrollIntoView({block:"nearest"});
 renderCatalog();showQuotes();$("customerPreviewBtn")?.click();
}
function freshItems(){return selected?c.verifiedQuoteItems(selected,selection(),quoteScope()):[]}
function staleItems(){return selected?c.reportedReferenceItems(selected,selection(),quoteScope()):[]}
function selectedVerified(){return $("referenceMode")?.value==="api"&&activeQuote&&freshItems().some(x=>x.fingerprint===activeQuote.fingerprint)}
function useFresh(item){
 if(!active||!freshItems().some(x=>x.fingerprint===item.fingerprint))return;
 activeQuote=item;activeStale=null;if($("referenceMode")?.value!=="api")set("referenceMode","api"); // source mode clears native reference; restore exact quote afterward
 activeQuote=item;window.__biSetExternalReference?.({mode:"api",source_name:item.q.provider_name+" · "+item.q.country_code,bookmaker_key:item.q.provider_id,quote:item.o.price,link:"",last_update:item.q.updated_at});
 const picked=$("referencePicked");picked.classList.remove("hidden");picked.textContent=L("✓ Tippgeber-Referenz: ","✓ Reference odds: ")+item.q.provider_name+" · "+item.q.country_code+" · "+item.o.price.toFixed(2);renderBookmakerSelect(freshItems());$("customerPreviewBtn")?.click();
}
function useStale(item){
 if(!active||!item.fingerprint||!staleItems().some(x=>x.fingerprint===item.fingerprint))return;
 clearReference();set("referenceMode","own");activeStale=item;
 for(const [id,v] of [["manualSourceName",item.q.provider_name+" · "+item.q.country_code],["manualQuote",item.o.price]]){const el=$(id);el.value=String(v);emit(el,"input")}
 quoteStatus("Ältere Referenz übernommen – nicht bestätigt.","Older reference selected – unverified.");$("customerPreviewBtn")?.click();
}
function candidateRows(fresh,stale,history){
 const currentKeys=new Set([...fresh,...stale].map(x=>x.q.provider_id+"|"+x.q.country_code)),lastKeys=new Set(history.map(q=>q.provider_id+"|"+q.country_code));
 const seen=new Set(),filter=quoteScope(),now=Date.now(),rows=[];
 for(const q of providerCandidates){
  if(!q||q.registered_route!==true||!clean(q.provider_id)||!clean(q.provider_name)||!allowedCountries.includes(q.country_code)||!(Date.parse(q.route_valid_until)>now)||filter.provider&&String(q.provider_id)!==String(filter.provider)||filter.country&&q.country_code!==filter.country)continue;
  const key=q.provider_id+"|"+q.country_code;if(seen.has(key)||currentKeys.has(key)||lastKeys.has(key))continue;
  seen.add(key);rows.push(q);
 }
 return rows.sort((a,b)=>a.provider_name.localeCompare(b.provider_name)||a.country_code.localeCompare(b.country_code));
}
function renderBookmakerSelect(fresh){
 const wrap=$("biCricketBookmakerWrap"),el=$("biCricketBookmaker"),note=$("biCricketBookmakerNote");if(!wrap)return;
 wrap.hidden=!active;
 const automatic=$("referenceMode")?.value==="api",selectedKey=selectedVerified()?activeQuote.fingerprint:"";
 const signature=JSON.stringify([key(selected),selection(),automatic,fresh.map(x=>x.fingerprint),selectedKey,L("de","en")]);
 if(signature!==bookmakerSignature){
  bookmakerSignature=signature;
  const placeholder=!automatic?L("Für API-Auswahl zurückschalten","Switch back to API for choices"):!selectionReady()?L("Markt und Auswahl festlegen","Choose market and selection"):fresh.length?L("Konkreten Buchmacher auswählen","Select bookmaker"):L("Keine bestätigte Quote","No verified odds");
  el.replaceChildren(opt("",placeholder),...fresh.map(item=>{const node=opt(item.fingerprint,item.q.provider_name+" · "+item.q.country_code+" · "+item.o.price.toFixed(2));node.dataset.cricketQuote="fresh";return node}));
  el.value=automatic?selectedKey:"";el.disabled=!automatic||!selectionReady()||!fresh.length;
 }
 note.textContent=!automatic?L("Eigene Originalquelle und Quote manuell eingeben; API-Auswahl bleibt verfügbar, soweit bestätigt.","Enter your own original source and odds manually; API choices remain available when verified."):!selectionReady()?L("Zuerst die konkrete Auswahl festlegen.","Choose the exact outcome first."):fresh.length?L("Nur Buchmacher mit aktuell bestätigter Quote für genau diese Auswahl.","Only bookmakers with currently verified odds for this exact outcome."):L("Keine aktuell bestätigte Quote für dieses Spiel, diesen Markt und diese Auswahl. Eigene Originalquote nur verwenden, wenn sie dir tatsächlich vorliegt.","No currently verified odds for this match, market and outcome. Enter your own original odds only if you actually have them.");
}
function showQuotes(){
 if(!active)return;
 const box=$("oddsResults");if(!box)return;
 box.replaceChildren();const fresh=freshItems(),stale=staleItems();
 if(selected)updateMarketEvidenceLabels();
 if(focusPositive&&(!fresh.length||$("referenceMode")?.value!=="api"))setFocusStatus("Bestätigte Quote nicht mehr aktuell für diese Auswahl.","Verified odds no longer current for this selection.");
 if(activeQuote&&!selectedVerified())clearReference();
 renderBookmakerSelect(fresh);
 const old=selected?c.historicalMarkets(selected,quoteScope()).filter(q=>q.market===market()):[];
 const candidates=selected?candidateRows(fresh,stale,old):[];
 const candidateWrap=$("biCricketCandidates"),candidateList=$("biCricketCandidateList");candidateWrap.hidden=!candidates.length;candidateList.replaceChildren();
 $("biCricketCandidateTitle").textContent=L("Weitere freigegebene Anbieter: ","Other approved bookmakers: ")+candidates.length+L(" · keine bestätigte Quote"," · no verified odds");
 $("biCricketCandidateStatus").textContent=selected&&candidateStatus==="unavailable"?L("Die Übersicht registrierter Anbieter konnte nicht geladen werden.","The registered bookmaker list could not be loaded."):"";
 for(const q of candidates){const li=document.createElement("li");li.textContent=q.provider_name+" · "+q.country_code+" · "+(q.cricket_source_candidate===true?L("allgemeine API-Anbindung; keine bestätigte Quote für diese Auswahl","general API connection; no verified odds for this outcome"):L("nur allgemeine Anbindung, Cricket nicht bestätigt","general connection only; Cricket not verified"));candidateList.append(li);}
 if($("oddsBtn"))$("oddsBtn").disabled=loading||!selected||!market()||!selectionReady()||$("referenceMode")?.value!=="api";
 if(!selected)return;
 if($("referenceMode")?.value!=="api")return;
 box.classList.remove("hidden");
 quoteStatus(!market()||!selectionReady()?"Markt und konkrete Auswahl festlegen.":fresh.length?"Frische Originalquoten – Buchmacher oben auswählen.":stale.length?"Markt gemeldet, keine aktuelle bestätigte Quote.":playerMarket(market())||market()==="runouts_total"?"Dieser Spezialmarkt hat derzeit keine bestätigte API-Quote.":"Keine verifizierte Quote. Eigene Quelle möglich; Vorschau auch ohne Quote.",!market()||!selectionReady()?"Choose market and exact outcome.":fresh.length?"Fresh original odds – select bookmaker above.":stale.length?"Market reported, no current verified odds.":playerMarket(market())||market()==="runouts_total"?"This specialist market currently has no verified API odds.":"No verified odds. Manual source possible; preview also works without odds.");
 for(const item of stale){
  const b=document.createElement("button");b.type="button";b.className="btn secondary bi-cricket-quote";b.disabled=!item.o||!item.fingerprint;b.dataset.cricketQuote="reference";
  b.textContent=item.q.provider_name+" · "+item.q.country_code+" · "+(item.o?item.o.price.toFixed(2):L("Nur Markt","Market only"))+L(" · Referenz unbestätigt"," · unverified reference");
  b.title=L("API geprüft: ","API checked: ")+fmt(item.q.checked_at||item.q.updated_at)+" · "+L("Preis geändert: ","Price changed: ")+fmt(item.q.updated_at);
  b.addEventListener("click",()=>useStale(item));box.append(b);
 }
 if(old.length){const p=document.createElement("p");p.textContent=L("Letzter Nachweis, nicht aktuell: ","Last evidence, not current: ")+infoNames(old);box.append(p);}
}
function decoratePreview(p){
 const f=selected;const verified=selectedVerified(),scopeNow=quoteScope(),status=verified?"CRICKET_EXACT_QUOTE_VERIFIED":f&&c.reportedMarkets(f,scopeNow).some(q=>q.market===market())?"CRICKET_MARKET_REPORTED":"CRICKET_REFERENCE_UNVERIFIED";
 Object.assign(p,{sportart:"Cricket",spielart:"Cricket",event_source:"ODDS_API_CRICKET",api_sport_key:f?.sport_key||"",api_event_id:f?.id||"",api_commence_time:f?.start||"",odds_api_status:status,premium_quote_ready:"NEIN",status:"VORSCHAU",published_to_live:"NEIN",live_alarm:"NEIN",live_alert_id:"",live_zielgruppe:"",kombi:"NEIN"});
 if(!verified&&($("referenceMode")?.value==="api"||!(Number(p.reference_quote)>1)))Object.assign(p,{quote:"",reference_quote:"",reference_source_name:"",reference_bookmaker_key:"",reference_last_update:"",manuelle_quote:"",quote_klasse:""});
 const x=selection();if(playerMarket(x.market)||x.market==="runouts_total"){
  const label=selectionText(),identity=selectionReady()?c.outcomeIdentity(x.market,x):null;
  Object.assign(p,{tipp:label,selection_label:label,selection_key:identity||(label&&playerMarket(x.market)?"manual_unverified":""),api_selection_key:identity||"",line:x.market==="runouts_total"&&identity?String(Number(x.line)):"",api_line:x.market==="runouts_total"&&identity?String(Number(x.line)):"",cricket_player_id:x.player_id||"",cricket_team:x.team||"",cricket_selection_mode:identity?(x.market==="runouts_total"?"exact_line":"stable_identity"):"manual_unverified"});
 }
 if(activeStale&&$("referenceMode")?.value==="own"&&Number($("manualQuote")?.value)===activeStale.o.price&&$("manualSourceName")?.value===activeStale.q.provider_name+" · "+activeStale.q.country_code)p.reference_last_update=activeStale.q.updated_at;
 return p;
}
function enter(){
 if(active||!host)return;active=true;window.__biCricketPreviewOnly=true;document.body.classList.add("bi-cricket-active");host.hidden=false;
 originalMarket=$("markt").innerHTML;originalReference=$("referenceMode").value;originalLine=Object.fromEntries(["step","min","placeholder"].map(k=>[k,$("line").getAttribute(k)]));
 set("sportart","Cricket");window.__biCricketDisableAlarm?.(); // force the shared alarm state off before hiding controls
 for(const id of ["liveAlarmToggle","addComboLeg"])disabled($(id));
 clearSelected();$("markt").replaceChildren(opt("",L("Zuerst Begegnung auswählen","Select a match first")));$("saveBtn").disabled=true;
 if($("biCricketGuard"))$("biCricketGuard").hidden=false;
 fixtures=[];allowedCountries=[];providerCandidates=[];candidateStatus="";bookmakerSignature="";fillFilters();renderCatalog();load();expiryTimer=setInterval(()=>{if(!active)return;if(selected&&!c.isUpcoming(selected)){clearSelected();$("customerPreviewBtn")?.click()}renderCatalog();if(activeQuote&&!selectedVerified()){clearReference();$("customerPreviewBtn")?.click()}if(selected)showQuotes()},15000);
}
function leave(){
 if(!active)return;seq++;clearInterval(expiryTimer);clearSelected();active=false;loading=false;window.__biCricketPreviewOnly=false;document.body.classList.remove("bi-cricket-active");host.hidden=true;
 for(const [el,state] of locked)el.disabled=state;locked=[];if(originalLine)for(const k of ["step","min","placeholder"]){if(originalLine[k]===null)$("line").removeAttribute(k);else $("line").setAttribute(k,originalLine[k]);}originalLine=null,focusPositive=false;
 $("biCricketBookmakerWrap").hidden=true;$("biCricketSpecialFields").hidden=true;resetSpecialFields();
 if(originalMarket!=null)$("markt").innerHTML=originalMarket;$("markt").value="";emit($("markt"));
 set("sportart","Fussball");set("referenceMode",originalReference||"api");$("biCricketGuard").hidden=true; $("saveBtn").textContent=L("🚀 Tipp veröffentlichen","🚀 Publish prediction");$("biCricketRefresh").disabled=false;
}
function mount(panel){
 host=panel;const style=document.createElement("style");style.textContent=".bi-cricket-active #customSelectionWrap{display:none!important}#biCricketBookmakerWrap[hidden],#biCricketBookmakerWrap [hidden],#biCricketSpecialFields[hidden],#biCricketSpecialFields [hidden]{display:none!important}#biCricketBookmakerNote,#biCricketSpecialNote{font-size:13px;color:#b9d8e8;line-height:1.4}#biCricketCandidates{margin-top:8px}#biCricketCandidates ul{max-height:180px;overflow:auto;padding-left:20px}#biCricketCandidates li{margin:5px 0;color:#cfe7f2;font-size:13px}.bi-cricket-active #biManualGameWrap,.bi-cricket-active #lookupBtn,.bi-cricket-active #comboSection,.bi-cricket-active #liveAlarmSection,.bi-cricket-active #biCommunityAlertNotice{display:none!important}#biCricketPanel[hidden],#biCricketPanel [hidden]{display:none!important}#biCricketPanel{padding-top:16px;margin-top:12px;border-top:1px solid #31566a}.bi-cricket-fixtures{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:9px}.bi-cricket-fixture{background:#0c3042;border:1px solid #337084;border-radius:12px;padding:12px;color:#e8f6ff;text-align:left;cursor:pointer}.bi-cricket-fixture strong,.bi-cricket-fixture small{display:block;margin-bottom:4px}.bi-cricket-fixture[aria-pressed=true]{outline:2px solid #49d6b6;background:#104b50}.bi-cricket-quote{margin:4px}#biCricketGuard{border:1px solid #d3a756;padding:10px;border-radius:10px;color:#ffe1a6;margin-bottom:12px}";document.head.append(style);
 host.innerHTML='<h3>🏏 Cricket · '+L("Begegnung wählen","Select fixture")+'</h3><div id="biCricketCounts" class="summary"></div><p id="biCricketStatus" role="status"></p><button id="biCricketRefresh" type="button" class="btn secondary">↻ '+L("Aktualisieren","Refresh")+'</button><details><summary>'+L("Optionale Filter","Optional filters")+'</summary><div class="grid"><label>'+L("Buchmacher","Bookmaker")+'<select id="biCricketProvider"></select></label><label>'+L("Land","Country")+'<select id="biCricketCountry"></select></label><label>'+L("Wettbewerb","Competition")+'<select id="biCricketCompetition"></select></label></div></details><div id="biCricketFixtures" class="bi-cricket-fixtures"></div><details id="biCricketHistory" hidden><summary id="biCricketHistoryTitle"></summary><p>'+L("Nur Spielplandaten oder abgelaufene Nachweise; aktuelle Verfügbarkeit nicht bestätigt.","Schedule data or expired evidence only; current availability is not confirmed.")+'</p><div id="biCricketOthers" class="bi-cricket-fixtures"></div></details><div id="biCricketChosen" class="summary"></div><small id="biCricketCoverage"></small>';
 const special=document.createElement("div");special.id="biCricketSpecialFields";special.hidden=true;
 special.innerHTML='<div id="biCricketTeamWrap"><label for="biCricketTeam">'+L("Team","Team")+'</label><select id="biCricketTeam"></select></div><div id="biCricketPlayerWrap"><label for="biCricketPlayer">'+L("Spieler (gelieferte ID)","Player (supplied ID)")+'</label><select id="biCricketPlayer"></select></div><div id="biCricketManualPlayerWrap"><label for="biCricketManualPlayer">'+L("Spielername – manuell","Player name – manual")+'</label><input id="biCricketManualPlayer" type="text" maxlength="120" autocomplete="off" placeholder="'+L("Spielername eingeben","Enter player name")+'"></div><small id="biCricketSpecialNote"></small>';
 $("customSelectionWrap").insertAdjacentElement("afterend",special);
 const bookmaker=document.createElement("div");bookmaker.id="biCricketBookmakerWrap";bookmaker.hidden=true;
 bookmaker.innerHTML='<label for="biCricketBookmaker">'+L("Konkreter Buchmacher der Tippgeber-Quote","Bookmaker for reference odds")+'</label><select id="biCricketBookmaker" disabled><option value="">'+L("Zuerst Markt und Auswahl","Choose market and selection first")+'</option></select><p id="biCricketBookmakerNote" role="status"></p><p id="biCricketFocusStatus" role="status"></p><p id="biCricketCandidateStatus" role="status"></p><details id="biCricketCandidates" hidden><summary id="biCricketCandidateTitle"></summary><p>'+L("Nur registrierte regionale Datenquellen – kein Nachweis für dieses Spiel, diesen Markt oder diese Auswahl.","Registered regional data sources only – not evidence for this match, market or outcome.")+'</p><ul id="biCricketCandidateList"></ul></details>';
 $("referenceMode").parentElement.insertAdjacentElement("afterend",bookmaker);
 const guard=document.createElement("p");guard.id="biCricketGuard";guard.hidden=true;guard.textContent=L("Cricket · interne Vorschau. Veröffentlichung, Übungsspeicherung, Kombi und Live-Alarm sind bis zur Freigabe gesperrt.","Cricket · internal preview. Publishing, practice saving, combos and live alerts are disabled until approval.");$("saveBtn").parentElement.insertAdjacentElement("beforebegin",guard);
 $("biCricketRefresh").addEventListener("click",()=>load());for(const id of ["biCricketProvider","biCricketCountry","biCricketCompetition"])$(id).addEventListener("change",()=>{if(selected){setFocusStatus();clearReference();if(scope().sportKey&&selected.sport_key!==scope().sportKey)clearSelected();else showQuotes();$("customerPreviewBtn")?.click()}renderCatalog()});
 for(const id of ["markt","selection","line"]){const el=$(id);el?.addEventListener(id==="line"?"input":"change",()=>{if(active){clearReference();setFocusStatus();if(id==="markt")syncSpecialFields(true);showQuotes();$("customerPreviewBtn")?.click()}})}
 $("biCricketTeam").addEventListener("change",()=>{if(active){$("biCricketPlayer").value="";$("biCricketManualPlayer").value="";clearReference();setFocusStatus();syncSpecialFields();showQuotes();$("customerPreviewBtn")?.click()}});
 $("biCricketPlayer").addEventListener("change",()=>{if(active){clearReference();setFocusStatus();syncSpecialFields();showQuotes();$("customerPreviewBtn")?.click()}});
 $("biCricketManualPlayer").addEventListener("input",()=>{if(active){clearReference();setFocusStatus();$("customSelectionName").value=selectionText();showQuotes();$("customerPreviewBtn")?.click()}});
 $("biCricketBookmaker").addEventListener("change",()=>{if(active){const item=freshItems().find(x=>x.fingerprint===$("biCricketBookmaker").value);if(item)useFresh(item);else{clearReference();showQuotes();$("customerPreviewBtn")?.click()}}});
 $("referenceMode")?.addEventListener("change",()=>{if(active){setFocusStatus();activeQuote=null;activeStale=null;bookmakerSignature="";showQuotes()}});
 // Stop the football odds request; explicitly focus the same bounded Cricket catalogue.
 $("oddsBtn")?.addEventListener("click",e=>{if(active){e.preventDefault();e.stopImmediatePropagation();if(selected&&selectionReady()&&$("referenceMode")?.value==="api")load({focus:true});else showQuotes()}},true);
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

