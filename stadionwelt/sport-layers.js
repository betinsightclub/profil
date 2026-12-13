(function(){
 "use strict";
 const sports=["football","tennis","basketball","harness_racing"];
 const copy={
  de:["Sportarten","Fußball","Tennis","Basketball","Trabrennen","Keine bestätigten Sportstätten in diesem Ausschnitt.","Sportstätten konnten nicht geladen werden.","Für weitere Sportstätten vergrößern."],
  en:["Sports","Football","Tennis","Basketball","Harness racing","No verified venues in this area.","Could not load venues.","Zoom in to see more venues."],
  es:["Deportes","Fútbol","Tenis","Baloncesto","Trote","No hay recintos verificados en esta zona.","No se pudieron cargar los recintos.","Acerca la vista para ver más recintos."],
  pt:["Esportes","Futebol","Tênis","Basquete","Corridas de trote","Não há locais verificados nesta área.","Não foi possível carregar os locais.","Aproxime o mapa para ver mais locais."],
  it:["Sport","Calcio","Tennis","Basket","Corse al trotto","Nessun impianto verificato in quest’area.","Impossibile caricare gli impianti.","Ingrandisci per vedere altri impianti."],
  fr:["Sports","Football","Tennis","Basket-ball","Courses de trot","Aucun site vérifié dans cette zone.","Impossible de charger les sites.","Zoomez pour voir plus de sites."],
  nl:["Sporten","Voetbal","Tennis","Basketbal","Drafrennen","Geen geverifieerde locaties in dit gebied.","Locaties konden niet worden geladen.","Zoom in om meer locaties te zien."],
  zh:["運動種類","足球","網球","籃球","輕駕車賽馬","此區域沒有已驗證的場館。","無法載入場館。","放大地圖以查看更多場館。"]
 };
 const colors={tennis:"#9fef72",basketball:"#ffac58",harness_racing:"#cc9bff"};
 const wrap=n=>((n+180)%360+360)%360-180;
 function bounds(south,north,west,east,step=1){
  const lo=Math.floor(south/step)*step,hi=Math.ceil(north/step)*step;
  const w=Math.floor(west/step)*step,e=Math.ceil(east/step)*step;
  return {south:Math.max(-90,lo),north:Math.min(90,hi),
    west:e-w>=360?-180:wrap(w),east:e-w>=360?180:wrap(e)};
 }
 function attach(options){
  const group=options.group,status=options.status;
  const selected=new Set(["football"]),visible=new Map(),pending=new Map();
  let lastStatus=0,timer=null,lastKey="",generation=0;
  const label=(sport)=> (copy[options.lang()]||copy.en)[sports.indexOf(sport)+1];
  function describe(){
   const words=copy[options.lang()]||copy.en;
   group.setAttribute("aria-label",words[0]);
   group.querySelectorAll("button").forEach(b=>{
    b.textContent=label(b.dataset.sport);b.setAttribute("aria-pressed",String(selected.has(b.dataset.sport)));
   });
   status.textContent=lastStatus?words[lastStatus]:"";
  }
  function revoke(sport){pending.get(sport)?.controller.abort();pending.delete(sport)}
  function refresh(){
   if(!options.ready())return;
   const active=sports.slice(1).filter(s=>selected.has(s));
   if(!active.length){lastKey="";return}
   const area=options.bounds();
   if(!area)return;
   const key=JSON.stringify([active,area]);
   if(key===lastKey)return;
   lastKey=key;
   const current=++generation;
   let failed=false,truncated=false;
   const jobs=active.map(async sport=>{
    revoke(sport);
    const controller=new AbortController(),job={controller};pending.set(sport,job);
    try{
     const result=await options.load(sport,area,controller.signal);
     if(pending.get(sport)!==job)return;
     if(!Array.isArray(result.venues))throw Error("Invalid venue response");
     truncated ||= result.truncated===true;
     visible.set(sport,result.venues.filter(v=>v.sport===sport
      && Number.isSafeInteger(Number(v.id)) && v.latitude!=null && v.longitude!=null
      && Math.abs(Number(v.latitude))<=90 && Math.abs(Number(v.longitude))<=180));
    }catch(error){if(pending.get(sport)===job && error?.name!=="AbortError"){failed=true;visible.delete(sport)}}
    finally{if(pending.get(sport)===job)pending.delete(sport)}
   });
   void Promise.all(jobs).then(()=>{
    if(current!==generation||key!==lastKey)return;
    lastStatus=failed?6:truncated?7:active.some(s=>visible.get(s)?.length)?0:5;
    describe();options.changed();
   });
  }
  group.addEventListener("click",event=>{
   const button=event.target.closest("button[data-sport]");
   if(!button||!group.contains(button))return;
   const sport=button.dataset.sport;
   if(!sports.includes(sport))return;
   if(selected.has(sport)){selected.delete(sport);revoke(sport);visible.delete(sport)}
   else{selected.add(sport)}
   ++generation;lastStatus=0;lastKey="";describe();options.changed();refresh();
   if(sports.slice(1).some(s=>selected.has(s))){if(timer===null)timer=setInterval(refresh,650)}
   else if(timer!==null){clearInterval(timer);timer=null}
  });
  describe();
  return {label,describe,refresh,active:sport=>selected.has(sport),
    items:()=>sports.slice(1).filter(s=>selected.has(s)).flatMap(s=>visible.get(s)||[])};
 }
 window.BetInsightSportLayers={attach,bounds,colors};
})();
