import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {normalizeBologna} from './normalize-bologna.mjs';
import {prepareCandidates} from './prepare-candidates.mjs';
const b=(name,type='PALESTRA')=>({impianto_sportivo:name,tipologia_impianto:type,complesso_sportivo:'CITY TEST COMPLEX',geo_point_2d:{lat:44.48,lon:11.36},email:'not-a-venue-field@example.org'});
test('court groups consolidate shared coordinates without guessing a sport or leaking contacts',()=>{
 const d=normalizeBologna([b('TENNIS 1'),b('TENNIS 2'),b('TENNIS 2'),b('ARENA BASKET'),b('PALESTRA'),b('BEACH VOLLEY','CAMPO TENNIS')]);
 assert.deepEqual(d.counts,{tennis:1,basketball:1,football:0});
 assert.deepEqual(d.venues.find(x=>x.sport==='tennis').details.listed_facilities,['TENNIS 1','TENNIS 2']);
 assert.equal(d.excluded.ambiguous,1);
 assert.ok(!JSON.stringify(d).includes('@example'));
});
test('dry run blocks duplicate keys, unknown disciplines and racing venues without evidence',()=>{
 const [v]=normalizeBologna([b('TENNIS 1')]).venues;
 const x=prepareCandidates([[{...v,is_published:true},v,{...v,source_key:'racing-test',sport:'harness_racing'},{...v,source_key:'another-key',name:'another label'}]]);
 assert.equal(x.count,1);assert.equal(x.venues[0].is_published,false);
 assert.deepEqual(x.review.map(y=>y.reason),['duplicate_source_key','invalid_or_unconfirmed','possible_same_place']);
});
test('official first batch can be regenerated with unique keys without publication',()=>{
 const bologna=JSON.parse(fs.readFileSync(new URL('./bologna-candidates.json',import.meta.url)));
 const trotting=JSON.parse(fs.readFileSync(new URL('./verified-trotto-2026.json',import.meta.url)));
 const report=prepareCandidates([bologna.venues,trotting]);
 assert.deepEqual(report.counts,{tennis:5,basketball:4,football:25,harness_racing:5});
 assert.equal(report.review.length,0);
 assert.equal(new Set(report.venues.map(v=>v.source_key)).size,39);
 assert.ok(report.venues.every(v=>v.is_published===false));
});
