/* TIME CLASH · Phase 30 · optional reconstruction test module.
 * Does not modify TC_ROSTER_DB, the live index, or the historical provenance.
 * Invocation requires {testMode:true}. Never present its outputs as authentic historical squads.
 */
(function(root){
  'use strict';
  const ROLE={TW:'Torwart',GK:'Torwart',ABW:'Abwehr',DEF:'Abwehr',MIT:'Mittelfeld',MID:'Mittelfeld',ST:'Sturm',FW:'Sturm'};
  const slug=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const role=p=>ROLE[String(p.pos||'').toUpperCase()]||({Goalkeeper:'Torwart',Torwart:'Torwart',Abwehr:'Abwehr',Mittelfeld:'Mittelfeld',Sturm:'Sturm'}[String(p.prole||p.role||'')])||'Feldspieler';
  const historical=p=>!!p&&!p.reconstructed&&p.provenance!=='SIMULATION_ONLY'&&!/^tc-reconstruction-/i.test(String(p.id||''))&&!!String(p.name||'').trim();
  function build(team,raw,options){
    if(!options||options.testMode!==true)throw new Error('Reconstruction requires explicit testMode:true');
    if(!String(team||'').trim())throw new Error('A stable team name is required');
    if(!Array.isArray(raw))throw new Error('Roster array required');
    const seen=new Set(),players=[];
    for(const p of raw){
      if(!historical(p))continue;
      const id=String(p.id||slug(p.name));
      if(seen.has(id))continue;
      seen.add(id);
      players.push({...p,id,prole:role(p)});
    }
    // A verified keeper is preferred; a second keeper stays on the bench, not in the XI.
    const keepers=players.filter(p=>p.prole==='Torwart');
    const ranked=players.filter(p=>p.prole!=='Torwart').sort((a,b)=>Number(!!b.starter)-Number(!!a.starter)||Number(b.strength||0)-Number(a.strength||0));
    const xi=[];
    if(keepers.length)xi.push(keepers.sort((a,b)=>Number(!!b.starter)-Number(!!a.starter)||Number(b.strength||0)-Number(a.strength||0))[0]);
    const chosen=new Set(xi.map(p=>p.id));
    for(const p of ranked){if(xi.length >= (keepers.length ? 11 : 10))break;if(!chosen.has(p.id)){xi.push(p);chosen.add(p.id)}}
    const realCount=xi.length,teamSlug=slug(team),serial={Torwart:0,Abwehr:0,Mittelfeld:0,Sturm:0};
    const counts=r=>xi.filter(p=>p.prole===r).length;
    function add(r){
      const number=++serial[r],id='tc-reconstruction-'+teamSlug+'-'+slug(r)+'-'+String(number).padStart(2,'0');
      if(chosen.has(id))throw new Error('Synthetic player ID collision');
      chosen.add(id);
      xi.push({id,name:'Simulationsspieler '+String(xi.length+1).padStart(2,'0')+' ('+r+')',pos:({Torwart:'TW',Abwehr:'ABW',Mittelfeld:'MIT',Sturm:'ST'})[r],prole:r,starter:true,impact:2,strength:14,reconstructed:true,provenance:'SIMULATION_ONLY',positionPolicy:'SYNTHETIC_SIMULATION',sourceRefs:[],squadIndex:xi.length});
    }
    if(!counts('Torwart'))add('Torwart');
    const targets={Abwehr:4,Mittelfeld:4,Sturm:2};
    for(const r of ['Abwehr','Mittelfeld','Sturm'])while(xi.length<11&&counts(r)<targets[r])add(r);
    while(xi.length<11)add('Mittelfeld');
    if(xi.length!==11||xi.filter(p=>p.prole==='Torwart').length!==1||new Set(xi.map(p=>p.id)).size!==11)throw new Error('Invalid reconstructed XI');
    return {team,players:xi,isReady:true,isSimulated:xi.some(p=>p.reconstructed),syntheticCount:xi.filter(p=>p.reconstructed).length,historicalCount:realCount,quality:xi.some(p=>p.reconstructed)?'RECONSTRUCTED_SIMULATION':'HISTORICAL_ROSTER',notice:xi.some(p=>p.reconstructed)?'Rekonstruierte Simulation – keine historische Originalaufstellung':'Historischer Kader – Aufstellung ist eine Simulation'};
  }
  root.TC_RECONSTRUCTION_TEST_V1=Object.freeze({build,version:'1.0.0',productionEnabled:false});
})(typeof window!=='undefined'?window:globalThis);
