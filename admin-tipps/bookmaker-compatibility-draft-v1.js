/* BetInsight bookmaker access editor v1 — draft-only until server authorization.
 * This does not modify the reference bookmaker, price, existing payload or submission.
 */
(function(){
"use strict";
const partners=[{id:"betfury",name:"BetFury"},{id:"trustdice",name:"TrustDice"},{id:"stake",name:"Stake"}];
const draft={mode:"unrestricted",providers:[],country:"",conditions:""};
const copy={
 de:{title:"Buchmacher-Kompatibilität",standard:"Buchmacher frei wählbar",restricted:"Nur bestimmte Buchmacher / besondere Wettbedingungen",notice:"Entwurf: Nur Kandidaten auswählen. Länderfreigabe, tatsächliche Kompatibilität und Bewertungsregeln müssen vor Veröffentlichung geprüft werden.",country:"Ländercode (z. B. DE)",add:"Weiteren Buchmacher hinzufügen",name:"Buchmachername",remove:"Entfernen",conditions:"Besondere Wettbedingungen (Entwurf)",blocked:"Buchmacherspezifische Tipps können noch nicht gespeichert oder veröffentlicht werden. Bitte wähle einen normalen Tipp oder warte auf die technische Freigabe.",preview:"Nicht gespeichert · keine bestätigte Kompatibilität"},
 en:{title:"Bookmaker compatibility",standard:"Free choice of bookmaker",restricted:"Specific bookmakers / special betting conditions only",notice:"Draft: select candidate bookmakers only. Country permission, exact compatibility and settlement rules must be verified before publication.",country:"Country code (e.g. DE)",add:"Add another bookmaker",name:"Bookmaker name",remove:"Remove",conditions:"Special betting conditions (draft)",blocked:"Bookmaker-specific predictions cannot yet be saved or published. Select a regular prediction or wait for technical approval.",preview:"Not saved · no confirmed compatibility"}
};
function lang(){try{return(document.getElementById("bi-tipster-language")?.value||localStorage.getItem("bi.tipster.ui.language.v1"))==="en"?"en":"de"}catch(_){return"de"}}
function words(){return copy[lang()]}
function el(tag,txt){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function selected(name){return draft.providers.some(p=>p.name.toLowerCase()===name.toLowerCase())}
function add(name,id){name=String(name||"").trim().slice(0,120);if(!name||selected(name)||draft.providers.length>=150)return;draft.providers.push({id:id||null,name})}
function remove(name){draft.providers=draft.providers.filter(p=>p.name!==name)}
function showBlock(){const status=document.getElementById("status");if(status){status.textContent=words().blocked;status.className="status error"}else window.alert(words().blocked)}
function render(){
 const save=document.getElementById("saveBtn");if(!save)return;
 let root=document.getElementById("bi-bookmaker-draft-v1");
 if(!root){root=el("fieldset");root.id="bi-bookmaker-draft-v1";root.style.cssText="margin:14px 0;padding:12px;border:1px solid #477080;border-radius:10px;min-width:0;display:grid;gap:9px";const parent=save.parentElement;if(!parent)return;parent.insertAdjacentElement("beforebegin",root)}
 const w=words();
 root.replaceChildren();
 root.append(el("legend",w.title));
 for(const [mode,label] of [["unrestricted",w.standard],["restricted",w.restricted]]){
  const l=el("label"),input=el("input");input.type="radio";input.name="bi-bookmaker-draft-mode";input.value=mode;input.checked=draft.mode===mode;input.style.width="auto";l.style.cssText="display:flex;align-items:center;gap:8px";l.append(input,document.createTextNode(label));input.addEventListener("change",()=>{draft.mode=mode;render()});root.append(l);
 }
 if(draft.mode!=="restricted")return;
 const note=el("p",w.notice);note.style.margin="0";root.append(note);
 const country=el("input");country.type="text";country.maxLength=2;country.placeholder=w.country;country.setAttribute("aria-label",w.country);country.value=draft.country;country.addEventListener("input",()=>{draft.country=country.value.toUpperCase().replace(/[^A-Z]/g,"");country.value=draft.country});root.append(country);
 const candidates=el("div");candidates.style.cssText="display:flex;flex-wrap:wrap;gap:12px";
 for(const p of partners){const l=el("label"),input=el("input");input.type="checkbox";input.checked=selected(p.name);input.style.width="auto";l.style.cssText="display:flex;gap:5px;align-items:center";l.append(input,document.createTextNode(p.name));input.addEventListener("change",()=>{if(input.checked)add(p.name,p.id);else remove(p.name);render()});candidates.append(l)}
 root.append(candidates);
 const row=el("div"),input=el("input"),button=el("button",w.add);row.style.cssText="display:flex;flex-wrap:wrap;gap:6px";input.type="text";input.maxLength=120;input.placeholder=w.name;input.setAttribute("aria-label",w.name);button.type="button";button.addEventListener("click",()=>{add(input.value,null);render()});input.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();add(input.value,null);render()}});row.append(input,button);root.append(row);
 const list=el("div");list.style.cssText="display:flex;flex-wrap:wrap;gap:5px;max-height:150px;overflow:auto";
 for(const p of draft.providers){const chip=el("button",p.name+" ×");chip.type="button";chip.setAttribute("aria-label",w.remove+": "+p.name);chip.addEventListener("click",()=>{remove(p.name);render()});list.append(chip)}root.append(list);
 const conditions=el("textarea");conditions.maxLength=2000;conditions.placeholder=w.conditions;conditions.setAttribute("aria-label",w.conditions);conditions.value=draft.conditions;conditions.addEventListener("input",()=>{draft.conditions=conditions.value});root.append(conditions);
 root.append(el("small",w.preview));
}
window.BetInsightBookmakerDraft=Object.freeze({canSave(){return draft.mode==="unrestricted"},showBlock,snapshot(){return JSON.parse(JSON.stringify(draft))}});
function start(){render();document.addEventListener("change",e=>{if(e.target?.id==="bi-tipster-language")setTimeout(render,0)});document.addEventListener("click",e=>{if(draft.mode==="restricted"&&e.target?.closest?.("#saveBtn")){e.preventDefault();e.stopImmediatePropagation();showBlock()}},true)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();