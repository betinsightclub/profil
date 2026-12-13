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

test('Bologna venue details include linked attribution and adapted notice in eight languages',()=>{
 const html=fs.readFileSync(new URL('../../../stadionwelt/index.html',import.meta.url),'utf8');
 const source=html.match(/const VENUE_CREDIT_NOTES=[\s\S]+?(?=function detailHTML\()/)?.[0];
 assert.ok(source);
 const credit=new Function('lang','esc',source+'\nreturn venueDataCreditHTML;');
 const rows=JSON.parse(fs.readFileSync(new URL('./italy-import-reviewed.json',import.meta.url))).venues;
 const extra=rows.filter(x=>x.sport!=='football');
 assert.equal(extra.length,14);
 for(const lang of ['de','en','es','pt','it','fr','nl','zh']){
  const render=credit(lang,String);
  const notes=new Set();
  for(const venue of extra){
   const result=render(venue);
   if(venue.source_name==='Comune di Bologna'){
    assert.match(result,/Comune di Bologna/);
    assert.ok(result.includes('https://opendata.comune.bologna.it/explore/dataset/impianti_sportivi_comunali/'));
    assert.ok(result.includes('https://creativecommons.org/licenses/by/4.0/'));
    notes.add(result);
   } else assert.equal(result,'');
  }
  assert.equal(notes.size,1);
  assert.equal(render({source_key:'comune-bologna:<img onerror=x>'}),'');
 }
 assert.match(credit('de',String)(extra.find(v=>v.source_name==='Comune di Bologna')),/Für BetInsight aufbereitet\./);
});
