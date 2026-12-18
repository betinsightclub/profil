/* BetInsight country feature access: confirmed member country is authoritative. */
(function(){
"use strict";
const dashboardMode=document.currentScript?.hasAttribute("data-country-dashboard")===true;
const API="https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-tips-api";
const native={BR:"pt",CN:"zh",IN:"hi",ID:"id",TH:"th",NZ:"en"};
const copy={
 de:["Tipps sind in deinem Land nicht verfügbar","Aufgrund regionaler Vorgaben sind Wetttipps und Buchmacher in deinem Land nicht verfügbar. Du kannst weiterhin die anderen regional verfügbaren Funktionen von BetInsight nutzen, darunter TimeClash, sofern es für dein Land freigegeben ist.","Zum Dashboard","TimeClash","Der regionale Zugang konnte nicht geprüft werden. Bitte lade die Seite erneut.","Die Buchmacheranzeige für dieses Land ist noch nicht freigegeben."],
 en:["Tips are unavailable in your country","Due to regional restrictions, betting tips and bookmakers are unavailable in your country. Other regionally available BetInsight features, including TimeClash where permitted, remain accessible.","Dashboard","TimeClash","Regional access could not be verified. Please reload the page.","Bookmaker listings for this country have not yet been cleared."],
 zh:["您所在的国家或地区暂不提供投注建议","由于当地规定，您所在的国家或地区暂不提供投注建议和博彩公司信息。您仍可使用 BetInsight 在当地获准提供的其他功能，包括在当地允许的情况下使用 TimeClash。","返回控制面板","TimeClash","无法验证地区访问权限，请重新加载页面。","该地区的博彩公司列表尚未获准显示。"],
 hi:["आपके देश में सट्टेबाज़ी के टिप्स उपलब्ध नहीं हैं","स्थानीय नियमों के कारण आपके देश में सट्टेबाज़ी के टिप्स और बुकमेकर उपलब्ध नहीं हैं। आप BetInsight की अन्य क्षेत्रीय रूप से उपलब्ध सुविधाओं का उपयोग कर सकते हैं, जिसमें अनुमति होने पर TimeClash भी शामिल है।","डैशबोर्ड पर जाएँ","TimeClash","क्षेत्रीय पहुँच की पुष्टि नहीं हो सकी। कृपया पेज फिर से लोड करें।","इस देश के लिए बुकमेकर सूची अभी स्वीकृत नहीं है।"],
 id:["Tips taruhan tidak tersedia di negara Anda","Karena peraturan setempat, tips taruhan dan informasi bandar taruhan tidak tersedia di negara Anda. Anda tetap dapat menggunakan fitur BetInsight lain yang tersedia secara regional, termasuk TimeClash jika diizinkan.","Ke dasbor","TimeClash","Akses regional tidak dapat diverifikasi. Muat ulang halaman.","Daftar bandar taruhan untuk negara ini belum disetujui."],
 th:["คำแนะนำการเดิมพันไม่พร้อมให้บริการในประเทศของคุณ","เนื่องจากข้อกำหนดในท้องถิ่น คำแนะนำการเดิมพันและข้อมูลเจ้ามือรับพนันไม่พร้อมให้บริการในประเทศของคุณ คุณยังสามารถใช้ฟังก์ชันอื่นของ BetInsight ที่เปิดให้บริการในพื้นที่ รวมถึง TimeClash หากได้รับอนุญาต","ไปที่แดชบอร์ด","TimeClash","ไม่สามารถตรวจสอบสิทธิ์การเข้าถึงตามภูมิภาคได้ โปรดโหลดหน้าใหม่","ยังไม่ได้รับการอนุมัติให้แสดงรายชื่อผู้ให้บริการเดิมพันในประเทศนี้"],
 pt:["Palpites de apostas indisponíveis no seu país","Devido às regras locais, os palpites de apostas e as casas de apostas não estão disponíveis no seu país. Você pode continuar usando outros recursos regionalmente disponíveis da BetInsight, incluindo TimeClash quando permitido.","Ir ao painel","TimeClash","Não foi possível verificar o acesso regional. Recarregue a página.","A lista de casas de apostas deste país ainda não foi autorizada."]
};
const required={
 de:["Wohnland bestätigen","Bitte bestätige dein Wohnland in deinem BetInsight-Profil. Erst danach können wir dir Tipps und zulässige Buchmacher anzeigen. Alle anderen regional verfügbaren Funktionen bleiben nutzbar."],
 en:["Confirm your country of residence","Please confirm your country of residence in your BetInsight profile before accessing betting tips or bookmakers. Other regionally available features remain accessible."],
 es:["Confirma tu país de residencia","Confirma tu país de residencia en tu perfil de BetInsight para acceder a pronósticos y casas de apuestas permitidas."],
 pt:["Confirme seu país de residência","Confirme seu país de residência no perfil BetInsight antes de acessar palpites e casas de apostas permitidas."],
 it:["Conferma il tuo paese di residenza","Conferma il tuo paese di residenza nel profilo BetInsight per accedere ai pronostici e agli operatori consentiti."],
 fr:["Confirmez votre pays de résidence","Confirmez votre pays de résidence dans votre profil BetInsight avant d’accéder aux pronostics et aux opérateurs autorisés."],
 nl:["Bevestig je woonland","Bevestig je woonland in je BetInsight-profiel voordat je toegang krijgt tot tips en toegestane aanbieders."],
 zh:["请确认您的居住国家或地区","请先在 BetInsight 个人资料中确认您的居住国家或地区，再访问投注建议和获准的博彩公司。"]
};
const normalize=c=>String(c||"").trim().toUpperCase().replace(/^(BRAZIL|BRASIL|BRASILIEN|BRÉSIL|BRASILE)$/,"BR");
function current(){try{return normalize(localStorage.getItem("betinsight_country_code")||window.BetInsightRegionalRestrictions?.currentCountry?.())}catch(_){return ""}}
function token(){try{return window.BetInsightSession?.getDashboardUuid?.()||window.BetInsightSession?.getProfileToken?.()||localStorage.getItem("betinsight_dashboard_token")||localStorage.getItem("betinsight_profile_token")||""}catch(_){return ""}}
function uiLang(){return String(document.documentElement.lang||"en").toLowerCase().split(/[-_]/)[0]}
function messages(country,language){return copy[native[normalize(country)]||String(language||"").toLowerCase().split(/[-_]/)[0]]||copy[uiLang()]||copy.en}
function path(segment){return window.BetInsightSession?.appPath?.(segment)||((location.hostname==="betinsightclub.github.io"?"/profil/":"/")+(segment?segment+"/":""))}
async function call(action,params){
 const url=new URL(API);url.searchParams.set("action",action);
 Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));
 const response=await fetch(url,{cache:"no-store",credentials:"omit"});
 if(!response.ok)throw Error("Country policy HTTP "+response.status);
 const value=await response.json();if(!value.ok||typeof value.tips_restricted!=="boolean")throw Error("Invalid country policy");return value;
}
const cache=new Map();
async function countryPolicy(country){
 const c=normalize(country);
 if(!/^[A-Z]{2}$/.test(c))return {country:c,tips_restricted:false,bookmaker_policy:"review"};
 const saved=cache.get(c);if(saved&&Date.now()-saved.at<60000)return saved.value;
 const v=await call("country-policy",{country:c});
 cache.set(c,{at:Date.now(),value:v});return v;
}
let last=null, inflight=null, sequence=0;
async function memberPolicy(force=false){
 const t=token(),local=providerPage?"":current(),key=t?"member:"+t:"visitor:"+local;
 if(!force&&last?.key===key&&Date.now()-last.at<30000)return last.value;
 if(!force&&inflight?.key===key)return inflight.promise;
 const id=++sequence;
 const promise=(async()=>{
  const v=t?await call("country-access",{token:t}):await countryPolicy(local);
  if(id===sequence)last={key,at:Date.now(),value:v};
  return v;
 })();
 inflight={key,promise};try{return await promise}finally{if(inflight?.promise===promise)inflight=null}
}
const root=document.documentElement;
if(!dashboardMode)root.classList.add("bi-country-pending");
if(dashboardMode&&token())root.classList.add("bi-country-tips-hidden");
const style=document.createElement("style");style.textContent="html.bi-country-pending main,html.bi-country-denied main,html.bi-country-tips-hidden .bi-social-tip,html.bi-country-tips-hidden .bi-tip-toast,html.bi-country-tips-hidden .bi-tip-menu-badge,html.bi-country-tips-hidden #biTipPopupOverlay,html.bi-country-tips-hidden #biSocialAlerts{display:none!important} #bi-country-notice a{display:inline-block;margin:.35rem .45rem .35rem 0;padding:.65rem 1rem;border:1px solid #469fc7;border-radius:10px;color:inherit;text-decoration:none}";document.head.append(style);
function notice(policy,error=false,provider=false){
 if(!dashboardMode){root.classList.remove("bi-country-pending");root.classList.add("bi-country-denied");}
 const m=messages(policy?.country||current(),policy?.language);
 const needs=policy?.country_required===true;
 const missing=required[String(policy?.language||uiLang()).split(/[-_]/)[0]]||required.en;
 const render=()=>{
  document.getElementById("bi-country-notice")?.remove();
  const main=document.querySelector("main"),section=document.createElement("section");
  section.id="bi-country-notice";section.setAttribute("role","status");
  section.style.cssText="box-sizing:border-box;max-width:780px;margin:48px auto;padding:28px;border:1px solid rgba(100,181,226,.4);border-radius:18px;background:#092c3b;color:#f4faff;font-family:system-ui,sans-serif;line-height:1.6";
  const h=document.createElement("h2");h.textContent=needs?missing[0]:error?m[4]:provider&&!policy?.tips_restricted?m[5]:m[0];
  const p=document.createElement("p");p.textContent=needs?missing[1]:error||provider&&!policy?.tips_restricted?"":m[1];section.append(h);
  if(p.textContent)section.append(p);
  if((needs||policy?.tips_restricted===true)&&dashboardMode&&window.BetInsightTimeClashRegional){const game=document.createElement('p');game.textContent=window.BetInsightTimeClashRegional.message(policy);section.append(game);}
  const preferred=copy[uiLang()];
  if(!needs&&!error&&!provider&&preferred&&preferred!==m){const secondary=document.createElement("p");secondary.textContent=preferred[0]+". "+preferred[1];section.append(secondary);}
  for(const [text,destination] of [[m[2],path("")],[m[3],path("time-clash")]]){const a=document.createElement("a");a.href=destination;a.textContent=text;section.append(a)}
  if(dashboardMode&&main){main.prepend(section);const alerts=document.getElementById("biSocialAlerts");if(alerts)alerts.style.display="none";}
  else if(main?.parentNode)main.before(section);else document.body.append(section);
 };
 if(document.body)render();else document.addEventListener("DOMContentLoaded",render,{once:true});
}
let checkGeneration=0;
async function ensure(force=false,provider=false){
 const generation=++checkGeneration;
 try{
  const p=await memberPolicy(force);
  const allowed=!p.country_required&&!p.tips_restricted&&(!provider||!["blocked","hold"].includes(p.bookmaker_policy));
  if(generation!==checkGeneration)return allowed;
  root.classList.toggle("bi-country-tips-hidden",!allowed);
  window.dispatchEvent(new CustomEvent("bi:country-access",{detail:{allowed,policy:p}}));
  if(!allowed){notice(p,false,provider);return false}
  root.classList.remove("bi-country-pending","bi-country-denied");
  document.getElementById("bi-country-notice")?.remove();if(dashboardMode){const alerts=document.getElementById("biSocialAlerts");if(alerts)alerts.style.removeProperty("display");}return true;
 }catch(_){if(generation===checkGeneration){if(token())root.classList.add("bi-country-tips-hidden");window.dispatchEvent(new CustomEvent("bi:country-access",{detail:{allowed:false}}));if(!dashboardMode)notice({country:current()},true,provider);}return false}
}
const providerPage=/\/anbieter(?:-auswahl)?(?:\/|$)/.test(location.pathname);
function recheck(){
 if(!dashboardMode)root.classList.add("bi-country-pending");
 ensure(true,providerPage);
}
window.addEventListener("bi:profile-preferences-ready",recheck);
window.addEventListener("focus",recheck);
if(dashboardMode){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",recheck,{once:true});else recheck();}
window.BetInsightTipCountryGuard={ensure,memberPolicy,countryPolicy,messages,notice};
})();