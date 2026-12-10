// Pure proposal adapter for an existing research agent. No network, credentials,
// publication, grading, or ledger access. A provider observation is NOT assumed
// trustworthy merely because the schema validates: the existing research agent
// must verify the fixture and source independently before passing it here.
const norm=x=>String(x??'').normalize('NFC').trim().toLowerCase();
const text=(x,max)=>typeof x==='string'&&x.trim().length>0&&x.length<=max;
const outcome=n=>n>0?'GEWONNEN':n<0?'VERLOREN':'VOID';
function combine(a,b){if(a===b)return a;if([a,b].includes('VOID'))return [a,b].includes('GEWONNEN')?'HALB_GEWONNEN':'HALB_VERLOREN';return 'UNKLAR';}
function asian(d,line){
  const q=line*4;
  if(!Number.isInteger(q)||Math.abs(q)>100)return 'UNKLAR';
  if(q%2===0)return outcome(d+line);
  return combine(outcome(d+Math.floor(q/2)/2),outcome(d+Math.ceil(q/2)/2));
}
function fullTimeMarket(tip,h,a){
  const market=norm(tip.markt),pick=norm(tip.tipp);
  const teams=String(tip.spiel??'').split(/\s+[–—-]\s+/).map(norm);
  if(teams.length!==2||teams.some(x=>!x))return 'UNKLAR';
  const diff=h-a, side=diff>0?'1':diff<0?'2':'x';
  if(market==='exaktes endergebnis'){
    if(!/^\d{1,2}:\d{1,2}$/.test(pick))return 'UNKLAR';
    return pick===h+':'+a?'GEWONNEN':'VERLOREN';
  }
  if(market==='1x2'){
    const selection=pick.replace(/\s+gewinnt$/,'');
    const key=['1','x','2'].includes(selection)?selection:selection===teams[0]?'1':selection===teams[1]?'2':selection==='unentschieden'?'x':'';
    return key?key===side?'GEWONNEN':'VERLOREN':'UNKLAR';
  }
  if(market==='doppelte chance'){
    const code=pick.split('·')[0].trim();
    if(!['1x','x2','12'].includes(code))return 'UNKLAR';
    const suffix=pick.includes('·')?pick.split('·').slice(1).join('·').trim():'';
    const expected=code==='1x'?['unentschieden oder '+teams[0],teams[0]+' oder unentschieden']:code==='x2'?['unentschieden oder '+teams[1],teams[1]+' oder unentschieden']:[teams[0]+' oder '+teams[1],teams[1]+' oder '+teams[0]];
    if(suffix&&!expected.includes(suffix))return 'UNKLAR';
    return code.includes(side)?'GEWONNEN':'VERLOREN';
  }
  if(market==='draw no bet'){
    const idx=teams.indexOf(pick);
    return idx<0?'UNKLAR':outcome(idx===0?diff:-diff);
  }
  // Handicap requires an explicit verified Asian settlement rule. A signed
  // number alone is insufficient to distinguish Asian from European handicap.
  if(market==='handicap'||market==='asian handicap'){
    const m=/^(.*?)\s*·\s*([+-]?\d+(?:[.,]\d+)?)$/.exec(pick);
    if(!m||norm(tip.verified_rule)!=='asian_handicap_90min')return 'UNKLAR';
    const idx=teams.indexOf(m[1].trim());
    return idx<0?'UNKLAR':asian(idx===0?diff:-diff,Number(m[2].replace(',','.')));
  }
  const total=/^(über|unter) (\d+(?:[.,]\d+)?) tore$/.exec(market);
  if(total){
    const choice=/^(über|unter) (\d+(?:[.,]\d+)?)$/.exec(pick);
    if(!choice||choice[1]!==total[1]||Number(choice[2].replace(',','.'))!==Number(total[2].replace(',','.')))return 'UNKLAR';
    const line=Number(total[2].replace(',','.'));
    if(!Number.isInteger(line*2)||!Number.isFinite(line))return 'UNKLAR';
    return outcome(choice[1]==='über'?h+a-line:line-h-a);
  }
  if(['beide treffen','beide teams treffen'].includes(market)){
    if(!['ja','nein'].includes(pick))return 'UNKLAR';
    return (h>0&&a>0)===(pick==='ja')?'GEWONNEN':'VERLOREN';
  }
  return 'UNKLAR';
}
function validSource(e){
  if(!e||!text(e.url,2048)||!text(e.label,200)||!text(e.observation,1000))return false;
  try{const u=new URL(e.url);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}
}
export function prepareResultProposal(tip,observation,now=Date.now()){
  if(!tip||!observation||!text(tip.tipp_id,200)||!/^[0-9a-f]{32}$/.test(tip.tip_revision??''))throw Error('INVALID_TIP');
  if(observation.tipp_id!==tip.tipp_id||observation.tip_revision!==tip.tip_revision)throw Error('REVISION_MISMATCH');
  for(const field of ['spiel','liga','spiel_datum','sportart']){
    if(!text(tip[field],500)||norm(tip[field])!==norm(observation[field]))throw Error('FIXTURE_MISMATCH');
  }
  const checked=Date.parse(observation.checked_at),expires=Date.parse(observation.valid_until);
  if(!Number.isFinite(checked)||!Number.isFinite(expires)||checked>now||expires<=now||expires<=checked||expires-checked>72*3600000)throw Error('STALE_EVIDENCE');
  const event=observation.event_status;
  if(!['FINAL','CANCELLED','LIVE','SCHEDULED','UNKNOWN'].includes(event))throw Error('INVALID_EVENT_STATUS');
  if(!Array.isArray(observation.evidence)||observation.evidence.length>12||!observation.evidence.every(validSource)||(event!=='UNKNOWN'&&!observation.evidence.length))throw Error('INVALID_EVIDENCE');
  let status='UNKLAR',score='',reason='Manuelle Prüfung erforderlich: keine eindeutig unterstützte Wettregel mit Endnachweis.';
  if(event==='FINAL'){
    if(!text(observation.score,200))throw Error('FINAL_SCORE_REQUIRED');
    score=observation.score;
    if(['fussball','fußball','football','soccer'].includes(norm(tip.sportart))&&observation.score_scope==='REGULATION_90MIN'
       &&Number.isInteger(observation.home_goals)&&Number.isInteger(observation.away_goals)
       &&observation.home_goals>=0&&observation.away_goals>=0&&observation.home_goals<=99&&observation.away_goals<=99
       &&score===observation.home_goals+':'+observation.away_goals){
      status=fullTimeMarket(tip,observation.home_goals,observation.away_goals);
      if(status!=='UNKLAR')reason='Berechnung aus dem belegten regulären Endstand und der eindeutig zugeordneten Auswahl.';
    }
  }else if(event==='CANCELLED'){
    // Cancellation does not necessarily mean void at every bookmaker.
    reason='Absage laut Quelle; die konkreten Abrechnungsregeln müssen geprüft werden.';
  }else reason='Kein bestätigtes Spielende; keine Ergebnisfreigabe.';
  return {tipp_id:tip.tipp_id,tip_revision:tip.tip_revision,proposed_status:status,event_status:event,score,reason,evidence:observation.evidence.map(({url,label,observation})=>({url,label,observation})),checked_at:new Date(checked).toISOString(),valid_until:new Date(expires).toISOString()};
}
