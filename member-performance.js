(function(){
  "use strict";
  const API="https://lszlaglwlixejzytrurg.supabase.co/functions/v1/betinsight-member-performance";
  const MODULE_ID="betinsightMemberPerformance";
  // An empty selection displays the member's own unlocks. Checkboxes are unlimited.
  const selected={ids:new Set(),all:false,userId:"",catalog:[],mode:"fixed"};
  let requestVersion=0;
  const STORAGE_PREFIX="betinsight_perf_tipsters_v1_";
  function saveSelection(){
    if(!selected.userId)return;
    try{localStorage.setItem(STORAGE_PREFIX+selected.userId,JSON.stringify({all:selected.all,ids:[...selected.ids]}))}catch(_){}
  }
  function restoreSelection(userId){
    selected.userId=String(userId||"");selected.ids=new Set();selected.all=false;
    if(!selected.userId)return;
    try{
      const saved=JSON.parse(localStorage.getItem(STORAGE_PREFIX+selected.userId)||"null");
      if(saved&&typeof saved==="object"){
        selected.all=saved.all===true;
        selected.ids=new Set(Array.isArray(saved.ids)?saved.ids.filter(x=>typeof x==="string"):[]);
      }
    }catch(_){}
  }
  // Reuse the original announcement banners from the dashboard social feed.
  // The same file paths are used in biSocialBannerPath() in index.html.
  // Future tipsters can use that existing resolver without changing this form.
  const TIPSTER_FEED_BANNERS={
    "ADM-002":"assets/social-feed/banners/martin-football.webp",
    "ADM-003":"assets/social-feed/banners/volltreffer-football.webp",
    "ADM-004":"assets/social-feed/banners/money-football.webp",
    "ADM-005":"assets/social-feed/banners/oltre-men.webp",
    "ADM-006":"assets/social-feed/banners/santo-harness-italy.png?v=20261220-public-santo"
  };
  // Index automatically refreshed when an approved tipster announcement banner
  // is added to assets/social-feed/banners/. No hard-coded names are needed.
  const FEED_BANNER_DIR="assets/social-feed/banners/";
  let feedBannerFiles=[];
  async function loadFeedBannerIndex(){
    try{
      const response=await fetch(FEED_BANNER_DIR+"manifest.json",{cache:"no-store",credentials:"omit"});
      if(!response.ok)return;
      const manifest=await response.json();
      if(!manifest||!Array.isArray(manifest.files))return;
      feedBannerFiles=manifest.files.filter(name=>
        typeof name==="string"&&/^[a-z0-9][a-z0-9-]*\.(?:webp|png|jpe?g)$/i.test(name)
      );
    }catch(_){}
  }
  function bannerSlug(value){
    return String(value||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"")
      .toLowerCase().replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-")
      .replace(/^-+|-+$/g,"");
  }
  function tipsterBanner(t){
    const id=String(t?.id||"").trim();
    if(id.startsWith("CATEGORY:"))return "";
    // Preserve the approved original feed images for established tipsters.
    if(TIPSTER_FEED_BANNERS[id])return TIPSTER_FEED_BANNERS[id];

    // New banner files automatically become eligible when their filename starts
    // with the tipster's public alias (or the account ID), e.g.
    // "james-pacheco-cricket.webp" or "adm-006-football.webp".
    const candidateSlugs=[bannerSlug(t?.name),bannerSlug(id)].filter(Boolean);
    let best="",bestScore=0;
    for(const file of feedBannerFiles){
      const stem=bannerSlug(file.replace(/\.(?:webp|png|jpe?g)$/i,""));
      for(const slug of candidateSlugs){
        const match=stem===slug||stem.startsWith(slug+"-")||
          stem.endsWith("-"+slug)||stem.includes("-"+slug+"-");
        if(!match)continue;
        let score=100+(stem===slug?30:0);
        if(/(?:^|-)football(?:-|$)/.test(stem))score+=5;
        if(score>bestScore){best=FEED_BANNER_DIR+file;bestScore=score}
      }
    }
    if(best)return best;

    // If a future tipster already has a sport-specific image in the feed
    // resolver, reuse it as well (including tennis, basketball and harness).
    try{
      if(typeof biSocialBannerPath==="function"){
        for(const sport of ["⚽","🎾","🏀","🏏","🐎"]){
          const path=biSocialBannerPath({author:String(t?.name||""),sport,league:"",fixture:""});
          if(/^assets\/social-feed\/banners\/[a-z0-9-]+\.(?:webp|png|jpe?g)$/i.test(String(path||"")))return path;
        }
      }
    }catch(_){}
    return "";
  }
  function renderSelection(){
    const list=document.getElementById("bmpTipsterList");
    const status=document.getElementById("bmpTipsterStatus");
    if(!list||!status)return;
    const known=new Set(selected.catalog.map(t=>t.id));
    selected.ids=new Set([...selected.ids].filter(id=>known.has(id)));
    if(selected.all)selected.ids=new Set(known);
    list.innerHTML=selected.catalog.length?selected.catalog.map(t=>{
      const banner=tipsterBanner(t);
      const chosen=selected.ids.has(t.id);
      const image=banner?
        '<span class="bmp-tipster-image"><img src="'+esc(banner)+'" alt="" loading="lazy" decoding="async"></span>':"";
      return '<label class="bmp-tipster-choice '+(banner?'has-image':'text-only')+(chosen?' is-selected':'')+'">'+
        '<input type="checkbox" data-tipster-id="'+esc(t.id)+'"'+(chosen?' checked':'')+' aria-label="'+esc(t.name)+' auswählen">'+
        image+'<span class="bmp-tipster-footer"><span class="bmp-tipster-name">'+esc(t.name)+'</span></span></label>';
    }).join(""):'<span class="bmp-no-tipsters">Noch keine Tippgeber verfügbar.</span>';
    const n=selected.ids.size;
    status.textContent=selected.all?"Alle "+selected.catalog.length+" Tippgeber ausgewählt (auch zukünftige Neuzugänge).":
      n?n+" Tippgeber ausgewählt – gemeinsame Simulation.":"Keine Auswahl – nur deine eigenen Freischaltungen.";
    const all=document.getElementById("bmpSelectAll");
    if(all)all.setAttribute("aria-pressed",selected.all?"true":"false");
  }


  function esc(v){return String(v==null?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;")}
  function euro(v){return new Intl.NumberFormat("de-DE",{style:"currency",currency:"EUR",minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(v)||0)}
  function pct(v){return new Intl.NumberFormat("de-DE",{minimumFractionDigits:1,maximumFractionDigits:1}).format(Number(v)||0)+" %"}
  function getDashboardToken(){
    try{
      if(typeof getConfirmedDashboardToken==="function"){
        const t=String(getConfirmedDashboardToken()||"").trim();
        if(t)return t;
      }
    }catch(_){}
    try{return String(localStorage.getItem("betinsight_dashboard_token")||"").trim()}catch(_){return ""}
  }
  async function api(mode){
    const token=getDashboardToken();
    if(!token)return {ok:true,visible:false};
    const response=await fetch(API,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      cache:"no-store",
      credentials:"omit",
      body:JSON.stringify({action:"self",dashboard_token:token,mode:mode||"fixed",tipster_ids:selected.all?[]:[...selected.ids],all_tipsters:selected.all})
    });
    const raw=await response.text();
    let data={};
    try{data=raw?JSON.parse(raw):{}}catch(_){throw new Error("Performance-Daten konnten nicht gelesen werden.")}
    if(!response.ok||data.ok!==true)throw new Error(data.message||data.error||("HTTP "+response.status));
    return data;
  }
  function injectStyles(){
    if(document.getElementById("biMemberPerfStyles"))return;
    const s=document.createElement("style");s.id="biMemberPerfStyles";s.textContent=`
      #${MODULE_ID}{display:none;margin:28px 0;padding:20px;border:1px solid rgba(70,181,232,.22);border-radius:18px;background:linear-gradient(180deg,rgba(8,38,53,.96),rgba(4,25,35,.98));box-shadow:0 20px 45px rgba(0,0,0,.16)}
      #${MODULE_ID}.visible{display:block}
      #${MODULE_ID} .bmp-head{display:flex;justify-content:space-between;gap:14px;align-items:flex-start;margin-bottom:14px}
      #${MODULE_ID} h2{margin:0 0 6px;color:#fff;font-size:22px}
      #${MODULE_ID} .bmp-sub{margin:0;color:#a9c8d7;font-size:13px;line-height:1.55}
      #${MODULE_ID} .bmp-mode{min-width:190px}
      #${MODULE_ID} .bmp-mode label{display:block;margin-bottom:5px;color:#86bdd8;font-size:10px;text-transform:uppercase;font-weight:800}
      #${MODULE_ID} select{width:100%;min-height:38px;padding:8px 10px;border:1px solid rgba(133,202,236,.24);border-radius:10px;background:#082536;color:#fff}
      #${MODULE_ID} .bmp-tipster-filter{margin:0 0 14px;padding:13px;border:1px solid rgba(133,202,236,.18);border-radius:12px;background:rgba(255,255,255,.025)}
      #${MODULE_ID} .bmp-filter-heading{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}
      #${MODULE_ID} .bmp-filter-heading strong{font-size:13px;color:#e6f4fc}
      #${MODULE_ID} .bmp-filter-controls{display:flex;gap:8px;flex-wrap:wrap}
      #${MODULE_ID} .bmp-filter-controls button{border:1px solid rgba(133,202,236,.35);border-radius:8px;padding:7px 10px;background:#103a4d;color:#e4f6ff;font:inherit;font-size:12px;cursor:pointer}
      #${MODULE_ID} .bmp-filter-controls button:hover{background:#16506a}
      #${MODULE_ID} .bmp-filter-controls button:focus-visible,#${MODULE_ID} .bmp-tipster-choice input:focus-visible{outline:2px solid #18d89f;outline-offset:2px}
      #${MODULE_ID} .bmp-tipster-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:11px;margin:12px 0;max-height:min(490px,65vh);overflow-y:auto;align-items:stretch}
      #${MODULE_ID} .bmp-tipster-choice{position:relative;display:flex;flex-direction:column;gap:0;align-items:stretch;min-width:0;min-height:140px;padding:0;overflow:hidden;cursor:pointer;border:1px solid rgba(133,202,236,.28);border-radius:12px;color:#e7f4fc;background:linear-gradient(150deg,#103c50,#082536);box-shadow:0 5px 14px rgba(0,0,0,.15);transition:border-color .18s,box-shadow .18s,transform .18s}
      #${MODULE_ID} .bmp-tipster-choice:hover{border-color:rgba(139,221,255,.64);transform:translateY(-1px)}
      #${MODULE_ID} .bmp-tipster-choice.is-selected{border-color:#26e5b2;box-shadow:0 0 0 2px rgba(38,229,178,.28),0 10px 25px rgba(4,188,139,.15)}
      #${MODULE_ID} .bmp-tipster-choice:focus-within{outline:2px solid #a9f9e4;outline-offset:2px}
      #${MODULE_ID} .bmp-tipster-choice input{position:absolute;right:10px;top:10px;z-index:3;accent-color:#18d89f;width:19px;height:19px;cursor:pointer;box-shadow:0 0 0 4px rgba(4,26,37,.83);border-radius:3px}
      #${MODULE_ID} .bmp-tipster-image{display:block;height:98px;width:100%;position:relative;overflow:hidden;background:#0a3042}
      #${MODULE_ID} .bmp-tipster-image img{display:block;width:100%;height:100%;object-fit:cover;object-position:center;transition:transform .25s}
      #${MODULE_ID} .bmp-tipster-choice:hover img{transform:scale(1.035)}
      #${MODULE_ID} .bmp-tipster-image:after{content:"";position:absolute;inset:52% 0 0;background:linear-gradient(transparent,rgba(5,29,43,.75));pointer-events:none}
      #${MODULE_ID} .bmp-tipster-footer{display:flex;align-items:center;flex:1;min-height:42px;padding:9px 34px 10px 12px}
      #${MODULE_ID} .bmp-tipster-name{font-size:12px;font-weight:750;line-height:1.35;overflow-wrap:anywhere;letter-spacing:.01em}
      #${MODULE_ID} .bmp-tipster-choice.text-only{justify-content:center;background:linear-gradient(135deg,#14445c,#0a2d43 65%,#092739)}
      #${MODULE_ID} .bmp-tipster-choice.text-only .bmp-tipster-footer{justify-content:center;padding:24px 36px 24px 14px;text-align:center}
      #${MODULE_ID} .bmp-tipster-choice.text-only .bmp-tipster-name{font-size:13px;font-weight:800}
      #${MODULE_ID} .bmp-tipster-status{font-size:11px;color:#9dbfcf}
      #${MODULE_ID} .bmp-tipster-status{font-size:11px;color:#9dbfcf}
      #${MODULE_ID} .bmp-no-tipsters{color:#98b1c0;font-size:12px}
      #${MODULE_ID} .bmp-compare-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:0 0 13px}
      #${MODULE_ID} .bmp-compare-summary[hidden]{display:none}
      #${MODULE_ID} .bmp-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:9px;margin-bottom:13px}
      #${MODULE_ID} .bmp-kpi{padding:11px;border:1px solid rgba(159,208,233,.13);border-radius:11px;background:rgba(255,255,255,.03)}
      #${MODULE_ID} .bmp-kpi span{display:block;color:#85aabd;font-size:10px;text-transform:uppercase;font-weight:800;margin-bottom:5px}
      #${MODULE_ID} .bmp-kpi strong{display:block;color:#fff;font-size:17px}
      #${MODULE_ID} .bmp-chart{padding:12px;border:1px solid rgba(159,208,233,.13);border-radius:13px;background:rgba(0,0,0,.15);overflow:hidden}
      #${MODULE_ID} .bmp-legend{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:8px;color:#bdd7e3;font-size:11px}
      #${MODULE_ID} .bmp-dot{display:inline-block;width:22px;height:3px;border-radius:3px;vertical-align:middle;margin-right:6px}
      #${MODULE_ID} .bmp-dot.actual{background:#18d89f}
      #${MODULE_ID} .bmp-dot.compare{background:rgba(72,176,255,.55)}
      #${MODULE_ID} .bmp-dot.start{background:repeating-linear-gradient(90deg,#ffdc88 0 6px,transparent 6px 11px)}
      #${MODULE_ID} svg{display:block;width:100%;height:280px}
      #${MODULE_ID} .bmp-empty{padding:55px 10px;text-align:center;color:#8eb0c0}
      #${MODULE_ID} .bmp-note{margin-top:10px;color:#7fa4b5;font-size:11px;line-height:1.55}
      @media(max-width:760px){
        #${MODULE_ID}{padding:15px}
        #${MODULE_ID} .bmp-head{display:block}
        #${MODULE_ID} .bmp-mode{margin-top:10px;min-width:0}
        #${MODULE_ID} .bmp-kpis,#${MODULE_ID} .bmp-compare-summary{grid-template-columns:1fr 1fr}
        #${MODULE_ID} .bmp-tipster-list{grid-template-columns:repeat(2,minmax(0,1fr));max-height:min(450px,60vh)}
        #${MODULE_ID} .bmp-tipster-image{height:82px}
        #${MODULE_ID} .bmp-tipster-choice{min-height:124px}
        #${MODULE_ID} .bmp-tipster-footer{padding:8px 29px 8px 9px}
        #${MODULE_ID} .bmp-tipster-name{font-size:11px}
        #${MODULE_ID} svg{height:230px}
      }
    `;document.head.appendChild(s);
  }
  function createModule(){
    let box=document.getElementById(MODULE_ID);if(box)return box;
    const footer=document.querySelector("footer.footer")||document.querySelector("footer");
    if(!footer||!footer.parentNode)return null;
    box=document.createElement("section");box.id=MODULE_ID;
    box.innerHTML=`
      <div class="bmp-head">
        <div><h2>Meine Performance</h2><p class="bmp-sub">Deine eigene Performance oder eine frei wählbare Simulation: Wähle einen, mehrere oder alle Tippgeber aus.</p></div>
        <div class="bmp-mode"><label for="bmpMode">Berechnung</label><select id="bmpMode"><option value="fixed">Konstantes Stammkapital</option><option value="compound">Mit Zinseszins</option></select></div>
      </div>

      <div class="bmp-tipster-filter">
        <div class="bmp-filter-heading"><strong>Tippgeber für Vergleich auswählen</strong><div class="bmp-filter-controls"><button id="bmpSelectAll" type="button" aria-pressed="false">Alle auswählen</button><button id="bmpClearTipsters" type="button">Auswahl zurücksetzen</button></div></div>
        <div id="bmpTipsterList" class="bmp-tipster-list" role="group" aria-label="Mehrere Tippgeber auswählen"></div>
        <div id="bmpTipsterStatus" class="bmp-tipster-status">Keine Auswahl – nur deine eigenen Freischaltungen.</div>
      </div>
      <div class="bmp-kpis">
        <div class="bmp-kpi"><span>Startkapital</span><strong>1.000,00 €</strong></div>
        <div class="bmp-kpi"><span>Freischaltungen gesamt</span><strong id="bmpUnlocks">–</strong></div>
        <div class="bmp-kpi"><span>Gewertet / offen</span><strong id="bmpSettled">–</strong></div>
        <div class="bmp-kpi"><span>Gewonnen / verloren / neutral</span><strong id="bmpWL">–</strong></div>
        <div class="bmp-kpi"><span>Dein Modellstand</span><strong id="bmpActual">–</strong></div>
        <div class="bmp-kpi"><span>Trefferquote</span><strong id="bmpRate">–</strong></div>
      </div>

      <div class="bmp-compare-summary" id="bmpCompareStats" hidden aria-live="polite">
        <div class="bmp-kpi"><span>Ausgewählte Tippgeber</span><strong id="bmpCompareCount">–</strong></div>
        <div class="bmp-kpi"><span>Gewertete Vergleichstipps</span><strong id="bmpCompareSettled">–</strong></div>
        <div class="bmp-kpi"><span>Simulierter Modellstand</span><strong id="bmpCompareCapital">–</strong></div>
        <div class="bmp-kpi"><span>Trefferquote Vergleich</span><strong id="bmpCompareRate">–</strong></div>
      </div>
      <div class="bmp-chart">
        <div class="bmp-legend"><span><i class="bmp-dot actual"></i>Deine Entwicklung</span><span id="bmpCompareLegend" hidden><i class="bmp-dot compare"></i>Ausgewählte Tippgeber (Simulation)</span><span><i class="bmp-dot start"></i>Startkapital: 1.000 €</span></div>
        <div id="bmpChart" class="bmp-empty">Performance wird geladen …</div>
      </div>
      <div class="bmp-note">Modellrechnung ab 1.000 €. Ohne Tippgeberauswahl wird nur deine eigene Freischalt-Historie angezeigt. Die zusätzliche Kurve zeigt eine hypothetische Entwicklung mit ausgewählten Tippgebern ab deiner Registrierung, keine tatsächlich platzierten Wetten. Nur bestätigte Ergebnisse werden gewertet; abgesagte/void Tipps sind kapitalneutral. Nicht freigeschaltete Tippinhalte werden nicht angezeigt. Vergangene Ergebnisse sind keine Garantie für zukünftige Ergebnisse.</div>
    `;
    footer.parentNode.insertBefore(box,footer);return box;
  }
  function chart(points){
    const host=document.getElementById("bmpChart");
    if(!host)return;
    if(!Array.isArray(points)||points.length<2){
      host.className="bmp-empty";
      host.textContent="Seit deiner Registrierung liegen noch nicht genügend gewertete Tipps für eine Kurve vor.";
      return;
    }
    host.className="";
    const START_CAPITAL=1000;
    const W=1000,H=280,pL=55,pR=18,pT=18,pB=38;
    const vals=[START_CAPITAL];
    points.forEach(p=>{vals.push(Number(p.actual)||0,Number(p.benchmark)||0)});
    let min=Math.min(...vals),max=Math.max(...vals);
    const pad=Math.max(20,(max-min)*.15);
    const lower=min-pad,upper=max+pad;
    const rawStep=Math.max(1,(upper-lower)/5);
    const magnitude=Math.pow(10,Math.floor(Math.log10(rawStep)));
    const step=magnitude*([1,2,2.5,5,10].find(m=>m*magnitude>=rawStep)||10);
    min=START_CAPITAL+Math.floor((lower-START_CAPITAL)/step)*step;
    max=START_CAPITAL+Math.ceil((upper-START_CAPITAL)/step)*step;
    if(max<=min){min=START_CAPITAL-step;max=START_CAPITAL+step}
    const x=i=>pL+(i/(points.length-1))*(W-pL-pR);
    const y=v=>pT+((max-v)/(max-min))*(H-pT-pB);
    const path=key=>points.map((p,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(Number(p[key])||0).toFixed(1)).join(" ");
    const grid=[];
    for(let v=min,n=0;v<=max+step*.001&&n<15;v+=step,n++){
      const yy=y(v),baseline=Math.abs(v-START_CAPITAL)<step*.001;
      grid.push('<line x1="'+pL+'" y1="'+yy+'" x2="'+(W-pR)+'" y2="'+yy+'" stroke="'+(baseline?'rgba(255,216,125,.68)':'rgba(180,215,232,.12)')+'" stroke-width="'+(baseline?'1.8':'1')+'"'+(baseline?' stroke-dasharray="6 5"':'')+' vector-effect="non-scaling-stroke"/>'+
        '<text x="'+(pL-8)+'" y="'+(yy+4)+'" text-anchor="end" fill="'+(baseline?'#ffdc88':'#789dad')+'" font-size="11"'+(baseline?' font-weight="bold"':'')+'>'+esc(Math.round(v)+" €")+'</text>');
    }
    const first=esc(points[0].label||points[0].date||"");
    const last=esc(points[points.length-1].label||points[points.length-1].date||"");
    const startLabelY=Math.max(pT+12,y(Number(points[0].actual)||0)-12);
    host.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="Kapitalentwicklung, Referenzlinie Startkapital 1.000 Euro">'+
      grid.join("")+
      '<path d="'+path("benchmark")+'" fill="none" stroke="rgba(72,176,255,.48)" stroke-width="3" stroke-dasharray="8 7" vector-effect="non-scaling-stroke"/>'+
      '<path d="'+path("actual")+'" fill="none" stroke="#18d89f" stroke-width="4" vector-effect="non-scaling-stroke"/>'+
      '<circle cx="'+x(0)+'" cy="'+y(Number(points[0].benchmark)||0)+'" r="5" fill="#48b0ff" stroke="#061d2a" stroke-width="2" vector-effect="non-scaling-stroke"/>'+
      '<circle cx="'+x(0)+'" cy="'+y(Number(points[0].actual)||0)+'" r="5" fill="#18d89f" stroke="#061d2a" stroke-width="2" vector-effect="non-scaling-stroke"/>'+
      '<text x="'+(x(0)+12)+'" y="'+startLabelY+'" fill="#d8f9ec" font-weight="bold" font-size="12">'+esc("Start: "+euro(points[0].actual))+'</text>'+
      '<circle cx="'+x(points.length-1)+'" cy="'+y(Number(points[points.length-1].actual)||0)+'" r="5" fill="#18d89f"/>'+
      '<text x="'+pL+'" y="'+(H-12)+'" fill="#789dad" font-size="11">'+first+'</text>'+
      '<text x="'+(W-pR)+'" y="'+(H-12)+'" text-anchor="end" fill="#789dad" font-size="11">'+last+'</text>'+
      '</svg>';
  }

  async function load(mode){
    selected.mode=mode||"fixed";
    const current=++requestVersion;
    const data=await api(selected.mode);
    if(current!==requestVersion)return;
    const box=createModule();if(!box)return;
    if(data.visible!==true){box.classList.remove("visible");return}
    box.classList.add("visible");
    if(data.user?.user_id&&selected.userId!==String(data.user.user_id)){
      restoreSelection(data.user.user_id);
      selected.catalog=Array.isArray(data.tipsters)?data.tipsters:[];
      renderSelection();
      if(selected.all||selected.ids.size)return load(selected.mode);
    }
    selected.catalog=Array.isArray(data.tipsters)?data.tipsters:[];
    renderSelection();
    document.getElementById("bmpUnlocks").textContent=String(data.actual?.unlocks_total??0);
    document.getElementById("bmpSettled").textContent=String(data.actual?.settled??data.actual?.tips??0)+" / "+String(data.actual?.open??0);
    document.getElementById("bmpActual").textContent=euro(data.actual?.end_capital);
    document.getElementById("bmpWL").textContent=(data.actual?.wins??0)+" / "+(data.actual?.losses??0)+" / "+(data.actual?.neutral??0);
    document.getElementById("bmpRate").textContent=pct(data.actual?.hit_rate??0);
    const compareOn=data.comparison_active===true&&(selected.all||selected.ids.size>0);
    document.getElementById("bmpCompareLegend").hidden=!compareOn;
    document.getElementById("bmpCompareStats").hidden=!compareOn;
    if(compareOn){
      document.getElementById("bmpCompareCount").textContent=String(selected.all?selected.catalog.length:selected.ids.size);
      document.getElementById("bmpCompareSettled").textContent=String(data.benchmark?.tips??0);
      document.getElementById("bmpCompareCapital").textContent=euro(data.benchmark?.end_capital);
      document.getElementById("bmpCompareRate").textContent=pct(data.benchmark?.hit_rate??0);
    }
    const points=compareOn?data.points:(data.points||[]).map(p=>({...p,benchmark:p.actual}));
    chart(points);
  }
  async function refresh(){
    try{await load(selected.mode)}catch(err){console.warn("Performance-Modul:",err)}
  }
  async function init(){
    injectStyles();
    createModule();
    let token=getDashboardToken();
    for(let i=0;!token&&i<24;i++){await new Promise(r=>setTimeout(r,500));token=getDashboardToken()}
    if(!token)return;
    await loadFeedBannerIndex();
    await refresh();
    document.getElementById("bmpMode")?.addEventListener("change",e=>{selected.mode=e.target.value;refresh()});
    document.getElementById("bmpSelectAll")?.addEventListener("click",()=>{
      selected.all=true;selected.ids=new Set(selected.catalog.map(t=>t.id));
      renderSelection();saveSelection();refresh();
    });
    document.getElementById("bmpClearTipsters")?.addEventListener("click",()=>{
      selected.all=false;selected.ids.clear();
      renderSelection();saveSelection();refresh();
    });
    document.getElementById("bmpTipsterList")?.addEventListener("change",event=>{
      const input=event.target.closest('input[data-tipster-id]');
      if(!input)return;
      const id=input.dataset.tipsterId;
      if(!selected.catalog.some(t=>t.id===id))return;
      if(selected.all){
        selected.all=false;
        selected.ids=new Set(selected.catalog.map(t=>t.id));
      }
      if(input.checked)selected.ids.add(id);else selected.ids.delete(id);
      renderSelection();saveSelection();refresh();
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(init,500));else setTimeout(init,500);
})();