(() => {
  'use strict';
  const canManage=()=>typeof window.__biCanManageLiveAlarm==='function'&&window.__biCanManageLiveAlarm()===true;
  function mount(){
    const section=document.getElementById('liveAlarmSection');
    if(!section)return;
    const master=canManage();
    section.style.display=master?'':'none';
    const toggle=document.getElementById('liveAlarmToggle');
    if(toggle)toggle.disabled=!master||document.body.classList.contains('bi-basketball-active');
    let notice=document.getElementById('biCommunityAlertNotice');
    if(!notice){
      notice=document.createElement('div');notice.id='biCommunityAlertNotice';
      notice.style.cssText='margin:18px 0 0;padding:18px 20px;border:1px solid rgba(0,212,138,.35);border-radius:16px;background:rgba(0,212,138,.06);line-height:1.55';
      notice.innerHTML='<h3 style="margin:0 0 6px;color:#e5fff4;font-size:18px">🔔 Live-Alarm · Automatisch aktiv</h3><p class="hint" style="margin:0;color:#d8eef8;font-size:14px">Sobald du deinen Tipp veröffentlichst, wird die BetInsight-Community automatisch über unseren Telegram-Bot informiert.</p><small style="display:block;margin-top:8px;color:#9bcaba">🔒 Diese Funktion ist fest aktiviert und kann nicht deaktiviert werden.</small>';
      section.before(notice);
    }
    notice.style.display=master?'none':'';
    let wrap=document.getElementById('biLiveAlarmOneWrap');
    if(master&&!wrap){
      wrap=document.createElement('div');wrap.id='biLiveAlarmOneWrap';
      wrap.style.cssText='margin:0 0 16px;padding:12px 14px;border:1px solid rgba(0,218,255,.4);border-radius:12px;background:#062a3b';
      wrap.innerHTML='<label style="display:flex;align-items:center;gap:10px;margin:0;color:#fff;font-weight:800"><input id="biLiveAlarmOne" type="checkbox" checked value="JA" style="width:20px;height:20px;accent-color:#00d48a"><span>Telegram-Community-Benachrichtigung</span></label><small style="display:block;margin-top:6px;color:#c7e9f7">Standardmäßig aktiviert · nur Superadmin kann diese Einstellung ändern.</small>';
      section.before(wrap);
    }else if(!master&&wrap)wrap.remove();
  }
  function enforce(obj){
    if(!obj||!obj.tipp_id||String(obj.action||'publish').toLowerCase()!=='publish'||String(obj.status||'').toLowerCase()==='historisch')return obj;
    const cb=document.getElementById('biLiveAlarmOne');
    obj.live_alarm_1=canManage()&&cb&&!cb.checked?'NEIN':'JA';
    if(!canManage()){
      obj.live_alarm='NEIN';obj.live_alert_id='LOG-'+obj.tipp_id;
      for(const k of ['live_spielstand','live_spielminute','live_gueltig_modus','live_gueltig_minuten','live_gueltig_text','live_gueltig_bis','live_zielgruppe'])obj[k]='';
    }
    return obj;
  }
  const originalFetch=window.fetch.bind(window);
  window.fetch=async function(input,init){
    const url=typeof input==='string'?input:String(input?.url||'');
    if(!/route=tip-historical-publish|betinsight-admin-tip-publish|jnj854h9aeg5iqny6prd3owgt4mpcd51/.test(url))return originalFetch(input,init);
    const opts={...init};let isPublish=false;
    try{
      if(typeof opts.body==='string'){
        const obj=JSON.parse(opts.body);
        if(obj?.tipp_id&&String(obj.action||'publish').toLowerCase()==='publish'){opts.body=JSON.stringify(enforce(obj));isPublish=true;}
      }
    }catch(_){}
    const response=await originalFetch(input,opts);
    if(isPublish&&response?.ok){const cb=document.getElementById('biLiveAlarmOne');if(cb)cb.checked=true;}
    return response;
  };
  function boot(){mount();document.addEventListener('bi-alarm-role-verified',mount);new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();