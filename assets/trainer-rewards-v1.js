/* BetInsight trainer rewards; server capability gate; no financial policy data exposed. */
(function(){
"use strict";
if(window.__biTrainerRewardsV1)return;window.__biTrainerRewardsV1=true;
const api="https://lszlaglwlixejzytrurg.supabase.co/functions/v1/trainer-support";
const copy={"de":["Belohnen","Tippgeber belohnen","Empfänger","Betrag in Units","Bestätigen","Abbrechen","Gesendet","Bitte melde dich an.","Nicht genügend übertragbare Units.","Dieser Beitrag kann nicht belohnt werden.","Der Status ist unklar. Bitte erneut versuchen, ohne den Betrag zu ändern.","Belohnung konnte nicht gesendet werden.","Bitte wähle einen Betrag ab 0,25 Units in 0,25er-Schritten."],"en":["Reward","Reward tipster","Recipient","Amount in Units","Confirm","Cancel","Sent","Please sign in.","Not enough transferable Units.","This post cannot be rewarded.","Status unclear. Retry without changing the amount.","Reward could not be sent.","Choose an amount of at least 0.25 Units in increments of 0.25."],"es":["Recompensar","Recompensar al pronosticador","Destinatario","Cantidad en Units","Confirmar","Cancelar","Enviado","Inicia sesión.","No tienes suficientes Units transferibles.","No se puede recompensar esta publicación.","Estado desconocido. Reintenta sin cambiar la cantidad.","No se pudo enviar la recompensa.","Elige al menos 0,25 Units en incrementos de 0,25."],"pt":["Recompensar","Recompensar analista","Destinatário","Quantidade em Units","Confirmar","Cancelar","Enviado","Faça login.","Units transferíveis insuficientes.","Esta publicação não pode receber recompensa.","Status desconhecido. Tente novamente sem alterar o valor.","Não foi possível enviar a recompensa.","Escolha pelo menos 0,25 Units em incrementos de 0,25."],"it":["Premia","Premia il tipster","Destinatario","Importo in Units","Conferma","Annulla","Inviato","Accedi al tuo account.","Units trasferibili insufficienti.","Questo post non può essere premiato.","Stato sconosciuto. Riprova senza cambiare l’importo.","Impossibile inviare il premio.","Scegli almeno 0,25 Units con incrementi di 0,25."],"fr":["Récompenser","Récompenser le pronostiqueur","Destinataire","Montant en Units","Confirmer","Annuler","Envoyé","Connectez-vous.","Units transférables insuffisantes.","Cette publication ne peut pas être récompensée.","Statut inconnu. Réessayez sans modifier le montant.","La récompense n’a pas pu être envoyée.","Choisissez au moins 0,25 Units par incréments de 0,25."],"nl":["Belonen","Beloon de tipgever","Ontvanger","Bedrag in Units","Bevestigen","Annuleren","Verzonden","Log in.","Onvoldoende overdraagbare Units.","Dit bericht kan niet worden beloond.","Status onbekend. Probeer opnieuw zonder het bedrag te wijzigen.","De beloning kon niet worden verzonden.","Kies minimaal 0,25 Units in stappen van 0,25."],"zh-tw":["獎勵","獎勵分析師","收款人","Units 金額","確認","取消","已送出","請登入。","可轉移的 Units 不足。","無法獎勵此貼文。","狀態不明。請勿更改金額並重試。","無法送出獎勵。","請至少選擇 0.25 Units，並以 0.25 為增量。"]};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function locale(){const q=new URLSearchParams(location.search).get("lang");let saved="";try{saved=localStorage.getItem("betinsight_language")||""}catch{}return [document.documentElement.lang,q,saved].map(x=>String(x||"").toLowerCase()).find(x=>copy[x])||"de"}
function tr(i){return copy[locale()][i]}
function credential(){try{if(typeof getConfirmedDashboardToken==="function"){const t=getConfirmedDashboardToken();if(t)return String(t)}if(typeof getActiveToken==="function"){const t=getActiveToken();if(t)return String(t)}return localStorage.getItem("betinsight_dashboard_token")||localStorage.getItem("betinsight_profile_token")||""}catch{return ""}}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function btn(cls,txt){const b=el("button",cls,txt);b.type="button";return b}
function format(n){return new Intl.NumberFormat(locale(),{maximumFractionDigits:2}).format(n)}
function author(card){return card.dataset.authorName||card.querySelector(".post-author strong,.author strong,.dashboard-feed-author strong,.dashboard-feed-author-name")?.textContent?.trim()||""}
const pending=new Map();
async function open(card,id){
 if(document.querySelector(".bi-reward-dialog"))return;
 const token=credential();
 let storageKey="";
 if(token){try{const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));storageKey="bi_reward_pending_v1:"+Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,"0")).join("")+":"+id}catch{}}
 if(document.querySelector(".bi-reward-dialog"))return;
 function readPending(){if(storageKey){try{const v=JSON.parse(localStorage.getItem(storageKey)||"null");if(v&&uuid.test(v.id)&&Number.isSafeInteger(v.units*4)&&v.units>=0.25)return v}catch{}}return pending.get(storageKey||id)}
 function writePending(v){pending.set(storageKey||id,v);if(storageKey){try{localStorage.setItem(storageKey,JSON.stringify(v))}catch{}}}
 function clearPending(){pending.delete(storageKey||id);if(storageKey){try{localStorage.removeItem(storageKey)}catch{}}}
 const dialog=el("dialog","bi-reward-dialog"),heading=el("h3","",tr(1)),label=el("p","bi-reward-recipient",tr(2)+": "+(author(card)||tr(1))),form=el("form","bi-reward-form"),preset=el("div","bi-reward-presets"),amountLabel=el("label","",tr(3)),amount=el("input","bi-reward-amount"),actions=el("div","bi-reward-actions"),cancel=btn("bi-reward-cancel",tr(5)),confirm=btn("bi-reward-confirm",tr(4)),status=el("p","bi-reward-status","");
 amount.type="number";amount.min="0.25";amount.step="0.25";amount.inputMode="decimal";amount.required=true;amount.value="1";amount.id="bi-reward-value";amountLabel.htmlFor=amount.id;status.setAttribute("role","status");
 heading.id="bi-reward-heading";dialog.setAttribute("aria-labelledby",heading.id);
 const saved=readPending();if(saved){amount.value=String(saved.units);amount.readOnly=true;}
 for(const n of [0.25,0.50,1,3,5]){const b=btn("bi-reward-preset",format(n));b.disabled=!!saved;b.addEventListener("click",()=>{amount.value=String(n);status.textContent=""});preset.append(b)}
 const termsLang=locale(),terms=el("a","bi-reward-terms",({de:"Bedingungen für Belohnungen",en:"Reward terms",es:"Condiciones de recompensas",pt:"Termos das recompensas",it:"Condizioni delle ricompense",fr:"Conditions des récompenses",nl:"Voorwaarden voor beloningen","zh-tw":"獎勵條款"})[termsLang]);terms.href="https://betinsight.club/"+(termsLang==="de"?"de/agb/":termsLang+"/terms/")+"#rewards";terms.target="_blank";terms.rel="noopener noreferrer";terms.style.cssText="color:#9bdbff;font-size:.83rem;display:block;margin:4px 0";
 actions.append(cancel,confirm);form.append(preset,amountLabel,amount,terms,actions,status);dialog.append(heading,label,form);document.body.append(dialog);
 let busy=false,done=false;
 function close(){if(busy)return;dialog.close();dialog.remove()}
 cancel.addEventListener("click",close);dialog.addEventListener("cancel",e=>{e.preventDefault();close()});
 if(!token){status.textContent=tr(7);confirm.disabled=true;const login=el("a","bi-reward-login",tr(7));login.href="/";form.append(login)}
 if(saved)status.textContent=tr(10);
 confirm.type="submit";
 form.addEventListener("submit",async e=>{
 e.preventDefault();if(busy||done||!token)return;
 const units=Number(amount.value);if(!Number.isFinite(units)||units<0.25||!Number.isSafeInteger(units*4)){status.textContent=tr(12);return}
 let request=readPending();if(request&&request.units!==units){amount.value=String(request.units);amount.readOnly=true;status.textContent=tr(10);return}if(!request){request={units,id:crypto.randomUUID()};writePending(request)}
 busy=true;confirm.disabled=true;cancel.disabled=true;amount.readOnly=true;preset.querySelectorAll("button").forEach(x=>x.disabled=true);status.textContent="";
 try{
  const r=await fetch(api,{method:"POST",cache:"no-store",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify({credential:token,post_id:id,request_id:request.id,units:request.units})});
  const data=await r.json();if(r.ok&&data.ok===true){clearPending();done=true;status.textContent=tr(6)+" · "+format(request.units)+" U";confirm.hidden=true;cancel.textContent=tr(5);try{if(typeof loadUnits==="function")loadUnits(true)}catch{}}
  else if(r.status===400||r.status===401||r.status===422||data.error==="SUPPORT_NOT_ENABLED"){clearPending();amount.readOnly=false;preset.querySelectorAll("button").forEach(x=>x.disabled=false);status.textContent=data.error==="SUPPORT_INSUFFICIENT_ELIGIBLE"?tr(8):["SUPPORT_SELF_OR_SYSTEM","SUPPORT_POST_UNAVAILABLE","SUPPORT_ACCOUNT_RESTRICTED"].includes(data.error)?tr(9):data.error==="INVALID_IDENTITY"?tr(7):tr(11)}
  else status.textContent=tr(10);
 }catch{status.textContent=tr(10)}
 finally{busy=false;cancel.disabled=false;if(!done)confirm.disabled=false}
 });
 dialog.showModal();
}
function mount(){
 document.querySelectorAll("article[data-bi-feed-id],article[data-post-id]").forEach(card=>{
 const existing=card.querySelector(".bi-reward-trigger");const id=card.dataset.postId||card.dataset.biFeedId;if(!uuid.test(id||"")||card.matches(".dashboard-official-card")||card.querySelector(".owner-edit-post")){if(existing)existing.remove();return;}if(existing){const label="🎁 "+tr(0);if(existing.textContent!==label)existing.textContent=label;return;}
 const toolbar=card.querySelector(".bi-dash-social-toolbar,.post-actions,.post-foot")||card;
 const b=btn("bi-reward-trigger","🎁 "+tr(0));b.addEventListener("click",()=>open(card,id));toolbar.append(b);
 });
}
function start(){
 const style=el("style");style.textContent=".bi-reward-trigger{color:#75e7be!important;border:1px solid #28735f!important;border-radius:8px;background:#092c29!important;padding:8px 12px;font:inherit;cursor:pointer;min-height:35px;white-space:nowrap}.bi-dash-social-toolbar:has(.bi-reward-trigger){grid-template-columns:repeat(4,minmax(0,1fr))}.bi-reward-dialog{width:min(420px,calc(100% - 24px));border:1px solid #376679;border-radius:18px;background:#0b2132;color:#edf8fb;padding:22px;box-sizing:border-box;box-shadow:0 15px 70px #000a}.bi-reward-dialog::backdrop{background:#0009}.bi-reward-dialog h3{margin:0 0 14px}.bi-reward-recipient{font-size:14px;color:#bcd4df}.bi-reward-form{display:grid;gap:12px}.bi-reward-presets{display:flex;gap:6px;flex-wrap:wrap}.bi-reward-preset,.bi-reward-cancel,.bi-reward-confirm{border:1px solid #476879;border-radius:9px;background:#14394b;color:#fff;padding:9px 12px;font:inherit;cursor:pointer}.bi-reward-amount{border:1px solid #476879;border-radius:9px;background:#071c29;color:#fff;padding:11px;font:inherit;width:100%;box-sizing:border-box}.bi-reward-actions{display:flex;justify-content:flex-end;gap:8px}.bi-reward-confirm{background:#198660;border-color:#29a47c}.bi-reward-status{font-size:13px;margin:0;color:#8ae3c7;min-height:1em}.bi-reward-dialog button:disabled{opacity:.5;cursor:default}@media(max-width:520px){.bi-dash-social-toolbar:has(.bi-reward-trigger){grid-template-columns:repeat(2,minmax(0,1fr))}}";document.head.append(style);
 mount();window.addEventListener("bi:languagechange",mount);new MutationObserver(mount).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});let queued=false;new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;mount()})}}).observe(document.body,{childList:true,subtree:true});
}
fetch(api,{cache:"no-store",credentials:"omit"}).then(r=>r.ok?r.json():null).then(d=>{if(d?.enabled===true)start()}).catch(()=>{});
})();
