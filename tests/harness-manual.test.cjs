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
