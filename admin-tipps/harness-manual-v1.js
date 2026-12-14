/* BetInsight harness racing V1: exact ordered single selections, manual pre-race odds.
 * No tote projections, boxed combinations, or automatic settlement.
 * Reuses the existing protected publication path. */
(function(root){
'use strict';
const clean=v=>String(v??'').trim();
const markets={win:{size:1,label:'Trabrennen · Sieg / Win'},exacta:{size:2,label:'Trabrennen · Zweierwette / Exacta'},trifecta:{size:3,label:'Trabrennen · Dreierwette / Trifecta'}};
function normalize(input,now){
 if(clean(input.race_country_code)!=='IT')return null;
 const track=clean(input.track),race=clean(input.race),date=clean(input.date),time=clean(input.time),market=clean(input.market);
 const rule=markets[market],horses=(input.horses||[]).map(clean);
 if(!track||track.length>100||/[<>|;\r\n]/.test(track)||!/^([1-9]|[1-9][0-9])$/.test(race)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||date+'T'+time<=now||!rule||horses.length!==rule.size||horses.some(h=>!/^([1-9]|[1-9][0-9])$/.test(h))||new Set(horses).size!==horses.length)return null;
 const d=new Date(date+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==date)return null;
 return {sport_key:'harness-racing',race_country_code:'IT',track,race,date,time,market,horses,game:track+' – Rennen '+race,league:track,marketLabel:rule.label,pick:horses.map(h=>'#'+h).join(' – ')};
}
function validatePrice(odds,units,cap=8){return Number.isFinite(odds)&&odds>=1.01&&odds<=1000000&&Number.isFinite(units)&&units>=.25&&units<=cap&&(units<=5?Number.isInteger(units*4):Number.isInteger(units))}
const core={normalize,validatePrice,markets};
if(typeof module==='object'&&module.exports)module.exports=core;
if(!root.document)return;
const $=id=>document.getElementById(id);
let active=false,applied=null,panel,locked=[];
const lang=()=> $('bi-tipster-language')?.value==='en'?'en':'de';
const tr=(de,en)=>lang()==='en'?en:de;
const set=(id,v,event='input')=>{const e=$(id);if(e){e.value=String(v);e.dispatchEvent(new Event(event,{bubbles:true}))}};
function nowBerlin(){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const o=Object.fromEntries(p.map(x=>[x.type,x.value]));return o.year+'-'+o.month+'-'+o.day+'T'+o.hour+':'+o.minute}
function spec(){const m=$('biRaceMarket').value;return normalize({race_country_code:'IT',track:$('biRaceTrack').value,race:$('biRaceNumber').value,date:$('biRaceDate').value,time:$('biRaceTime').value,market:m,horses:['1','2','3'].slice(0,markets[m]?.size||0).map(n=>$('biRaceHorse'+n).value)},nowBerlin())}
function status(de,en){$('biRaceStatus').textContent=tr(de,en)}
function clear(){applied=null;root.__biClearManualEvent?.();for(const id of ['manualSourceName','manualQuote','manualSourceUrl'])set(id,'');set('markt','','change');set('customMarketName','');set('customSelectionName','')}
function invalidate(){if(!active)return;clear();status('Geändert – erneut übernehmen.','Changed – apply again.')}
function render(){const count=markets[$('biRaceMarket').value]?.size||1;for(let i=2;i<=3;i++)$('biRaceHorseWrap'+i).hidden=i>count;for(const e of panel.querySelectorAll('[data-de]'))e.textContent=tr(e.dataset.de,e.dataset.en)}
function apply(){const s=spec();if(!s||typeof root.__biUseManualEvent!=='function'){clear();status('Bitte gültige Renndaten und unterschiedliche Pferdenummern eingeben.','Enter valid race data and distinct horse numbers.');return}
 clear();const slug=s.track.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').slice(0,40);
 root.__biUseManualEvent({manual_event_id:'BI-HARNESS-IT-'+s.date.replaceAll('-','')+'-'+slug+'-'+s.race,api_event_id:'',sport_key:'harness_racing_manual',race_country_code:s.race_country_code,event_source:'MANUAL_HARNESS_RACING',spielart:'Trabrennen',sportart:'Trabrennen',wettbewerb:s.league,home_team:s.track,away_team:'Rennen '+s.race,spiel_datum:s.date,anpfiff:s.time});
 set('sportart','Trabrennen');set('markt','Eigener Markt','change');set('referenceMode','own','change');set('customMarketName',s.marketLabel);set('customSelectionName',s.pick);applied=s;status('Übernommen. Bitte Buchmacher und feste Originalquote erfassen.','Applied. Enter bookmaker and fixed original odds.');
}
function enter(){active=true;applied=null;panel.hidden=false;document.body.classList.add('bi-harness-active');const sport=$('sportart');if(sport?.tagName==='SELECT'&&![...sport.options].some(o=>o.value==='Trabrennen'))sport.add(new Option('Trabrennen','Trabrennen'));if($('liveAlarmToggle')?.getAttribute('aria-pressed')==='true')$('liveAlarmToggle').click();for(const id of ['markt','selection','line','customMarketName','customSelectionName','referenceMode','liveAlarmToggle']){const e=$(id);if(e){locked.push([e,e.disabled]);e.disabled=true}}for(const id of ['markt','selection','line','referenceMode'])$(id)?.parentElement?.classList.add('bi-harness-native');clear();set('sportart','Trabrennen');render();status('Nur einzelne, geordnete Wetten mit fester Quote.','Only single ordered bets with fixed odds.')}
function leave(){if(!active)return;active=false;clear();panel.hidden=true;document.body.classList.remove('bi-harness-active');for(const [e,d] of locked)e.disabled=d;locked=[];document.querySelectorAll('.bi-harness-native').forEach(e=>e.classList.remove('bi-harness-native'));set('sportart','Fussball')}
function mount(host){panel=host;panel.setAttribute('data-bi-props','harness');const css=document.createElement('style');css.textContent='.bi-harness-active #bi-props,.bi-harness-active .bi-harness-native,.bi-harness-active #customMarketWrap,.bi-harness-active #customSelectionWrap,.bi-harness-active #comboSection,.bi-harness-active #liveAlarmSection{display:none!important}#biHarnessPanel[hidden],#biHarnessPanel [hidden]{display:none!important}#biHarnessPanel .race-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#biHarnessPanel input,#biHarnessPanel select{width:100%;box-sizing:border-box}#biHarnessPanel label{display:block;margin-bottom:5px}@media(max-width:650px){#biHarnessPanel .race-grid{grid-template-columns:1fr}}';document.head.append(css);
 const field=(id,de,en,type='text',attrs='')=>'<div id="biRace'+id+'Wrap"><label for="biRace'+id+'" data-de="'+de+'" data-en="'+en+'"></label><input id="biRace'+id+'" type="'+type+'" '+attrs+'></div>';
 panel.innerHTML='<h3 data-de="Trabrennen Italien" data-en="Harness racing Italy"></h3><p role="note" style="color:#ffcf82;font-weight:700" data-de="Vorschau: Renndaten und Tipp erfassen und prüfen. Speichern und kostenpflichtige Veröffentlichung sind noch gesperrt." data-en="Preview: enter and check race details and picks. Saving and paid publication are not enabled yet."></p><p data-de="Rennland: Italien · Manuelle Erfassung · feste Originalquote · keine Sammelwetten. Für 5–3 und 5–8 je einen Tipp anlegen." data-en="Race country: Italy · Manual entry · fixed original odds · no boxed bets. Create separate picks for 5–3 and 5–8."></p><div class="race-grid">'+field('Track','Rennbahn','Racecourse','text','maxlength="100"')+field('Number','Rennnummer','Race number','number','min="1" max="99" step="1"')+field('Date','Datum (Rom)','Date (Rome)','date')+field('Time','Startzeit (Rom)','Start time (Rome)','time')+'<div><label for="biRaceMarket" data-de="Wettart" data-en="Bet type"></label><select id="biRaceMarket"><option value="win">Sieg / Win</option><option value="exacta">Zweierwette / Exacta</option><option value="trifecta">Dreierwette / Trifecta</option></select></div>'+field('Horse1','1. Platz','1st place','number','min="1" max="99" step="1"')+field('Horse2','2. Platz','2nd place','number','min="1" max="99" step="1"').replace('biRaceHorse2Wrap','biRaceHorseWrap2')+field('Horse3','3. Platz','3rd place','number','min="1" max="99" step="1"').replace('biRaceHorse3Wrap','biRaceHorseWrap3')+'</div><button type="button" class="btn" id="biRaceApply" style="margin-top:12px;width:100%" data-de="Rennen übernehmen" data-en="Apply race and selection"></button><div id="biRaceStatus" role="status"></div>';
 panel.addEventListener('input',e=>{if(e.target.matches('input'))invalidate()});$('biRaceMarket').addEventListener('change',()=>{invalidate();render()});$('biRaceApply').addEventListener('click',apply);document.addEventListener('change',e=>{if(e.target.id==='bi-tipster-language')render()});render();
}
// Preview launch: prevent any submission; never send a harness tip or private practice request.
document.addEventListener('click',e=>{
 if(!active||!e.target.closest?.('#saveBtn,#publishBtn'))return;
 e.preventDefault();e.stopImmediatePropagation();
 status('Vorschau – Speichern und Veröffentlichung noch gesperrt.','Preview – saving and publication not enabled yet.');
},true);
const prior=root.fetch.bind(root);
root.fetch=async(input,init)=>{
 const url=typeof input==='string'?input:input?.url||'';
 if(active){
   let body={};try{body=JSON.parse(typeof init?.body==='string'?init.body:'{}')}catch(_){}
   if(/route=tip-historical-publish|\/betinsight-admin-tip-publish/.test(url)||body.tipp_id||body.payload?.practice_operation==='submit'||body.practice_operation==='submit'){
     return new Response(JSON.stringify({ok:false,error:'HARNESS_PREVIEW_ONLY_V1',message:'Trabrennen Italien: Vorschau – Veröffentlichung noch gesperrt.'}),{status:403,headers:{'Content-Type':'application/json'}});
   }
 }
 if(!active||!(/route=tip-historical-publish|\/betinsight-admin-tip-publish/.test(url)))return prior(input,init);
 const deny=()=>new Response(JSON.stringify({ok:false,error:'HARNESS_VALIDATION',message:'Trabrennen: Rennen, Auswahl, feste Originalquote und Units prüfen.'}),{status:400,headers:{'Content-Type':'application/json'}});
 try{const s=spec();if(!s||!applied||JSON.stringify(s)!==JSON.stringify(applied)||typeof init?.body!=='string')return deny();const p=JSON.parse(init.body),quote=Number($('manualQuote')?.value),price=Number(p.preis_units);
 if(!p.tipp_id||p.kombi==='JA'||p.live_alarm==='JA'||$('markt')?.value!=='Eigener Markt'||$('referenceMode')?.value!=='own'||!clean($('manualSourceName')?.value)||!validatePrice(quote,price)||$('customMarketName')?.value!==s.marketLabel||$('customSelectionName')?.value!==s.pick)return deny();
 Object.assign(p,{race_country_code:s.race_country_code,sportart:'Trabrennen',spielart:'Trabrennen',spiel:s.game,liga:s.league,markt:s.marketLabel,tipp:s.pick,markt_label:s.marketLabel,selection_label:s.pick,selection_key:s.pick,market_key:'harness_racing_manual_'+s.market,home_team:s.track,away_team:'Rennen '+s.race,spiel_datum:s.date.split('-').reverse().join('.'),anpfiff:s.time,quote:String(quote),event_source:'MANUAL_HARNESS_RACING',odds_api_status:'MANUAL',api_event_id:'',live_alarm:'NEIN',kombi:'NEIN'});
 return prior(input,{...init,body:JSON.stringify(p)});
 }catch(_){return deny()}
};
root.BetInsightHarness={mount,enter,leave};
})(typeof window==='object'?window:globalThis);
