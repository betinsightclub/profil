/* Shared bookmaker register and verified availability presentation. */
(function(){
"use strict";
function ele(name,className,text){var n=document.createElement(name);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;}
function currentLocale(){return window.BetInsightI18n?.getLanguage?.()||"de";}
function token(){return window.BetInsightSession?.getDashboardUuid?.()||window.BetInsightSession?.getProfileToken?.()||"";}
function bookmakerLabels(lang){
 var map={
 de:["Bei {n} Buchmachern bestätigt","Buchmacher noch nicht bestätigt","Buchmacher: Land im Profil erforderlich","Weitere Anbieter","Anbieter suchen"],
 en:["Confirmed at {n} bookmakers","Bookmakers not yet confirmed","Bookmakers: profile country required","More providers","Search providers"],
 es:["Confirmado en {n} casas de apuestas","Casas de apuestas aún sin confirmar","Se requiere el país del perfil","Más operadores","Buscar operadores"],
 pt:["Confirmado em {n} casas de apostas","Casas de apostas ainda não confirmadas","É necessário o país do perfil","Mais operadores","Buscar operadores"],
 it:["Confermato presso {n} bookmaker","Bookmaker non ancora confermati","È necessario il paese del profilo","Altri operatori","Cerca operatori"],
 fr:["Confirmé chez {n} bookmakers","Bookmakers non encore confirmés","Pays du profil requis","Autres opérateurs","Rechercher un opérateur"],
 nl:["Bevestigd bij {n} bookmakers","Bookmakers nog niet bevestigd","Land in profiel vereist","Meer aanbieders","Aanbieders zoeken"],
 zh:["已確認 {n} 家博彩公司","尚未確認博彩公司","需要設定個人資料中的國家","更多博彩公司","搜尋博彩公司"]
 };return map[String(lang||"en").toLowerCase().split(/[-_]/)[0]]||map.en;
}
function confirmedBookmakers(r){
 var a=r&&r.bookmaker_access, country=String(r?.bookmaker_country||"");
 if(!/^[A-Z]{2}$/.test(country)||["BR","AT","CA","US"].includes(country)||!a||a.mode!=="restricted"||a.country_verified!==true||!Array.isArray(a.providers))return [];
 var seen=new Set();
 return a.providers.filter(function(p){
  if(!p||p.country_allowed!==true||p.compatibility_verified!==true||typeof p.id!=="string"||!p.id.trim()||typeof p.name!=="string"||!p.name.trim()||seen.has(p.id))return false;
  seen.add(p.id);return true;
 }).map(function(p){return {id:p.id,name:p.name};});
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
function bookmakerEntry(p,compact){
 var item=ele("span",compact?"bi-bookmaker-chip":"bi-bookmaker-entry");
 item.title=p.name;item.style.setProperty("--bookmaker-tile",bookmakerTileColor(p.name));
 // The brand name remains visible even when an image is returned.
 item.appendChild(ele("span","",p.name));
 if(p.domain)addBookmakerLogo(item,p.domain,compact);
 return item;
}
function hydrateConfirmedLogos(items,country){
 if(!items.length||["BR","AT","CA","US"].includes(country))return;
 loadBookmakerDirectory().then(function(config){
  var index=new Map(countryDirectoryEntries(config.country_rules?.[country]).map(function(p){return [p.id,p.domain]}));
  items.forEach(function(pair){if(pair[0].isConnected)addBookmakerLogo(pair[0],index.get(pair[1].id)||"",pair[2])});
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
function appendCountryDirectory(panel,country){
 var locale=currentLocale(),t=directoryLabels(locale),labels=bookmakerLabels(locale);
 var details=ele("details",""),summary=ele("summary","bi-bookmakers-summary"),label=ele("span","bi-bookmaker-more",t[0]+" ▾"),body=ele("div","");
 summary.appendChild(label);details.appendChild(summary);details.appendChild(body);panel.appendChild(details);
 var link=ele("a","bi-bookmakers-empty",t[4]+" →");link.href="../anbieter/";link.style.color="#a9e5ff";
 var loaded=false,providers=[];
 function fillExpanded(){
  if(loaded)return;
  body.replaceChildren();
  var list=ele("div","bi-bookmakers-list"),items=[];
  providers.slice(3).forEach(function(p){var item=bookmakerEntry(p,false);items.push(item);list.appendChild(item)});
  if(providers.length>=50){var search=ele("input","bi-bookmakers-search");search.type="search";search.placeholder=labels[4];search.setAttribute("aria-label",labels[4]);search.addEventListener("input",function(){var q=search.value.trim().toLocaleLowerCase();items.forEach(function(item){item.style.display=item.textContent.toLocaleLowerCase().includes(q)?"":"none"})});body.appendChild(search)}
  body.appendChild(list);body.appendChild(link);loaded=true;
 }
 if(["AT","CA","US"].includes(country)){body.appendChild(link);return;}
 // The first three register entries are always visible, explicitly NOT verified for this tip.
 // The shared promise prevents duplicate registry downloads across cards.
 label.textContent=t[2];
 loadBookmakerDirectory().then(function(config){
  if(!panel.isConnected)return;
  var rule=config.country_rules?.[country];
  providers=countryDirectoryEntries(rule);
  if(!providers.length){label.textContent=t[3];body.appendChild(link);return;}
  var date=String(rule.checked||rule.source_updated||"");
  var notice=ele("div","bi-bookmakers-title",/^\d{4}-\d{2}-\d{2}$/.test(date)?t[1].replace("{date}",date):t[5]+" · "+labels[1]);
  panel.insertBefore(notice,details);
  summary.replaceChildren();
  providers.slice(0,3).forEach(function(p){summary.appendChild(bookmakerEntry(p,true))});
  if(providers.length>3){label.textContent="+"+(providers.length-3)+" ▾";label.setAttribute("aria-label",t[0]);summary.appendChild(label)}
  else{label.textContent=t[0]+" ▾";summary.appendChild(label)}
  if(details.open)fillExpanded();
  details.addEventListener("toggle",function(){if(details.open)fillExpanded()});
 }).catch(function(){label.textContent=t[3];body.replaceChildren(link)});
}
function appendBookmakerAvailability(card,r){
 if(window.BetInsightRegionalRestrictions?.isBrazilBlocked?.()===true)return;
 var labels=bookmakerLabels(currentLocale()),country=String(r.bookmaker_country||""),providers=confirmedBookmakers(r);
 var localCountry="";try{localCountry=String(localStorage.getItem("betinsight_country_code")||"").trim().toUpperCase()}catch(_){}
 if(country==="BR"||localCountry==="BR")return;
 var panel=ele("div","bi-bookmakers");
 if(!providers.length){if(country||!token()){panel.appendChild(ele("div","bi-bookmakers-empty",country?labels[1]:labels[2]));if(/^[A-Z]{2}$/.test(country))appendCountryDirectory(panel,country);}else{var pref=ele("a","bi-bookmakers-empty",labels[2]+" →");pref.href=(window.BetInsightSession?.appPath?.("")||"../")+"?profile-settings=1";pref.style.color="#a9e5ff";panel.appendChild(pref);}card.appendChild(panel);return;}
 panel.appendChild(ele("div","bi-bookmakers-title",labels[0].replace("{n}",String(providers.length))));
 var details=ele(providers.length>3?"details":"div",""),summary=ele(providers.length>3?"summary":"div","bi-bookmakers-summary");
 var visibleLogoItems=[];
 providers.slice(0,3).forEach(function(p){var chip=bookmakerEntry(p,true);visibleLogoItems.push([chip,p,true]);summary.appendChild(chip)});
 if(providers.length>3){
  var more=ele("span","bi-bookmaker-more","+"+(providers.length-3)+" ▾");more.setAttribute("aria-label",labels[3]);summary.appendChild(more);
  details.appendChild(summary);
  var list=ele("div","bi-bookmakers-list"),items=[];
  var hiddenLogoItems=[];
  providers.slice(3).forEach(function(p){var item=bookmakerEntry(p,false);hiddenLogoItems.push([item,p,false]);items.push(item);list.appendChild(item)});
  details.addEventListener("toggle",function(){if(details.open)hydrateConfirmedLogos(hiddenLogoItems,country)});
  if(providers.length>=50){var search=ele("input","bi-bookmakers-search");search.type="search";search.placeholder=labels[4];search.setAttribute("aria-label",labels[4]);search.addEventListener("input",function(){var q=search.value.trim().toLocaleLowerCase();items.forEach(function(item){item.style.display=item.textContent.toLocaleLowerCase().includes(q)?"":"none"})});details.appendChild(search)}
  details.appendChild(list);
 }else details.appendChild(summary);
 panel.appendChild(details);card.appendChild(panel);
 hydrateConfirmedLogos(visibleLogoItems,country);
}

window.BetInsightBookmakers={append:appendBookmakerAvailability};
})();
