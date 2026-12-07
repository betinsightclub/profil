/* Basketball manual pre-match terminal, built on the existing event/custom-market bridge.
 * No automatic odds, automatic settlement, combo or time-critical live support in this phase.
 */
(()=>{
'use strict';
const $=id=>document.getElementById(id), clean=v=>String(v??'').trim();
let active=false, applied=null, panel=null, locked=[], apiEvent=null, apiMode=true, leagueRows=[], eventRows=[], quoteRows=[], requestSeq=0, quoteSeq=0, selectedQuote=null;
const copy={
de:{title:'Basketball-Spiel und Wettmarkt',note:'API-Spiele und Originalquoten · manuelle Eingabe bei fehlenden Daten. Ergebnisprüfung manuell. Nur Einzelwetten vor Spielbeginn.',noteManual:'Manuelle Originalquote · Ergebnisprüfung manuell. Nur Einzelwetten vor Spielbeginn.',league:'Liga / Wettbewerb',home:'Heimteam',away:'Auswärtsteam',date:'Spieldatum (Deutschland)',time:'Spielbeginn (Deutschland)',period:'Spielabschnitt',market:'Wettmarkt',choice:'Auswahl',line:'Linie / Handicap des gewählten Teams',apply:'Spiel und Auswahl übernehmen',ready:'Übernommen. Jetzt unten Buchmacher und Originalquote eintragen.',missing:'Bitte alle Felder und eine gültige Linie ausfüllen. Spielbeginn muss in der Zukunft liegen.',changed:'Geändert – bitte erneut übernehmen.',choose:'Bitte auswählen',full:'Gesamtes Spiel inkl. Verlängerung',reg:'Reguläre Spielzeit ohne Verlängerung',h1:'1. Halbzeit',h2:'2. Halbzeit',q1:'1. Viertel',q2:'2. Viertel',q3:'3. Viertel',q4:'4. Viertel',win:'Sieger (2-Wege, inkl. Verlängerung)',spread:'Handicap / Spread',total:'Gesamtpunkte Über / Unter',over:'Über',under:'Unter'},
en:{title:'Basketball game and market',note:'API games and original odds · manual entry when data is unavailable. Manual result review. Pre-match singles only.',noteManual:'Manual original odds · manual result review. Pre-match singles only.',league:'League / competition',home:'Home team',away:'Away team',date:'Game date (Germany)',time:'Tip-off (Germany)',period:'Period',market:'Market',choice:'Selection',line:'Line / handicap of selected team',apply:'Use game and selection',ready:'Applied. Enter the bookmaker and original odds below.',missing:'Complete all fields and a valid line. Tip-off must be in the future.',changed:'Changed – apply again.',choose:'Please select',full:'Full game including overtime',reg:'Regulation time excluding overtime',h1:'First half',h2:'Second half',q1:'First quarter',q2:'Second quarter',q3:'Third quarter',q4:'Fourth quarter',win:'Winner (2-way including overtime)',spread:'Handicap / spread',total:'Total points over / under',over:'Over',under:'Under'}
};
const lang=()=> $('bi-tipster-language')?.value==='en'?'en':'de';
const t=()=>copy[lang()], get=id=>clean($('biBasket'+id)?.value);
const emit=(el,event='input')=>el?.dispatchEvent(new Event(event,{bubbles:true}));
const set=(id,v,event='input')=>{const el=$(id);if(el){el.value=String(v);emit(el,event)}};
const options=(id,items,prev)=>{const el=$('biBasket'+id);el.replaceChildren(...items.map(([v,l])=>new Option(l,v)));el.value=items.some(([v])=>v===prev)?prev:''};
function nowBerlin(){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const o=Object.fromEntries(p.map(x=>[x.type,x.value]));return o.year+'-'+o.month+'-'+o.day+'T'+o.hour+':'+o.minute}
function status(key){panel.dataset.status=key;const el=$('biBasketStatus');if(el)el.textContent=t()[key]||''}
function render(){
 if(!panel)return;const l=t(),market=get('Market'),period=get('Period'),choice=get('Choice');
 for(const el of panel.querySelectorAll('[data-basket-copy]'))el.textContent=l[el.dataset.basketCopy==='note'&&!apiMode?'noteManual':el.dataset.basketCopy]||'';
 options('Market',[['',l.choose],['win',l.win],['spread',l.spread],['total',l.total]],market);
 options('Period',[['',l.choose],...((market==='win')?['full']:['full','reg','h1','h2','q1','q2','q3','q4']).map(k=>[k,l[k]])],market==='win'?'full':period);
 options('Choice',[['',l.choose],...(market==='total'?[['over',l.over],['under',l.under]]:market?[['home',get('Home')||l.home],['away',get('Away')||l.away]]:[])],choice);
 $('biBasketLineWrap').hidden=!['spread','total'].includes(market);
 $('biBasketLine').min=market==='total'?'0':'-1000';$('biBasketLine').max='1000';
 status(panel.dataset.status||'');
}
function clearReference(){quoteSeq++;selectedQuote=null;quoteRows=[];if($('biBasketQuotes'))$('biBasketQuotes').replaceChildren(new Option(t().choose,''));for(const id of ['manualSourceName','manualQuote','manualSourceUrl'])set(id,'');if(typeof window.__biSetExternalReference==='function')window.__biSetExternalReference(null)}
function invalidate(){applied=null;clearReference();if(typeof window.__biClearManualEvent==='function')window.__biClearManualEvent();set('markt','','change');status('changed')}
function spec(){
 const home=get('Home'),away=get('Away'),league=get('League'),date=get('Date'),time=get('Time'),period=get('Period'),market=get('Market'),choice=get('Choice'),raw=get('Line'),line=Number(raw);
 if(!home||!away||home.toLowerCase()===away.toLowerCase()||!league||!date||!time||date+'T'+time<=nowBerlin()||!period||!market||!choice)return null;
 if(!['full','reg','h1','h2','q1','q2','q3','q4'].includes(period)||!['win','spread','total'].includes(market)||market==='win'&&period!=='full')return null;
 if(market==='total'?!['over','under'].includes(choice):!['home','away'].includes(choice))return null;
 // Restrict first release to half-point lines: no ambiguous push settlement.
 if(market!=='win'&&(!raw||!Number.isFinite(line)||Math.abs(line)>1000||!Number.isInteger(line*2)||Number.isInteger(line)||market==='total'&&line<=0))return null;
 const team=choice==='home'?home:away;
 const marketLabel='Basketball · '+copy.de[market]+' · '+copy.de[period];
 const pick=market==='win'?team:market==='spread'?team+' '+(line>0?'+':'')+line:(choice==='over'?'Über':'Unter')+' '+line+' Punkte';
 return {home,away,league,date,time,market,period,choice,line:market==='win'?null:line,marketLabel,pick};
}
function apply(){
 const s=spec();if(!s){invalidate();status('missing');return}
 if(typeof window.__biUseManualEvent!=='function'){status('missing');return}
 clearReference();const slug=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').slice(0,20);
 const meta={manual_event_id:'BI-BASKET-'+s.date.replaceAll('-','')+'-'+s.time.replace(':','')+'-'+slug(s.home)+'-'+slug(s.away),api_event_id:'',sport_key:'basketball_manual',api_sport_key:'basketball_manual',event_source:'MANUAL_BASKETBALL',spielart:'Basketball',sportart:'Basketball',wettbewerb:s.league,home_team:s.home,away_team:s.away,spiel_datum:s.date,anpfiff:s.time};
 if(apiMode&&apiEvent){
  if(s.home!==apiEvent.home_team||s.away!==apiEvent.away_team||s.league!==apiEvent.league)return;
  Object.assign(meta,{manual_event_id:'',api_event_id:apiEvent.id,sport_key:apiEvent.sport_key,api_sport_key:apiEvent.sport_key,api_commence_time:apiEvent.commence_time,event_source:'ODDS_API_BASKETBALL'});
 }
 window.__biUseManualEvent(meta);
 set('sportart','Basketball');set('markt','Eigener Markt','change');set('referenceMode','own','change');set('customMarketName',s.marketLabel);set('customSelectionName',s.pick);
 applied=s;status('ready');if(apiMode&&apiEvent)apiStatus('ready');
}
function lock(el){if(!el)return;locked.push([el,el.disabled]);el.disabled=true}
function enter(){
 active=true;applied=null;document.body.classList.add('bi-basketball-active');panel.hidden=false;
 if($('liveAlarmToggle')?.getAttribute('aria-pressed')==='true')$('liveAlarmToggle').click();
 for(const id of ['markt','selection','line','customMarketName','customSelectionName','referenceMode','liveAlarmToggle'])lock($(id));
 // Native disabled controls can still be set by the existing terminal bridge.
 for(const id of ['markt','selection','line','referenceMode'])$(id)?.parentElement?.classList.add('bi-basket-native');
 set('sportart','Basketball');clearReference();set('markt','','change');status('');render();switchMode(true); 
}
function leave(){
 if(!active)return;active=false;requestSeq++;apiEvent=null;invalidate();document.body.classList.remove('bi-basketball-active');panel.hidden=true;
 for(const [el,disabled,checked] of locked){el.disabled=disabled;if(checked!==undefined)el.checked=checked}
 locked=[];document.querySelectorAll('.bi-basket-native').forEach(el=>el.classList.remove('bi-basket-native'));
 set('sportart','Fussball');status('');
}
const apiCopy={
 de:{auto:'Spiele automatisch auswählen',manual:'Spiel nicht gefunden? Manuell erfassen',league:'Liga auswählen',home:'Heimteam auswählen',away:'Auswärtsteam auswählen',event:'Spiel bestätigen',fetch:'Originalquoten abrufen',choose:'Buchmacherquote auswählen',loading:'Daten werden geladen …',ready:'Spiel übernommen. Markt und Auswahl bestätigen, dann Originalquoten abrufen.',unavailable:'Keine passenden Daten verfügbar. Manuelle Erfassung bleibt möglich.',unsupported:'Für diesen Spielabschnitt ist noch keine automatische Quote bestätigt. Bitte manuell eingeben.',quote:'Originalquote übernommen.',eventLabel:'Spiel auswählen'},
 en:{auto:'Select games automatically',manual:'Game not found? Enter manually',league:'Select league',home:'Select home team',away:'Select away team',event:'Confirm game',fetch:'Retrieve original odds',choose:'Select bookmaker odds',loading:'Loading data …',ready:'Game selected. Confirm market and selection, then retrieve original odds.',unavailable:'No matching data available. Manual entry is still possible.',unsupported:'Automatic odds are not yet verified for this period. Enter odds manually.',quote:'Original odds selected.',eventLabel:'Select game'}
};
const at=()=>apiCopy[lang()];
function apiStatus(key){const el=$('biBasketApiStatus');if(el){el.dataset.key=key;el.textContent=at()[key]||''}}
function apiRender(){for(const el of panel.querySelectorAll('[data-basket-api-copy]'))el.textContent=at()[el.dataset.basketApiCopy]||'';const st=$('biBasketApiStatus');if(st)apiStatus(st.dataset.key||'');}
function apiOptions(id,rows,placeholder){const el=$(id);el.replaceChildren(new Option(placeholder,''),...rows.map(([v,l])=>new Option(l,v)));el.disabled=!rows.length;}
async function apiRequest(action,extra={}){
 const token=clean(JSON.parse(sessionStorage.getItem('betinsight_admin_session_v1')||'null')?.token);
 if(!token)throw Error('Admin session required');
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token)));
 const session_hash=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 const res=await fetch('https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-basketball-admin',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({action,session_hash,...extra})});
 const data=await res.json();if(!res.ok||data.ok!==true)throw Error('API unavailable');return data;
}
async function loadLeagues(){
 const seq=++requestSeq;apiStatus('loading');apiOptions('biBasketApiLeague',[],at().league);
 try{const d=await apiRequest('leagues');if(seq!==requestSeq||!active||!apiMode)return;leagueRows=Array.isArray(d.leagues)?d.leagues:[];apiOptions('biBasketApiLeague',leagueRows.map(x=>[x.sport_key,x.title]),at().league);apiStatus(leagueRows.length?'':'unavailable')}catch(_){if(seq===requestSeq)apiStatus('unavailable')}
}
function resetEvent(){apiEvent=null;invalidate();for(const id of ['League','Home','Away','Date','Time'])$('biBasket'+id).value='';render();}
async function loadEvents(){
 const key=$('biBasketApiLeague').value,seq=++requestSeq;resetEvent();eventRows=[];
 for(const id of ['Home','Away','Event'])apiOptions('biBasketApi'+id,[],at()[id==='Event'?'eventLabel':id.toLowerCase()]);
 if(!key)return;window.BetInsightFixtureTraceStart?.('basketball');apiStatus('loading');
 try{const d=await apiRequest('events',{sport_key:key});if(seq!==requestSeq||!active||!apiMode)return;eventRows=(d.events||[]).filter(x=>x.sport_key===key&&Date.parse(x.commence_time)>Date.now());apiOptions('biBasketApiHome',[...new Set(eventRows.map(x=>x.home_team))].sort().map(x=>[x,x]),at().home);window.BetInsightFixtureTraceStep?.('The Odds API',eventRows.length?'found':'empty',eventRows.length);apiStatus(eventRows.length?'':'unavailable');if(!eventRows.length)window.BetInsightFixtureNotice?.('empty',leagueRows.find(x=>x.sport_key===key)?.title,'basketball')}catch(_){if(seq===requestSeq&&active&&apiMode){window.BetInsightFixtureTraceStep?.('The Odds API','error');apiStatus('unavailable');window.BetInsightFixtureNotice?.('error',leagueRows.find(x=>x.sport_key===key)?.title,'basketball')}}
}
function pickHome(){resetEvent();const home=$('biBasketApiHome').value;apiOptions('biBasketApiAway',[...new Set(eventRows.filter(x=>x.home_team===home).map(x=>x.away_team))].sort().map(x=>[x,x]),at().away);apiOptions('biBasketApiEvent',[],at().eventLabel)}
function pickAway(){resetEvent();const home=$('biBasketApiHome').value,away=$('biBasketApiAway').value;const rows=eventRows.filter(x=>x.home_team===home&&x.away_team===away);apiOptions('biBasketApiEvent',rows.map(x=>[x.id,new Date(x.commence_time).toLocaleString(lang()==='en'?'en-GB':'de-DE',{timeZone:'Europe/Berlin'})]),at().eventLabel);if(rows.length===1)$('biBasketApiEvent').value=rows[0].id}
function useApiEvent(){
 resetEvent();const ev=eventRows.find(x=>x.id===$('biBasketApiEvent').value&&x.home_team===$('biBasketApiHome').value&&x.away_team===$('biBasketApiAway').value);
 if(!ev||Date.parse(ev.commence_time)<=Date.now())return apiStatus('unavailable');
 const league=leagueRows.find(x=>x.sport_key===ev.sport_key)?.title;if(!league)return apiStatus('unavailable');
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ev.commence_time)).map(p=>[p.type,p.value]));
 apiEvent={...ev,league};for(const [id,v] of Object.entries({League:league,Home:ev.home_team,Away:ev.away_team,Date:parts.year+'-'+parts.month+'-'+parts.day,Time:parts.hour+':'+parts.minute}))$('biBasket'+id).value=v;
 render();apiStatus('ready');
}
async function loadQuotes(){
 const s=spec(),event=apiEvent;if(!applied||!s||!event||JSON.stringify(s)!==JSON.stringify(applied))return apiStatus('unavailable');
 clearReference();const seq=++quoteSeq;
 if(s.period!=='full')return apiStatus('unsupported');
 const key={win:'h2h',spread:'spreads',total:'totals'}[s.market];apiStatus('loading');
 try{
 const d=await apiRequest('odds',{sport_key:event.sport_key,event_id:event.id,market_key:key});if(seq!==quoteSeq||!active||!apiMode||apiEvent!==event||JSON.stringify(applied)!==JSON.stringify(s))return;
 const o=d.odds;if(o?.id!==event.id||o.sport_key!==event.sport_key||o.home_team!==s.home||o.away_team!==s.away)return apiStatus('unavailable');
 const target=s.market==='total'?(s.choice==='over'?'Over':'Under'):(s.choice==='home'?s.home:s.away);
 const rows=[];for(const b of o.bookmakers||[])for(const m of b.markets||[])if(m.key===key)for(const v of m.outcomes||[])if(v.name===target&&(s.market==='win'||(v.point!==null&&v.point!==undefined&&Number(v.point)===s.line))&&Number(v.price)>1)rows.push({bookmaker:b.title||b.key,key:b.key,price:Number(v.price),link:typeof v.link==='string'&&/^https:\/\//i.test(v.link)?v.link:'',market:key});
 quoteRows=rows;apiOptions('biBasketQuotes',rows.map((x,i)=>[String(i),x.bookmaker+' · '+x.price.toFixed(2)]),at().choose);apiStatus(rows.length?'':'unavailable');
 }catch(_){if(seq===quoteSeq)apiStatus('unavailable')}
}
function useQuote(){const i=$('biBasketQuotes').value;if(i==='')return;const q=quoteRows[Number(i)];if(!q)return;set('manualSourceName',q.bookmaker);set('manualQuote',q.price);set('manualSourceUrl',q.link);selectedQuote=q;apiStatus('quote')}
function switchMode(auto){
 requestSeq++;apiMode=auto;resetEvent();$('biBasketApiBox').hidden=!auto;
 for(const id of ['League','Home','Away','Date','Time'])$('biBasket'+id).parentElement.hidden=auto;
 $('biBasketQuoteBox').hidden=!auto;
 $('biBasketMode').dataset.basketApiCopy=auto?'manual':'auto';apiRender();if(auto)loadLeagues();
}
function mountApi(){
 const wrap=document.createElement('div');wrap.innerHTML='<div id="biBasketApiBox"><div class="basket-grid">'+['League','Home','Away','Event'].map(id=>'<div><label for="biBasketApi'+id+'" data-basket-api-copy="'+(id==='Event'?'eventLabel':id.toLowerCase())+'"></label><select id="biBasketApi'+id+'"></select></div>').join('')+'</div><button type="button" class="btn" id="biBasketConfirm" data-basket-api-copy="event" style="margin-top:10px;width:100%"></button></div><button type="button" class="btn secondary" id="biBasketMode" data-basket-api-copy="manual" style="margin:10px 0;width:100%"></button>';
 panel.querySelector('.basket-grid').before(wrap);
 const box=document.createElement('div');box.id='biBasketQuoteBox';box.innerHTML='<button type="button" class="btn" id="biBasketFetch" data-basket-api-copy="fetch" style="width:100%;margin-top:10px"></button><select id="biBasketQuotes" style="margin-top:8px"></select>';panel.append(box);
 const st=document.createElement('div');st.id='biBasketApiStatus';st.setAttribute('role','status');st.style.marginTop='8px';panel.append(st);
 $('biBasketMode').addEventListener('click',()=>switchMode(!apiMode));$('biBasketApiLeague').addEventListener('change',loadEvents);$('biBasketApiHome').addEventListener('change',pickHome);$('biBasketApiAway').addEventListener('change',pickAway);$('biBasketConfirm').addEventListener('click',useApiEvent);$('biBasketFetch').addEventListener('click',loadQuotes);$('biBasketQuotes').addEventListener('change',useQuote);
 document.addEventListener('change',e=>{if(e.target.id==='bi-tipster-language')apiRender()});apiRender();
}

function mount(host){
 panel=host;panel.setAttribute('data-bi-props','basketball');
 const css=document.createElement('style');css.textContent='.bi-basketball-active #bi-props,.bi-basketball-active .bi-basket-native,.bi-basketball-active #customMarketWrap,.bi-basketball-active #customSelectionWrap,.bi-basketball-active #comboSection,.bi-basketball-active #liveAlarmSection{display:none!important}#biBasketballPanel[hidden],#biBasketballPanel [hidden]{display:none!important}#biBasketballPanel .basket-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#biBasketballPanel label{display:block;margin-bottom:5px}#biBasketballPanel input,#biBasketballPanel select{width:100%;box-sizing:border-box}#biBasketballPanel{margin-top:15px;padding-top:15px;border-top:1px solid rgba(255,255,255,.12)}@media(max-width:650px){#biBasketballPanel .basket-grid{grid-template-columns:1fr}}';document.head.append(css);
 const field=(id,k,type='text')=>'<div><label for="biBasket'+id+'" data-basket-copy="'+k+'"></label><input id="biBasket'+id+'" type="'+type+'" maxlength="120"></div>';
 const sel=(id,k)=>'<div><label for="biBasket'+id+'" data-basket-copy="'+k+'"></label><select id="biBasket'+id+'"></select></div>';
 panel.innerHTML='<h3 data-basket-copy="title"></h3><p class="muted" data-basket-copy="note"></p><div class="basket-grid">'+field('League','league')+field('Home','home')+field('Away','away')+field('Date','date','date')+field('Time','time','time')+sel('Market','market')+sel('Period','period')+sel('Choice','choice')+'<div id="biBasketLineWrap" hidden><label for="biBasketLine" data-basket-copy="line"></label><input id="biBasketLine" type="number" step="0.5" inputmode="decimal"><small>0,5 / 1,5 / 150,5 …</small></div></div><button type="button" class="btn" id="biBasketApply" data-basket-copy="apply" style="margin-top:12px;width:100%"></button><div id="biBasketStatus" role="status" style="margin-top:8px;color:#9ff3cf"></div>';
 panel.addEventListener('input',e=>{if(!active||!e.target.matches('input'))return;invalidate();if(['biBasketHome','biBasketAway'].includes(e.target.id))render()});
 panel.addEventListener('change',e=>{if(!active||!['biBasketMarket','biBasketPeriod','biBasketChoice'].includes(e.target.id))return;invalidate();if(e.target.id==='biBasketMarket'){$('biBasketChoice').value='';$('biBasketLine').value=''}render()});
 mountApi();$('biBasketApply').addEventListener('click',apply);document.addEventListener('change',e=>{if(e.target.id==='bi-tipster-language')render()});render();
}
const prior=window.fetch.bind(window);
window.fetch=async(input,init)=>{
 const url=typeof input==='string'?input:input?.url||'';
 if(!active||!(/route=tip-historical-publish|\/betinsight-admin-tip-publish|jnj854h9aeg5iqny6prd3owgt4mpcd51/.test(url)))return prior(input,init);
 const deny=()=>new Response(JSON.stringify({ok:false,error:'BASKETBALL_MANUAL_VALIDATION',message:'Basketball: Spiel, Auswahl und Originalquote erneut prüfen.'}),{status:400,headers:{'Content-Type':'application/json'}});
 try{
 const s=spec();if(!applied||!s||JSON.stringify(s)!==JSON.stringify(applied)||typeof init?.body!=='string')return deny();
 const p=JSON.parse(init.body),price=Number(p.preis_units),quote=Number($('manualQuote')?.value);
 if(!p.tipp_id||p.kombi==='JA'||$('markt')?.value!=='Eigener Markt'||$('referenceMode')?.value!=='own'||!clean($('manualSourceName')?.value)||!Number.isFinite(quote)||quote<=1||!Number.isFinite(price)||price<.25||price>10||(price<=5?!Number.isInteger(price*4):!Number.isInteger(price)))return deny();
 if($('customMarketName')?.value!==s.marketLabel||$('customSelectionName')?.value!==s.pick)return deny();
 Object.assign(p,{sportart:'Basketball',spielart:'Basketball',spiel:s.home+' – '+s.away,liga:s.league,markt:s.marketLabel,tipp:s.pick,markt_label:s.marketLabel,selection_label:s.pick,selection_key:s.pick,market_key:'basketball_manual_'+s.market+'_'+s.period,home_team:s.home,away_team:s.away,spiel_datum:s.date.split('-').reverse().join('.'),anpfiff:s.time,quote:String(quote),event_source:'MANUAL_BASKETBALL',odds_api_status:'MANUAL'});
 if(apiMode&&apiEvent){Object.assign(p,{api_event_id:apiEvent.id,api_sport_key:apiEvent.sport_key,api_commence_time:apiEvent.commence_time,event_source:'ODDS_API_BASKETBALL',manual_event_id:''});if(selectedQuote&&clean($('manualSourceName').value)===selectedQuote.bookmaker&&quote===selectedQuote.price){p.market_key=selectedQuote.market;p.reference_bookmaker_key=selectedQuote.key;p.odds_api_status='EXTERNAL_API'}}
 return prior(input,{...init,body:JSON.stringify(p)});
 }catch(_){return deny()}
};
window.BetInsightBasketball={mount,enter,leave};
})();
