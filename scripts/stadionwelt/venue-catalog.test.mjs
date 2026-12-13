import assert from 'node:assert/strict';
import test from 'node:test';
import {publicVenues} from './venue-catalog.mjs';
const area={sport:'tennis',south:35,north:49,west:5,east:20};
function stub(response={data:[]}){
 const calls=[];
 const q=Object.fromEntries(['from','select','eq','gte','lte','or','order','limit'].map(name=>[name,(...args)=>{
  calls.push([name,...args]);return name==='limit'?Promise.resolve(response):q;
 }]));
 return {calls,q};
}
test('category, verification, publication, coordinates, and output cap are enforced',async()=>{
 const {q,calls}=stub({data:Array.from({length:501},(_,id)=>({id}))});
 const data=await publicVenues(q,area);
 assert.equal(data.venues.length,500);assert.equal(data.truncated,true);
 assert.deepEqual(calls,[['from','stadium_world_stadiums'],['select','id,name,city,country,latitude,longitude,sport,source_key'],
  ['eq','sport','tennis'],['eq','is_published',true],['eq','is_verified',true],['gte','latitude',35],['lte','latitude',49],
  ['gte','longitude',5],['lte','longitude',20],['order','id',{ascending:true}],['limit',501]]);
});
test('date-line view uses both halves and invalid requests do not reach database',async()=>{
 const {q,calls}=stub();
 await publicVenues(q,{...area,west:175,east:-173});
 assert.deepEqual(calls.find(x=>x[0]==='or'),['or','longitude.gte.175,longitude.lte.-173']);
 for(const bad of [{sport:'football'},{west:'0'},{south:60},{east:181},{west:20}]){
  calls.length=0;assert.equal(await publicVenues(q,{...area,...bad}),null);assert.equal(calls.length,0);
 }
});
