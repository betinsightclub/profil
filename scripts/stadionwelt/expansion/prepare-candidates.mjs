import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

const supported=new Set(['tennis','basketball','football','harness_racing']);
const allowedLicenses=new Set(['CC-BY-4.0','CC0-1.0']);
const normalize=name=>name.normalize('NFKD').replace(/\p{Mark}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const near=(a,b)=>Math.abs(a.latitude-b.latitude)<.0012&&Math.abs(a.longitude-b.longitude)<.0012;
const samePlace=(a,b)=>a.sport===b.sport&&a.country===b.country&&
 ((a.city===b.city&&normalize(a.name)===normalize(b.name))||near(a,b));
function safeSource(raw){
 try {const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password;}
 catch{return false;}
}
export function prepareCandidates(sets, existing=[]){
 if(!Array.isArray(sets)||!Array.isArray(existing))throw new TypeError('Expected arrays');
 const prepared=[],review=[],ids=new Set(),bySportCountry=new Map();
 for(const venue of existing){
  if(!venue||typeof venue.name!=='string')continue;
  if(venue.source_key)ids.add(venue.source_key);
  const k=venue.country+'|'+venue.sport;
  if(!bySportCountry.has(k))bySportCountry.set(k,[]);
  bySportCountry.get(k).push(venue);
 }
 for(const set of sets){
  if(!Array.isArray(set))throw new TypeError('Candidate file needs an array or a venues array');
  for(const v of set){
   if(!v||![v.source_key,v.name,v.city,v.country,v.source_name].every(x=>typeof x==='string'&&x.trim())
    || !supported.has(v.sport)||!validPoint(v)||!allowedLicenses.has(v.source_license)||!safeSource(v.source_url)
    ||(v.sport==='harness_racing'&&!safeSource(v.confirmation_url))){
    review.push({source_key:v?.source_key??null,reason:'invalid_or_unconfirmed'});continue;
   }
   if(ids.has(v.source_key)){review.push({source_key:v.source_key,reason:'duplicate_source_key'});continue;}
   const k=v.country+'|'+v.sport, group=bySportCountry.get(k)||[];
   if(group.some(x=>samePlace(x,v))){review.push({source_key:v.source_key,reason:'possible_same_place'});continue;}
   ids.add(v.source_key);group.push(v);bySportCountry.set(k,group);
   // Never copy contact fields, flags, database IDs or unsolicited metadata.
   const {source_key,name,city,country,sport,latitude,longitude,source_name,source_url,source_license}=v;
   prepared.push({source_key,name,city,country,sport,latitude,longitude,source_name,source_url,source_license,
    is_published:false,
    details:{...(safeSource(v.confirmation_url)?{confirmation_url:v.confirmation_url}:{}),
     ...(Array.isArray(v.details?.listed_facilities)?{listed_facilities:v.details.listed_facilities.filter(x=>typeof x==='string').slice(0,100)}:{})}
   });
  }
 }
 return {count:prepared.length, counts:Object.fromEntries([...supported].map(s=>[s,prepared.filter(x=>x.sport===s).length])),review,venues:prepared};
}
const validPoint=v=>Number.isFinite(v.latitude)&&Number.isFinite(v.longitude)&&Math.abs(v.latitude)<=90&&Math.abs(v.longitude)<=180;
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [output,...inputs]=process.argv.slice(2);
 if(!output||!inputs.length)throw new Error('Usage: node prepare-candidates.mjs OUTPUT.json INPUT.json ...');
 const sets=inputs.map(p=>{const d=JSON.parse(fs.readFileSync(p,'utf8'));return d.venues??d});
 const report=prepareCandidates(sets);
 fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({counts:report.counts,review:report.review}));
}
