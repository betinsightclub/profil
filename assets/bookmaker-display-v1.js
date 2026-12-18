/* Shared bookmaker register and verified availability presentation. */
(function(){
"use strict";
function ele(name,className,text){var n=document.createElement(name);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;}
function currentLocale(){return window.BetInsightI18n?.getLanguage?.()||"de";}
function token(){return window.BetInsightSession?.getDashboardUuid?.()||window.BetInsightSession?.getProfileToken?.()||"";}
function bookmakerLabels(lang){
 var map={
 de:["Bei {n} Buchmachern bestätigt","Für diesen Tipp noch keine Anbieter bestätigt","Buchmacher: Land im Profil erforderlich","Weitere Anbieter","Anbieter suchen"],
 en:["Confirmed at {n} bookmakers","No providers confirmed for this tip yet","Bookmakers: profile country required","More providers","Search providers"],
 es:["Confirmado en {n} casas de apuestas","Sin operadores confirmados para este pronóstico","Se requiere el país del perfil","Más operadores","Buscar operadores"],
 pt:["Confirmado em {n} casas de apostas","Nenhum operador confirmado para esta análise","É necessário o país do perfil","Mais operadores","Buscar operadores"],
 it:["Confermato presso {n} bookmaker","Nessun operatore confermato per questo pronostico","È necessario il paese del profilo","Altri operatori","Cerca operatori"],
 fr:["Confirmé chez {n} bookmakers","Aucun opérateur confirmé pour ce pronostic","Pays du profil requis","Autres opérateurs","Rechercher un opérateur"],
 nl:["Bevestigd bij {n} bookmakers","Nog geen aanbieders bevestigd voor deze tip","Land in profiel vereist","Meer aanbieders","Aanbieders zoeken"],
 zh:["已確認 {n} 家博彩公司","尚未確認適用此分析的業者","需要設定個人資料中的國家","更多博彩公司","搜尋博彩公司"]
 };return map[String(lang||"en").toLowerCase().split(/[-_]/)[0]]||map.en;
}
function confirmedBookmakers(r){
 var a=r&&r.bookmaker_access, country=String(r?.bookmaker_country||"");
 if(a?.country_policy&&!["standard","neutral"].includes(a.country_policy))return [];
 if(!/^[A-Z]{2}$/.test(country)||["BR","AT","CA","US"].includes(country)||!a||a.mode!=="restricted"||a.country_verified!==true||!Array.isArray(a.providers))return [];
 var seen=new Set();
 return a.providers.filter(function(p){
  if(!p||p.country_allowed!==true||p.compatibility_verified!==true||typeof p.id!=="string"||!p.id.trim()||typeof p.name!=="string"||!p.name.trim()||seen.has(p.id))return false;
  seen.add(p.id);return true;
 }).map(function(p){return {id:p.id,name:p.name};});
}
function confirmedEventBookmakers(r){
 var a=r&&r.bookmaker_access,country=String(r?.bookmaker_country||"");
 if(a?.country_policy&&!["standard","neutral"].includes(a.country_policy))return [];
 if(!/^[A-Z]{2}$/.test(country)||["BR","CA","US","XX","ZZ"].includes(country)||a?.event_country_configured===false||!Array.isArray(a?.event_providers))return [];
 var seen=new Set(),now=Date.now();
 return a.event_providers.filter(function(p){
  if(!p||p.country_allowed!==true||p.event_verified!==true||typeof p.id!=="string"||!p.id.trim()||typeof p.name!=="string"||!p.name.trim()||seen.has(p.id))return false;
  var checked=Date.parse(p.checked_at||""),until=Date.parse(p.verified_until||"");
  if(!Number.isFinite(checked)||checked>now+300000||!Number.isFinite(until)||until<=now||until<=checked)return false;
  seen.add(p.id);return true;
 }).map(function(p){return {id:p.id,name:p.name,checked_at:p.checked_at,verified_until:p.verified_until};});
}
function pendingCountryLabel(locale){
 var m={de:"Für dieses Land noch keine Anbieteranbindung freigegeben",en:"No provider connection approved for this country yet",es:"Todavía no hay conexión de operadores aprobada para este país",pt:"Ainda não há integração de operadores aprovada para este país",it:"Nessuna connessione con operatori ancora approvata per questo paese",fr:"Aucune connexion opérateur encore approuvée pour ce pays",nl:"Nog geen goedgekeurde aanbiedersverbinding voor dit land",zh:"此國家尚無已核准的業者連線"};
 return m[String(locale||"en").toLowerCase().split(/[-_]/)[0]]||m.en;
}
function eventBookmakerLabels(locale){
 var m={
 de:["Begegnung bei {n} Anbietern gemeldet","Einmalige Spielverfügbarkeitsprüfung · keine Live-Garantie · konkreter Wettmarkt nicht bestätigt","Stand"],
 en:["Event reported at {n} providers","One-time event check · no live guarantee · specific market not confirmed","Checked"],
 es:["Evento disponible según {n} operadores","Consulta única del evento · sin garantía en directo · mercado específico sin confirmar","Consultado"],
 pt:["Evento informado por {n} operadores","Consulta única do evento · sem garantia em tempo real · mercado específico não confirmado","Consultado"],
 it:["Evento segnalato da {n} operatori","Verifica unica dell'evento · nessuna garanzia in tempo reale · mercato specifico non confermato","Verificato"],
 fr:["Événement signalé chez {n} opérateurs","Vérification unique de l’événement · sans garantie en direct · marché spécifique non confirmé","Vérifié"],
 nl:["Wedstrijd gemeld bij {n} aanbieders","Eenmalige wedstrijdcontrole · geen livegarantie · specifieke markt niet bevestigd","Gecontroleerd"],
 zh:["{n} 家業者回報此賽事","單次賽事供應查詢，非即時保證，未確認特定投注市場","查詢時間"]
 };return m[String(locale||"en").toLowerCase().split(/[-_]/)[0]]||m.en;
}
/* Historical country register, deliberately separate from verified tip matches.
   Lazy shared load; never convert a register entry into a confirmed match. */
var bookmakerDirectoryPromise=null;
function directoryLabels(lang){
 var m={
 de:["Anbieterregister öffnen","Registerstand: {date} · keine Bestätigung für diesen Tipp","Anbieterregister laden …","Keine geprüfte Länderliste abrufbar","Länder-/Regionsübersicht öffnen","Registerstand unbekannt"],
 en:["Open provider register","Register as of {date} · not confirmed for this tip","Loading provider register …","No reviewed country list available","Open country/region directory","Register date unknown"],
 es:["Abrir registro de operadores","Registro del {date} · sin confirmar para este pronóstico","Cargando registro …","No hay lista nacional revisada disponible","Abrir lista por país o región","Fecha de registro desconocida"],
 pt:["Abrir registro de operadores","Registro de {date} · não confirmado para esta análise","Carregando registro …","Lista nacional revisada indisponível","Abrir lista por país ou região","Data do registro desconhecida"],
 it:["Apri registro operatori","Registro del {date} · non confermato per questo pronostico","Caricamento registro …","Elenco nazionale verificato non disponibile","Apri elenco per paese o regione","Data del registro sconosciuta"],
 fr:["Ouvrir le registre des opérateurs","Registre du {date} · non confirmé pour ce pronostic","Chargement du registre …","Liste nationale contrôlée indisponible","Ouvrir la liste par pays ou région","Date du registre inconnue"],
 nl:["Open aanbiedersregister","Register van {date} · niet bevestigd voor deze tip","Register laden …","Geen gecontroleerde landenlijst beschikbaar","Open landen- of regio-overzicht","Registerdatum onbekend"],
 zh:["開啟業者名錄","名錄日期 {date} · 尚未確認適用此分析","載入名錄 …","無可用的已審查國家名錄","開啟國家或地區名錄","名錄日期未知"]
 };return m[String(lang||"en").toLowerCase().split(/[-_]/)[0]]||m.en;
}
function directoryMerge(target,source){
 if(!source||typeof source!=="object")return target;
 Object.keys(source).forEach(function(k){
  if(["__proto__","prototype","constructor"].includes(k))return;
  var v=source[k];
  if(v&&typeof v==="object"&&!Array.isArray(v))target[k]=directoryMerge(target[k]&&typeof target[k]==="object"&&!Array.isArray(target[k])?target[k]:{},v);
  else target[k]=v;
 });return target;
}
async function loadBookmakerDirectory(){
 if(bookmakerDirectoryPromise)return bookmakerDirectoryPromise;
 bookmakerDirectoryPromise=(async function(){
  async function read(name,version){
   var res=await fetch("../assets/"+name+"?v="+encodeURIComponent(version),{cache:"default"});
   if(!res.ok)throw Error("DIRECTORY_HTTP");
   return res.json();
  }
  var roots=await Promise.all([read("provider-whitelist.json","20261021-2"),read("provider-whitelist-batches.json","20261021-2")]);
  var config=roots[0],manifest=roots[1],files=manifest.files;
  if(!Array.isArray(files)||files.length>150||files.some(function(n){return typeof n!=="string"||!/^provider-whitelist-web-batch(?:-\d+)?\.json$/.test(n)}))throw Error("DIRECTORY_MANIFEST");
  var patches=new Array(files.length),cursor=0;
  async function worker(){while(cursor<files.length){var i=cursor++;patches[i]=await read(files[i],manifest.updated||manifest.version||"1")}}
  await Promise.all(Array.from({length:Math.min(6,files.length)},worker));
  patches.forEach(function(p){directoryMerge(config,p)});
  return config;
 })().catch(function(e){bookmakerDirectoryPromise=null;throw e});
 return bookmakerDirectoryPromise;
}
// Public, browser-safe Logo API ID. No secret API key or downloaded logos.
var BOOKMAKER_LOGO_CLIENT="1idOGrv6-oZgJt2noVY";
function bookmakerLogoDomain(domains){
 if(!Array.isArray(domains))return "";
 for(var raw of domains){
  if(typeof raw!=="string")continue;
  var value=raw.trim().replace(/^https:\/\//i,"");
  // Only a DNS domain from the reviewed register; never forward paths or credentials.
  if(!/^[a-z0-9.-]+(?:\/[^\s]*)?$/i.test(value))continue;
  var host=value.split("/")[0].toLowerCase().replace(/^www\./,"");
  if(host.length<=253&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host))return host;
 }
 return "";
}
// Presentation-only color palette; not an assertion of official brand colors.
// Corporate domains are used for image lookup only, never for links or country permissions.
var bookmakerLogoAliases={"betano.de":"betano.com","bet-at-home.de":"bet-at-home.com"};
function bookmakerTileColor(name){
 var key=String(name||"").toLowerCase();
 var known={"bet-at-home":"#245d49","betano":"#b94b12","bet365":"#08704e","tipico":"#ab2234","bwin":"#4b4b55","winamax":"#a72e3b"};
 if(Object.prototype.hasOwnProperty.call(known,key))return known[key];
 var palette=["#245570","#3d527f","#655183","#326259","#82502d","#704552"],h=0;
 for(var i=0;i<key.length;i++)h=(h*31+key.charCodeAt(i))>>>0;
 return palette[h%palette.length];
}
function addBookmakerLogo(container,domain,compact){
 if(!domain||container.dataset.logoRequested)return;
 container.dataset.logoRequested="1";
 // The German Betway domain returned an apparently unrelated image in the browser.
 // Keep the readable label until that image can be independently identified.
 if(domain==="betway.de")return;
 var host=bookmakerLogoAliases[domain]||domain;
 var img=ele("img","bi-bookmaker-logo");
 img.alt="";img.width=46;img.height=18;img.loading="eager";img.decoding="async";
 img.referrerPolicy="strict-origin";img.style.display="none";
 var attempt=0;
 function url(){
  return "https://cdn.brandfetch.io/domain/"+encodeURIComponent(host)+"/w/128/"+(attempt===0?"theme/dark/":"")+"fallback/404/logo.png?c="+encodeURIComponent(BOOKMAKER_LOGO_CLIENT);
 }
 img.addEventListener("load",function(){img.style.display="";if(compact)container.classList.add("has-logo")});
 img.addEventListener("error",function(){if(attempt===0){attempt=1;img.src=url()}else{img.remove()}});
 container.prepend(img);img.src=url();
}
function bookmakerEntry(p,compact,neutral){
 var item=ele("span",compact?"bi-bookmaker-chip":"bi-bookmaker-entry");
 item.title=p.name;item.style.setProperty("--bookmaker-tile",neutral?"#245570":bookmakerTileColor(p.name));
 // The brand name remains visible even when an image is returned.
 item.appendChild(ele("span","",p.name));
 if(p.domain&&!neutral)addBookmakerLogo(item,p.domain,compact);
 return item;
}
function hydrateConfirmedLogos(items,country){
 if(!items.length||["BR","AT","CA","US","IT"].includes(country))return;
 loadBookmakerDirectory().then(function(config){
  var normalize=function(v){return String(v||"").toLowerCase().replace(/[^a-z0-9]/g,"")};
  var index=new Map(countryDirectoryEntries(config.country_rules?.[country]).map(function(p){return [normalize(p.id),p.domain]}));
  items.forEach(function(pair){if(pair[0].isConnected)addBookmakerLogo(pair[0],index.get(normalize(pair[1].id))||"",pair[2])});
 }).catch(function(){});
}
function countryDirectoryEntries(rule){
 if(!rule||rule.status!=="verified"||!Array.isArray(rule.providers))return [];
 var seen=new Set();
 return rule.providers.map(function(p){return typeof p==="string"?{id:p,name:p,allowed:true}:p}).filter(function(p){
  if(!p||p.allowed===false||typeof p.name!=="string"||!p.name.trim()||seen.has(p.id||p.name))return false;
  seen.add(p.id||p.name);return true;
 }).map(function(p){return {id:String(p.id||p.name),name:p.name,domain:bookmakerLogoDomain(p.domains)}});
}

/* Separate advertising inventory, never a match or market confirmation. */
var cryptoPartnerHosts=Object.freeze({stake:["Stake","stake.com","c"],betfury:["BetFury","betfury.ai","r"],trustdice:["TrustDice","trustdice.win","ref"]});
var cryptoPartnerHead={de:["Krypto-Partner","Partnerlinks · Wettmarkt nicht geprüft"],
 en:["Crypto partners","Affiliate links · market not verified"],
 es:["Socios de cripto","Enlaces de afiliados · mercado no verificado"],
 pt:["Parceiros cripto","Links de afiliados · mercado não verificado"],
 it:["Partner crypto","Link affiliati · mercato non verificato"],
 fr:["Partenaires crypto","Liens affiliés · marché non vérifié"],
 nl:["Cryptopartners","Partnerlinks · markt niet geverifieerd"],
 "zh-tw":["加密貨幣合作夥伴","聯盟連結 · 未驗證投注市場"]};
function approvedCryptoPartners(r,localCountry){
 var a=r?.bookmaker_access,country=String(r?.bookmaker_country||"");
 if(a?.neutral_display===true||(a?.country_policy&&a.country_policy!=="standard")||["DK","SE"].includes(country))return [];
 if(!token()||localCountry!==country||!/^[A-Z]{2}$/.test(country)||["AT","BR","CA","CH","DE","IT","US"].includes(country))return [];
 if(a?.crypto_promotion_region_verified!==true||!Array.isArray(a.crypto_partners))return [];
 var seen=new Set();
 return a.crypto_partners.flatMap(function(p){
  if(!p||!Object.hasOwn(cryptoPartnerHosts,p.id)||p.country_code!==country||p.country_allowed!==true||
    p.affiliate_link_allowed!==true||!Number.isFinite(Date.parse(p.verified_until))||Date.parse(p.verified_until)<=Date.now()||seen.has(p.id))return [];
  var spec=cryptoPartnerHosts[p.id], u;
  try{u=new URL(p.affiliate_url);}catch(_){return [];}
  if(u.origin!=="https://"+spec[1]||u.username||u.password||u.hash||!u.searchParams.get(spec[2]))return [];
  if(p.id==="trustdice"&&!/^\/(?:[a-z]{2}\/)?sports(?:\/|$)/i.test(u.pathname))return [];
  if(p.id!=="trustdice"&&u.pathname!=="/")return [];
  if([...u.searchParams.keys()].length!==1)return [];
  seen.add(p.id);
  return [{name:spec[0],href:u.href}];
 });
}
function mountBookmakerPanels(card,panel,r,localCountry,locale){
 var partners=approvedCryptoPartners(r,localCountry);
 if(!partners.length){card.appendChild(panel);return;}
 var l=String(locale||"en").toLowerCase();
 var labels=cryptoPartnerHead[l]||cryptoPartnerHead[l.split("-")[0]]||cryptoPartnerHead.en;
 var wrapper=ele("div","bi-bookmaker-columns"), box=ele("section","bi-bookmakers bi-crypto-partners");
 box.setAttribute("aria-label",labels[0]);
 box.appendChild(ele("div","bi-bookmakers-title",labels[0]));
 for(var p of partners){
  var link=ele("a","bi-crypto-partner-link",p.name);
  link.href=p.href;link.rel="sponsored noopener noreferrer";link.target="_blank";
  box.appendChild(link);
 }
 box.appendChild(ele("div","bi-bookmakers-empty",labels[1]));
 wrapper.append(panel,box);card.appendChild(wrapper);
}

function appendBookmakerAvailability(card,r){
 if(window.BetInsightRegionalRestrictions?.isBrazilBlocked?.()===true)return;
 var locale=currentLocale(),labels=bookmakerLabels(locale),country=String(r.bookmaker_country||""),exact=confirmedBookmakers(r),eventProviders=confirmedEventBookmakers(r),eventOnly=eventProviders.length>0,providers=eventOnly?eventProviders:exact;
 var localCountry="";try{localCountry=String(localStorage.getItem("betinsight_country_code")||"").trim().toUpperCase()}catch(_){}
 if(country==="BR"||localCountry==="BR")return;
 var neutral=country==="IT"||["DK","SE"].includes(country)||r?.bookmaker_access?.neutral_display===true;
 var panel=ele("div","bi-bookmakers");
 if(!providers.length){if(country||!token()){panel.appendChild(ele("div","bi-bookmakers-empty",country?(r?.bookmaker_access?.event_country_configured===false?pendingCountryLabel(locale):labels[1]):labels[2]));}else{var pref=ele("a","bi-bookmakers-empty",labels[2]+" →");pref.href=(window.BetInsightSession?.appPath?.("")||"../")+"?profile-settings=1";pref.style.color="#a9e5ff";panel.appendChild(pref);}mountBookmakerPanels(card,panel,r,localCountry,locale);return;}
 var eventLabels=eventBookmakerLabels(locale);
 panel.appendChild(ele("div","bi-bookmakers-title",(eventOnly?eventLabels[0]:labels[0]).replace("{n}",String(providers.length))));
 if(eventOnly){
  var checked=Math.min.apply(null,providers.map(function(p){return Date.parse(p.checked_at)}));
  var stamp="";try{stamp=new Intl.DateTimeFormat(locale,{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Berlin"}).format(new Date(checked))+" CET/CEST"}catch(_){}
  panel.appendChild(ele("div","bi-bookmakers-empty",eventLabels[1]+(stamp?" · "+eventLabels[2]+": "+stamp:"")));
  if(country==="CH"){var regional={de:"Jouez Sport: nur Westschweiz (Romandie). Persönliche regionale Berechtigung nicht geprüft.",en:"Jouez Sport: French-speaking Switzerland only. Individual regional eligibility not verified.",es:"Jouez Sport: solo Suiza francófona. Elegibilidad regional individual no verificada.",pt:"Jouez Sport: apenas Suíça francófona. Elegibilidade regional individual não verificada.",it:"Jouez Sport: solo Svizzera romanda. Idoneità regionale individuale non verificata.",fr:"Jouez Sport : Suisse romande uniquement. Éligibilité régionale individuelle non vérifiée.",nl:"Jouez Sport: alleen Franstalig Zwitserland. Individuele regionale toelating niet gecontroleerd.","zh-tw":"Jouez Sport：僅限瑞士法語區，未確認個人區域資格。"};panel.appendChild(ele("div","bi-bookmakers-empty",regional[locale]||regional.en));}
  // Keep an already-open view from displaying expired evidence indefinitely.
  var expiry=Math.min.apply(null,providers.map(function(p){return Date.parse(p.verified_until)}));
  function expireWhenDue(){
   if(!panel.isConnected)return;
   var remaining=expiry-Date.now();
   if(remaining<=0){panel.replaceChildren(ele("div","bi-bookmakers-empty",labels[1]));return;}
   setTimeout(expireWhenDue,Math.min(remaining,2147483647));
  }
  setTimeout(expireWhenDue,Math.min(Math.max(0,expiry-Date.now()),2147483647));
 }
 var details=ele(providers.length>3?"details":"div",""),summary=ele(providers.length>3?"summary":"div","bi-bookmakers-summary");
 var visibleLogoItems=[];
 providers.slice(0,3).forEach(function(p){var chip=bookmakerEntry(p,true,neutral);visibleLogoItems.push([chip,p,true]);summary.appendChild(chip)});
 if(providers.length>3){
  var more=ele("span","bi-bookmaker-more","+"+(providers.length-3)+" ▾");more.setAttribute("aria-label",labels[3]);summary.appendChild(more);
  details.appendChild(summary);
  var list=ele("div","bi-bookmakers-list"),items=[];
  var hiddenLogoItems=[];
  providers.slice(3).forEach(function(p){var item=bookmakerEntry(p,false,neutral);hiddenLogoItems.push([item,p,false]);items.push(item);list.appendChild(item)});
  details.addEventListener("toggle",function(){if(details.open&&!neutral)hydrateConfirmedLogos(hiddenLogoItems,country)});
  if(providers.length>=50){var search=ele("input","bi-bookmakers-search");search.type="search";search.placeholder=labels[4];search.setAttribute("aria-label",labels[4]);search.addEventListener("input",function(){var q=search.value.trim().toLocaleLowerCase();items.forEach(function(item){item.style.display=item.textContent.toLocaleLowerCase().includes(q)?"":"none"})});details.appendChild(search)}
  details.appendChild(list);
 }else details.appendChild(summary);
 panel.appendChild(details);mountBookmakerPanels(card,panel,r,localCountry,locale);
 if(!neutral)hydrateConfirmedLogos(visibleLogoItems,country);
}

window.BetInsightBookmakers={append:appendBookmakerAvailability};
})();
