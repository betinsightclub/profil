/* Basketball manual pre-match terminal, built on the existing event/custom-market bridge.
 * No automatic odds, automatic settlement, combo or time-critical live support in this phase.
 */
(()=>{
'use strict';
const $=id=>document.getElementById(id), clean=v=>String(v??'').trim();
let active=false, applied=null, panel=null, locked=[];
const copy={
de:{title:'Basketball-Spiel und Wettmarkt',note:'Manuelle Originalquote · Ergebnisprüfung manuell. Nur Einzelwetten vor Spielbeginn.',league:'Liga / Wettbewerb',home:'Heimteam',away:'Auswärtsteam',date:'Spieldatum (Deutschland)',time:'Spielbeginn (Deutschland)',period:'Spielabschnitt',market:'Wettmarkt',choice:'Auswahl',line:'Linie / Handicap des gewählten Teams',apply:'Spiel und Auswahl übernehmen',ready:'Übernommen. Jetzt unten Buchmacher und Originalquote eintragen.',missing:'Bitte alle Felder und eine gültige Linie ausfüllen. Spielbeginn muss in der Zukunft liegen.',changed:'Geändert – bitte erneut übernehmen.',choose:'Bitte auswählen',full:'Gesamtes Spiel inkl. Verlängerung',reg:'Reguläre Spielzeit ohne Verlängerung',h1:'1. Halbzeit',h2:'2. Halbzeit',q1:'1. Viertel',q2:'2. Viertel',q3:'3. Viertel',q4:'4. Viertel',win:'Sieger (2-Wege, inkl. Verlängerung)',spread:'Handicap / Spread',total:'Gesamtpunkte Über / Unter',over:'Über',under:'Unter'},
en:{title:'Basketball game and market',note:'Manual original odds · manual result review. Pre-match singles only.',league:'League / competition',home:'Home team',away:'Away team',date:'Game date (Germany)',time:'Tip-off (Germany)',period:'Period',market:'Market',choice:'Selection',line:'Line / handicap of selected team',apply:'Use game and selection',ready:'Applied. Enter the bookmaker and original odds below.',missing:'Complete all fields and a valid line. Tip-off must be in the future.',changed:'Changed – apply again.',choose:'Please select',full:'Full game including overtime',reg:'Regulation time excluding overtime',h1:'First half',h2:'Second half',q1:'First quarter',q2:'Second quarter',q3:'Third quarter',q4:'Fourth quarter',win:'Winner (2-way including overtime)',spread:'Handicap / spread',total:'Total points over / under',over:'Over',under:'Under'}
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
 for(const el of panel.querySelectorAll('[data-basket-copy]'))el.textContent=l[el.dataset.basketCopy]||'';
 options('Market',[['',l.choose],['win',l.win],['spread',l.spread],['total',l.total]],market);
 options('Period',[['',l.choose],...((market==='win')?['full']:['full','reg','h1','h2','q1','q2','q3','q4']).map(k=>[k,l[k]])],market==='win'?'full':period);
 options('Choice',[['',l.choose],...(market==='total'?[['over',l.over],['under',l.under]]:market?[['home',get('Home')||l.home],['away',get('Away')||l.away]]:[])],choice);
 $('biBasketLineWrap').hidden=!['spread','total'].includes(market);
 $('biBasketLine').min=market==='total'?'0':'-1000';$('biBasketLine').max='1000';
 status(panel.dataset.status||'');
}
function clearReference(){for(const id of ['manualSourceName','manualQuote','manualSourceUrl'])set(id,'');if(typeof window.__biSetExternalReference==='function')window.__biSetExternalReference(null)}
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
 window.__biUseManualEvent(meta);
 set('sportart','Basketball');set('markt','Eigener Markt','change');set('referenceMode','own','change');set('customMarketName',s.marketLabel);set('customSelectionName',s.pick);
 applied=s;status('ready');
}
function lock(el){if(!el)return;locked.push([el,el.disabled]);el.disabled=true}
function enter(){
 active=true;applied=null;document.body.classList.add('bi-basketball-active');panel.hidden=false;
 if($('liveAlarmToggle')?.getAttribute('aria-pressed')==='true')$('liveAlarmToggle').click();
 const cb=$('biLiveAlarmOne');if(cb){locked.push([cb,cb.disabled,cb.checked]);cb.checked=false;cb.disabled=true}
 for(const id of ['markt','selection','line','customMarketName','customSelectionName','referenceMode','liveAlarmToggle'])lock($(id));
 // Native disabled controls can still be set by the existing terminal bridge.
 for(const id of ['markt','selection','line','referenceMode'])$(id)?.parentElement?.classList.add('bi-basket-native');
 set('sportart','Basketball');clearReference();set('markt','','change');status('');render();
}
function leave(){
 if(!active)return;active=false;invalidate();document.body.classList.remove('bi-basketball-active');panel.hidden=true;
 for(const [el,disabled,checked] of locked){el.disabled=disabled;if(checked!==undefined)el.checked=checked}
 locked=[];document.querySelectorAll('.bi-basket-native').forEach(el=>el.classList.remove('bi-basket-native'));
 set('sportart','Fussball');status('');
}
function mount(host){
 panel=host;panel.setAttribute('data-bi-props','basketball');
 const css=document.createElement('style');css.textContent='.bi-basketball-active #bi-props,.bi-basketball-active .bi-basket-native,.bi-basketball-active #customMarketWrap,.bi-basketball-active #customSelectionWrap,.bi-basketball-active #comboSection,.bi-basketball-active #liveAlarmSection,.bi-basketball-active #biLiveAlarmOneWrap{display:none!important}#biBasketballPanel[hidden],#biBasketballPanel [hidden]{display:none!important}#biBasketballPanel .basket-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#biBasketballPanel label{display:block;margin-bottom:5px}#biBasketballPanel input,#biBasketballPanel select{width:100%;box-sizing:border-box}#biBasketballPanel{margin-top:15px;padding-top:15px;border-top:1px solid rgba(255,255,255,.12)}@media(max-width:650px){#biBasketballPanel .basket-grid{grid-template-columns:1fr}}';document.head.append(css);
 const field=(id,k,type='text')=>'<div><label for="biBasket'+id+'" data-basket-copy="'+k+'"></label><input id="biBasket'+id+'" type="'+type+'" maxlength="120"></div>';
 const sel=(id,k)=>'<div><label for="biBasket'+id+'" data-basket-copy="'+k+'"></label><select id="biBasket'+id+'"></select></div>';
 panel.innerHTML='<h3 data-basket-copy="title"></h3><p class="muted" data-basket-copy="note"></p><div class="basket-grid">'+field('League','league')+field('Home','home')+field('Away','away')+field('Date','date','date')+field('Time','time','time')+sel('Market','market')+sel('Period','period')+sel('Choice','choice')+'<div id="biBasketLineWrap" hidden><label for="biBasketLine" data-basket-copy="line"></label><input id="biBasketLine" type="number" step="0.5" inputmode="decimal"><small>0,5 / 1,5 / 150,5 …</small></div></div><button type="button" class="btn" id="biBasketApply" data-basket-copy="apply" style="margin-top:12px;width:100%"></button><div id="biBasketStatus" role="status" style="margin-top:8px;color:#9ff3cf"></div>';
 panel.addEventListener('input',e=>{if(!active||!e.target.matches('input'))return;invalidate();if(['biBasketHome','biBasketAway'].includes(e.target.id))render()});
 panel.addEventListener('change',e=>{if(!active||!e.target.matches('select'))return;invalidate();if(e.target.id==='biBasketMarket'){$('biBasketChoice').value='';$('biBasketLine').value=''}render()});
 $('biBasketApply').addEventListener('click',apply);document.addEventListener('change',e=>{if(e.target.id==='bi-tipster-language')render()});render();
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
 Object.assign(p,{sportart:'Basketball',spielart:'Basketball',spiel:s.home+' – '+s.away,liga:s.league,markt:s.marketLabel,tipp:s.pick,markt_label:s.marketLabel,selection_label:s.pick,selection_key:s.pick,market_key:'basketball_manual_'+s.market+'_'+s.period,home_team:s.home,away_team:s.away,spiel_datum:s.date.split('-').reverse().join('.'),anpfiff:s.time,quote:String(quote),live_alarm_1:'NEIN',event_source:'MANUAL_BASKETBALL',odds_api_status:'MANUAL'});
 return prior(input,{...init,body:JSON.stringify(p)});
 }catch(_){return deny()}
};
window.BetInsightBasketball={mount,enter,leave};
})();
