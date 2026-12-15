const test=require('node:test');
const assert=require('node:assert/strict');
const {normalize,validatePrice}=require('../admin-tipps/harness-manual-v1.js');
const now='2026-12-14T19:00';
const base={race_country_code:'IT',track:'Napoli',race:'4',date:'2026-12-15',time:'15:30',market:'win',horses:['5']};
test('win, ordered exacta and ordered trifecta use the same race fixture without leaking selection',()=>{
 const a=normalize(base,now), b=normalize({...base,market:'exacta',horses:['5','3']},now), c=normalize({...base,market:'trifecta',horses:['5','8','3']},now);
 assert.equal(a.game,'Napoli – Rennen 4');assert.equal(a.game,b.game);assert.equal(b.game,c.game);assert.equal(a.pick,'#5');assert.equal(b.pick,'#5 – #3');assert.equal(c.pick,'#5 – #8 – #3');
});
test('invalid order count, repeated starters, past events, invalid dates and markup are rejected',()=>{
 for(const x of [{market:'exacta',horses:['5']},{market:'trifecta',horses:['5','3','5']},{horses:['0']},{horses:['1.5']},{date:'2026-12-14',time:'19:00'},{date:'2027-02-30'},{track:'<script>'},{race:'0'},{market:'boxed'}])assert.equal(normalize({...base,...x},now),null);
});
test('fixed odds and existing quarter-unit rules',()=>{
 for(const x of [[1.01,.25],[3.5,3],[12,5],[15,6],[2,8]])assert.equal(validatePrice(...x),true);
 for(const x of [[1,3],[NaN,3],[3,.1],[3,5.25],[3,9],[3,3,2]])assert.equal(validatePrice(...x),false);
});

test('race country is separate and mandatory; only Italy is accepted',()=>{
 assert.equal(normalize(base,now).race_country_code,'IT');assert.equal(normalize(base,now).sport_key,'harness-racing');
 for(const country of ['DE','FR','',undefined])assert.equal(normalize({...base,race_country_code:country},now),null);
});

test('live exacta cannot use an unlisted or scratched starter or a different race',()=>{
 const r={name:'Napoli TR R4',country:'IT',startDate:'2026-12-15T14:30:00Z',horses:[{number:5,name:'Runner 5',active:true},{number:3,name:'Runner 3',active:true},{number:8,name:'Runner 8',active:false}]};
 const ordered={...base,market:'exacta',horses:['5','3']};
 assert.equal(normalize(ordered,now,r).pick,'#5 – #3');
 for(const edit of [{horses:['5','99']},{horses:['5','8']},{race:'5'},{track:'Roma'},{time:'16:30'}])assert.equal(normalize({...ordered,...edit},now,r),null);
});
test('official meeting matches the Rome date and course explicitly',()=>{
 const {liveCard,matchesMeeting}=require('../admin-tipps/harness-manual-v1.js');
 const r=liveCard({name:'ROMA CAPANNELLE TR R1',country:'IT',startDate:'2026-12-14T23:30:00Z'});
 assert.deepEqual(r,{track:'ROMA CAPANNELLE',race:'1',date:'2026-12-15',time:'00:30'});
 const course={city:'Roma',name:'Capannelle'};
 assert.equal(matchesMeeting(r,course,'2026-12-15'),true);
 assert.equal(matchesMeeting(r,course,'2026-12-14'),false);
 assert.equal(matchesMeeting(r,{city:'Napoli',name:'Agnano'},'2026-12-15'),false);
});

test('reference quote only uses matching active fixed win and a known source, within cache freshness',()=>{
 const {fixedWinQuote}=require('../admin-tipps/harness-manual-v1.js');
 const observed='2026-12-15T14:15:00Z', current=Date.parse('2026-12-15T14:20:00Z');
 const r={name:'Napoli TR R4',country:'IT',startDate:'2026-12-15T14:30:00Z',active:true,onlySP:false,horses:[{number:5,name:'Runner',active:true,markets:[{type:'WIN',places:1,decimal:2.5},{type:'PLACE',places:2,decimal:1.4}]}]};
 const s=normalize(base,now,r);
 assert.deepEqual(fixedWinQuote(s,r,'PulseScore/SNAI',observed,current),{provider:'SNAI',decimal:2.5,fetchedAt:observed});
 assert.equal(fixedWinQuote(s,r,'PulseScore/Sisal',observed,current).provider,'Sisal');
 for(const [sel,race,source,stamp,t] of [
  [{...s,market:'exacta'},r,'PulseScore/SNAI',observed,current],
  [{...s,race:'5'},r,'PulseScore/SNAI',observed,current],
  [s,{...r,onlySP:true},'PulseScore/SNAI',observed,current],
  [s,{...r,active:false},'PulseScore/SNAI',observed,current],
  [s,{...r,horses:[{...r.horses[0],active:false}]},'PulseScore/SNAI',observed,current],
  [s,{...r,horses:[{...r.horses[0],markets:[{type:'PLACE',places:2,decimal:2.5}]}]},'PulseScore/SNAI',observed,current],
  [s,r,'Unknown',observed,current],
  [s,r,'PulseScore/SNAI','2026-12-15T14:00:00Z',current],
  [s,r,'PulseScore/SNAI',observed,Date.parse('2026-12-15T14:30:00Z')]
 ])assert.equal(fixedWinQuote(sel,race,source,stamp,t),null);
});
