(()=>{
'use strict';
const API='https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-football-admin';
const SESSION_KEY='betinsight_admin_session_v1';
const SPECIAL={
  '__BI_INTL_FRIENDLY__':{kind:'api',leagueId:10,label:'Freundschaftsspiel · Nationalmannschaften',manualType:'Freundschaftsspiel Nationalmannschaften',manualCompetition:'Internationales Freundschaftsspiel'},
  '__BI_INTL_QUALIFICATION__':{kind:'qualification',label:'Qualifikation · Nationalmannschaften',manualType:'Qualifikation',manualCompetition:'Qualifikation'},
  '__BI_INTL_OTHER__':{kind:'manual',label:'Länderspiel / Sonstiges',manualType:'Länderspiel',manualCompetition:'Länderspiel'}
};
const WOMEN_API='https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-women-fixtures';
const clean=v=>String(v||'').trim();
const norm=v=>clean(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let fixtures=[],mode=null,panel=null;
let extraRequest=0;
let pendingPropFixture=null;
function fixtureNotice(kind,name){
 const en=document.getElementById('bi-tipster-language')?.value==='en'||(!document.getElementById('bi-tipster-language')&&localStorage.getItem('bi.tipster.ui.language.v1')==='en');
 const words={empty:['Für diese Auswahl sind in den nächsten 100 Tagen keine bevorstehenden Spiele in der abgefragten Quelle verfügbar.','No upcoming fixtures are available from the queried source for this selection within the next 100 days.'],plan:['Unser API-Football-Tarif erlaubt keinen Abruf dieser Saison. Das bedeutet nicht, dass keine Spiele stattfinden.','Our API-Football plan does not allow access to this season. This does not mean there are no fixtures.'],manual:['Für diesen Wettbewerb ist keine feste Spielplan-API hinterlegt. Bitte Spiel manuell erfassen.','No dedicated fixtures API is configured for this competition. Please enter the match manually.'],quota:['Das API-Abfragelimit wurde erreicht. Bitte später erneut versuchen oder das Spiel manuell erfassen.','The API request limit has been reached. Please retry later or enter the match manually.'],error:['Der Spielplandienst ist derzeit nicht verfügbar. Bitte erneut versuchen oder das Spiel manuell erfassen.','The fixtures service is currently unavailable. Please retry or enter the match manually.']};
 const message=(words[kind]||words.error)[en?1:0];status(message,kind==='empty'?'':'error');window.alert((name?name+'\n\n':'')+message);
}
window.BetInsightFixtureNotice=function(kind,name){
 const en=document.getElementById('bi-tipster-language')?.value==='en'||(!document.getElementById('bi-tipster-language')&&localStorage.getItem('bi.tipster.ui.language.v1')==='en');
 const words={empty:['Für diese Auswahl sind aktuell keine bevorstehenden Spiele in der abgefragten API verfügbar.','There are currently no upcoming fixtures available from the queried API for this selection.'],error:['Der Spielplandienst ist momentan nicht verfügbar. Bitte erneut versuchen.','The fixtures service is currently unavailable. Please try again.'],manual:['Für diesen Wettbewerb ist keine Spielplan-API hinterlegt.','No fixtures API is configured for this competition.']};
 window.alert((name?name+'\n\n':'')+(words[kind]||words.error)[en?1:0]);
};
function failureKind(e){const m=String(e?.message||'');return /PLAN_RESTRICTED|free plans|access to this season/i.test(m)?'plan':/QUOTA_EXCEEDED|RATE_LIMIT|quota/i.test(m)?'quota':'error';}
const additions=Array.isArray(window.BetInsightAdditionalCompetitions)?window.BetInsightAdditionalCompetitions:[];
for(const row of additions){
  const key='__BI_EXTRA_'+row.key+'__';
  SPECIAL[key]={kind:(row.id||row.provider==='openligadb')?'api':'manual',leagueId:row.id,label:row.country+' · '+row.name,manualType:row.provider==='openligadb'?(row.sourceKey==='ol-dfbf'?'Pokalspiel':'Ligaspiel'):row.code==='INT'?'Vereins-Freundschaftsspiel':row.code==='EU'?'Qualifikation':'Ligaspiel',manualCompetition:row.country+' · '+row.name+(row.gender==='women'?' · Frauenfußball':''),additional:row,key};
}
function extraOptions(l){
  if(!additions.length||l.dataset.biExtraMounted==='1')return;
  l.dataset.biExtraMounted='1';
  const g=document.createElement('optgroup');g.label='Weitere Wettbewerbe · API-Football / manuell';g.dataset.biExtra='1';
  const existing=[...l.options].map(o=>norm(o.value+' '+o.textContent));
  const uniqueNative=new Set(['championship','league one','ekstraklasa','allsvenskan','superettan','eliteserien','liga profesional argentina']);
  for(const row of additions){
    const n=norm(row.name),country=norm(row.country);
    // Keep any native odds option; do not replace it with a fixture-only route.
    const native=existing.some(v=>!v.includes('__bi_')&&(v.includes(country)&&v.includes(n)||uniqueNative.has(n)&&v.includes(n)&&!v.includes("women")));
    if(native&&row.gender!=='women')continue;
    const opt=document.createElement('option');opt.value='__BI_EXTRA_'+row.key+'__';opt.dataset.biFootballGender=row.gender;opt.textContent=row.flag+' '+row.country+' · '+row.name+(row.id||row.provider==='openligadb'?'':' (manuell)');g.appendChild(opt);
  }
  if(g.children.length)l.appendChild(g);
}
function extraHeading(on){
  const h=panel?.querySelector('strong');if(h)h.textContent=on?(mode?.additional?.gender==='women'?'Frauenwettbewerbe':'Weitere Fußballwettbewerbe'):'🌍 Nationalmannschaften';
  for(const id of ['biIntlMHome','biIntlMAway']){
    const el=document.getElementById(id);if(!el)continue;
    if(on){el.removeAttribute('list');el.placeholder=id.endsWith('Home')?'Heimteam':'Auswärtsteam';}
    else{el.setAttribute('list','biIntlCountries');el.placeholder=id.endsWith('Home')?'z. B. Deutschland':'z. B. Frankreich';}
  }
  const s=document.getElementById('biIntlSearch');if(s)s.placeholder=on?'Mannschaft suchen':'z. B. Italien oder Frankreich';
}
function extraSeasonControl(on){
  let wrap=document.getElementById('biExtraSeasonWrap');
  if(!wrap){
    wrap=document.createElement('div');wrap.id='biExtraSeasonWrap';wrap.style.marginBottom='12px';
    const label=document.createElement('label');label.textContent='Saison (Startjahr)';label.htmlFor='biExtraSeason';
    const select=document.createElement('select');select.id='biExtraSeason';
    wrap.append(label,select);panel.insertBefore(wrap,document.getElementById('biIntlFixtureWrap'));
    select.addEventListener('change',()=>{if(mode?.additional&&(mode.leagueId||mode.competition||mode.additional.provider==='openligadb'))loadExtraFixtures()});
  }
  wrap.style.display=on?'':'none';
  if(on){
    const y=Number(berlinDate().slice(0,4));const sel=document.getElementById('biExtraSeason');
    sel.replaceChildren(...[y-1,y,y+1].map(n=>{const o=document.createElement('option');o.value=String(n);o.textContent=String(n);return o}));
    const m=Number(berlinDate().slice(5,7));sel.value=String(mode.additional.calendar||m>=7?y:y-1);
  }
}
// Shared server cache: only configured provider/competition pairs; no direct third-party browser calls.
const alternatives=Object.freeze({'af-197':['pitchapi','propline'],'af-494':['propline'],'af-89':['pitchapi','propline'],'af-283':['pitchapi'],'af-103':['pitchapi','propline'],'af-106':['pitchapi'],'af-113':['pitchapi','propline'],'af-128':['pitchapi','propline'],'af-344':['pitchapi'],'af-40':['pitchapi','propline'],'af-41':['pitchapi']});
const en=()=>document.getElementById('bi-tipster-language')?.value==='en'||(!document.getElementById('bi-tipster-language')&&localStorage.getItem('bi.tipster.ui.language.v1')==='en');
const providerLabel=p=>p==='PITCHAPI'?'PitchAPI':p==='PROPLINE'?'PropLine':p;
function coverageText(n,source){return en()?n+' upcoming fixtures returned by '+source+'. Coverage may be incomplete. Enter missing matches manually. Original odds must be entered manually.':n+' bevorstehende Spiele aus '+source+'. Spielplan möglicherweise unvollständig. Fehlende Spiele manuell ergänzen. Originalquote manuell erfassen.'}
async function tryAlternativeFixtures(active,year,request){
  const competition=active.competition||(active.leagueId===197?'soccer_greece_super_league':'af-'+active.leagueId);
  const providers=active.competition?['pitchapi','propline']:alternatives['af-'+active.leagueId]||[];
  for(const provider of providers){
    if(request!==extraRequest||mode!==active)return true;
    status(en()?'Loading alternative fixtures…':'Alternative Spielpläne werden geladen …');
    try{
      const d=await api({action:'alternative_fixtures',competition,provider,season:year});
      if(request!==extraRequest||mode!==active)return true;
      const wanted=provider.toUpperCase();
      const rows=(Array.isArray(d.fixtures)?d.fixtures:[]).filter(f=>f.provider===wanted&&f.status==='NS'&&/^(PITCH-m_[A-Za-z0-9]{1,50}|PROP-[A-Za-z0-9_-]{1,80})$/.test(String(f.fixture_id))&&clean(f.home_team)&&clean(f.away_team)&&norm(f.home_team)!==norm(f.away_team)&&Date.parse(f.date)>Date.now()&&Date.parse(f.date)<=Date.now()+100*86400000).map(f=>({...f,league_name:active.label}));
      if(!rows.length)continue;
      fixtures=rows;render();status(coverageText(rows.length,providerLabel(wanted))+(wanted==='PROPLINE'?(en()?' Dates and kickoff times must be checked.':' Datum und Anpfiff müssen überprüft werden.'):'') );return true;
    }catch(e){if(request!==extraRequest||mode!==active)return true;}
  }
  return false;
}
async function loadExtraFixtures(){
  const request=++extraRequest,active=mode;
  if(!active?.additional||(!active.leagueId&&!active.competition&&active.additional.provider!=='openligadb'))return;
  if(active.additional.gender==='women')return loadWomenFixtures(active,request);
  const seasonYear=Number(document.getElementById('biExtraSeason').value);
  const list=document.getElementById('biIntlFixture');
  fixtures=[];document.getElementById('biIntlFixtureWrap').style.display='';
  document.getElementById('biIntlManual').style.display='none';
  list.disabled=true;list.replaceChildren(new Option('Spiele werden geladen …',''));
  status('Aktuelle Spiele werden geladen · API-Football');
  if(await tryAlternativeFixtures(active,seasonYear,request))return;
  if(request!==extraRequest||mode!==active)return;
  if(active.competition){list.disabled=true;render();status(en()?'No alternative fixtures available. Enter missing matches manually.':'Keine alternativen Spielplandaten verfügbar. Fehlende Spiele manuell ergänzen.','error');return;}
  try{
    const d=await api({action:'fixtures',league_id:active.leagueId,season:seasonYear,from:berlinDate(),to:berlinDate(100)});
    if(request!==extraRequest||mode!==active)return;
    fixtures=(Array.isArray(d.fixtures)?d.fixtures:[]).filter(f=>Number(f.league_id)===active.leagueId&&f.fixture_id&&f.home_team&&f.away_team&&f.home_team!==f.away_team&&f.status==='NS'&&Date.parse(f.date)>Date.now());
    
    if(request!==extraRequest||mode!==active)return;
    render();
    if(fixtures.length)status(coverageText(fixtures.length,'API-Football'));
    else{list.disabled=true;fixtureNotice('empty',active.label);}
  }catch(e){
    if(request!==extraRequest||mode!==active)return;
    
    if(request!==extraRequest||mode!==active)return;
    list.replaceChildren(new Option('Keine Spiele geladen',''));
    list.disabled=true;const kind=failureKind(e);if(kind==='plan'){showManual();fixtureNotice(kind,active.label);status('Aktuelle Saison im kostenlosen API-Football-Tarif gesperrt. Bitte Spiel manuell erfassen.','error');}else fixtureNotice(kind,active.label);
  }
}
async function loadWomenFixtures(active,request){
  const key=active.additional.sourceKey||'af-'+active.leagueId;
  const seasonYear=Number(document.getElementById('biExtraSeason').value);
  const list=document.getElementById('biIntlFixture');
  fixtures=[];document.getElementById('biIntlFixtureWrap').style.display='';
  document.getElementById('biIntlManual').style.display='none';
  document.getElementById('biIntlSearch').value='';
  list.replaceChildren(new Option('Spiele werden geladen …',''));
  syncWomenConfirm();
  status('Spielplan wird geladen …');
  try{
    const r=await fetch(WOMEN_API,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',body:JSON.stringify({source_key:key,season:seasonYear,session_hash:await sessionHash()})});
    const d=await r.json();
    if(request!==extraRequest||mode!==active)return;
    if(!r.ok||!d.ok)throw new Error(d.error||'SOURCE_UNAVAILABLE');
    if(d.source_key!==key)throw new Error('INVALID_SOURCE_RESPONSE');
    fixtures=(Array.isArray(d.fixtures)?d.fixtures:[]).filter(f=>f.source_key===key&&f.fixture_id&&f.home_team&&f.away_team&&f.home_team!==f.away_team&&f.status==='NS'&&Date.parse(f.date)>Date.now()&&(active.additional.provider==='openligadb'?f.provider==='OPENLIGADB'&&/^OLDB-\d+$/.test(String(f.fixture_id)):f.provider==='API_FOOTBALL'&&Number(f.league_id)===active.leagueId));
    render();
    if(fixtures.length)status(active.additional.provider==='openligadb'?'Spielplan geladen · OpenLigaDB (ODbL 1.0). Originalquote manuell erfassen.':'Spielplan geladen · API-Football. Originalquote manuell erfassen.','ok');else fixtureNotice('empty',active.label);
  }catch(e){
    if(request!==extraRequest||mode!==active)return;
    list.replaceChildren(new Option('Keine Spiele geladen',''));
    syncWomenConfirm();
    list.disabled=true;const kind=failureKind(e);if(kind==='plan'){showManual();fixtureNotice(kind,active.label);status('Aktuelle Saison im kostenlosen API-Football-Tarif gesperrt. Bitte Spiel manuell erfassen.','error');}else fixtureNotice(kind,active.label);
  }
}
function syncWomenConfirm(){
  const b=document.getElementById('biIntlFixtureApply'),s=document.getElementById('biIntlFixture');
  if(!b||!s)return;
  b.hidden=mode?.additional?.gender!=='women';
  b.disabled=!fixtures.some(f=>String(f.fixture_id)===s.value&&Date.parse(f.date)>Date.now());
}
function finishWomenSelection(){
  if(mode?.additional?.gender!=='women')return;
  for(const id of ['biIntlFixtureWrap','biIntlManual','biExtraSeasonWrap']){const el=document.getElementById(id);if(el)el.style.display='none';}
  const b=document.getElementById('biIntlFixtureApply');if(b)b.disabled=true;
}
function renderExtra(){
  const s=document.getElementById('biIntlFixture'),q=norm(document.getElementById('biIntlSearch').value);
  const rows=fixtures.filter(f=>!q||norm(f.home_team+' '+f.away_team+' '+f.league_name).includes(q));
  s.replaceChildren(new Option(rows.length?'Bitte Spiel auswählen':'Kein passendes Spiel gefunden',''),...rows.map(f=>new Option((f.provider==='PROPLINE'?(en()?'Check kickoff · ':'Termin prüfen · '):display(f.date)+' · ')+f.home_team+' – '+f.away_team,String(f.fixture_id))));
  s.disabled=!rows.length;syncWomenConfirm();
}
function nextMarketStep(provider){
  const confirmed=document.getElementById('confirmedEvent'),field=document.getElementById('marketFieldset');
  if(!confirmed||!field)return;
  if(['PITCHAPI','PROPLINE','OPENLIGADB'].includes(provider)){
    const name=provider==='OPENLIGADB'?'OpenLigaDB':providerLabel(provider);
    const option=document.querySelector('#liga option[data-bi-manual-league="1"]');
    if(option)option.textContent=mode.label+' ('+name+')';
    if(confirmed.firstChild?.nodeType===3)confirmed.firstChild.textContent='✓ Spielplan bestätigt ('+name+'): ';
  }
  const next=document.createElement('button');
  next.id='biIntlNextMarket';next.type='button';
  const english=localStorage.getItem('bi.tipster.ui.language.v1')==='en';
  next.textContent=english?'Continue to market and odds →':'Weiter zu Markt und Quote →';
  next.style.cssText='display:block;margin-top:12px;padding:12px 20px;border:0;border-radius:999px;background:#16a8f5;color:#fff;font-weight:900;cursor:pointer';
  next.addEventListener('click',()=>{
    if(field.disabled){status(localStorage.getItem('bi.tipster.ui.language.v1')==='en'?'Market entry is locked. Please reselect the match.':'Markteingabe gesperrt. Bitte Spiel erneut auswählen.','error');return;}
    field.scrollIntoView({block:'start',behavior:'smooth'});
    const market=document.getElementById('markt');if(market&&!market.disabled)market.focus({preventScroll:true});
  });
  document.getElementById('biIntlNextMarket')?.remove();
  confirmed.append(next);
}
function useExtraFixture(f){
  if(!mode?.additional||!fixtures.includes(f)||Date.parse(f.date)<=Date.now())return;
  const p=parts(f.date);
  if(f.provider==='PROPLINE'){
    showManual();pendingPropFixture=f;
    document.getElementById('biIntlMHome').value=clean(f.home_team);
    document.getElementById('biIntlMAway').value=clean(f.away_team);
    document.getElementById('biIntlMDate').value=p.date;
    document.getElementById('biIntlMTime').value='';
    status(en()?'PropLine match imported. Check the official date and enter the confirmed kickoff time before using this match.':'PropLine-Spiel übernommen. Offizielles Spieldatum prüfen und bestätigte Anpfiffzeit eintragen, erst dann das Spiel übernehmen.','error');
    return;
  }
  const openliga=f.provider==='OPENLIGADB';
  const external=['PITCHAPI','PROPLINE'].includes(f.provider)||openliga;
  const meta={additional_competition:true,football_gender:mode.additional.gender,spielart:mode.manualType,wettbewerb:mode.manualCompetition,home_team:clean(f.home_team),away_team:clean(f.away_team),spiel_datum:p.date,anpfiff:p.time,manual_event_id:external?String(f.fixture_id):'API-FOOTBALL-'+f.fixture_id,event_source:external?'MANUAL':'API_FOOTBALL',api_event_id:external?'':String(f.fixture_id),api_commence_time:clean(f.date),sport_key:external?'MANUAL':'API_FOOTBALL'};
  if(typeof window.__biUseManualEvent!=='function'){status('Spielübernahme nicht verfügbar.','error');return}
  ++extraRequest;window.__biUseManualEvent(meta);panel.style.display='';specialUi(true);finishWomenSelection();nextMarketStep(f.provider||'API_FOOTBALL');
  status(openliga?'✓ Spiel von OpenLigaDB übernommen (ODbL 1.0) · Originalquote manuell erfassen.':external?(en()?'✓ Match imported from ':'✓ Spiel übernommen von ')+providerLabel(f.provider)+(en()?' · enter original odds manually.':' · Originalquote manuell erfassen.'):'✓ Spiel übernommen · Originalquote beim Buchmacher prüfen und manuell erfassen.','ok');
}
function useExtraManual(){
  const read=id=>clean(document.getElementById(id)?.value);
  const home=read('biIntlMHome'),away=read('biIntlMAway'),date=read('biIntlMDate'),time=read('biIntlMTime'),comp=document.getElementById('biIntlMComp').dataset.biCanonicalCompetition||read('biIntlMComp');
  const p=parts(new Date().toISOString());
  if(!home||!away||!date||!time||!comp||norm(home)===norm(away)||date+'T'+time<=p.date+'T'+p.time){status('Bitte unterschiedliche Mannschaften, Wettbewerb und einen zukünftigen Anpfiff eingeben.','error');return}
  if(typeof window.__biUseManualEvent!=='function'){status('Spielübernahme nicht verfügbar.','error');return}
  ++extraRequest;
  window.__biUseManualEvent({additional_competition:true,football_gender:mode.additional.gender,spielart:mode.manualType,wettbewerb:mode.additional.gender==='women'&&!/Frauenfußball$/i.test(comp)?comp+' · Frauenfußball':comp,home_team:home,away_team:away,spiel_datum:date,anpfiff:time,manual_event_id:pendingPropFixture&&norm(pendingPropFixture.home_team)===norm(home)&&norm(pendingPropFixture.away_team)===norm(away)?String(pendingPropFixture.fixture_id):'BI-MANUAL-'+Date.now(),event_source:'MANUAL',sport_key:'MANUAL'});
  pendingPropFixture=null;panel.style.display='';specialUi(true);finishWomenSelection();nextMarketStep('MANUAL');status('✓ Manuelles Spiel übernommen · Originalquote manuell erfassen.','ok');
}

const codes=('AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GH GI GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NU NZ OM PA PE PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW').split(' ');
const deDN=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames(['de'],{type:'region'}):null;
const enDN=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames(['en'],{type:'region'}):null;
const countries=[...new Set(codes.map(c=>deDN?deDN.of(c):c).filter(Boolean).concat(['England','Schottland','Wales','Nordirland','Kosovo']))].sort((a,b)=>a.localeCompare(b,'de'));
const e2d=new Map();
codes.forEach(c=>{const en=enDN?enDN.of(c):'',de=deDN?deDN.of(c):'';if(en&&de)e2d.set(norm(en),de)});
[['Republic of Ireland','Irland'],['Czech Republic','Tschechien'],['Czechia','Tschechien'],['Turkey','Türkei'],['Türkiye','Türkei'],['North Macedonia','Nordmazedonien'],['Faroe Islands','Färöer'],['United States','USA'],['South Korea','Südkorea'],['Korea Republic','Südkorea'],['Ivory Coast','Elfenbeinküste'],['Cape Verde','Kap Verde']].forEach(([a,b])=>e2d.set(norm(a),b));
const german=name=>e2d.get(norm(name))||clean(name);

function token(){try{const s=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'{}');return clean(s.token)}catch(e){return''}}
async function sessionHash(){const t=token();if(!t)throw new Error('Admin-Sitzung fehlt.');const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')}
async function api(payload){
  const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',body:JSON.stringify({...payload,session_hash:await sessionHash()})});
  const raw=await r.text();let d={};try{d=raw?JSON.parse(raw):{}}catch(e){}
  if(!r.ok||d.ok!==true)throw new Error(d.message||d.error||('API-Fehler '+r.status));return d;
}
function berlinDate(add=0){const d=new Date(Date.now()+add*86400000),p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d),o=Object.fromEntries(p.map(x=>[x.type,x.value]));return o.year+'-'+o.month+'-'+o.day}
function season(){return Number(berlinDate().slice(0,4))}
function parts(iso){const d=new Date(iso),dp=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value])),tp=Object.fromEntries(new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(d).map(x=>[x.type,x.value]));return{date:dp.year+'-'+dp.month+'-'+dp.day,time:tp.hour+':'+tp.minute}}
function display(iso){try{return new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(iso))}catch(e){return iso}}
function status(msg,type=''){const el=document.getElementById('biIntlStatus');if(!el)return;el.textContent=msg;el.style.color=type==='error'?'#ff9da3':type==='ok'?'#7dffb2':'#ffcf75'}
function specialUi(on){const m=document.getElementById('biManualGameWrap');if(m)m.style.display=on?'none':'';const b=document.getElementById('lookupBtn');if(b)b.style.display=on?'none':'';if(on){const s=document.getElementById('leagueStatus');if(s){s.textContent='';s.className='status'}}}
function countriesList(){if(document.getElementById('biIntlCountries'))return;const d=document.createElement('datalist');d.id='biIntlCountries';d.innerHTML=countries.map(n=>'<option value="'+n.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"></option>').join('');document.body.appendChild(d)}
function clearTop(){const h=document.getElementById('homeTeam'),a=document.getElementById('awayTeam'),d=document.getElementById('spielDatum'),t=document.getElementById('anpfiff');if(h){h.innerHTML='<option value="">Spiel oben auswählen</option>';h.disabled=true}if(a){a.innerHTML='<option value="">Spiel oben auswählen</option>';a.disabled=true}if(d)d.value='';if(t)t.value='';const c=document.getElementById('confirmedEvent');if(c)c.classList.add('hidden');const mf=document.getElementById('marketFieldset');if(mf)mf.disabled=true}

function mount(){
 if((panel=document.getElementById('biIntlTopPanel')))return;
 const home=document.getElementById('homeTeam'),cell=home&&home.closest('div'),grid=cell&&cell.parentElement;if(!grid)return;
 countriesList();panel=document.createElement('div');panel.id='biIntlTopPanel';panel.style.cssText='display:none;grid-column:1/-1;margin:2px 0 8px;padding:16px;border:1px solid rgba(0,218,255,.38);border-radius:15px;background:rgba(4,31,44,.72)';
 panel.innerHTML='<div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><div><strong style="font-size:16px">🌍 Nationalmannschaften</strong><div style="font-size:12px;color:#9fc7d8;margin-top:4px">Spiele werden direkt hier oben geladen.</div></div><button id="biIntlReset" type="button" style="border:1px solid rgba(0,218,255,.35);background:transparent;color:#d8eef8;border-radius:999px;padding:9px 14px;font-weight:800;cursor:pointer">Andere Liga / Wettbewerb</button></div>'+
 '<div id="biIntlCompWrap" style="display:none;margin-bottom:12px"><label style="display:block;margin-bottom:6px;font-weight:800">Qualifikations-Wettbewerb</label><select id="biIntlComp"><option>Wird geladen …</option></select></div>'+
 '<div id="biIntlFixtureWrap" style="display:none"><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px"><div><label style="display:block;margin-bottom:6px;font-weight:800">Mannschaft suchen</label><input id="biIntlSearch" placeholder="z. B. Italien oder Frankreich"></div><div><label style="display:block;margin-bottom:6px;font-weight:800">Spiel auswählen</label><select id="biIntlFixture"><option>Spiele werden geladen …</option></select></div></div><button id="biIntlFixtureApply" type="button" hidden disabled style="margin-top:12px;padding:12px 20px;border:0;border-radius:999px;background:#16a8f5;color:#fff;font-weight:900;cursor:pointer">Dieses Spiel verwenden</button><button id="biIntlManualToggle" type="button" style="margin-top:10px;border:0;background:transparent;color:#8fdcff;text-decoration:underline;cursor:pointer;padding:4px 0">Spiel nicht dabei? Hier oben manuell eintragen</button></div>'+
 '<div id="biIntlManual" style="display:none"><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px"><div><label style="display:block;margin-bottom:6px;font-weight:800">Wettbewerb / Bezeichnung *</label><input id="biIntlMComp"></div><div><label style="display:block;margin-bottom:6px;font-weight:800">Heimteam / Land *</label><input id="biIntlMHome" list="biIntlCountries" placeholder="z. B. Deutschland"></div><div><label style="display:block;margin-bottom:6px;font-weight:800">Auswärtsteam / Land *</label><input id="biIntlMAway" list="biIntlCountries" placeholder="z. B. Frankreich"></div><div><label style="display:block;margin-bottom:6px;font-weight:800">Spieldatum *</label><input id="biIntlMDate" type="date"></div><div><label style="display:block;margin-bottom:6px;font-weight:800">Anpfiff (Deutschland) *</label><input id="biIntlMTime" type="time"></div><div style="display:flex;align-items:end"><button id="biIntlMApply" type="button" style="width:100%;padding:12px 16px;border:0;border-radius:999px;background:#16a8f5;color:#fff;font-weight:900;cursor:pointer">✓ Spiel übernehmen</button></div></div></div>'+
 '<div id="biIntlStatus" style="min-height:18px;margin-top:10px;font-size:13px;color:#ffcf75"></div>';
 const credit=document.createElement('a');credit.id='biWomenSourceCredit';credit.href='https://www.openligadb.de/';credit.target='_blank';credit.rel='noopener noreferrer';credit.textContent='OpenLigaDB · ODbL 1.0';credit.style.cssText='color:#8ed8ff;font-size:12px;display:inline-block;margin-top:8px';credit.hidden=true;credit.style.removeProperty('display');panel.append(credit);
 grid.insertBefore(panel,cell);
 document.getElementById('biIntlSearch').addEventListener('input',render);
 document.getElementById('biIntlFixture').addEventListener('change',()=>{if(mode?.additional?.gender==='women'){syncWomenConfirm();return}const f=fixtures.find(x=>String(x.fixture_id)===clean(document.getElementById('biIntlFixture').value));if(f)useFixture(f)});
 document.getElementById('biIntlFixtureApply').addEventListener('click',()=>{if(mode?.additional?.gender!=='women')return;const f=fixtures.find(x=>String(x.fixture_id)===clean(document.getElementById('biIntlFixture').value));if(f)useFixture(f)});
 document.getElementById('biIntlComp').addEventListener('change',async()=>{const s=document.getElementById('biIntlComp'),id=Number(s.value||0);if(id)await loadFixtures(id,clean(s.options[s.selectedIndex].textContent))});
 document.getElementById('biIntlManualToggle').addEventListener('click',showManual);
 document.getElementById('biIntlMApply').addEventListener('click',useManual);
 document.getElementById('biIntlReset').addEventListener('click',()=>{if(typeof window.__biClearManualEvent==='function')window.__biClearManualEvent();fixtures=[];pendingPropFixture=null;++extraRequest;mode=null;panel.style.display='none';specialUi(false);const l=document.getElementById('liga');if(l){l.disabled=false;l.value='';l.focus()}});
}
function render(){if(mode?.additional)return renderExtra();const s=document.getElementById('biIntlFixture'),q=norm(document.getElementById('biIntlSearch').value),rows=fixtures.filter(f=>!q||[f.home_team,f.away_team,german(f.home_team),german(f.away_team),f.league_name].map(norm).join(' ').includes(q));s.innerHTML='<option value="">Bitte Spiel auswählen</option>'+rows.map(f=>'<option value="'+f.fixture_id+'">'+(display(f.date)+' · '+german(f.home_team)+' – '+german(f.away_team)).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</option>').join('');if(!rows.length)s.innerHTML='<option value="">Kein passendes Spiel gefunden</option>';s.disabled=!rows.length}
function showManual(){pendingPropFixture=null;if(mode?.additional){++extraRequest;fixtures=[];document.getElementById('biExtraSeasonWrap').style.display='none';}document.getElementById('biIntlFixtureWrap').style.display='none';document.getElementById('biIntlCompWrap').style.display='none';document.getElementById('biIntlManual').style.display='';const c=document.getElementById('biIntlMComp');if(c&&!c.value&&mode?.additional?.gender!=='women')c.value=mode?.manualCompetition||'Länderspiel';status('Spiel hier oben manuell ergänzen.')}
async function loadFixtures(id,name){const active=mode,request=extraRequest;document.getElementById('biIntlFixtureWrap').style.display='';document.getElementById('biIntlManual').style.display='none';document.getElementById('biIntlSearch').value='';document.getElementById('biIntlFixture').innerHTML='<option>Spiele werden geladen …</option>';status('Aktuelle Spiele werden aus API-Football geladen …');try{const d=await api({action:'fixtures',league_id:id,season:season(),from:berlinDate(),to:berlinDate(100)});if(mode!==active||request!==extraRequest)return;fixtures=Array.isArray(d.fixtures)?d.fixtures:[];render();if(fixtures.length)status(fixtures.length+' kommende Spiele geladen · API-Football','ok');else{document.getElementById('biIntlFixture').disabled=true;fixtureNotice('empty',name)}}catch(e){if(mode!==active||request!==extraRequest)return;document.getElementById('biIntlFixture').disabled=true;fixtureNotice(failureKind(e),name)}}
async function loadQual(){const active=mode,request=extraRequest;document.getElementById('biIntlCompWrap').style.display='';document.getElementById('biIntlFixtureWrap').style.display='none';document.getElementById('biIntlManual').style.display='none';const s=document.getElementById('biIntlComp');s.innerHTML='<option>Qualifikationen werden geladen …</option>';status('Qualifikations-Wettbewerbe werden geladen …');try{const d=await api({action:'leagues_search',search:'Qualification',season:season()}),ls=(Array.isArray(d.leagues)?d.leagues:[]).filter(x=>/qualif/i.test(clean(x.name))&&!/\b(women|womens|frauen|female|feminine|femenina)\b/i.test(clean(x.name)));if(mode!==active||request!==extraRequest)return;s.innerHTML='<option value="">Bitte Qualifikation auswählen</option>'+ls.map(x=>'<option value="'+x.league_id+'">'+(clean(x.name)+(x.country?' · '+clean(x.country):'')).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</option>').join('');if(ls.length)status(ls.length+' Qualifikations-Wettbewerbe gefunden.','ok');else{status('Keine Qualifikation in der API gefunden. Manuelle Eingabe ist möglich.','error');showManual()}}catch(e){if(mode!==active||request!==extraRequest)return;showManual();fixtureNotice(failureKind(e),active?.label)}}
function useFixture(f){if(mode?.additional)return useExtraFixture(f);const p=parts(f.date),meta={spielart:mode?.manualType||'Länderspiel',wettbewerb:clean(f.league_name)||mode?.label||'Länderspiel',home_team:german(f.home_team),away_team:german(f.away_team),spiel_datum:p.date,anpfiff:p.time,manual_event_id:'API-FOOTBALL-'+f.fixture_id,event_source:'API_FOOTBALL',api_event_id:String(f.fixture_id),api_commence_time:clean(f.date),sport_key:'API_FOOTBALL'};if(typeof window.__biUseManualEvent!=='function'){status('Spiel konnte nicht übernommen werden.','error');return}window.__biUseManualEvent(meta);panel.style.display='';specialUi(true);const c=document.getElementById('confirmedEvent');if(c)c.innerHTML='✓ API-Spiel bestätigt: <strong>'+german(f.home_team)+' – '+german(f.away_team)+'</strong><br>'+clean(f.league_name)+' · '+display(f.date);status('✓ '+german(f.home_team)+' – '+german(f.away_team)+' übernommen · API-Football','ok')}
function useManual(){if(mode?.additional)return useExtraManual();const comp=clean(document.getElementById('biIntlMComp').value),home=clean(document.getElementById('biIntlMHome').value),away=clean(document.getElementById('biIntlMAway').value),date=clean(document.getElementById('biIntlMDate').value),time=clean(document.getElementById('biIntlMTime').value);if(!comp||!home||!away||!date||!time){status('Bitte alle Pflichtfelder ausfüllen.','error');return}if(norm(home)===norm(away)){status('Heim- und Auswärtsteam dürfen nicht identisch sein.','error');return}const meta={spielart:mode?.manualType||'Länderspiel',wettbewerb:comp,home_team:home,away_team:away,spiel_datum:date,anpfiff:time,manual_event_id:'BI-MANUAL-'+Date.now(),event_source:'MANUAL',sport_key:'MANUAL'};if(typeof window.__biUseManualEvent!=='function'){status('Spiel konnte nicht übernommen werden.','error');return}window.__biUseManualEvent(meta);panel.style.display='';specialUi(true);status('✓ Manuelles Länderspiel übernommen.','ok')}
async function activate(v){mount();pendingPropFixture=null;++extraRequest;mode=SPECIAL[v];if(!mode||!panel)return;if(mode.additional&&mode.additional.gender!==(window.__biFootballGender||'men')){mode=null;fixtures=[];panel.style.display='none';specialUi(false);const l=document.getElementById('liga');if(l)l.value='';return;}
 if(mode.additional&&typeof window.__biClearManualEvent==='function'){window.__biClearManualEvent();const l=document.getElementById('liga');if(l)l.value=v;}
 if(mode.additional||document.getElementById('biExtraSeasonWrap')){extraHeading(!!mode.additional);extraSeasonControl(!!mode.additional&&(!!mode.leagueId||mode.additional.provider==='openligadb'));}
 clearTop();specialUi(true);panel.style.display='';document.getElementById('biIntlCompWrap').style.display='none';document.getElementById('biIntlFixtureWrap').style.display='none';document.getElementById('biIntlManual').style.display='none';const comp=document.getElementById('biIntlMComp'),isWomen=mode.additional?.gender==='women',isGeneric=isWomen&&['PL-manual-10','INT-women-manual'].includes(mode.additional.key);
 delete comp.dataset.biCanonicalCompetition;comp.readOnly=false;comp.value=mode.manualCompetition||'';
 if(isWomen&&!isGeneric){comp.dataset.biCanonicalCompetition=mode.manualCompetition;comp.readOnly=true;}
 else if(isGeneric){comp.value='';}
 for(const id of ['biIntlMHome','biIntlMAway','biIntlMDate','biIntlMTime']){if(isWomen)document.getElementById(id).value='';}
 const apply=document.getElementById('biIntlMApply');apply.textContent=isWomen?'Dieses Spiel verwenden':'✓ Spiel übernehmen';
 if(isWomen&&isGeneric)comp.placeholder='Wettbewerb eingeben';else comp.removeAttribute('placeholder');
 syncWomenConfirm();const source=document.getElementById('biWomenSourceCredit');if(source)source.hidden=mode.additional?.provider!=='openligadb';status('');if(mode.kind==='manual'){showManual();fixtureNotice('manual',mode.label);return;}if(mode.additional)return loadExtraFixtures();if(mode.kind==='qualification')return loadQual();return loadFixtures(mode.leagueId,mode.label)}
// The odds feed is not a full fixture calendar. Keep odds selection intact and offer the shared schedule separately.
window.BetInsightOfferAlternative=function(sportKey,league,hasOdds){
 const prev=document.getElementById('biAlternativeOffer');if(prev)prev.remove();
 if(!/^soccer_[a-z0-9_]+$/.test(sportKey)||window.__biFootballGender==='women')return;
 const el=document.getElementById('leagueStatus');if(!el)return;
 const btn=document.createElement('button');btn.id='biAlternativeOffer';btn.type='button';btn.className='btn';
 btn.style.cssText='margin-top:8px;padding:10px 14px;border:1px solid #16a8f5;border-radius:10px;background:#06394d;color:#e6f6ff;cursor:pointer';
 btn.textContent=en()?'More fixtures / alternative schedule':'Weitere Spiele / alternativer Spielplan';
 btn.addEventListener('click',()=>{
   const l=document.getElementById('liga');if(!l||clean(l.value)!==league||window.__biFootballGender==='women')return;
   const label=clean(l.selectedOptions[0]?.textContent)||league;
   mount();if(!panel)return;
   window.__biClearManualEvent?.();l.value=league;
   pendingPropFixture=null;mode={competition:sportKey,label,manualType:'Ligaspiel',manualCompetition:label,additional:{gender:'men',calendar:/argentina|brazil|norway|sweden|usa_mls/.test(sportKey)}};
   btn.remove();clearTop();specialUi(true);panel.style.display='';extraHeading(true);extraSeasonControl(true);
   document.getElementById('biIntlCompWrap').style.display='none';
   document.getElementById('biIntlMComp').value=label;document.getElementById('biIntlMComp').readOnly=false;delete document.getElementById('biIntlMComp').dataset.biCanonicalCompetition;
   loadExtraFixtures();
 });
 el.insertAdjacentElement('afterend',btn);
 if(hasOdds===false)btn.click();
};
function bind(){mount();const l=document.getElementById('liga');if(!l)return;extraOptions(l);if(!l.dataset.biIntlV18){l.dataset.biIntlV18='1';l.addEventListener('change',e=>{const v=clean(l.value);document.getElementById('biAlternativeOffer')?.remove();if(!SPECIAL[v]){if(mode){++extraRequest;mode=null;fixtures=[];}if(panel)panel.style.display='none';specialUi(false);return}e.stopImmediatePropagation();activate(v)},true)}if(SPECIAL[clean(l.value)])specialUi(true)}
const boot=()=>{bind();new MutationObserver(bind).observe(document.body,{childList:true,subtree:true})};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();