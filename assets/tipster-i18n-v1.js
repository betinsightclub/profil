/* BetInsight tipster i18n – presentation-only pilot. No API, auth or value writes. */
(() => {
  'use strict';
  const key='bi.tipster.ui.language.v1';
  const langs=['de','en'];
  const names={de:'Deutsch',en:'English'};
  const dict={
    'Bitte auswählen':'Please select','Bitte wählen':'Please select','Auswählen':'Select','Alle':'All',
    'Fußball':'Football','Fussball':'Football','Tennis':'Tennis','Basketball':'Basketball','Eishockey':'Ice hockey',
    'Deutschland':'Germany','England':'England','Spanien':'Spain','Italien':'Italy','Frankreich':'France','Niederlande':'Netherlands','Griechenland':'Greece','Portugal':'Portugal','Brasilien':'Brazil','Schweiz':'Switzerland','Österreich':'Austria','Belgien':'Belgium','Türkei':'Türkiye','International':'International',
    'Doppelte Chance':'Double Chance','Draw No Bet':'Draw No Bet','Beide treffen':'Both Teams to Score','Beide Teams treffen':'Both Teams to Score',
    'Gesamtzahl Tore':'Total Goals','Gesamttore':'Total Goals','Teamtore':'Team Goals','Handicap':'Handicap','Asian Handicap':'Asian Handicap',
    'Eigener Markt':'Custom Market','Kombi-Wette':'Accumulator','Kombiwette':'Accumulator','Kombi':'Accumulator',
    'Exaktes Endergebnis':'Correct Score','Exaktes Ergebnis':'Correct Score','Qualifikation':'Qualification','Qualifiziert sich':'To Qualify','Qualifiziert sich / kommt weiter':'To Qualify',
    'Halbzeit/Endstand':'Half Time / Full Time','Halbzeit / Endstand':'Half Time / Full Time',
    '1. Halbzeit 1X2':'First Half 1X2','1. Halbzeit Beide treffen':'First Half Both Teams to Score','1. Halbzeit · Beide Teams treffen':'First Half Both Teams to Score',
    'Heimteam':'Home Team','Auswärtsteam':'Away Team','Unentschieden':'Draw','Ja':'Yes','Nein':'No','Über':'Over','Unter':'Under',
    'Eckbälle':'Corners','Gelbe Karten':'Yellow Cards','Rote Karten':'Red Cards','Karten':'Cards','Fouls':'Fouls','Torschüsse':'Shots','Schüsse aufs Tor':'Shots on Target',
    'Matchsieger':'Match Winner','Satzsieger':'Set Winner','Gewonnen':'Won','Verloren':'Lost','Offen':'Pending','Abgesagt':'Cancelled','Entwurf':'Draft','Veröffentlicht':'Published','Archiviert':'Archived',
    'Heute':'Today','Morgen':'Tomorrow','Alle Ligen':'All leagues','Alle Länder':'All countries',
    '← Zurück zum Admin Center':'← Back to Admin Center','BetInsight – Tippbereich':'BetInsight – Prediction area',
    'BetInsight – Mein Backoffice':'BetInsight – My back office',
    'Melde dich mit deinem persönlichen Admin-Code an.':'Sign in with your personal admin code.',
    'Persönlichen Admin-Code eingeben':'Enter your personal admin code','Anmelden':'Sign in','Abmelden':'Sign out',
    'Adminbereich':'Admin area','Was möchtest du machen?':'What would you like to do?',
    'Wähle den gewünschten Bereich. Deine sichere Sitzung gilt für maximal 8 Stunden und bleibt nur in diesem Browser-Tab aktiv.':'Choose an area. Your secure session lasts up to 8 hours and remains active only in this browser tab.',
    'Tipp platzieren':'Submit prediction','Neuen Wett-Tipp erfassen, prüfen und als Entwurf speichern.':'Enter, review and save a new prediction as a draft.',
    'Bereich öffnen →':'Open area →','Mein Backoffice':'My back office','Mein Backoffice öffnen':'Open my back office',
    'Provisionen, Guthaben, Auszahlungsmöglichkeiten, Wallets und persönliche Einstellungen.':'Commissions, balances, payout options, wallets and personal settings.',
    'Backoffice öffnen →':'Open back office →',
    'Dein Admin-Code wird weder im HTML noch im Browser noch in Make gespeichert. Vor dem Versand wird er lokal im Browser gehasht. Danach arbeitet der Browser ausschließlich mit einer zufälligen, zeitlich begrenzten Session.':'Your admin code is not stored in the HTML, browser or Make. It is hashed locally before transmission. The browser then uses only a random, time-limited session.',
    'Du wurdest abgemeldet.':'You have been signed out.'
  };
  const exact=s=>Object.prototype.hasOwnProperty.call(dict,s)?dict[s]:s;
  function optionText(s) {
    let t=exact(s); if(t!==s)return t;
    // Limit phrase substitutions to recognizable prediction syntax; team names are otherwise unchanged.
    if(/^(?:1X|12|X2) · /.test(s)||/ gewinnt$/.test(s)||/^(?:Unentschieden|Heimteam|Auswärtsteam) \/ /.test(s)||/ \/ (?:Unentschieden|Heimteam|Auswärtsteam)$/.test(s)||/ · (?:Über|Unter)$/.test(s)||/^(?:1\. Halbzeit.*)?(?:Über|Unter) \d/.test(s)){
      return s.replace(/1\. Halbzeit/g,'First Half').replace(/\bUnentschieden\b/g,'Draw').replace(/Heimteam/g,'Home Team').replace(/Auswärtsteam/g,'Away Team').replace(/ gewinnt$/,' wins').replace(/ oder /g,' or ').replace(/Über/g,'Over').replace(/Unter/g,'Under').replace(/ Tore$/,' Goals');
    } return s;
  }
  let lang='de';try{const stored=localStorage.getItem(key);if(langs.includes(stored))lang=stored;}catch(_){}
  const originalLabels=new WeakMap(),originalText=new WeakMap(),originalAttrs=new WeakMap();
  // HTML option.label is visual only; neither option.value nor textContent is modified.
  function updateOptions(){
    for(const o of document.querySelectorAll('select:not(#bi-tipster-language) option')){
      let entry=originalLabels.get(o);const current=o.getAttribute('label'),raw=o.textContent.trim();
      if(!entry||entry.raw!==raw||current!==entry.applied){
        const base=entry&&current===entry.applied?entry.base:current;
        entry={raw,base,applied:current};originalLabels.set(o,entry);
      }
      const label=lang==='en'?optionText(entry.base??raw):entry.base;
      const target=lang==='en'&&label===(entry.base??raw)?entry.base:label;
      if(current!==target){if(target===null)o.removeAttribute('label');else o.setAttribute('label',target);}
      entry.applied=target;
    }
  }
  const dashboardSelectors=['#loginArea .subtitle:not(#greenFinderLoginHint)','#loginButton','#dashboardTitle','.logout-button','.intro h2','.intro .subtitle','#tipPlacementCard .action-title','#tipPlacementCard .action-text','#tipPlacementCard .action-arrow','#tipsterBackofficeCard .action-title','#tipsterBackofficeCard .action-text','#tipsterBackofficeCard .action-arrow','.security-note'];
  function translateText(el){
    if(!el||el.childElementCount)return;
    const current=el.textContent;let entry=originalText.get(el);
    if(!entry||entry.applied!==current){entry={raw:current,applied:current};originalText.set(el,entry);}
    const translated=exact(entry.raw.trim()),next=lang==='en'&&translated!==entry.raw.trim()?translated:entry.raw;
    if(current!==next)el.textContent=next;
    entry.applied=next;
  }
  function translateAttr(el,attr){
    if(!el||!el.hasAttribute(attr))return;
    let v=originalAttrs.get(el);if(!v){v={};originalAttrs.set(el,v);}
    if(!(attr in v))v[attr]=el.getAttribute(attr);
    const next=lang==='en'?exact(v[attr]):v[attr];
    if(el.getAttribute(attr)!==next)el.setAttribute(attr,next);
  }
  function apply(){
    updateOptions();
    for(const sel of dashboardSelectors)document.querySelectorAll(sel).forEach(translateText);
    translateText(document.getElementById('persistentBack'));
    translateAttr(document.getElementById('adminCode'),'placeholder');
    translateAttr(document.getElementById('tipPlacementCard'),'aria-label');
    translateAttr(document.getElementById('tipsterBackofficeCard'),'aria-label');
    const sel=document.getElementById('bi-tipster-language');if(sel)sel.value=lang;
  }
  function mount(){
    if(document.getElementById('bi-tipster-language'))return;
    const wrapper=document.createElement('label');wrapper.style.cssText='position:fixed;right:12px;top:12px;z-index:100000;background:#0d3347;color:white;padding:6px 10px;border-radius:9px;border:1px solid #558399;font:14px Arial,sans-serif';
    const sel=document.createElement('select');sel.id='bi-tipster-language';sel.setAttribute('aria-label','Language / Sprache');sel.style.cssText='background:#0d3347;color:white;border:0;padding:5px;font:inherit';
    for(const l of langs){const o=document.createElement('option');o.value=l;o.textContent=names[l];sel.append(o);}
    sel.value=lang;sel.addEventListener('change',()=>{lang=langs.includes(sel.value)?sel.value:'de';try{localStorage.setItem(key,lang);}catch(_){}apply();});
    wrapper.append(sel);document.body.append(wrapper);
  }
  function start(){
    mount();apply();
    let pending=false;
    const obs=new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;mount();apply();});});
    obs.observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
