/* TIME CLASH – exact real-catalog/roster reconstruction regression.
 * Run: node time-clash/reconstruction-catalog-audit.cjs
 * Loads branch source files in the same order as the browser, but no HTTP/payments.
 * Two separate measures: legacy rosterReady and opt-in isolated reconstruction.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const index=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const sandbox={console};
sandbox.window=sandbox;
vm.createContext(sandbox);
const scriptSources=[...index.matchAll(/<script[^>]*src="([^"]+)"[^>]*>/g)]
 .map(m=>m[1].split('?')[0])
 .filter(src=>/^\/time-clash\/.*(?:catalog|roster).*\.js$/i.test(src));
assert(scriptSources.includes('/time-clash/rosters-all.js'));
assert(scriptSources.includes('/time-clash/playable-rosters-20261025.js'));
const files=[];
for(const src of scriptSources){
 const file=path.join(root,src.slice(1));
 assert(fs.existsSync(file),'Missing script '+file);
 vm.runInContext(fs.readFileSync(file,'utf8'),sandbox,{filename:file,timeout:15000});
 files.push(src);
}
// Exact inline catalogs and base roster map, before the published page merges external registries.
function inlineObject(declaration,endMarker){
 const start=index.indexOf(declaration);
 const end=index.indexOf(endMarker,start);
 assert(start>=0&&end>start,'Missing inline source '+declaration);
 const expression=index.slice(start+declaration.length,end).trim().replace(/;\s*$/,'');
 return vm.runInContext('('+expression+')',sandbox,{timeout:15000});
}
const catalog=inlineObject('const catalog=',';\nif(window.TC_ADDITIONAL_NATIONS)');
const rosterDB=inlineObject('const rosterDB=',';\n/* tc-master-roster-merge-v1 */');
if(sandbox.TC_ADDITIONAL_NATIONS)Object.assign(catalog.nation,sandbox.TC_ADDITIONAL_NATIONS);
if(sandbox.TC_CLUB_CATALOG)for(const [k,v] of Object.entries(sandbox.TC_CLUB_CATALOG))catalog.club[k]=Array.isArray(v)?v.slice():[];
if(sandbox.TC_ROSTER_DB)for(const [k,v] of Object.entries(sandbox.TC_ROSTER_DB))rosterDB[k]=Array.isArray(v)?v.filter(p=>p&&!p.reconstructed&&p.provenance!=='SIMULATION_ONLY'):[];

// Evaluate the actual browser lineup implementation, not a simplified imitation.
function extractFunction(name){
 const match='function '+name+'(';
 const start=index.indexOf(match);
 assert(start>=0,'Missing actual function '+name);
 let brace=index.indexOf('{',start),depth=0,quote='',escape=false;
 for(let i=brace;i<index.length;i++){
  const c=index[i];
  if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote='';continue;}
  if(c==='"'||c==="'"||c==='\`'){quote=c;continue;}
  if(c==='{')depth++;
  else if(c==='}'&&!--depth)return index.slice(start,i+1);
 }
 throw Error('Unbalanced actual function '+name);
}
const fn=['inferredRole','normalizePlayer','tcRealHistoricalPlayer','squad','startingLineup','rosterReady'];
sandbox.rosterDB=rosterDB;
sandbox.TA={name:''};
sandbox.TB={name:'__NO_OPPONENT__'};
sandbox.kindAActive='club';
sandbox.kindBActive='club';
sandbox.conflictChoices={};
vm.runInContext(fn.map(extractFunction).join('\n'),sandbox,{timeout:15000});
vm.runInContext(fs.readFileSync(path.join(__dirname,'reconstruction-test-v1.js'),'utf8'),sandbox);
const test=sandbox.TC_RECONSTRUCTION_TEST_V1;
assert(test&&!test.productionEnabled);
const names=[...new Set(['nation','club'].flatMap(type=>Object.values(catalog[type]||{}).flat().map(row=>String(row).split('|')[0]).filter(Boolean)))];
assert.equal(names.length,1097,'Expected currently published 1097 unique team names; verify catalog changes');
const before=JSON.stringify(rosterDB);
let legacy=0,reconstructed=0,syntheticTeams=0,syntheticPlayers=0;
const notReady=[],notReadyAfter=[];
for(const name of names){
 sandbox.TA={name};
 sandbox.TB={name:'__NO_OPPONENT__'};
 sandbox.kindAActive='club';
 sandbox.kindBActive='club';
 sandbox.conflictChoices={};
 const ready=vm.runInContext('rosterReady("A")',sandbox,{timeout:1500});
 if(ready)legacy++;
 else notReady.push(name);
 const result=test.build(name,rosterDB[name]||[],{testMode:true});
 if(result.players.length===11&&result.players.filter(p=>p.prole==='Torwart').length===1&&new Set(result.players.map(p=>p.id)).size===11)reconstructed++;
 else notReadyAfter.push(name);
 if(result.syntheticCount){syntheticTeams++;syntheticPlayers+=result.syntheticCount;}
 if(ready)assert.equal(result.syntheticCount,0,'Previously playable team received placeholders: '+name);
}
assert.equal(JSON.stringify(rosterDB),before,'Production rosters must be immutable');
assert.equal(reconstructed,names.length,'Opt-in reconstruction failed one or more actual catalog teams');
console.log(JSON.stringify({catalogTeams:names.length,legacyReady:legacy,legacyNotReady:notReady,isolatedReconstructionReady:reconstructed,syntheticTeams,syntheticPlayers,isolatedNotReady:notReadyAfter,loadedDataScripts:files.length,productionIndexUnchanged:true},null,2));
if(legacy!==1086)console.warn('Legacy ready count differs from Phase 24 audit; investigate actual source and test assumptions.');
