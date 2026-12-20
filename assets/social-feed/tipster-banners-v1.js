/* Shared tipster banner lookup. The public manifest is the only dynamic source. */
(function(){
 "use strict";
 const dir="/assets/social-feed/banners/";
 const slug=v=>String(v||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
 const safeFile=/^[A-Za-z0-9][A-Za-z0-9_-]*\.(?:webp|png|jpe?g)$/i;
 let files=[],pending=null,loaded=false;
 function load(){
  if(loaded)return Promise.resolve(files);
  if(pending)return pending;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3000);
  pending=fetch(dir+"manifest.json",{cache:"no-cache",signal:controller.signal}).then(r=>{if(!r.ok)throw Error("banner manifest");return r.json()}).then(data=>{
   files=Array.isArray(data.files)?data.files.filter(f=>typeof f==="string"&&safeFile.test(f)):[];
   loaded=true;return files;
  }).catch(()=>files).finally(()=>{clearTimeout(timer);pending=null});
  return pending;
 }
 function path(row){
  const name=slug(row.author),id=slug(row.id),sport=slug(row.sport),league=slug(row.league),fixture=slug(row.fixture);
  if(!name||name==="betinsight")return "";
  const tennis=/tennis/.test(sport),football=/fussball|football|soccer|calcio|futbol|futebol/.test(sport),basket=/basket|nba/.test(sport),harness=/trab|harness|trotto|trotting/.test(sport);
  const women=/(^|-)(frauen|damen|women|womens|femenino|femenina|feminine|femminile|feminino|feminina|uwcl|nwsl|wsl|liga-f|serie-a-fem|bundesliga-f|d1-feminine)(-|$)/.test([sport,league,fixture].join("-"))||/frauenfussball|damenfussball|womenfootball|fussballfrauen/.test(sport);
  // Preserve established sport-specific artwork and aliases.
  if(name==="martin")return tennis?dir+"martin-tennis.webp":football?dir+"martin-football.webp":"";
  if(name==="oltre-il-mercato")return football?dir+(women?"oltre-women.webp":"oltre-men.webp"):"";
  if(name==="volltreffer"||name==="frank")return football?dir+"volltreffer-football.webp":"";
  if(name==="money-of-the-line")return football?dir+"money-football.webp":"";
  if(name==="lineker")return football?dir+"lineker-football.webp":"";
  if(name==="santo"||name==="santo-pezzella")return harness?dir+"santo-harness-italy.png?v=20261220-public-santo":"";
  const keys=[name,id].filter(Boolean);
  const matches=(f,k)=>{const stem=slug(f.replace(/\.[^.]+$/,""));return stem===k||stem.startsWith(k+"-")};
  const candidates=files.filter(f=>keys.some(k=>matches(f,k)));
  const exact=candidates.find(f=>keys.includes(slug(f.replace(/\.[^.]+$/,""))));
  if(exact)return dir+exact;
  const category=tennis?/(^|-)tennis(-|$)/:basket?/(^|-)(basketball|basket|nba)(-|$)/:harness?/(^|-)(harness|trabrennen|trotting)(-|$)/:football?/(^|-)(football|fussball|soccer)(-|$)/:null;
  const sportMatches=category?candidates.filter(f=>category.test(slug(f.replace(/\.[^.]+$/,"")))):[];
  if(sportMatches.length===1)return dir+sportMatches[0];
  if(sportMatches.length>1){const specific=sportMatches.filter(f=>women?/(^|-)(women|frauen)(-|$)/.test(slug(f)):!/(\bwomen\b|\bfrauen\b)/.test(slug(f)));if(specific.length===1)return dir+specific[0];}
  if(candidates.length===1&&!/(^|-)(tennis|basketball|basket|nba|harness|trabrennen|trotting|football|fussball|soccer)(-|$)/.test(slug(candidates[0])))return dir+candidates[0];
  return "";
 }
 function append(box,row,anchor){
  if(!box||!anchor||anchor.parentNode!==box)return;
  load().then(()=>{
   if(anchor.parentNode!==box||box.querySelector(".bi-tipster-preview-banner"))return;
   const src=path(row);if(!src)return;
   const img=document.createElement("img");
   img.className="bi-tipster-preview-banner";img.alt=String(row.author||"");img.src=src;img.loading="lazy";img.decoding="async";
   img.style.cssText="display:block;width:100%;max-width:650px;height:auto;object-fit:contain;margin:12px auto;border-radius:12px";
   img.onerror=()=>img.remove();
   box.insertBefore(img,anchor.nextSibling);
  });
 }
 window.BiTipsterBanners={load,path,append};
})();
