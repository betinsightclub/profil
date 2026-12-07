/* Phase 30: run in Node 18+ from the repository root:
 * node time-clash/reconstruction-test-v1.test.cjs
 * This tests only the opt-in reconstruction module, not the whole live TIME CLASH engine.
 */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path');
const sandbox={};vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname,'reconstruction-test-v1.js'),'utf8'),sandbox);
const test=sandbox.TC_RECONSTRUCTION_TEST_V1;
const teams=['AmaZulu 1972','Lusitano 1978','Highlands Park 1980','Rangers Johannesburg 1986','Jomo Cosmos 1987','Racing Casablanca 1971/72','Kénitra AC 1972/73','Wydad AC Casablanca 1976/77','MAS Fès 1982/83','MAS Fès 1984/85','Olympique Casablanca 1993/94'];
assert.equal(test.productionEnabled,false);
assert.throws(()=>test.build('No opt-in',[]),/testMode/);
for(let i=0;i<teams.length;i++){
 const n=i%10,players=Array.from({length:n},(_,k)=>({id:'real-'+i+'-'+k,name:'Historical '+k,pos:k===0&&i%2===0?'TW':k%3===0?'ABW':'MIT',provenance:'DOCUMENTED_ROSTER'}));
 const before=JSON.stringify(players),result=test.build(teams[i],players,{testMode:true});
 assert.equal(result.players.length,11);
 assert.equal(result.players.filter(p=>p.prole==='Torwart').length,1);
 assert.equal(new Set(result.players.map(p=>p.id)).size,11);
 assert.equal(JSON.stringify(players),before);
 assert.equal(result.historicalCount+result.syntheticCount,11);
 assert(result.players.filter(p=>p.reconstructed).every(p=>p.provenance==='SIMULATION_ONLY'));
}
const full=[{id:'gk',name:'Goalkeeper',pos:'TW'},...Array.from({length:11},(_,i)=>({id:'f'+i,name:'Real '+i,pos:'MIT'}))];
assert.equal(test.build('Full existing team',full,{testMode:true}).syntheticCount,0);
assert.equal(test.build('Duplicated ids',[{id:'abc',name:'A',pos:'TW'},{id:'abc',name:'A',pos:'TW'},{id:'def',name:'B',pos:'MIT'}],{testMode:true}).historicalCount,2);
assert.equal(test.build('Reject synthetic as historical',[{id:'tc-reconstruction-old',name:'Not real',reconstructed:true}],{testMode:true}).historicalCount,0);
const keeperless=Array.from({length:17},(_,i)=>({id:'outfield-'+i,name:'Outfield '+i,pos:i%3===0?'ABW':i%3===1?'MIT':'ST'}));
const keeperlessResult=test.build('Keeperless historical squad',keeperless,{testMode:true});
assert.equal(keeperlessResult.players.length,11);
assert.equal(keeperlessResult.players.filter(p=>p.prole==='Torwart').length,1);
assert.equal(keeperlessResult.syntheticCount,1);
assert.equal(keeperlessResult.historicalCount,10);
const multiGoalkeepers=[{id:'gk-a',name:'Keeper A',pos:'TW'},{id:'gk-b',name:'Keeper B',pos:'TW'},...keeperless];
const multiResult=test.build('Multiple historical keepers',multiGoalkeepers,{testMode:true});
assert.equal(multiResult.players.length,11);
assert.equal(multiResult.players.filter(p=>p.prole==='Torwart').length,1);
assert.equal(multiResult.syntheticCount,0);
console.log('PASS: 11 target-team-shaped cases, complete squad, duplicate IDs, opt-in, historical immutability and synthetic exclusion');
