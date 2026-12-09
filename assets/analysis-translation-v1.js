/* BetInsight: private analysis translations. Original text remains visible on any error. */
(()=>{
"use strict";
if(window.BetInsightAnalysisTranslation)return;
const endpoint="https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-analysis-translation-v1";
const labels={
 de:["Automatische Übersetzung","Originaltext anzeigen","Übersetzung anzeigen","Übersetzung wird geladen …","Originaltext – Übersetzung derzeit nicht verfügbar.","Erneut versuchen","Analyse übersetzen"],
 en:["Automatic translation","Show original","Show translation","Loading translation …","Original text – translation currently unavailable.","Try again","Translate analysis"],
 es:["Traducción automática","Mostrar original","Mostrar traducción","Cargando traducción …","Texto original – traducción no disponible.","Reintentar","Traducir análisis"],
 pt:["Tradução automática","Mostrar original","Mostrar tradução","Carregando tradução …","Texto original – tradução indisponível.","Tentar novamente","Traduzir análise"],
 it:["Traduzione automatica","Mostra originale","Mostra traduzione","Caricamento traduzione …","Testo originale – traduzione non disponibile.","Riprova","Traduci analisi"],
 fr:["Traduction automatique","Afficher l’original","Afficher la traduction","Chargement de la traduction …","Texte original – traduction indisponible.","Réessayer","Traduire l’analyse"],
 nl:["Automatische vertaling","Origineel tonen","Vertaling tonen","Vertaling laden …","Originele tekst – vertaling niet beschikbaar.","Opnieuw proberen","Analyse vertalen"],
 "zh-tw":["自動翻譯","顯示原文","顯示譯文","正在翻譯 …","原文－暫時無法翻譯。","重試","翻譯分析"]
};
const normalize=v=>{const x=String(v||"de").toLowerCase().replace(/_/g,"-");return x.startsWith("zh")?"zh-tw":x.split("-")[0];};
const lang=()=>normalize(window.BetInsightI18n?.getLanguage?.()||"de");
const cache=new Map(),queue=[];let active=0;
function pump(){while(active<3&&queue.length){const next=queue.shift();active++;next().finally(()=>{active--;pump();});}}
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
function fetchOnce(body){return new Promise((resolve,reject)=>{queue.push(async()=>{try{
 const r=await fetch(endpoint,{method:"POST",credentials:"omit",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(35000)});
 const d=await r.json();resolve({status:r.status,ok:r.ok,data:d});
 }catch(e){reject(e);}});pump();});}
function request(body,key){if(cache.has(key))return cache.get(key);
 const p=(async()=>{const deadline=Date.now()+300000;
 for(let i=0;;i++){const r=await fetchOnce(body);
 if(r.status===202){if(Date.now()>=deadline)throw Error("Pending");await sleep(Math.min(15000,3000*(i+1)));continue;}
 if(!r.ok||r.data?.ok!==true||typeof r.data.translation!=="string")throw Error("Unavailable");
 return r.data;}})();
 cache.set(key,p);p.catch(()=>{if(cache.get(key)===p)cache.delete(key);});return p;
}
function make(tag,txt){const el=document.createElement(tag);el.textContent=txt||"";return el;}
function button(txt){const b=make("button",txt);b.type="button";b.style.cssText="display:inline-block;margin:5px 6px 0 0;padding:5px 9px;border:1px solid #54899c;border-radius:7px;background:#103b50;color:#d9f3ff;font:inherit;font-size:12px;cursor:pointer;";return b;}
function mount(el,original,language,load,automatic){
 if(!el||!original)return;
 const l=normalize(language),copy=labels[l];if(!copy)return;
 const text=make("div",automatic?original:"");text.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere";
 const meta=make("small","");meta.style.cssText="display:block;margin-top:7px;opacity:.85";
 const toggle=button(copy[1]);toggle.hidden=true;
 const retry=button(automatic?copy[5]:copy[6]);retry.hidden=automatic;
 el.replaceChildren(text,meta,toggle,retry);
 let translated="",showOriginal=false,busy=false,completed=false;
 toggle.addEventListener("click",()=>{showOriginal=!showOriginal;text.textContent=showOriginal?original:translated;toggle.textContent=showOriginal?copy[2]:copy[1];});
 async function run(){
  if(busy||completed||!el.isConnected)return;busy=true;retry.hidden=true;meta.textContent=copy[3];
  try{const r=await load(l);if(!el.isConnected)return;translated=r.translation;if(!translated)throw Error("Empty");completed=true;text.textContent=translated;meta.textContent=r.unchanged?"":copy[0];toggle.hidden=!!r.unchanged;}
  catch(_){if(el.isConnected){text.textContent=original;meta.textContent=copy[4];retry.hidden=false;retry.textContent=copy[5];}}finally{busy=false;}
 }
 retry.addEventListener("click",run);
 return run;
}
function member(el,tip,token,language,lazy){
 const original=String(tip?.analyse||tip?.analyse_text||"").trim(),id=String(tip?.tipp_id||"").trim(),access=String(token||"");
 if(!el||!original||!id||!access)return;
 const run=mount(el,original,language||lang(),l=>request({action:"member",token:access,tipp_id:id,lang:l},JSON.stringify(["member",access,id,l,original])),true);
 if(!run)return;
 if(lazy&&typeof IntersectionObserver!=="undefined"){const obs=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){obs.disconnect();run();}},{rootMargin:"150px"});obs.observe(el);}
 else queueMicrotask(run);
}
async function sessionHash(){
 let s;try{s=JSON.parse(sessionStorage.getItem("betinsight_admin_session_v1")||"null");}catch(_){}
 if(!s?.token||Number(s.expiresMs||0)<=Date.now())throw Error("Session");
 return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s.token))),b=>b.toString(16).padStart(2,"0")).join("");
}
function preview(){
 let pending=false;
 function scan(){
  const root=document.getElementById("customerPreview"),source=document.getElementById("analyse");if(!root||!source)return;
  const original=String(source.value||"").trim(),l=normalize(document.getElementById("bi-tipster-language")?.value||"de");
  const signature=JSON.stringify([original,l]);
  for(const section of root.querySelectorAll(".bi-analysis-translation-preview"))if(!original||section.dataset.signature!==signature)section.remove();
  if(!original||!labels[l])return;
  for(const box of root.querySelectorAll(".customer-analysis")){
   // Add a separate preview-only section; never edit the author's textarea or locked card.
   const raw=box.textContent||"";if(!raw.includes(original))continue;
   let section=box.nextElementSibling;
   if(section?.classList.contains("bi-analysis-translation-preview")&&section.dataset.signature===signature)continue;
   if(section?.classList.contains("bi-analysis-translation-preview"))section.remove();
   section=make("section");section.className="bi-analysis-translation-preview";section.dataset.signature=signature;section.style.cssText="margin-top:8px;padding:8px;border:1px solid #54899c;border-radius:8px";
   box.after(section);
   // Preview is explicit, so edits/typing cannot generate repeated paid requests.
   mount(section,original,l,async target=>{const h=await sessionHash();return request({action:"preview",session_hash:h,text:original,lang:target},JSON.stringify(["preview",h,target,original]));},false);
  }
 }
 const schedule=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;scan();});};
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true});
 document.addEventListener("change",schedule);document.addEventListener("input",schedule);schedule();
}
window.BetInsightAnalysisTranslation={member,preview};
})();