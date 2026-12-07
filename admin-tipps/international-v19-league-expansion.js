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
function enUI(){return document.getElementById('bi-tipster-language')?.value==='en'||(!document.getElementById('bi-tipster-language')&&localStorage.getItem('bi.tipster.ui.language.v1')==='en')}
const tr=(de,en)=>enUI()?en:de;
let trace=[],traceOwner=null;
function closeNotice(){const d=document.getElementById('biFixtureDialog');if(d?.open)d.close();}
function traceRender(){
 const host=document.getElementById((({special:isUnified()?'leagueStatus':'biIntlStatus',tennis:'biTennisStatus',basketball:'biBasketApiStatus',native:'leagueStatus'})[traceOwner])||'leagueStatus');
 if(!host)return;
 let box=document.getElementById('biFixtureTrace');if(!box){box=document.createElement('div');box.id='biFixtureTrace';box.setAttribute('role','status');box.setAttribute('aria-live','polite');box.style.cssText='padding:10px 12px;margin:8px 0;border:1px solid #34576a;border-radius:10px;color:#c9e3ee;font-size:13px;line-height:1.5';}
 if(box.previousElementSibling!==host)host.after(box);
 box.replaceChildren();box.hidden=!trace.length;
 for(const [i,x] of trace.entries()){const row=document.createElement('div');const states={loading:tr('wird abgefragt …','checking …'),empty:tr('keine passenden Spiele','no matching fixtures'),error:tr('derzeit nicht verfügbar','currently unavailable'),found:tr('Spiele gefunden','fixtures found')};row.textContent=(i+1)+'. '+x.name+' – '+states[x.state]+(x.state==='found'?' ('+x.count+')':'');row.style.color=x.state==='found'?'#81e5ae':x.state==='error'?'#ffb0aa':'#c9e3ee';box.append(row);}
}
function beginTrace(owner='special'){closeNotice();traceOwner=owner;trace=[];traceRender();}
function traceStep(name,state,count=0){let row=trace.find(x=>x.name===name);if(!row){row={name};trace.push(row)}Object.assign(row,{state,count});traceRender();}
function notice(kind,name,special,sport='football'){
 const title=tr('Automatische Spielauswahl nicht verfügbar','Automatic fixture selection unavailable');
 const message=kind==='empty'&&!trace.some(x=>x.state==='error')?tr('In den abgefragten Quellen sind momentan keine passenden bevorstehenden Spiele verfügbar.','No matching upcoming fixtures are currently available from the sources checked.'):tr('Für diesen Wettbewerb stehen momentan keine automatisch abrufbaren Spielplandaten zur Verfügung.','Automatic fixture data is currently unavailable for this competition.');
 if(special){const list=document.getElementById('biIntlFixture');if(list){list.replaceChildren(new Option(tr('Keine Spiele verfügbar','No fixtures available'),''));list.disabled=true;}status(message,'error');}
 let d=document.getElementById('biFixtureDialog');if(!d){d=document.createElement('dialog');d.id='biFixtureDialog';d.style.cssText='width:min(92vw,480px);box-sizing:border-box;background:#0b3043;color:#e7f6fc;border:1px solid #427488;border-radius:16px;padding:24px;box-shadow:0 20px 60px #0008';document.body.append(d);const css=document.createElement('style');css.textContent='#biFixtureDialog::backdrop{background:#00121dbb} #biFixtureDialog button{border:1px solid #56849a;border-radius:8px;padding:10px 14px;cursor:pointer;font:inherit;color:#e7f6fc;background:#153e51} #biFixtureDialog button[data-primary]{background:#087eae;border-color:#087eae}';document.head.append(css);}
 if(d.open)d.close();d.replaceChildren();
 const h=document.createElement('h2');h.textContent=title;h.id='biFixtureDialogTitle';d.setAttribute('aria-labelledby',h.id);h.style.margin='0 0 12px';const comp=document.createElement('strong');comp.textContent=name||'';const p=document.createElement('p');p.textContent=message;const hint=document.createElement('p');hint.textContent=tr('Du kannst dein Spiel trotzdem manuell erfassen und deinen Tipp wie gewohnt vorbereiten.','You can still enter your match manually and prepare your pick as usual.');
 const buttons=document.createElement('div');buttons.style.cssText='display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:18px';
 const btn=(id,label,fn,primary=false)=>{const b=document.createElement('button');b.type='button';b.id=id;b.textContent=label;if(primary)b.dataset.primary='1';b.onclick=()=>{d.close();fn();};buttons.append(b);};
 btn('biFixtureOther',tr('Andere Liga wählen','Choose another league'),()=>{if(special)document.getElementById('biIntlReset')?.click();else{const l=document.getElementById(sport==='tennis'?'biTennisTournamentSelect':sport==='basketball'?'biBasketApiLeague':'liga');if(l){l.value='';l.dispatchEvent(new Event('change',{bubbles:true}));l.focus();}}});
 btn('biFixtureManual',tr('Spiel manuell erfassen','Enter match manually'),()=>{if(special)showManual();else{const b=document.getElementById(sport==='tennis'?'biTennisManualToggle':sport==='basketball'?'biBasketMode':'biManualGameToggle');if(b){if(sport!=='tennis'||document.getElementById('biTennisManualPanel')?.hidden)b.click();b.scrollIntoView({block:'center'});}}},true);
 d.append(h,comp,p,hint,buttons);d.showModal();
}
function fixtureNotice(kind,name){if(isUnified()){unifiedSelecting=false;panel.style.display='none';unifiedReset(true);}notice(kind,name,true);}
window.BetInsightFixtureNotice=(kind,name,sport)=>notice(kind,name,false,sport);
window.BetInsightFixtureTraceStart=(owner='native')=>{beginTrace(owner);if(owner!=='native'||document.getElementById('liga')?.value)traceStep('The Odds API','loading');};
window.BetInsightFixtureTraceStep=traceStep;
const pitchNative=new Set('soccer_germany_bundesliga soccer_germany_bundesliga2 soccer_germany_liga3 soccer_epl soccer_efl_champ soccer_england_league1 soccer_england_league2 soccer_spain_la_liga soccer_spain_segunda_division soccer_italy_serie_a soccer_italy_serie_b soccer_france_ligue_one soccer_france_ligue_two soccer_brazil_campeonato soccer_brazil_serie_b soccer_poland_ekstraklasa soccer_sweden_allsvenskan soccer_norway_eliteserien soccer_argentina_primera_division soccer_netherlands_eredivisie soccer_portugal_primeira_liga soccer_greece_super_league soccer_uefa_champs_league soccer_uefa_europa_league soccer_uefa_europa_conference_league soccer_austria_bundesliga soccer_belgium_first_div soccer_switzerland_superleague soccer_turkey_super_league soccer_spl soccer_usa_mls af-89 af-283 af-106 af-113 af-103 af-128 af-344 af-40 af-41'.split(' '));
const propNative=new Set('soccer_germany_bundesliga soccer_germany_bundesliga2 soccer_epl soccer_efl_champ soccer_england_league2 soccer_spain_la_liga soccer_spain_segunda_division soccer_italy_serie_a soccer_italy_serie_b soccer_france_ligue_one soccer_brazil_campeonato soccer_sweden_allsvenskan soccer_norway_eliteserien soccer_argentina_primera_division soccer_netherlands_eredivisie soccer_portugal_primeira_liga soccer_greece_super_league soccer_uefa_champs_league soccer_uefa_europa_league soccer_uefa_europa_conference_league soccer_uefa_nations_league soccer_belgium_first_div soccer_switzerland_superleague soccer_turkey_super_league soccer_spl soccer_usa_mls af-89 af-494 af-113 af-103 af-128 af-40 soccer_germany_dfb_pokal soccer_england_fa_cup soccer_england_efl_cup soccer_spain_copa_del_rey soccer_italy_coppa_italia soccer_france_coupe_de_france'.split(' '));
const openLigaNative=Object.freeze({soccer_germany_bundesliga:'bl1',soccer_germany_bundesliga2:'bl2',soccer_germany_liga3:'bl3'});
async function alternatives(key,year,current,label){
 for(const [provider,name,allowed] of [['pitchapi','PitchAPI',pitchNative],['propline','PropLine',propNative]]){
   if(!allowed.has(key))continue;if(!current())return null;
   traceStep(name,'loading');
   try{const d=await api({action:'alternative_fixtures',competition:key,provider,season:year??null});if(!current())return null;if(d.provider!==provider.toUpperCase()||!Array.isArray(d.fixtures))throw Error('INVALID_SOURCE_RESPONSE');
     const prefix=provider==='pitchapi'?'PITCH-':'PROP-';
     const seen=new Set();
     const rows=d.fixtures.filter(f=>f.provider===provider.toUpperCase()&&typeof f.fixture_id==='string'&&f.fixture_id.startsWith(prefix)&&f.status==='NS'&&Date.parse(f.date)>Date.now()&&clean(f.home_team)&&clean(f.away_team)&&norm(f.home_team)!==norm(f.away_team)).filter(f=>{const key=[norm(f.home_team),norm(f.away_team),f.date].join('|');if(seen.has(key))return false;seen.add(key);return true;}).map(f=>({...f,league_name:label}));
     traceStep(name,rows.length?'found':'empty',rows.length);if(rows.length)return rows;
   }catch(e){if(!current())return null;traceStep(name,'error');}
 }
 return [];
}
function showNativeFallback(key,label,rows){
 mount();if(!panel)return false;
 mode={kind:'api',label,selectionValue:document.getElementById('liga')?.value,manualType:'Ligaspiel',manualCompetition:label,additional:{gender:'men',provider:rows[0].provider==='OPENLIGADB'?'openligadb':'alternate'}};
 fixtures=rows;extraHeading(true);extraSeasonControl(false);clearTop();specialUi(true);panel.style.display='';
 document.getElementById('biIntlCompWrap').style.display='none';document.getElementById('biIntlManual').style.display='none';document.getElementById('biIntlFixtureWrap').style.display='';document.getElementById('biIntlSearch').value='';document.getElementById('biIntlMComp').value=label;
 const credit=document.getElementById('biWomenSourceCredit');if(credit)credit.hidden=rows[0].provider!=='OPENLIGADB';traceOwner='special';traceRender();render();status(tr('Spiele geladen. Originalquote bitte beim Buchmacher prüfen.','Fixtures loaded. Verify the original bookmaker odds.'),'ok');return true;
}
window.BetInsightFixtureFallback=async function(key,label,kind,current){
 if(!current())return true;traceStep('The Odds API',kind==='empty'?'empty':'error');
 const code=openLigaNative[key];
 if(code){traceStep('OpenLigaDB','loading');try{const today=berlinDate(),year=Number(today.slice(0,4))-(Number(today.slice(5,7))<7?1:0);const r=await fetch('https://api.openligadb.de/getmatchdata/'+code+'/'+year,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error('SOURCE_UNAVAILABLE');const data=await r.json();if(!Array.isArray(data))throw Error('INVALID_SOURCE_RESPONSE');if(!current())return true;const rows=data.filter(m=>m.leagueShortcut===code&&m.matchIsFinished===false&&/^\\d+$/.test(String(m.matchID))&&clean(m.team1?.teamName)&&clean(m.team2?.teamName)&&norm(m.team1.teamName)!==norm(m.team2.teamName)&&Date.parse(m.matchDateTimeUTC)>Date.now()&&parts(m.matchDateTimeUTC).date<=berlinDate(100)).map(m=>({provider:'OPENLIGADB',fixture_id:'OLDB-'+m.matchID,league_name:label,home_team:m.team1.teamName,away_team:m.team2.teamName,date:m.matchDateTimeUTC,status:'NS'}));traceStep('OpenLigaDB',rows.length?'found':'empty',rows.length);if(rows.length)return showNativeFallback(key,label,rows);}catch(e){if(!current())return true;traceStep('OpenLigaDB','error');}}
 const rows=await alternatives(key,null,current,label);if(!current()||rows===null)return true;return rows.length?showNativeFallback(key,label,rows):false;
};
async function tryNewSources(active,year,request){
 const rows=await alternatives('af-'+active.leagueId,year,()=>request===extraRequest&&mode===active,active.label);
 if(request!==extraRequest||mode!==active||rows===null)return true;
 if(!rows.length)return false;
 fixtures=rows;render();status(tr('Spiele geladen. Originalquote manuell erfassen.','Fixtures loaded. Enter original bookmaker odds manually.'),'ok');return true;
}
function failureKind(e){const m=String(e?.message||'');return /PLAN_RESTRICTED|free plans|access to this season/i.test(m)?'plan':/QUOTA_EXCEEDED|RATE_LIMIT|quota/i.test(m)?'quota':'error';}
const additions=Array.isArray(window.BetInsightAdditionalCompetitions)?window.BetInsightAdditionalCompetitions:[];
for(const row of additions){
  const key='__BI_EXTRA_'+row.key+'__';
  SPECIAL[key]={kind:(row.id||row.provider==='openligadb')?'api':'manual',leagueId:row.id,label:row.country+' · '+row.name,manualType:row.provider==='openligadb'?(row.sourceKey==='ol-dfbf'?'Pokalspiel':'Ligaspiel'):row.code==='INT'?'Vereins-Freundschaftsspiel':row.code==='EU'?'Qualifikation':'Ligaspiel',manualCompetition:row.country+' · '+row.name+(row.gender==='women'?' · Frauenfußball':''),additional:row,key};
}
// Match native routes by explicit, country-specific values, never by translated text or a substring.
const nativeCatalogueAliases=Object.freeze({
 'NL-89':['Eerste Divisie','Niederlande · Eerste Divisie'],
 'PL-106':['Polen · Ekstraklasa'],
 'SE-113':['Schweden · Allsvenskan'],
 'SE-114':['Schweden · Superettan'],
 'NO-103':['Norwegen · Eliteserien'],
 'AR-128':['Argentinien · Liga Profesional Argentina'],
 'EN-40':['England · Championship','Championship'],
 'EN-41':['England · League One']
});
function extraOptions(l){
  if(!additions.length)return;
  const existing=new Set([...l.options].map(o=>o.value));
  let g=null;
  for(const row of additions){
    const value='__BI_EXTRA_'+row.key+'__';
    if(existing.has(value))continue;
    if(row.gender==='men'&&(nativeCatalogueAliases[row.key]||[]).some(v=>existing.has(v)))continue;
    const opt=document.createElement('option');opt.value=value;opt.dataset.biFootballGender=row.gender;
    opt.textContent=row.flag+' '+row.country+' · '+row.name+(row.id||row.provider==='openligadb'?'':' (manuell)');
    if(row.gender!==(window.__biFootballGender||'men')){opt.hidden=true;opt.disabled=true;opt.dataset.biGenderHidden='1';opt.dataset.biGenderWasDisabled='0';}
    if(!g){g=document.createElement('optgroup');g.label='Weitere Wettbewerbe';g.dataset.biExtra='1';}
    g.appendChild(opt);existing.add(value);
  }
  if(g){const selected=l.value;l.appendChild(g);l.value=selected;}
}
// All fixed football competitions share the original home/away/date/time controls.
let unifiedSelecting=false;
const isUnified=()=>!!mode&&(!!mode.additional||mode.kind==='api');
function unifiedReset(show){
 const b=document.getElementById('biIntlReset'),host=document.getElementById('leagueStatus');if(!b||!host)return;const credit=document.getElementById('biWomenSourceCredit');if(credit){if(show&&credit.parentElement===panel)host.after(credit);else if(!show&&credit.parentElement!==panel)panel.append(credit);}
 if(show){if(b.parentElement===panel?.firstElementChild||b.closest('#biIntlTopPanel'))host.after(b);b.hidden=false;b.style.display='inline-block';b.style.margin='8px 0';}
 else if(panel?.firstElementChild){if(b.parentElement!==panel.firstElementChild)panel.firstElementChild.append(b);b.hidden=false;b.style.display='';b.style.margin='';}
}
function renderUnified(){
 if(!isUnified())return;unifiedSelecting=true;
 const h=document.getElementById('homeTeam'),a=document.getElementById('awayTeam'),b=document.getElementById('lookupBtn');if(!h||!a||!b)return;
 const names=[...new Set(fixtures.map(f=>f.home_team))].sort((a,b)=>a.localeCompare(b));
 h.replaceChildren(new Option(tr('Heimteam auswählen','Select home team'),''),...names.map(n=>new Option(n,n)));h.disabled=!names.length;
 a.replaceChildren(new Option(tr('Zuerst Heimteam auswählen','Select home team first'),''));a.disabled=true;b.disabled=true;
 for(const id of ['spielDatum','anpfiff']){const el=document.getElementById(id);if(el){el.value='';el.readOnly=true;}}
 panel.style.display='none';unifiedReset(true);specialUi(true);traceRender();
}
function syncUnifiedMatch(){
 const h=document.getElementById('homeTeam'),a=document.getElementById('awayTeam'),b=document.getElementById('lookupBtn');
 const f=fixtures.find(x=>String(x.fixture_id)===a?.selectedOptions[0]?.dataset.fixtureId&&x.home_team===h?.value&&Date.parse(x.date)>Date.now());
 const p=f?parts(f.date):{date:'',time:''};document.getElementById('spielDatum').value=p.date;document.getElementById('anpfiff').value=p.time;b.disabled=!f;return f;
}
function bindUnifiedControls(){
 const h=document.getElementById('homeTeam'),a=document.getElementById('awayTeam'),b=document.getElementById('lookupBtn'),m=document.getElementById('biManualGameToggle');
 if(m&&m.dataset.biUnified!=='1'){m.dataset.biUnified='1';m.addEventListener('click',e=>{if(!isUnified())return;e.preventDefault();e.stopImmediatePropagation();showManual();},true);}
 if(!h||!a||!b||h.dataset.biUnified==='1')return;
 h.dataset.biUnified='1';
 h.addEventListener('change',e=>{if(!isUnified()||!unifiedSelecting)return;e.stopImmediatePropagation();
 const rows=fixtures.filter(f=>f.home_team===h.value&&Date.parse(f.date)>Date.now()),counts=new Map();for(const f of rows)counts.set(f.away_team,(counts.get(f.away_team)||0)+1);
 a.replaceChildren(new Option(tr('Auswärtsteam auswählen','Select away team'),''));
 for(const f of rows){const duplicate=counts.get(f.away_team)>1,opt=new Option(f.away_team+(duplicate?' · '+display(f.date):''),duplicate?String(f.fixture_id):f.away_team);opt.dataset.fixtureId=String(f.fixture_id);a.append(opt);}
 a.disabled=!rows.length;syncUnifiedMatch();
 },true);
 a.addEventListener('change',e=>{if(!isUnified()||!unifiedSelecting)return;e.stopImmediatePropagation();syncUnifiedMatch();},true);
 b.addEventListener('click',e=>{if(!isUnified()||!unifiedSelecting)return;e.preventDefault();e.stopImmediatePropagation();const f=syncUnifiedMatch();if(f){unifiedSelecting=false;useFixture(f);}},true);

}
function finishUnified(){
 if(!isUnified())return;unifiedSelecting=false;panel.style.display='none';unifiedReset(true);specialUi(true);traceRender();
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
    select.addEventListener('change',()=>{if(mode?.additional&&(mode.leagueId||mode.additional.provider==='openligadb'))loadExtraFixtures()});
  }
  wrap.style.display=on?'':'none';
  if(on){
    const y=Number(berlinDate().slice(0,4));const sel=document.getElementById('biExtraSeason');
    sel.replaceChildren(...[y-1,y,y+1].map(n=>{const o=document.createElement('option');o.value=String(n);o.textContent=String(n);return o}));
    const m=Number(berlinDate().slice(5,7));sel.value=String(mode.additional.calendar||m>=7?y:y-1);
  }
}
// Verified public schedule-only fallback. Never send session or private data to this source.
const freeFixtureIds=Object.freeze({107:4661,109:5709,89:4641,283:4691,494:4640});
async function loadFreeFixtures(active,year){
  const id=freeFixtureIds[active.leagueId];if(!id)return [];
  try{
    const res=await fetch('https://www.thesportsdb.com/api/v1/json/123/eventsnextleague.php?id='+id,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(7000)});
    if(!res.ok)throw Error('SOURCE_UNAVAILABLE');
    const data=await res.json();if(data.events!==null&&!Array.isArray(data.events))throw Error('INVALID_SOURCE_RESPONSE');const rows=data.events||[];
    const season=active.additional.calendar?String(year):year+'-'+(year+1);
    return rows.filter(f=>String(f.idLeague)===String(id)&&String(f.strSeason)===season&&f.strStatus==='NS'&&/^\d+$/.test(String(f.idEvent))&&clean(f.strHomeTeam)&&clean(f.strAwayTeam)&&norm(f.strHomeTeam)!==norm(f.strAwayTeam)&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ?$/.test(String(f.strTimestamp||'')))
      .map(f=>({provider:'THESPORTSDB',fixture_id:'TSDB-'+f.idEvent,league_id:active.leagueId,league_name:active.label,home_team:clean(f.strHomeTeam),away_team:clean(f.strAwayTeam),status:'NS',date:String(f.strTimestamp).replace(/Z?$/,'Z')}))
      .filter(f=>Date.parse(f.date)>Date.now()&&parts(f.date).date<=berlinDate(100));
  }catch(e){throw e}
}
async function tryFreeFixtures(active,year,request){
  if(!freeFixtureIds[active.leagueId])return false;
  traceStep('TheSportsDB','loading');status(tr('Alternative Spielpläne werden geladen …','Checking alternative fixture source …'));
  let rows;try{rows=await loadFreeFixtures(active,year);}catch(e){if(request!==extraRequest||mode!==active)return true;traceStep('TheSportsDB','error');return false;}
  if(request!==extraRequest||mode!==active)return true;
  traceStep('TheSportsDB',rows.length?'found':'empty',rows.length);
  if(!rows.length)return false;
  fixtures=rows;render();
  status(rows.length+' kommende Spiele · TheSportsDB. Originalquote manuell eintragen.','ok');
  return true;
}
async function loadExtraFixtures(){
  const request=++extraRequest,active=mode;
  if(!active?.additional||(!active.leagueId&&active.additional.provider!=='openligadb'))return;
  if(active.additional.gender==='women')return loadWomenFixtures(active,request);
  const seasonYear=Number(document.getElementById('biExtraSeason').value);
  const list=document.getElementById('biIntlFixture');
  fixtures=[];document.getElementById('biIntlFixtureWrap').style.display='';
  document.getElementById('biIntlManual').style.display='none';
  list.disabled=true;list.replaceChildren(new Option('Spiele werden geladen …',''));
  beginTrace();traceStep('API-Football','loading');status(tr('Spielpläne werden gesucht …','Searching for fixtures …'));
  try{
    const d=await api({action:'fixtures',league_id:active.leagueId,season:seasonYear,from:berlinDate(),to:berlinDate(100)});
    if(request!==extraRequest||mode!==active)return;
    fixtures=(Array.isArray(d.fixtures)?d.fixtures:[]).filter(f=>Number(f.league_id)===active.leagueId&&f.fixture_id&&f.home_team&&f.away_team&&f.home_team!==f.away_team&&f.status==='NS'&&Date.parse(f.date)>Date.now());
    traceStep('API-Football',fixtures.length?'found':'empty',fixtures.length);if(!fixtures.length&&(await tryNewSources(active,seasonYear,request)||await tryFreeFixtures(active,seasonYear,request)))return;
    if(request!==extraRequest||mode!==active)return;
    render();
    if(fixtures.length)status(fixtures.length+' kommende Spiele · API-Football. Originalquote manuell eintragen.','ok');
    else{list.disabled=true;fixtureNotice('empty',active.label);}
  }catch(e){
    if(request!==extraRequest||mode!==active)return;
    traceStep('API-Football','error');if(await tryNewSources(active,seasonYear,request)||await tryFreeFixtures(active,seasonYear,request))return;
    if(request!==extraRequest||mode!==active)return;
    list.replaceChildren(new Option('Keine Spiele geladen',''));
    list.disabled=true;fixtureNotice(failureKind(e),active.label);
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
  const sourceName=active.additional.provider==='openligadb'?'OpenLigaDB':'API-Football';beginTrace();traceStep(sourceName,'loading');status(tr('Spielpläne werden gesucht …','Searching for fixtures …'));
  try{
    const r=await fetch(WOMEN_API,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',body:JSON.stringify({source_key:key,season:seasonYear,session_hash:await sessionHash()})});
    const d=await r.json();
    if(request!==extraRequest||mode!==active)return;
    if(!r.ok||!d.ok)throw new Error(d.error||'SOURCE_UNAVAILABLE');
    if(d.source_key!==key)throw new Error('INVALID_SOURCE_RESPONSE');
    fixtures=(Array.isArray(d.fixtures)?d.fixtures:[]).filter(f=>f.source_key===key&&f.fixture_id&&f.home_team&&f.away_team&&f.home_team!==f.away_team&&f.status==='NS'&&Date.parse(f.date)>Date.now()&&(active.additional.provider==='openligadb'?f.provider==='OPENLIGADB'&&/^OLDB-\d+$/.test(String(f.fixture_id)):f.provider==='API_FOOTBALL'&&Number(f.league_id)===active.leagueId));
    traceStep(sourceName,fixtures.length?'found':'empty',fixtures.length);render();
    if(fixtures.length)status(active.additional.provider==='openligadb'?'Spielplan geladen · OpenLigaDB (ODbL 1.0). Originalquote manuell erfassen.':'Spielplan geladen · API-Football. Originalquote manuell erfassen.','ok');else fixtureNotice('empty',active.label);
  }catch(e){
    if(request!==extraRequest||mode!==active)return;
    list.replaceChildren(new Option('Keine Spiele geladen',''));
    syncWomenConfirm();traceStep(sourceName,'error');
    list.disabled=true;fixtureNotice(failureKind(e),active.label);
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
  s.replaceChildren(new Option(rows.length?'Bitte Spiel auswählen':'Kein passendes Spiel gefunden',''),...rows.map(f=>new Option(display(f.date)+' · '+f.home_team+' – '+f.away_team,String(f.fixture_id))));
  s.disabled=!rows.length;syncWomenConfirm();
}
function useExtraFixture(f){
  if(!mode?.additional||!fixtures.includes(f)||Date.parse(f.date)<=Date.now())return;
  const p=parts(f.date);
  const openliga=f.provider==='OPENLIGADB';
  const alternative=['PITCHAPI','PROPLINE'].includes(f.provider);const external=f.provider==='THESPORTSDB'||openliga||alternative;
  const meta={additional_competition:true,football_gender:mode.additional.gender,spielart:mode.manualType,wettbewerb:mode.manualCompetition,home_team:clean(f.home_team),away_team:clean(f.away_team),spiel_datum:p.date,anpfiff:p.time,manual_event_id:openliga||alternative?String(f.fixture_id):external?'THESPORTSDB-'+String(f.fixture_id).replace(/^TSDB-/,''):'API-FOOTBALL-'+f.fixture_id,event_source:external?'MANUAL':'API_FOOTBALL',api_event_id:external?'':String(f.fixture_id),api_commence_time:clean(f.date),sport_key:external?'MANUAL':'API_FOOTBALL'};
  if(typeof window.__biUseManualEvent!=='function'){status('Spielübernahme nicht verfügbar.','error');return}
  ++extraRequest;window.__biUseManualEvent(meta);panel.style.display='';specialUi(true);finishWomenSelection();
  status(openliga?'✓ Spiel von OpenLigaDB übernommen (ODbL 1.0) · Originalquote manuell erfassen.':alternative?tr('✓ Spiel übernommen · Originalquote manuell erfassen.','✓ Fixture selected · enter original bookmaker odds manually.'):external?'✓ Spiel von TheSportsDB übernommen · Originalquote manuell erfassen.':'✓ Spiel übernommen · Originalquote beim Buchmacher prüfen und manuell erfassen.','ok');finishUnified();
}
function useExtraManual(){
  const read=id=>clean(document.getElementById(id)?.value);
  const home=read('biIntlMHome'),away=read('biIntlMAway'),date=read('biIntlMDate'),time=read('biIntlMTime'),comp=document.getElementById('biIntlMComp').dataset.biCanonicalCompetition||read('biIntlMComp');
  const p=parts(new Date().toISOString());
  if(!home||!away||!date||!time||!comp||norm(home)===norm(away)||date+'T'+time<=p.date+'T'+p.time){status('Bitte unterschiedliche Mannschaften, Wettbewerb und einen zukünftigen Anpfiff eingeben.','error');return}
  if(typeof window.__biUseManualEvent!=='function'){status('Spielübernahme nicht verfügbar.','error');return}
  ++extraRequest;
  window.__biUseManualEvent({additional_competition:true,football_gender:mode.additional.gender,spielart:mode.manualType,wettbewerb:mode.additional.gender==='women'&&!/Frauenfußball$/i.test(comp)?comp+' · Frauenfußball':comp,home_team:home,away_team:away,spiel_datum:date,anpfiff:time,manual_event_id:'BI-MANUAL-'+Date.now(),event_source:'MANUAL',sport_key:'MANUAL'});
  panel.style.display='';specialUi(true);finishWomenSelection();status('✓ Manuelles Spiel übernommen · Originalquote manuell erfassen.','ok');finishUnified();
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
function status(msg,type=''){for(const el of [document.getElementById('biIntlStatus'),isUnified()?document.getElementById('leagueStatus'):null]){if(!el)continue;if(el.textContent!==msg)el.textContent=msg;el.style.color=type==='error'?'#ff9da3':type==='ok'?'#7dffb2':'#ffcf75';}}
function specialUi(on){const unified=on&&isUnified();if(unified)document.documentElement.dataset.biUnifiedFootball='1';else delete document.documentElement.dataset.biUnifiedFootball;const m=document.getElementById('biManualGameWrap');if(m)m.style.display=on&&!unified?'none':'';const b=document.getElementById('lookupBtn');if(b)b.style.display=on&&!unified?'none':'';if(!unified)unifiedReset(false);if(on&&!unified){const s=document.getElementById('leagueStatus');if(s){s.textContent='';s.className='status'}}}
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
 document.getElementById('biIntlReset').addEventListener('click',()=>{if(typeof window.__biClearManualEvent==='function')window.__biClearManualEvent();fixtures=[];++extraRequest;mode=null;beginTrace();panel.style.display='none';specialUi(false);const l=document.getElementById('liga');if(l){l.disabled=false;l.value='';l.focus()}});
}
function render(){if(mode?.additional){renderExtra();renderUnified();return;}const s=document.getElementById('biIntlFixture'),q=norm(document.getElementById('biIntlSearch').value),rows=fixtures.filter(f=>!q||[f.home_team,f.away_team,german(f.home_team),german(f.away_team),f.league_name].map(norm).join(' ').includes(q));s.innerHTML='<option value="">Bitte Spiel auswählen</option>'+rows.map(f=>'<option value="'+f.fixture_id+'">'+(display(f.date)+' · '+german(f.home_team)+' – '+german(f.away_team)).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</option>').join('');if(!rows.length)s.innerHTML='<option value="">Kein passendes Spiel gefunden</option>';s.disabled=!rows.length;if(isUnified())renderUnified();}
function showManual(){if(isUnified()){unifiedSelecting=false;if(window.__biManualEventMeta){window.__biClearManualEvent?.();const l=document.getElementById('liga');if(l&&mode.selectionValue)l.value=mode.selectionValue;}clearTop();panel.style.display='';unifiedReset(true);const heading=panel.firstElementChild;if(heading)heading.style.display='none';}if(mode?.additional){++extraRequest;fixtures=[];const season=document.getElementById('biExtraSeasonWrap');if(season)season.style.display='none';}document.getElementById('biIntlFixtureWrap').style.display='none';document.getElementById('biIntlCompWrap').style.display='none';document.getElementById('biIntlManual').style.display='';const c=document.getElementById('biIntlMComp');if(c&&!c.value&&mode?.additional?.gender!=='women')c.value=mode?.manualCompetition||'Länderspiel';status('Spiel hier oben manuell ergänzen.')}
async function loadFixtures(id,name){const active=mode,request=extraRequest;document.getElementById('biIntlFixtureWrap').style.display='';document.getElementById('biIntlManual').style.display='none';document.getElementById('biIntlSearch').value='';document.getElementById('biIntlFixture').innerHTML='<option>Spiele werden geladen …</option>';beginTrace();traceStep('API-Football','loading');status(tr('Spielpläne werden gesucht …','Searching for fixtures …'));try{const d=await api({action:'fixtures',league_id:id,season:season(),from:berlinDate(),to:berlinDate(100)});if(mode!==active||request!==extraRequest)return;fixtures=(Array.isArray(d.fixtures)?d.fixtures:[]).filter(f=>Number(f.league_id)===id&&f.status==='NS'&&Date.parse(f.date)>Date.now());traceStep('API-Football',fixtures.length?'found':'empty',fixtures.length);render();if(fixtures.length)status(fixtures.length+' kommende Spiele geladen · API-Football','ok');else{document.getElementById('biIntlFixture').disabled=true;fixtureNotice('empty',name)}}catch(e){if(mode!==active||request!==extraRequest)return;traceStep('API-Football','error');document.getElementById('biIntlFixture').disabled=true;fixtureNotice(failureKind(e),name)}}
async function loadQual(){const active=mode,request=extraRequest;document.getElementById('biIntlCompWrap').style.display='';document.getElementById('biIntlFixtureWrap').style.display='none';document.getElementById('biIntlManual').style.display='none';const s=document.getElementById('biIntlComp');s.innerHTML='<option>Qualifikationen werden geladen …</option>';status('Qualifikations-Wettbewerbe werden geladen …');try{const d=await api({action:'leagues_search',search:'Qualification',season:season()}),ls=(Array.isArray(d.leagues)?d.leagues:[]).filter(x=>/qualif/i.test(clean(x.name))&&!/\b(women|womens|frauen|female|feminine|femenina)\b/i.test(clean(x.name)));if(mode!==active||request!==extraRequest)return;s.innerHTML='<option value="">Bitte Qualifikation auswählen</option>'+ls.map(x=>'<option value="'+x.league_id+'">'+(clean(x.name)+(x.country?' · '+clean(x.country):'')).replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</option>').join('');if(ls.length)status(ls.length+' Qualifikations-Wettbewerbe gefunden.','ok');else{status('Keine Qualifikation in der API gefunden. Manuelle Eingabe ist möglich.','error');showManual()}}catch(e){if(mode!==active||request!==extraRequest)return;showManual();fixtureNotice(failureKind(e),active?.label)}}
function useFixture(f){if(mode?.additional)return useExtraFixture(f);const p=parts(f.date),meta={spielart:mode?.manualType||'Länderspiel',wettbewerb:clean(f.league_name)||mode?.label||'Länderspiel',home_team:german(f.home_team),away_team:german(f.away_team),spiel_datum:p.date,anpfiff:p.time,manual_event_id:'API-FOOTBALL-'+f.fixture_id,event_source:'API_FOOTBALL',api_event_id:String(f.fixture_id),api_commence_time:clean(f.date),sport_key:'API_FOOTBALL'};if(typeof window.__biUseManualEvent!=='function'){status('Spiel konnte nicht übernommen werden.','error');return}window.__biUseManualEvent(meta);panel.style.display='';specialUi(true);const c=document.getElementById('confirmedEvent');if(c)c.innerHTML='✓ API-Spiel bestätigt: <strong>'+german(f.home_team)+' – '+german(f.away_team)+'</strong><br>'+clean(f.league_name)+' · '+display(f.date);status('✓ '+german(f.home_team)+' – '+german(f.away_team)+' übernommen · API-Football','ok');finishUnified()}
function useManual(){if(mode?.additional)return useExtraManual();const comp=clean(document.getElementById('biIntlMComp').value),home=clean(document.getElementById('biIntlMHome').value),away=clean(document.getElementById('biIntlMAway').value),date=clean(document.getElementById('biIntlMDate').value),time=clean(document.getElementById('biIntlMTime').value);if(!comp||!home||!away||!date||!time){status('Bitte alle Pflichtfelder ausfüllen.','error');return}if(norm(home)===norm(away)){status('Heim- und Auswärtsteam dürfen nicht identisch sein.','error');return}const meta={spielart:mode?.manualType||'Länderspiel',wettbewerb:comp,home_team:home,away_team:away,spiel_datum:date,anpfiff:time,manual_event_id:'BI-MANUAL-'+Date.now(),event_source:'MANUAL',sport_key:'MANUAL'};if(typeof window.__biUseManualEvent!=='function'){status('Spiel konnte nicht übernommen werden.','error');return}window.__biUseManualEvent(meta);panel.style.display='';specialUi(true);status('✓ Manuelles Länderspiel übernommen.','ok')}
async function activate(v){mount();++extraRequest;mode=SPECIAL[v];if(mode)mode.selectionValue=v;unifiedSelecting=false;beginTrace();if(panel?.firstElementChild)panel.firstElementChild.style.display='';if(!mode||!panel)return;if(mode.additional&&mode.additional.gender!==(window.__biFootballGender||'men')){mode=null;fixtures=[];panel.style.display='none';specialUi(false);const l=document.getElementById('liga');if(l)l.value='';return;}
 if(mode.additional&&typeof window.__biClearManualEvent==='function'){window.__biClearManualEvent();const l=document.getElementById('liga');if(l)l.value=v;}
 if(mode.additional||document.getElementById('biExtraSeasonWrap')){extraHeading(!!mode.additional);extraSeasonControl(!!mode.additional&&(!!mode.leagueId||mode.additional.provider==='openligadb'));}
 clearTop();specialUi(true);panel.style.display=isUnified()?'none':'';if(isUnified()){const sw=document.getElementById('biExtraSeasonWrap');if(sw)sw.style.display='none';unifiedReset(true);}document.getElementById('biIntlCompWrap').style.display='none';document.getElementById('biIntlFixtureWrap').style.display='none';document.getElementById('biIntlManual').style.display='none';const comp=document.getElementById('biIntlMComp'),isWomen=mode.additional?.gender==='women',isGeneric=isWomen&&['PL-manual-10','INT-women-manual'].includes(mode.additional.key);
 delete comp.dataset.biCanonicalCompetition;comp.readOnly=false;comp.value=mode.manualCompetition||'';
 if(isWomen&&!isGeneric){comp.dataset.biCanonicalCompetition=mode.manualCompetition;comp.readOnly=true;}
 else if(isGeneric){comp.value='';}
 for(const id of ['biIntlMHome','biIntlMAway','biIntlMDate','biIntlMTime']){if(isWomen)document.getElementById(id).value='';}
 const apply=document.getElementById('biIntlMApply');apply.textContent=isWomen?'Dieses Spiel verwenden':'✓ Spiel übernehmen';
 if(isWomen&&isGeneric)comp.placeholder='Wettbewerb eingeben';else comp.removeAttribute('placeholder');
 syncWomenConfirm();const source=document.getElementById('biWomenSourceCredit');if(source)source.hidden=mode.additional?.provider!=='openligadb';status('');if(mode.kind==='manual'){beginTrace();fixtureNotice('manual',mode.label);return;}if(mode.additional)return loadExtraFixtures();if(mode.kind==='qualification')return loadQual();return loadFixtures(mode.leagueId,mode.label)}
function openLeaguePicker(select){
 if(select.disabled)return;
 let d=document.getElementById('biLeaguePicker');
 if(!d){
  d=document.createElement('dialog');d.id='biLeaguePicker';d.style.cssText='width:min(94vw,620px);max-height:85vh;box-sizing:border-box;padding:20px;background:#0b3043;border:1px solid #427488;border-radius:14px;color:#e7f6fc;box-shadow:0 20px 60px #0008';document.body.append(d);
  const css=document.createElement('style');css.textContent='#biLeaguePicker::backdrop{background:#00121d99} #biLeaguePicker button{font:inherit;cursor:pointer;border:1px solid #34576a;border-radius:7px;background:#0d3347;color:#eefaff;padding:8px 12px} #biLeaguePicker button[data-league-value]{text-align:left;width:100%;margin:2px 0} #biLeaguePicker button[aria-current=true]{border-color:#16a8f5;background:#14516c} #biLeaguePicker button:focus-visible{outline:2px solid #70dcff}';document.head.append(css);
 }
 if(d.open)return;d.replaceChildren();
 const header=document.createElement('div');header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px';
 const h=document.createElement('h2');h.id='biLeaguePickerTitle';h.textContent=tr('Liga / Wettbewerb auswählen','Choose league / competition');h.style.cssText='font-size:18px;margin:0';
 const close=document.createElement('button');close.type='button';close.textContent=tr('Schließen','Close');close.onclick=()=>d.close();header.append(h,close);d.setAttribute('aria-labelledby',h.id);
 const search=document.createElement('input');search.id='biLeaguePickerSearch';search.type='search';search.placeholder=tr('Land oder Liga suchen …','Search country or league …');search.setAttribute('aria-label',search.placeholder);search.style.cssText='width:100%;box-sizing:border-box;margin-bottom:12px';
 const list=document.createElement('div');list.id='biLeaguePickerList';list.style.cssText='max-height:58vh;overflow:auto;padding:0 4px 4px';
 const build=()=>{const query=norm(search.value);list.replaceChildren();let group=null,section=null,count=0;
  for(const o of select.options){if(!o.value||o.hidden||o.disabled||o.parentElement.hidden||o.dataset.biManualLeague==='1')continue;const name=o.label||o.textContent;const parent=o.parentElement;const country=parent.tagName==='OPTGROUP'?parent.label:'';
   if(query&&!norm(country+' '+name+' '+(parent.dataset.biCountry||'')).includes(query))continue;
   if(country!==group||!section){group=country;section=document.createElement('div');section.style.marginBottom='12px';if(country){const title=document.createElement('strong');title.textContent=country;title.style.cssText='display:block;color:#b6d5df;font-size:13px;margin:6px 0';section.append(title);}list.append(section);}
   const b=document.createElement('button');b.type='button';b.dataset.leagueValue=o.value;b.textContent=name;b.setAttribute('aria-current',String(o.value===select.value));b.onclick=()=>{d.close();select.value=o.value;select.dispatchEvent(new Event('change',{bubbles:true}));};section.append(b);count++;
  }
  if(!count){const p=document.createElement('p');p.textContent=tr('Keine passende Liga gefunden.','No matching league found.');list.append(p);}
 };
 search.addEventListener('input',build);d.append(header,search,list);build();d.showModal();search.focus();
}
function bindLeaguePicker(l){if(l.dataset.biLeaguePicker==='1')return;l.dataset.biLeaguePicker='1';l.setAttribute('aria-haspopup','dialog');
 const open=e=>{if(l.disabled)return;e.preventDefault();e.stopImmediatePropagation();openLeaguePicker(l);};
 l.addEventListener('pointerdown',open,true);l.addEventListener('mousedown',open,true);l.addEventListener('click',open,true);
 l.addEventListener('keydown',e=>{if(['Enter',' ','ArrowDown','ArrowUp','Home','End'].includes(e.key))open(e);},true);
}
function bind(){mount();bindUnifiedControls();const l=document.getElementById('liga');if(!l)return;extraOptions(l);bindLeaguePicker(l);if(!l.dataset.biIntlV18){l.dataset.biIntlV18='1';l.addEventListener('change',e=>{const v=clean(l.value);if(!SPECIAL[v]){closeNotice();if(mode){++extraRequest;mode=null;fixtures=[];unifiedSelecting=false;}if(panel)panel.style.display='none';specialUi(false);return}e.stopImmediatePropagation();activate(v)},true)}if(SPECIAL[clean(l.value)])specialUi(true)}
const boot=()=>{bind();new MutationObserver(bind).observe(document.body,{childList:true,subtree:true})};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();