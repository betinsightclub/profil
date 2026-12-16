/* Authenticated, language-aware translation of personally unlocked analysis snapshots.
 * Uses the existing local-worker cache. No public analysis text or external translation service.
 */
(function(){
"use strict";
if(window.BetInsightAnalysisTranslation)return;
const API="https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-analysis-translation-v1";
const labels={
de:["Übersetzung wird geladen – Originaltext","Übersetzung wird vorbereitet – Originaltext","Übersetzung derzeit nicht verfügbar – Originaltext","Erneut versuchen","Original anzeigen","Übersetzung anzeigen"],
en:["Loading translation – original text","Preparing translation – original text","Translation currently unavailable – original text","Retry","Show original","Show translation"],
es:["Cargando traducción – texto original","Preparando traducción – texto original","Traducción no disponible – texto original","Reintentar","Ver original","Ver traducción"],
pt:["Carregando tradução – texto original","Preparando tradução – texto original","Tradução indisponível – texto original","Tentar novamente","Ver original","Ver tradução"],
it:["Caricamento traduzione – testo originale","Preparazione traduzione – testo originale","Traduzione non disponibile – testo originale","Riprova","Mostra originale","Mostra traduzione"],
fr:["Chargement de la traduction – texte original","Préparation de la traduction – texte original","Traduction indisponible – texte original","Réessayer","Voir l’original","Voir la traduction"],
nl:["Vertaling laden – originele tekst","Vertaling voorbereiden – originele tekst","Vertaling niet beschikbaar – originele tekst","Opnieuw proberen","Origineel tonen","Vertaling tonen"],
"zh-tw":["正在載入翻譯－原文","正在準備翻譯－原文","暫時無法翻譯－原文","重試","顯示原文","顯示翻譯"]
};
function lang(){const s=String(window.BetInsightI18n?.getLanguage?.()||document.documentElement.lang||"en").toLowerCase().replace("_","-");return s.startsWith("zh")?"zh-tw":(Object.hasOwn(labels,s.split("-")[0])?s.split("-")[0]:"en")}
const ready=new Map(),inflight=new Map(),queue=[];let active=0;
function drain(){while(active<3&&queue.length){const task=queue.shift();active++;Promise.resolve().then(task.run).then(task.resolve,task.reject).finally(()=>{active--;drain()})}}
function limited(run){return new Promise((resolve,reject)=>{queue.push({run,resolve,reject});drain()})}
function request(key,token,id,language,stillActive){
 if(ready.has(key))return Promise.resolve(ready.get(key));
 if(inflight.has(key))return inflight.get(key);
 const p=limited(async()=>{
  if(!stillActive())return {state:"cancelled"};
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),20000);
  try{
   const r=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",credentials:"omit",signal:ctrl.signal,body:JSON.stringify({action:"member",token,tipp_id:id,lang:language})});
   const v=await r.json();
   if(r.ok&&v.ok===true&&typeof v.translation==="string"&&v.translation.trim()){
    const result={state:"ready",translation:v.translation};ready.set(key,result);if(ready.size>200)ready.delete(ready.keys().next().value);return result;
   }
   return {state:r.status===202&&v.error==="PENDING"?"pending":"unavailable"};
  }catch(_){return {state:"unavailable"}}finally{clearTimeout(timeout)}
 }).finally(()=>inflight.delete(key));
 inflight.set(key,p);return p;
}
function attach(target,tip,tokenGetter,options={}){
 if(!target||target.dataset.biTranslationAttached)return;
 const original=String(tip?.analyse||tip?.analyse_text||"").trim(),id=String(tip?.tipp_id||"").trim();
 if(!original||!id)return;
 target.dataset.biTranslationAttached="1";target.textContent=original;
 const token=String(tokenGetter()||""),language=lang(),t=labels[language],key=JSON.stringify([token,id,language,original]);
 const status=document.createElement("div");status.className="bi-analysis-translation-status";status.style.cssText="font-size:11px;line-height:1.4;color:#b9d5e3;margin:6px 0;white-space:normal";status.setAttribute("role","status");
 const control=document.createElement("button");control.type="button";control.className="bi-analysis-translation-control";control.style.cssText="font:inherit;font-size:11px;color:#a9e5ff;border:1px solid #356179;background:#103848;border-radius:5px;padding:4px 8px;margin:5px 0;cursor:pointer";control.hidden=true;
 target.before(status);target.after(control);
 let running=false,translated="",showOriginal=false;
 const valid=()=>target.isConnected&&String(tokenGetter()||"")===token&&lang()===language;
 async function start(){
  if(running||!valid()||!token)return;
  running=true;control.hidden=true;target.textContent=original;status.textContent=t[0];
  try{
   for(let attempt=0;attempt<5;attempt++){
    const result=await request(key,token,id,language,()=>String(tokenGetter()||"")===token&&lang()===language);
    if(!valid())return;
    if(result.state==="ready"){
     translated=result.translation;showOriginal=false;target.textContent=translated;status.textContent="";
     control.hidden=translated.trim()===original;control.textContent=t[4];
     control.onclick=()=>{if(!valid())return;showOriginal=!showOriginal;target.textContent=showOriginal?original:translated;control.textContent=showOriginal?t[5]:t[4]};return;
    }
    if(result.state!=="pending")break;
    status.textContent=t[1];
    if(attempt<4)await new Promise(resolve=>setTimeout(resolve,[4000,8000,12000,20000][attempt]));
    if(!valid())return;
   }
   status.textContent=t[2];control.textContent=t[3];control.hidden=false;control.onclick=start;
  }finally{running=false}
 }
 if(options.whenVisible&&typeof IntersectionObserver==="function"){
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();start()}},{rootMargin:"100px"});
  observer.observe(target);
 }else setTimeout(start,0);
}
window.BetInsightAnalysisTranslation=Object.freeze({attach});
})();
