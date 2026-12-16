/* Private profile preferences; no membership, payment or tip-read mutation. */
(()=>{
"use strict";
if(window.BetInsightProfilePreferences)return;
const COUNTRIES=["AD","AE","AF","AG","AI","AL","AM","AO","AQ","AR","AS","AT","AU","AW","AX","AZ","BA","BB","BD","BE","BF","BG","BH","BI","BJ","BL","BM","BN","BO","BQ","BR","BS","BT","BV","BW","BY","BZ","CA","CC","CD","CF","CG","CH","CI","CK","CL","CM","CN","CO","CR","CU","CV","CW","CX","CY","CZ","DE","DJ","DK","DM","DO","DZ","EC","EE","EG","EH","ER","ES","ET","FI","FJ","FK","FM","FO","FR","GA","GB","GD","GE","GF","GG","GH","GI","GL","GM","GN","GP","GQ","GR","GS","GT","GU","GW","GY","HK","HM","HN","HR","HT","HU","ID","IE","IL","IM","IN","IO","IQ","IR","IS","IT","JE","JM","JO","JP","KE","KG","KH","KI","KM","KN","KP","KR","KW","KY","KZ","LA","LB","LC","LI","LK","LR","LS","LT","LU","LV","LY","MA","MC","MD","ME","MF","MG","MH","MK","ML","MM","MN","MO","MP","MQ","MR","MS","MT","MU","MV","MW","MX","MY","MZ","NA","NC","NE","NF","NG","NI","NL","NO","NP","NR","NU","NZ","OM","PA","PE","PF","PG","PH","PK","PL","PM","PN","PR","PS","PT","PW","PY","QA","RE","RO","RS","RU","RW","SA","SB","SC","SD","SE","SG","SH","SI","SJ","SK","SL","SM","SN","SO","SR","SS","ST","SV","SX","SY","SZ","TC","TD","TF","TG","TH","TJ","TK","TL","TM","TN","TO","TR","TT","TV","TW","TZ","UA","UG","UM","US","UY","UZ","VA","VC","VE","VG","VI","VN","VU","WF","WS","XK","YE","YT","ZA","ZM","ZW"];
const LANGS=[["de","Deutsch"],["en","English"],["es","Español"],["pt","Português"],["it","Italiano"],["fr","Français"],["nl","Nederlands"],["zh-tw","繁體中文"]];
const T={
de:["Personalisiere dein BetInsight","Zwei kurze Fragen, damit wir dein Backoffice passend einrichten können.","In welchem Land wohnst du?","Bitte Land auswählen","In welcher Sprache möchtest du dein Backoffice nutzen?","Speichern & weiter","Später","Einstellungen konnten nicht geladen oder gespeichert werden. Bitte erneut versuchen.","Wird gespeichert …","Land & Sprache","Diese Angaben ändern keine Einwilligung in Werbemails.","Einstellungen laden"],
en:["Personalise your BetInsight","Two quick questions to personalise your back office.","Which country do you live in?","Select your country","Which language would you like to use in your back office?","Save & continue","Later","Could not load or save your settings. Please try again.","Saving …","Country & language","These preferences do not change your marketing consent.","Load settings"],
es:["Personaliza tu BetInsight","Dos preguntas breves para personalizar tu área de usuario.","¿En qué país vives?","Selecciona tu país","¿En qué idioma quieres utilizar tu área de usuario?","Guardar y continuar","Más tarde","No se pudo cargar o guardar la configuración. Inténtalo de nuevo.","Guardando …","País e idioma","Estas preferencias no modifican tu consentimiento de marketing.","Cargar configuración"],
pt:["Personalize o seu BetInsight","Duas perguntas rápidas para personalizar a sua área de membro.","Em que país você mora?","Selecione o seu país","Em que idioma deseja utilizar a sua área de membro?","Salvar e continuar","Mais tarde","Não foi possível carregar ou salvar as configurações. Tente novamente.","Salvando …","País e idioma","Estas preferências não alteram o seu consentimento de marketing.","Carregar configurações"],
it:["Personalizza il tuo BetInsight","Due brevi domande per personalizzare la tua area riservata.","In quale paese vivi?","Seleziona il paese","In quale lingua vuoi utilizzare la tua area riservata?","Salva e continua","Più tardi","Impossibile caricare o salvare le impostazioni. Riprova.","Salvataggio …","Paese e lingua","Queste preferenze non modificano il consenso alle comunicazioni commerciali.","Carica impostazioni"],
fr:["Personnalise ton BetInsight","Deux questions rapides pour personnaliser ton espace membre.","Dans quel pays résides-tu ?","Sélectionne ton pays","Dans quelle langue souhaites-tu utiliser ton espace membre ?","Enregistrer et continuer","Plus tard","Impossible de charger ou d'enregistrer les paramètres. Réessaie.","Enregistrement …","Pays et langue","Ces préférences ne modifient pas ton consentement marketing.","Charger les paramètres"],
nl:["Personaliseer je BetInsight","Twee korte vragen om je ledenomgeving aan te passen.","In welk land woon je?","Kies je land","In welke taal wil je je ledenomgeving gebruiken?","Opslaan en doorgaan","Later","Instellingen konden niet worden geladen of opgeslagen. Probeer opnieuw.","Opslaan …","Land en taal","Deze voorkeuren wijzigen je marketingtoestemming niet.","Instellingen laden"],
"zh-tw":["個人化你的 BetInsight","回答兩個簡短問題，以設定你的會員後台。","你居住在哪個國家或地區？","選擇國家或地區","你希望使用哪種語言操作會員後台？","儲存並繼續","稍後","無法載入或儲存設定，請重試。","儲存中 …","國家與語言","這些設定不會變更你的行銷同意。","載入設定"]
};
const API="https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-tips-api?action=profile-preferences";
const readToken=()=>{try{return String(window.getConfirmedDashboardToken?.()||window.BetInsightSession?.getDashboardUuid?.()||window.getActiveToken?.()||localStorage.getItem("betinsight_dashboard_token")||"").trim()}catch(_){return ""}};
function language(){let s="";try{s=String(window.BetInsightI18n?.getLanguage?.()||localStorage.getItem("betinsight_language")||document.documentElement.lang||"en").toLowerCase()}catch(_){}return s.startsWith("zh")?"zh-tw":(T[s.split(/[-_]/)[0]]?s.split(/[-_]/)[0]:"en")}
let activeToken="",status="idle",data=null,dialog=null,settingsButton=null,busy=false,force=new URLSearchParams(location.search).get("profile-settings")==="1";
let generation=0;
function blocked(){const token=readToken();return !!token&&(token!==activeToken||status==="loading"||status==="pending"||status==="open")}
window.BetInsightProfilePreferences={blocksTipPopup:blocked};
function release(){status="ready";window.dispatchEvent(new CustomEvent("bi:profile-preferences-ready"))}
async function call(token,operation,fields={}){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),60000);
 try{const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",credentials:"omit",body:JSON.stringify({token,operation,...fields}),signal:ctrl.signal});const v=await r.json();if(!r.ok||v?.ok!==true)throw Error(r.status===401?"UNAUTHORIZED":"PROFILE_REQUEST_FAILED");return v;}finally{clearTimeout(timer)}
}
function el(tag,txt,cls){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n}
function ensureStyle(){if(document.getElementById("biPreferencesStyle"))return;const s=el("style");s.id="biPreferencesStyle";s.textContent="#biPreferencesDialog{width:min(460px,calc(100vw - 28px));max-height:90dvh;overflow:auto;color:#e8f7ff;background:#092b3b;border:1px solid #35617a;border-radius:20px;padding:24px;box-shadow:0 24px 80px #0008;font:inherit}#biPreferencesDialog::backdrop{background:#0009;backdrop-filter:blur(4px)}#biPreferencesDialog h2{font-size:22px;line-height:1.25;margin:0 0 10px}#biPreferencesDialog p{font-size:13px;line-height:1.45;margin:0 0 16px;color:#b9d5e3}#biPreferencesDialog label{display:block;font-weight:700;font-size:14px;margin:16px 0 6px}#biPreferencesDialog select{width:100%;min-height:44px;border:1px solid #3b6880;background:#061f2c;color:#f4fbff;border-radius:9px;padding:9px;font:inherit}#biPreferencesDialog .bi-pref-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}#biPreferencesDialog button{border-radius:10px;min-height:42px;padding:9px 13px;font:inherit;font-weight:700;border:1px solid #3a6982;color:#f1faff;background:#103b4e;cursor:pointer}#biPreferencesDialog button[type=submit]{background:#087da7;border-color:#087da7;flex:1}#biPreferencesDialog button:disabled{opacity:.5;cursor:default}#biPreferencesDialog .bi-pref-error{color:#ffd4a4;min-height:0;margin:10px 0 0;font-size:12px}#biPreferencesDialog .bi-pref-note{font-size:11px;margin:12px 0 0}";document.head.appendChild(s)}
function countryOptions(select,selected,locale,placeholder){
 const first=el("option",placeholder);first.value="";select.appendChild(first);
 let names;try{names=new Intl.DisplayNames([locale==="zh-tw"?"zh-Hant":locale],{type:"region"})}catch(_){}
 const rows=COUNTRIES.map(code=>[code,names?.of(code)||code]).sort((a,b)=>a[1].localeCompare(b[1],locale));
 for(const [code,name] of rows){const o=el("option",name);o.value=code;select.appendChild(o)}select.value=COUNTRIES.includes(selected)?selected:"";
}
function dismiss(){if(busy)return;dialog?.close();dialog?.remove();dialog=null;force=false;try{const u=new URL(location.href);if(u.searchParams.has("profile-settings")){u.searchParams.delete("profile-settings");history.replaceState(history.state,"",u)}}catch(_){}release()}
async function applyPreferences(v){try{window.BetInsightRegionalRestrictions?.rememberCountry?.(v.country);localStorage.setItem("betinsight_language",v.language)}catch(_){}try{await window.BetInsightI18n?.setLanguage?.(v.language)}catch(_){}}
function openDialog(){
 if(dialog?.open||!activeToken||status!=="pending")return;
 if(document.querySelector("dialog[open],#biTipPopupOverlay"))return;
 ensureStyle();const token=activeToken,gen=generation;
 const d=el("dialog");d.id="biPreferencesDialog";d.setAttribute("aria-labelledby","biPreferencesTitle");dialog=d;
 let selectedLanguage=LANGS.some(x=>x[0]===data?.language)?data.language:"";
 let selectedCountry=data?.country||data?.suggested_country||"";
 const form=el("form");d.appendChild(form);
 const alive=()=>gen===generation&&readToken()===token;
 const title=(txt,step,locale)=>{const progress=el("p",step+" / 2","bi-pref-note");const h=el("h2",txt);h.id="biPreferencesTitle";form.lang=locale;form.append(progress,h)};
 const actions=(primary,secondary)=>{const box=el("div",undefined,"bi-pref-actions"),submit=el("button",primary),back=el("button",secondary);submit.type="submit";back.type="button";box.append(submit,back);return {box,submit,back}};
 function firstStep(){
  form.replaceChildren();title("🌐 Please select your language",1,"en");
  const label=el("label","Language");label.htmlFor="biPrefLanguage";
  const lang=el("select");lang.id="biPrefLanguage";lang.required=!!data;
  const blank=el("option","Select your language");blank.value="";lang.appendChild(blank);
  for(const [k,name] of LANGS){const o=el("option",name);o.value=k;o.lang=k;lang.appendChild(o)}lang.value=selectedLanguage;
  const err=el("p",data?"":T.en[7],"bi-pref-error");err.setAttribute("role","status");
  const btn=actions(data?"Continue":"Load settings","Later");
  form.append(label,lang,err,btn.box);lang.disabled=!data;btn.submit.disabled=!!data&&!selectedLanguage;
  lang.addEventListener("change",()=>{btn.submit.disabled=!LANGS.some(x=>x[0]===lang.value)});
  btn.back.addEventListener("click",dismiss);
  form.onsubmit=async e=>{
   e.preventDefault();if(busy||!alive())return;
   if(!data){busy=true;btn.submit.disabled=btn.back.disabled=true;btn.submit.textContent="Loading …";
    try{const loaded=await call(token,"read");if(!alive())return;data=loaded;selectedLanguage=LANGS.some(x=>x[0]===loaded.language)?loaded.language:"";selectedCountry=loaded.country||loaded.suggested_country||"";firstStep()}
    catch(_){if(alive()){err.textContent=T.en[7];btn.submit.textContent="Load settings";btn.submit.disabled=btn.back.disabled=false}}
    finally{if(gen===generation)busy=false}return;
   }
   if(!LANGS.some(x=>x[0]===lang.value))return;selectedLanguage=lang.value;secondStep();
  };
 }
 function secondStep(){
  const locale=selectedLanguage,t=T[locale];form.replaceChildren();title("🌍 "+t[2],2,locale);
  const lc=el("label",t[3]);lc.htmlFor="biPrefCountry";const country=el("select");country.id="biPrefCountry";country.required=true;countryOptions(country,selectedCountry,locale,t[3]);
  const err=el("p","","bi-pref-error");err.setAttribute("role","status");
  const backLabels={de:"Zurück",en:"Back",es:"Atrás",pt:"Voltar",it:"Indietro",fr:"Retour",nl:"Terug","zh-tw":"返回"};
  const btn=actions(t[5],backLabels[locale]);btn.submit.disabled=!country.value;
  const later=el("button",t[6]);later.type="button";btn.box.appendChild(later);
  form.append(lc,country);
  if(!data?.country&&data?.suggested_country){const hints={de:"Bitte bestätige oder korrigiere das vorgeschlagene Land.",en:"Please confirm or correct the suggested country.",es:"Confirma o corrige el país sugerido.",pt:"Confirme ou corrija o país sugerido.",it:"Conferma o correggi il paese suggerito.",fr:"Confirme ou corrige le pays proposé.",nl:"Bevestig of corrigeer het voorgestelde land.","zh-tw":"請確認或更正建議的居住國家或地區。"};form.appendChild(el("p",hints[locale],"bi-pref-note"));}
  form.append(err,btn.box,el("p",t[10],"bi-pref-note"));
  country.addEventListener("change",()=>{selectedCountry=country.value;btn.submit.disabled=!COUNTRIES.includes(country.value)});
  btn.back.addEventListener("click",()=>{if(!busy){selectedCountry=country.value;firstStep()}});
  later.addEventListener("click",dismiss);
  form.onsubmit=async e=>{
   e.preventDefault();if(busy||!alive()||!COUNTRIES.includes(country.value))return;
   selectedCountry=country.value;busy=true;btn.submit.disabled=btn.back.disabled=later.disabled=true;country.disabled=true;btn.submit.textContent=t[8];err.textContent="";
   try{
    const result=await call(token,"save",{country:selectedCountry,language:selectedLanguage});
    if(!alive())return;data=result;await applyPreferences(result);if(!alive())return;busy=false;dismiss();
   }catch(_){if(alive()){err.textContent=t[7];btn.submit.textContent=t[5];btn.submit.disabled=btn.back.disabled=later.disabled=false;country.disabled=false}}
   finally{if(gen===generation)busy=false}
  };
 }
 d.addEventListener("cancel",e=>{e.preventDefault();dismiss()});
 firstStep();document.body.appendChild(d);status="open";d.showModal();
}
async function check(){
 const token=readToken();if(token===activeToken){if(status==="pending")openDialog();return}
 generation++;activeToken=token;data=null;busy=false;if(dialog){dialog.close();dialog.remove();dialog=null}
 if(settingsButton)settingsButton.hidden=true;
 if(!token){status="idle";return}
 status="loading";const gen=generation;
 try{const result=await call(token,"read");if(gen!==generation||readToken()!==token)return;data=result;status=(!data.country||!data.language||force)?"pending":"ready";if(status==="ready"){try{window.BetInsightRegionalRestrictions?.rememberCountry?.(data.country)}catch(_){}release()}}
 catch(e){if(gen!==generation||readToken()!==token)return;if(e.message==="UNAUTHORIZED"){release();return}status="pending"}
 if(settingsButton)settingsButton.hidden=false;
 if(status==="pending")openDialog();
}
function start(){
 const nav=document.getElementById("biSocialNav");if(nav){settingsButton=el("button","⚙ "+T[language()][9],"bi-social-button");settingsButton.type="button";settingsButton.hidden=true;settingsButton.addEventListener("click",()=>{if(!activeToken||busy||dialog?.open)return;status="pending";openDialog()});nav.appendChild(settingsButton)}
 window.addEventListener("bi:languagechange",()=>{if(settingsButton)settingsButton.textContent="⚙ "+T[language()][9]});
 window.addEventListener("focus",check);window.addEventListener("storage",check);
 setInterval(check,1000);check();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
