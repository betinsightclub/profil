/* Persistent accessible single-select popup. Native select remains the source of truth. */
(()=>{
'use strict';
if(window.__biPersistentSelect)return;window.__biPersistentSelect=true;
let active=null,menu=null,observer=null,highlight=-1,signature='',typing='',lastType=0,raf=0;
const eligible=e=>e instanceof HTMLSelectElement&&!e.multiple&&e.size<=1;
const usable=e=>eligible(e)&&!e.matches(':disabled')&&e.isConnected&&e.getClientRects().length>0;
const label=o=>o.getAttribute('data-bi-ui-copy')||o.label||o.textContent||o.value;
const visible=o=>!o.hidden&&!o.closest('optgroup')?.hidden&&o.style.display!=='none';
const allowed=o=>visible(o)&&!o.disabled&&!o.closest('optgroup')?.disabled;
function close(){
 if(!active)return;
 observer?.disconnect();observer=null;
 active.removeAttribute('aria-expanded');active.removeAttribute('aria-controls');active.removeAttribute('aria-activedescendant');
 menu?.remove();menu=null;active=null;highlight=-1;signature='';typing='';
}
function position(){
 if(!menu||!active)return;
 if(!usable(active)){close();return;}
 const r=active.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=window.innerHeight;
 if(r.bottom<0||r.top>vh){menu.style.visibility='hidden';return;}
 menu.style.visibility='visible';
 const below=vh-r.bottom-8,above=r.top-8,up=below<Math.min(200,above)&&above>below;
 const max=Math.max(40,Math.min(380,up?above:below));
 menu.style.maxHeight=max+'px';menu.style.width=Math.max(0,Math.min(vw-16,Math.max(r.width,220)))+'px';
 menu.style.left=Math.max(8,Math.min(r.left,vw-menu.offsetWidth-8))+'px';
 menu.style.top=(up?Math.max(8,r.top-menu.offsetHeight-4):r.bottom+4)+'px';
}
function rows(){return active?[...active.options].map((o,i)=>({o,i})).filter(x=>allowed(x.o)):[];}
function mark(scroll=false){
 if(!active||!menu)return;
 for(const e of menu.querySelectorAll('[data-option-index]')){
  const i=Number(e.dataset.optionIndex);e.style.background=i===highlight?'#126184':i===active.selectedIndex?'#0b4258':'transparent';
  e.setAttribute('aria-selected',String(i===active.selectedIndex));
 }
 const e=menu.querySelector('[data-option-index="'+highlight+'"]');
 if(e){active.setAttribute('aria-activedescendant',e.id);if(scroll)e.scrollIntoView({block:'nearest'});}else active.removeAttribute('aria-activedescendant');
}
function rebuild(force=false){
 if(!active||!menu)return;if(!usable(active)){close();return;}
 const options=[...active.options];
 const sig=JSON.stringify(options.map(o=>[o.value,label(o),visible(o),allowed(o),o.parentElement?.tagName==='OPTGROUP'?o.parentElement.label:'']));
 if(!force&&sig===signature){mark();position();return;}signature=sig;
 const old=menu.scrollTop;menu.replaceChildren();let group=null;
 options.forEach((o,i)=>{
  if(!visible(o))return;const g=o.parentElement?.tagName==='OPTGROUP'?o.parentElement:null;
  if(g&&g!==group){const h=document.createElement('div');h.setAttribute('role','presentation');h.textContent=g.getAttribute('data-bi-ui-copy')||g.label;h.style.cssText='padding:8px 12px 4px;color:#9ec9dd;font-size:12px;font-weight:700';menu.append(h);}group=g;
  const b=document.createElement('div');b.id='bi-select-option-'+i;b.dataset.optionIndex=String(i);b.setAttribute('role','option');b.setAttribute('aria-disabled',String(!allowed(o)));b.textContent=label(o);
  b.style.cssText='padding:10px 12px;min-height:38px;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;cursor:'+(allowed(o)?'pointer':'not-allowed')+';opacity:'+(allowed(o)?'1':'.48');
  menu.append(b);
 });
 if(!options[highlight]||!allowed(options[highlight]))highlight=allowed(options[active.selectedIndex]||document.createElement('option'))?active.selectedIndex:(rows()[0]?.i??-1);
 menu.scrollTop=old;mark(force);position();
}
function schedule(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;rebuild();});}
function open(s){
 if(!usable(s))return;if(active===s){close();return;}close();active=s;highlight=s.selectedIndex;
 menu=document.createElement('div');menu.id='bi-persistent-select-popup';menu.setAttribute('role','listbox');menu.setAttribute('aria-label',s.getAttribute('aria-label')||s.labels?.[0]?.textContent||s.id||'Options');
 menu.style.cssText='position:fixed;z-index:2147483000;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;box-sizing:border-box;background:#082a3a;color:#edf8ff;border:1px solid #2797bd;border-radius:10px;box-shadow:0 12px 32px #0009;font:inherit;font-size:14px;padding:4px;user-select:none';
 document.body.append(menu);s.setAttribute('aria-expanded','true');s.setAttribute('aria-controls',menu.id);
 menu.addEventListener('mousedown',e=>e.preventDefault());
 menu.addEventListener('click',e=>{const b=e.target.closest('[data-option-index]');if(b)choose(Number(b.dataset.optionIndex));});
 observer=new MutationObserver(schedule);observer.observe(s,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','hidden','style','label','value','data-bi-ui-copy','selected']});
 rebuild(true);
}
function choose(i){
 const s=active,o=s?.options[i];if(!s||!o||!usable(s)||!allowed(o))return;
 const changed=s.selectedIndex!==i;close();s.selectedIndex=i;s.focus({preventScroll:true});
 if(changed){s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}));}
}
function move(key){
 const available=rows();if(!available.length)return;let i=available.findIndex(x=>x.i===highlight);
 if(key==='Home')i=0;else if(key==='End')i=available.length-1;else i=Math.max(0,Math.min(available.length-1,i+(key==='ArrowUp'?-1:1)));
 highlight=available[i].i;mark(true);
}
document.addEventListener('pointerdown',e=>{
 const s=e.target.closest?.('select');if(usable(s)&&e.button===0){e.preventDefault();s.focus({preventScroll:true});open(s);return;}
 if(active&&!menu?.contains(e.target)&&!active.contains(e.target))close();
},true);
document.addEventListener('mousedown',e=>{if(usable(e.target.closest?.('select')))e.preventDefault();},true);
document.addEventListener('click',e=>{const s=e.target.closest?.('select');if(usable(s)){e.preventDefault();if(e.detail===0&&active!==s)open(s);}},true);
document.addEventListener('keydown',e=>{
 const s=e.target.closest?.('select');
 if(active&&e.key==='Escape'){e.preventDefault();close();return;}
 if(!usable(s))return;
 if(e.key==='Tab'){close();return;}
 if(!active||active!==s){
  if(['Enter',' ','ArrowDown','ArrowUp','Home','End','F4'].includes(e.key)){e.preventDefault();open(s);if(e.key==='Home'||e.key==='End')move(e.key);}return;
 }
 if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();move(e.key);}
 else if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(highlight);}
 else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();const now=Date.now();typing=(now-lastType>700?'':typing)+e.key.toLowerCase();lastType=now;const found=rows().find(x=>label(x.o).trim().toLowerCase().startsWith(typing));if(found){highlight=found.i;mark(true);}}
},true);
window.addEventListener('resize',schedule);document.addEventListener('scroll',e=>{if(!menu?.contains(e.target))position();},true);
document.addEventListener('change',e=>{if(e.target===active)schedule();},true);
})();