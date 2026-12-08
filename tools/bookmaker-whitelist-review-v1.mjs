// Dry-run review queue only: never changes Supabase, approves a provider or writes an affiliate permission.
// Run at repository root: node tools/bookmaker-whitelist-review-v1.mjs > /tmp/bookmaker-review.json
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
function mergeRules(target,source){
 if(!source||typeof source!=="object"||Array.isArray(source))return target;
 for(const [k,v] of Object.entries(source)){
  if(["__proto__","constructor","prototype"].includes(k))throw Error("Unsafe whitelist key");
  if(v&&typeof v==="object"&&!Array.isArray(v))target[k]=mergeRules(target[k]&&typeof target[k]==="object"&&!Array.isArray(target[k])?target[k]:Object.create(null),v);
  else target[k]=v;
 }
 return target;
}
function providerId(name){return String(name).normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,64)}
function secureUrl(value){const s=String(value||"").trim();return /^https:\/\/[a-z0-9.-]+(?::443)?(?:[/?#][^\s\\]*)?$/i.test(s)?s:null}
function collectReviewCandidates(config){
 const candidates=[],skipped=[],seen=new Set();
 for(const [country,rule] of Object.entries(config.country_rules||{})){
  if(!/^[A-Z]{2}$/.test(country)||country==="BR"){skipped.push({country,reason:"blocked_or_invalid_country"});continue}
  if(rule.status!=="verified"||!Array.isArray(rule.providers)||Object.keys(rule.regions||{}).length||(config.regions?.[country]||[]).length){skipped.push({country,reason:"unverified_or_regional_review_required"});continue}
  const source=secureUrl(rule.source_url);
  if(!source){skipped.push({country,reason:"missing_https_evidence"});continue}
  for(const entry of rule.providers){
   const p=typeof entry==="string"?{name:entry}:entry;
   if(!p||p.allowed===false)continue;
   const name=String(p.name||p.id||"").trim(),id=providerId(p.id||name);
   if(!name||!id||name.length>120)continue;
   const key=country+"|"+id;
   if(seen.has(key))continue;seen.add(key);
   candidates.push({country_code:country,provider_id:id,provider_name:name,crypto:p.crypto===true||["yes","confirmed"].includes(p.crypto_status),country_allowed:false,affiliate_link_allowed:false,verified_until:null,evidence_url:source,source_checked:rule.checked||null,review_status:"pending_manual_review"});
  }
 }
 return {candidates,skipped};
}
const root=resolve(process.argv[2]||".","assets");
const load=name=>JSON.parse(readFileSync(resolve(root,name),"utf8"));
const config=mergeRules(Object.create(null),load("provider-whitelist.json"));
const manifest=load("provider-whitelist-batches.json");
if(!Array.isArray(manifest.files)||!manifest.files.length||new Set(manifest.files).size!==manifest.files.length)throw Error("Invalid whitelist manifest");
for(const name of manifest.files){
 if(typeof name!=="string"||!/^provider-whitelist-web-batch(?:-\d+)?\.json$/.test(name))throw Error("Invalid whitelist filename");
 mergeRules(config,load(name));
}
const result=collectReviewCandidates(config);
console.log(JSON.stringify({mode:"review_only",source_version:manifest.version,source_updated:manifest.updated,batches:manifest.files.length,...result},null,2));
