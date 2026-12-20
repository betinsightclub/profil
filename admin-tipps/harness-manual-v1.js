/* BetInsight harness racing V1: exact ordered single selections, manual pre-race odds.
 * No tote projections, boxed combinations, or automatic settlement.
 * Reuses the existing protected publication path. */
(function(root){
'use strict';
const clean=v=>String(v??'').trim();
const markets={win:{size:1,label:'Trabrennen · Sieg / Win'},exacta:{size:2,label:'Trabrennen · Zweierwette / Exacta'},trifecta:{size:3,label:'Trabrennen · Dreierwette / Trifecta'}};
function romeStamp(date){
 const o=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date).map(x=>[x.type,x.value]));
 return {date:o.year+'-'+o.month+'-'+o.day,time:o.hour+':'+o.minute};
}
function liveCard(r){
 const match=clean(r?.name).match(/^(.+?)\s+R([1-9]\d?)(?:\s|$)/i);
 const start=new Date(r?.startDate);
 if(!match||r.country!=='IT'||!Number.isFinite(+start))return null;
 const track=match[1].replace(/\s+(?:TR|TROTTO)$/i,'').trim();
 return {track,race:match[2],...romeStamp(start)};
}
const courseKey=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function matchesMeeting(card,course,date){
 if(!card||!course||card.date!==date)return false;
 const {city,name}=course,k=courseKey(card.track);
 return !!k&&[city,name,city+' '+name].map(courseKey).includes(k);
}
const activeRunners=r=>(Array.isArray(r?.horses)?r.horses:[]).filter(h=>h?.active===true&&/^([1-9]|[1-9][0-9])$/.test(clean(h.number))&&clean(h.name));
function normalize(input,now,liveRace=null){
 if(clean(input.race_country_code)!=='IT')return null;
 const track=clean(input.track),race=clean(input.race),date=clean(input.date),time=clean(input.time),market=clean(input.market);
 const rule=markets[market],horses=(input.horses||[]).map(clean);
 if(!track||track.length>100||/[<>|;\r\n]/.test(track)||!/^([1-9]|[1-9][0-9])$/.test(race)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||date+'T'+time<=now||!rule||horses.length!==rule.size||horses.some(h=>!/^([1-9]|[1-9][0-9])$/.test(h))||new Set(horses).size!==horses.length)return null;
 if(liveRace){
  const r=liveCard(liveRace),valid=new Set(activeRunners(liveRace).map(h=>clean(h.number)));
  if(!r||r.track!==track||r.race!==race||r.date!==date||r.time!==time||horses.some(h=>!valid.has(h)))return null;
 }
 const d=new Date(date+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==date)return null;
 return {sport_key:'harness-racing',race_country_code:'IT',track,race,date,time,market,horses,game:track+' – Rennen '+race,league:track,marketLabel:rule.label,pick:horses.map(h=>'#'+h).join(' – ')};
}
function validatePrice(odds,units,cap=8){return Number.isFinite(odds)&&odds>=1.01&&odds<=1000000&&Number.isFinite(units)&&units>=.25&&units<=cap&&(units<=5?Number.isInteger(units*4):Number.isInteger(units))}
// The feed contains single-runner fixed win/place prices, not ordered combination prices.
function fixedWinQuote(selection,race,source,fetchedAt,now=Date.now()){
 const provider={"PulseScore/SNAI":"SNAI","PulseScore/Sisal":"Sisal"}[source];
 const observed=Date.parse(fetchedAt);
 if(!provider||!selection||selection.market!=="win"||selection.horses.length!==1||!race||race.active!==true||race.onlySP===true||!Number.isFinite(observed)||observed>now||now-observed>15*60*1000||Date.parse(race.startDate)<=now)return null;
 const card=liveCard(race);
 if(!card||["track","race","date","time"].some(k=>card[k]!==selection[k]))return null;
 const horse=activeRunners(race).find(h=>String(h.number)===selection.horses[0]);
 const prices=(Array.isArray(horse?.markets)?horse.markets:[]).filter(m=>m.type==="WIN"&&m.places===1&&typeof m.decimal==="number"&&Number.isFinite(m.decimal)&&m.decimal>=1.01&&m.decimal<=1000000);
 if(prices.length!==1)return null;
 return {provider,decimal:prices[0].decimal,fetchedAt};
}
const core={normalize,validatePrice,markets,liveCard,matchesMeeting,fixedWinQuote};
if(typeof module==='object'&&module.exports)module.exports=core;
if(!root.document)return;
const $=id=>document.getElementById(id);
let active=false,applied=null,panel,locked=[],lastStatus=null,calendar=null,calendarPromise=null,calendarError=false,liveRaces=[],liveState='idle',livePromise=null,liveId='',liveSource='',liveFetchedAt='',referenceQuote=null,quoteState='idle',quotePanel=null;
const lang=()=> $('bi-tipster-language')?.value==='en'?'en':'de';
const tr=(de,en)=>lang()==='en'?en:de;
const set=(id,v,event='input')=>{const e=$(id);if(e){e.value=String(v);e.dispatchEvent(new Event(event,{bubbles:true}))}};
function nowBerlin(){const {date,time}=romeStamp(new Date());return date+'T'+time}
function selectedRace(){return liveRaces.find(r=>r.id===liveId&&Date.parse(r.startDate)>Date.now())}
function spec(){const m=$('biRaceMarket').value,r=selectedRace();if(liveId&&!r)return null;return normalize({race_country_code:'IT',track:$('biRaceTrack').value,race:$('biRaceNumber').value,date:$('biRaceDate').value,time:$('biRaceTime').value,market:m,horses:['1','2','3'].slice(0,markets[m]?.size||0).map(n=>$(liveId?'biRaceRunner'+n:'biRaceHorse'+n).value)},nowBerlin(),r)}
function clearRunners(){for(let i=1;i<=3;i++)for(const prefix of ['biRaceHorse','biRaceRunner'])$(prefix+i).value=''}
function resetLive(){liveId='';clearRunners();$('biRaceNumber').value='';$('biRaceTime').value='';}
function renderRunners(){
 const race=selectedRace(),runners=activeRunners(race);
 for(const id of ['Track','Date','Number','Time'])$('biRace'+id).readOnly=!!race;
 for(let i=1;i<=3;i++){
  const input=$('biRaceHorse'+i),select=$('biRaceRunner'+i),old=select.value,label=input.parentElement.querySelector('label');
  input.hidden=!!race;select.hidden=!race;label.htmlFor=race?select.id:input.id;
  select.replaceChildren(new Option(tr('Starter auswählen','Select runner'),''),...runners.map(h=>new Option('#'+h.number+' · '+h.name,String(h.number))));
  if(runners.some(h=>String(h.number)===old))select.value=old;
 }
}
function status(de,en){lastStatus=[de,en];$('biRaceStatus').textContent=tr(de,en)}
function clear(){applied=null;referenceQuote=null;quoteState='idle';renderQuote();root.__biClearManualEvent?.();for(const id of ['manualSourceName','manualQuote','manualSourceUrl'])set(id,'');set('markt','','change');set('customMarketName','');set('customSelectionName','')}
function invalidate(){if(!active)return;clear();status('Geändert – erneut übernehmen.','Changed – apply again.')}
function renderAppliedLabels(){
 if(!active||!applied)return;
 const {track,race,league,date,time}=applied;
 const raceName=tr('Rennen ','Race ')+race;
 const matchup=track+' – '+raceName;
 const option=$('awayTeam')?.selectedOptions[0];
 if(option)option.textContent=raceName; // Keep the canonical option value unchanged.
 const leagueOption=$('liga')?.querySelector('option[data-bi-manual-league="1"]');
 if(leagueOption)leagueOption.textContent='📝 '+league+tr(' (manuell)',' (manual)');
 const confirmation=$('confirmedEvent');
 const strong=confirmation?.querySelector('strong');
 const detail=confirmation?.querySelector('br')?.nextSibling;
 if(strong)strong.textContent=matchup;
 if(detail?.nodeType===3)detail.nodeValue=league+' · '+tr('Trabrennen','Harness racing')+' · '+date+' '+time+tr(' Uhr','');
 const summary=$('gameSummary');
 if(summary)summary.textContent=matchup+' · '+league;
}
function render(){
 const count=markets[$('biRaceMarket').value]?.size||1;
 for(let i=2;i<=3;i++)$('biRaceHorseWrap'+i).hidden=i>count;
 for(const e of panel.querySelectorAll('[data-de]'))e.textContent=tr(e.dataset.de,e.dataset.en);
 if(lastStatus)$('biRaceStatus').textContent=tr(...lastStatus);
 const tile=document.querySelector('[data-bi-sport-btn="Trabrennen"]');
 if(tile)tile.textContent=tr('🏇 Trabrennen Italien','🏇 Italian harness racing');
 if(active){$('biSportNote').textContent=tr('Italienische Trabrennen · Rennkalender und manuelle Einzelrennen','Italian harness racing · calendar and manual race details');}
 const labels={win:['Sieg (Vincente)','Win (Vincente)'],exacta:['Zweierwette (Accoppiata)','Exacta (Accoppiata)'],trifecta:['Dreierwette (Tris)','Trifecta (Tris)']};
 const market=$('biRaceMarket').value;
 const instructions={win:['Startnummer des Siegers eingeben.','Enter the winner’s runner number.'],exacta:['Genau eine feste Reihenfolge: Sieger und Zweitplatzierter. Für eine andere Kombination einen separaten Tipp erstellen.','One exact ordered combination: winner and second place. Create a separate tip for another combination.'],trifecta:['Genau eine feste Reihenfolge: Sieger, Zweiter und Dritter.','One exact ordered combination: winner, second and third place.']};
 $('biRaceMarketHelp').textContent=tr(...instructions[market]||instructions.win);
 for(const opt of $('biRaceMarket').options)if(labels[opt.value])opt.textContent=tr(...labels[opt.value]);
 renderCalendar();
 renderLive();
 renderRunners();
 renderAppliedLabels();
 renderQuote();
}
function renderLive(){
 const sel=$('biRaceLive'),msg=$('biRaceLiveStatus'),list=$('biRaceLiveRunners'),btn=$('biRaceLiveRefresh');
 if(!sel||!msg||!list||!btn)return;
 const [date,key]=$('biRaceMeeting').value.split('|'),course=calendar?.courses.find(c=>c.key===key);
 const races=liveRaces.filter(r=>Date.parse(r.startDate)>Date.now()&&(!course||matchesMeeting(liveCard(r),course,date)));
 sel.replaceChildren(new Option(tr('API-Rennen auswählen','Select API race'),''),...races.map(r=>new Option(new Date(r.startDate).toLocaleString(lang()==='en'?'en-GB':'de-DE',{timeZone:'Europe/Rome'})+' · '+r.name,r.id)));
 if(races.some(r=>r.id===liveId))sel.value=liveId;
 sel.disabled=!races.length;btn.disabled=liveState==='loading';
 const messages={idle:['Rennprogramm wird beim Öffnen geladen.','Race card loads on opening.'],loading:['Rennprogramm wird abgerufen …','Loading race card …'],empty:['API erreichbar. Aktuell keine kommenden italienischen Trabrennen im Datenfeed.','API connected. No upcoming Italian harness races in the race feed at present.'],ready:[liveRaces.length+' italienische Rennen verfügbar.',liveRaces.length+' Italian races available.'],limit:['Abruflimit erreicht. Amtlicher Kalender und manuelle Eingabe bleiben verfügbar.','Request limit reached. Official calendar and manual entry remain available.'],error:['API momentan nicht verfügbar. Amtlichen Kalender oder manuelle Eingabe nutzen.','API currently unavailable. Use the official calendar or manual entry.']};
 msg.textContent=course&&liveState==='ready'?races.length?tr(races.length+' Rennen für diesen Renntag.',races.length+' races for this meeting.'):tr('Keine API-Rennen für diesen Renntag. Manuelle Eingabe bleibt möglich.','No API races for this meeting. Manual entry is still available.'):tr(...(messages[liveState]||messages.idle));
 list.replaceChildren();
 const race=liveRaces.find(r=>r.id===sel.value);if(!race)return;
 for(const h of race.horses||[]){
  const p=document.createElement('p');p.style.margin='4px 0';
  const win=h.markets?.find(m=>m.type==='WIN'&&m.places===1);
  p.textContent='#'+h.number+' · '+h.name+(h.jockey?' · '+h.jockey:'')+(h.active===true?(win?' · '+tr('Sieg','Win')+' '+win.decimal.toFixed(2):' · '+tr('Keine feste Siegquote','No fixed win price')):' · '+tr('Nichtstarter','Non-runner'));
  list.append(p);
 }
}
async function loadLive(){
 if(livePromise)return livePromise;
 liveState='loading';renderLive();
 livePromise=(async()=>{
  const token=clean(JSON.parse(sessionStorage.getItem('betinsight_admin_session_v1')||'null')?.token);
  if(!token)throw Error('SESSION');
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)));
  const session_hash=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  const res=await fetch('https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-basketball-admin',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({action:'harness-races',session_hash})});
  const data=await res.json();
  if(!res.ok||data.ok!==true){liveSource='';liveFetchedAt='';liveState=data.error==='DAILY_API_LIMIT'?'limit':'error';liveRaces=[];return;}
  liveSource=clean(data.source);liveFetchedAt=clean(data.fetched_at);
  liveRaces=(Array.isArray(data.races)?data.races:[]).filter(r=>r.country==='IT'&&r.id&&liveCard(r)&&Date.parse(r.startDate)>Date.now());
  liveState=liveRaces.length?'ready':'empty';
 })().catch(()=>{liveState='error';liveRaces=[];liveSource='';liveFetchedAt=''}).finally(()=>{
  livePromise=null;
  if(liveId){
   const r=selectedRace(),old=r&&liveCard(r);
   if(!old||old.track!==$('biRaceTrack').value||old.race!==$('biRaceNumber').value||old.date!==$('biRaceDate').value||old.time!==$('biRaceTime').value){resetLive();invalidate();}
   else if([1,2,3].some(i=>{const n=$('biRaceRunner'+i).value;return n&&!activeRunners(r).some(h=>String(h.number)===n)})){clearRunners();invalidate();}
  }
  if(referenceQuote){referenceQuote=null;quoteState='idle';for(const id of ['manualSourceName','manualQuote','manualSourceUrl'])set(id,'');}
  render();
 });
 return livePromise;
}
function chooseLive(){
 const id=$('biRaceLive').value,race=liveRaces.find(r=>r.id===id&&Date.parse(r.startDate)>Date.now()),card=liveCard(race);
 resetLive();
 if(card){
  liveId=id;
  for(const [field,val] of Object.entries({Track:card.track,Number:card.race,Date:card.date,Time:card.time}))$('biRace'+field).value=val;
 }
 invalidate();
 if(card)status('API-Rennen übernommen. Starter auswählen. Feste Originalquote separat prüfen.','API race applied. Select runners. Verify fixed original odds separately.');
 render();
}
function renderCalendar(){
 const sel=$('biRaceMeeting'),msg=$('biRaceCalendarStatus');
 if(!sel||!msg)return;
 const selected=sel.value;sel.replaceChildren(new Option(tr('Renntag auswählen','Select race meeting'),''));
 if(calendar){
  const byKey=new Map(calendar.courses.map(c=>[c.key,c]));
  const now=nowBerlin().slice(0,10);
  for(const m of calendar.meetings.filter(m=>m.date>=now)){
   const c=byKey.get(m.key);if(!c)continue;
   sel.add(new Option(m.date.split('-').reverse().join('.')+' · '+c.city+' – '+c.name,m.date+'|'+m.key));
  }
  if([...sel.options].some(o=>o.value===selected))sel.value=selected;
  msg.textContent=sel.options.length>1?tr('Amtlicher MASAF-Kalender · Stand '+calendar.source_revision+' · Einzelrennen und Starter aus dem Datenfeed oben, sofern verfügbar.','Official MASAF calendar · updated '+calendar.source_revision+' · individual races and runners from the race feed above, when available.'):tr('Keine kommenden Renntage in diesem Kalenderstand. Manuelle Eingabe möglich.','No upcoming meetings in this calendar snapshot. Manual entry is available.');
 }else msg.textContent=calendarError?tr('Rennkalender konnte nicht geladen werden. Manuelle Eingabe möglich.','Calendar could not be loaded. Manual entry is available.'):tr('Rennkalender wird geladen …','Loading race calendar …');
}
function loadCalendar(){
 if(calendar||calendarPromise)return calendarPromise;
 calendarError=false;
 calendarPromise=fetch('/admin-tipps/harness-calendar-it-v1.json?v=20261214-1',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('CALENDAR');return r.json()}).then(d=>{
  if(d.race_country_code!=='IT'||d.sport_key!=='harness-racing'||!Array.isArray(d.courses)||!Array.isArray(d.meetings))throw Error('CALENDAR_FORMAT');
  calendar=d;
  const list=$('biRaceCourseList');if(list){list.replaceChildren(...d.courses.map(c=>new Option(c.city+' – '+c.name,c.city)));}
 }).catch(()=>{calendarError=true}).finally(()=>{calendarPromise=null;renderCalendar()});
 return calendarPromise;
}
function chooseMeeting(){
 const [date,key]=$('biRaceMeeting').value.split('|');
 const c=calendar?.courses.find(x=>x.key===key);
 resetLive();
 $('biRaceTrack').value=c?.city||'';
 $('biRaceDate').value=c?date:'';
 invalidate();
 if(c)status('Renntag übernommen. Wähle ein verfügbares Rennen oder erfasse es manuell.','Meeting selected. Choose an available race or enter it manually.');
 render();

}
function currentQuote(){
 const s=spec();
 if(!active||!applied||!s||JSON.stringify(s)!==JSON.stringify(applied))return null;
 return fixedWinQuote(s,selectedRace(),liveSource,liveFetchedAt);
}
function renderQuote(){
 if(!quotePanel)return;
 quotePanel.hidden=!active||!applied;
 for(const el of quotePanel.querySelectorAll('[data-q-de]'))el.textContent=tr(el.dataset.qDe,el.dataset.qEn);
 const msg=$('biRaceQuoteStatus'),option=$('biRaceQuoteOption'),btn=$('biRaceQuoteFetch');
 if(!msg||!option||!btn)return;
 btn.disabled=!applied||!liveId||applied.market!=='win';
 const q=referenceQuote;
 option.hidden=!q;
 option.textContent=q?q.provider+' · '+String(q.decimal)+' · '+tr('Übernehmen','Use quote'):'';
 const messages={idle:['Feste Siegquote aus dem geladenen Rennprogramm prüfen.','Check the fixed win price from the loaded race card.'],unavailable:['Keine eindeutige feste Siegquote verfügbar. Manuelle Eingabe bleibt möglich.','No unambiguous fixed win price available. Manual entry remains available.'],ready:[q?('Datenabruf: '+new Date(q.fetchedAt).toLocaleString('de-DE',{timeZone:'Europe/Rome'})+' (Rom). Kein garantierter Livepreis.'):'',q?('Data fetched: '+new Date(q.fetchedAt).toLocaleString('en-GB',{timeZone:'Europe/Rome'})+' (Rome). Not a guaranteed live price.'):''],used:['Referenzquote übernommen.','Reference price applied.']};
 msg.textContent=applied&&applied.market!=='win'?tr('Für diese Kombinationswettart liefert der Feed keine bestätigte feste Quote.','The feed does not provide a verified fixed price for this ordered market.'):!liveId?tr('Manuelles Rennen: bitte Originalquote selbst erfassen.','Manual race: enter original odds yourself.'):tr(...(messages[quoteState]||messages.idle));
}
function findQuote(){referenceQuote=currentQuote();quoteState=referenceQuote?'ready':'unavailable';renderQuote();}
function useQuote(){
 const q=currentQuote();
 if(!q||!referenceQuote||JSON.stringify(q)!==JSON.stringify(referenceQuote)){referenceQuote=null;quoteState='unavailable';renderQuote();return;}
 set('manualSourceName',q.provider);set('manualQuote',q.decimal);set('manualSourceUrl','');
 quoteState='used';renderQuote();
}
function chooseRecommendedBookmaker(name){
 if(!active||!applied||!['BetFlag','Sisal Matchpoint','SNAI'].includes(name))return;
 const field=$('manualSourceName');if(!field)return;
 if(clean(field.value)!==name){
  referenceQuote=null;quoteState='idle';
  set('manualQuote','');set('manualSourceUrl','');
  set('manualSourceName',name);
  renderQuote();
 }
}
function mountQuote(){
 const fields=$('manualSourceName');
 if(!fields)return;
 const anchor=fields.closest('.row')||fields.parentElement;
 quotePanel=document.createElement('div');
 quotePanel.id='biRaceQuoteBox';
 quotePanel.hidden=true;
 quotePanel.style.cssText='margin:12px 0;padding:12px;border:1px solid rgba(0,218,255,.35);border-radius:12px';
 quotePanel.innerHTML='<p data-q-de="Von Santo genannte Originalquellen" data-q-en="Original sources named by Santo" style="font-weight:700;margin:0 0 8px"></p><div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px"><button type="button" class="btn secondary" data-race-source="BetFlag">BetFlag</button><button type="button" class="btn secondary" data-race-source="Sisal Matchpoint">Sisal Matchpoint</button><button type="button" class="btn secondary" data-race-source="SNAI">SNAI</button></div><p data-q-de="Auswahl übernimmt nur den Namen. Bitte die tatsächliche feste Quote für dieses Rennen selbst prüfen und eintragen. Keine bestätigte Verfügbarkeit." data-q-en="Selection fills the source name only. Verify and enter the actual fixed price for this race. Availability is not confirmed." style="font-size:12px;color:#b9d8e8;margin:0 0 12px"></p><button type="button" class="btn" id="biRaceQuoteFetch" data-q-de="Originalquote abrufen" data-q-en="Retrieve reference odds" style="width:100%"></button><p id="biRaceQuoteStatus" role="status" style="font-size:13px;margin:8px 0"></p><button type="button" class="btn secondary" id="biRaceQuoteOption" hidden style="width:100%"></button>';
 anchor.before(quotePanel);
 for(const button of quotePanel.querySelectorAll('[data-race-source]'))button.addEventListener('click',()=>chooseRecommendedBookmaker(button.dataset.raceSource));
 $('biRaceQuoteFetch').addEventListener('click',findQuote);
 $('biRaceQuoteOption').addEventListener('click',useQuote);
 renderQuote();
}
function apply(){const s=spec();if(!s||typeof root.__biUseManualEvent!=='function'){clear();const date=$('biRaceDate').value,time=$('biRaceTime').value;if(date&&time&&date+'T'+time<=nowBerlin())status('Die Startzeit des Rennens liegt bereits in der Vergangenheit (Rom).','The race start time is already in the past (Rome).');else status('Bitte gültige Renndaten und unterschiedliche Pferdenummern eingeben.','Enter valid race data and distinct horse numbers.');return}
 clear();const slug=s.track.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').slice(0,40);
 root.__biUseManualEvent({manual_event_id:'BI-HARNESS-IT-'+s.date.replaceAll('-','')+'-'+slug+'-'+s.race,api_event_id:'',sport_key:'harness_racing_manual',race_country_code:s.race_country_code,event_source:'MANUAL_HARNESS_RACING',spielart:'Trabrennen',sportart:'Trabrennen',wettbewerb:s.league,home_team:s.track,away_team:'Rennen '+s.race,spiel_datum:s.date,anpfiff:s.time});
 set('sportart','Trabrennen');set('markt','Eigener Markt','change');set('referenceMode','own','change');set('customMarketName',s.marketLabel);set('customSelectionName',s.pick);applied=s;renderAppliedLabels();renderQuote();status('Übernommen. Bitte Buchmacher und feste Originalquote erfassen.','Applied. Enter bookmaker and fixed original odds.');
}
function enter(){active=true;applied=null;panel.hidden=false;document.body.classList.add('bi-harness-active');const sport=$('sportart');if(sport?.tagName==='SELECT'&&![...sport.options].some(o=>o.value==='Trabrennen'))sport.add(new Option('Trabrennen','Trabrennen'));if($('liveAlarmToggle')?.getAttribute('aria-pressed')==='true')$('liveAlarmToggle').click();for(const id of ['markt','selection','line','customMarketName','customSelectionName','referenceMode','liveAlarmToggle']){const e=$(id);if(e){locked.push([e,e.disabled]);e.disabled=true}}for(const id of ['markt','selection','line','referenceMode'])$(id)?.parentElement?.classList.add('bi-harness-native');clear();set('sportart','Trabrennen');render();loadCalendar();loadLive();status('Nur einzelne, geordnete Wetten mit fester Quote.','Only single ordered bets with fixed odds.')}
function leave(){if(!active)return;if(liveId)resetLive();active=false;clear();panel.hidden=true;document.body.classList.remove('bi-harness-active');for(const [e,d] of locked)e.disabled=d;locked=[];document.querySelectorAll('.bi-harness-native').forEach(e=>e.classList.remove('bi-harness-native'));set('sportart','Fussball')}
function mount(host){panel=host;panel.setAttribute('data-bi-props','harness');const css=document.createElement('style');css.textContent='.bi-harness-active #bi-props,.bi-harness-active .bi-harness-native,.bi-harness-active #customMarketWrap,.bi-harness-active #customSelectionWrap,.bi-harness-active #comboSection,.bi-harness-active #liveAlarmSection{display:none!important}#biHarnessPanel[hidden],#biHarnessPanel [hidden]{display:none!important}#biHarnessPanel .race-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#biHarnessPanel input,#biHarnessPanel select{width:100%;box-sizing:border-box}#biHarnessPanel label{display:block;margin-bottom:5px}@media(max-width:650px){#biHarnessPanel .race-grid{grid-template-columns:1fr}}';document.head.append(css);
 const field=(id,de,en,type='text',attrs='')=>'<div id="biRace'+id+'Wrap"><label for="biRace'+id+'" data-de="'+de+'" data-en="'+en+'"></label><input id="biRace'+id+'" type="'+type+'" '+attrs+'></div>';
 panel.innerHTML='<h3 data-de="Trabrennen Italien" data-en="Italian harness racing"></h3><p role="note" style="color:#ffcf82;font-weight:700" data-de="Renndaten und Tipp erfassen und prüfen. Private Übungen und Veröffentlichung benötigen eine gesonderte Vertragsfreigabe." data-en="Enter and check race details and picks. Private practice and publication require separate contract approval."></p><p data-de="Rennland: Italien · Rennkalender · manuelle Einzelrennen · feste Originalquote." data-en="Race country: Italy · race calendar · manual race details · fixed original odds."></p><div style="margin-bottom:12px"><label for="biRaceLive" data-de="Aktuelle italienische Rennen" data-en="Current Italian races"></label><select id="biRaceLive"></select><button type="button" class="btn secondary" id="biRaceLiveRefresh" data-de="Rennprogramm aktualisieren" data-en="Refresh race card" style="margin-top:8px;width:100%"></button><p id="biRaceLiveStatus" role="status" style="font-size:13px;color:#b9d8e8"></p><div id="biRaceLiveRunners" style="font-size:13px"></div></div><div><label for="biRaceMeeting" data-de="Amtlichen Renntag auswählen" data-en="Select official race meeting"></label><select id="biRaceMeeting"></select><p id="biRaceCalendarStatus" role="status" style="font-size:12px;color:#b9d8e8"></p><datalist id="biRaceCourseList"></datalist></div><div class="race-grid">'+field('Track','Rennbahn','Racecourse','text','maxlength="100" list="biRaceCourseList"')+field('Number','Rennnummer','Race number','number','min="1" max="99" step="1"')+field('Date','Datum (Rom)','Date (Rome)','date')+field('Time','Startzeit (Rom)','Start time (Rome)','time')+'<div><label for="biRaceMarket" data-de="Wettart" data-en="Bet type"></label><select id="biRaceMarket"><option value="win">Sieg / Win</option><option value="exacta">Zweierwette / Exacta</option><option value="trifecta">Dreierwette / Trifecta</option></select></div>'+field('Horse1','1. Platz – Startnummer','1st place – runner number','number','min="1" max="99" step="1"')+field('Horse2','2. Platz – Startnummer','2nd place – runner number','number','min="1" max="99" step="1"').replace('biRaceHorse2Wrap','biRaceHorseWrap2')+field('Horse3','3. Platz – Startnummer','3rd place – runner number','number','min="1" max="99" step="1"').replace('biRaceHorse3Wrap','biRaceHorseWrap3')+'</div><p id="biRaceMarketHelp" role="status" style="font-size:13px;color:#b9d8e8;margin:10px 0 4px"></p><p data-de="Sieg, Zweier- und Dreierwette jeweils einzeln erfassen, mit eigener Originalquote und eigenem Freischaltpreis." data-en="Submit win, exacta and trifecta separately, each with its own original odds and unlock price." style="font-size:12px;color:#b9d8e8;margin:4px 0"></p><button type="button" class="btn" id="biRaceApply" style="margin-top:12px;width:100%" data-de="Rennen und Auswahl übernehmen" data-en="Apply race and selection"></button><div id="biRaceStatus" role="status"></div>';
 const meeting=$('biRaceMeeting').parentElement;
 panel.insertBefore(meeting,$('biRaceLive').parentElement);
 for(let i=1;i<=3;i++){
  const select=document.createElement('select');select.id='biRaceRunner'+i;select.hidden=true;
  $('biRaceHorse'+i).after(select);
  select.addEventListener('change',invalidate);
 }
 panel.addEventListener('input',e=>{if(e.target.matches('input'))invalidate()});$('biRaceMarket').addEventListener('change',()=>{invalidate();render()});$('biRaceMeeting').addEventListener('change',chooseMeeting);$('biRaceLive').addEventListener('change',chooseLive);$('biRaceLiveRefresh').addEventListener('click',loadLive);$('biRaceApply').addEventListener('click',apply);document.addEventListener('change',e=>{if(e.target.id==='bi-tipster-language'){render();queueMicrotask(render)}});mountQuote();render();
}
// Preserve the preview hold for all accounts without verified V6 harness permissions.
const accessMode=()=>document.documentElement.dataset.biHarnessAccess||'blocked';
document.addEventListener('click',e=>{
 if(!active||!e.target.closest?.('#saveBtn,#publishBtn')||document.documentElement.dataset.biHarnessSharedSave==='true'||['practice','live'].includes(accessMode()))return;
 e.preventDefault();e.stopImmediatePropagation();
 const de='Tippabgabe noch nicht freigegeben. Bitte Seite aktualisieren.',en='Prediction submission not enabled. Please refresh the page.';
 status(de,en);const btn=e.target.closest('#saveBtn,#publishBtn');let msg=document.getElementById('biHarnessSaveFeedback');
 if(!msg){msg=document.createElement('p');msg.id='biHarnessSaveFeedback';msg.setAttribute('role','status');msg.style.color='#ffcf82';btn.parentElement.insertAdjacentElement('afterend',msg)}msg.textContent=tr(de,en);
},true);
const prior=root.fetch.bind(root);
root.fetch=async(input,init)=>{
 const url=typeof input==='string'?input:input?.url||'';
 if(active){
   let body={};try{body=JSON.parse(typeof init?.body==='string'?init.body:'{}')}catch(_){}
   const practice=body.payload?.practice_operation==='submit'||body.practice_operation==='submit';
   const publish=/route=tip-historical-publish|\/betinsight-admin-tip-publish/.test(url);
   const hold=()=>new Response(JSON.stringify({ok:false,error:'HARNESS_PREVIEW_ONLY_V1',message:'Trabrennen Italien: Vertrags- und Veröffentlichungsfreigabe erforderlich.'}),{status:403,headers:{'Content-Type':'application/json'}});
   if(practice){
     if(accessMode()!=='practice'||!url.includes('/functions/v1/betinsight-admin-tipster-access')||body.action!=='contract-update'||body.payload?.practice_operation!=='submit')return hold();
     const s=spec(), d=body.payload,quote=Number($('manualQuote')?.value),price=Number(d.units);
     if(!s||!applied||JSON.stringify(s)!==JSON.stringify(applied)||!clean($('manualSourceName')?.value)||!validatePrice(quote,price)||$('customMarketName')?.value!==s.marketLabel||$('customSelectionName')?.value!==s.pick||d.event_date!==s.date||String(d.event_time).slice(0,5)!==s.time)return new Response(JSON.stringify({ok:false,error:'INVALID_PRACTICE_FIELDS'}),{status:400,headers:{'Content-Type':'application/json'}});
     body.payload={...d,sport:'harness_racing',match:s.game,league:s.league,market:s.marketLabel,pick:s.pick,odds:quote};
     return prior(input,{...init,body:JSON.stringify(body)});
   }
   if((publish||body.tipp_id)&&(!publish||accessMode()!=='live'))return hold();
 }
 if(!active||!(/route=tip-historical-publish|\/betinsight-admin-tip-publish/.test(url)))return prior(input,init);
 const deny=()=>new Response(JSON.stringify({ok:false,error:'HARNESS_VALIDATION',message:'Trabrennen: Rennen, Auswahl, feste Originalquote und Units prüfen.'}),{status:400,headers:{'Content-Type':'application/json'}});
 try{const s=spec();if(!s||!applied||JSON.stringify(s)!==JSON.stringify(applied)||typeof init?.body!=='string')return deny();const p=JSON.parse(init.body),quote=Number($('manualQuote')?.value),price=Number(p.preis_units);
 if(!p.tipp_id||p.kombi==='JA'||p.live_alarm==='JA'||$('markt')?.value!=='Eigener Markt'||$('referenceMode')?.value!=='own'||!clean($('manualSourceName')?.value)||!validatePrice(quote,price)||$('customMarketName')?.value!==s.marketLabel||$('customSelectionName')?.value!==s.pick)return deny();
 Object.assign(p,{race_country_code:s.race_country_code,sportart:'Trabrennen',spielart:'Trabrennen',spiel:s.game,liga:s.league,markt:s.marketLabel,tipp:s.pick,markt_label:s.marketLabel,selection_label:s.pick,selection_key:s.pick,market_key:'harness_racing_manual_'+s.market,home_team:s.track,away_team:'Rennen '+s.race,spiel_datum:s.date.split('-').reverse().join('.'),anpfiff:s.time,quote:String(quote),event_source:'MANUAL_HARNESS_RACING',odds_api_status:'MANUAL',api_event_id:'',live_alarm:'NEIN',live_alarm_1:'NEIN',kombi:'NEIN'});
 return prior(input,{...init,body:JSON.stringify(p)});
 }catch(_){return deny()}
};
root.BetInsightHarness={mount,enter,leave};
})(typeof window==='object'?window:globalThis);
