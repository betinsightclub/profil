import {createClient} from "npm:@supabase/supabase-js@2.95.0";
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const allowed=new Set(["https://app.betinsight.club","https://betinsightclub.github.io","https://betinsight.club","https://www.betinsight.club"]);
const langs:Record<string,string>={de:"German",en:"English",es:"Spanish",pt:"Portuguese",it:"Italian",fr:"French",nl:"Dutch","zh-tw":"Traditional Chinese"};
const table="betinsight_analysis_translation_cache_v1";
const clean=(v:unknown)=>String(v??"").trim();
async function sha(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,"0")).join("")}
async function rate(key:string,limit:number,window:number){const r=await db.rpc("betinsight_gateway_rate_check",{p_key:key,p_limit:limit,p_window_seconds:window});return !r.error&&r.data===true}
async function member(token:string){let r=await db.from("betinsight_profile_read_shadow").select("user_id").eq("dashboard_token_hash",await sha(token)).maybeSingle();if(r.error)throw Error("AUTH");if(r.data?.user_id)return r.data.user_id;r=await db.from("betinsight_profile_read_shadow").select("user_id").eq("legacy_token",token).maybeSingle();if(r.error)throw Error("AUTH");return r.data?.user_id||null}
function mask(s:string,teams:string[]){
 const items:string[]=[]; const save=(v:string)=>{const i=items.push(v)-1;return "[[BI_"+String(i)+"_KEEP]]"};
 const names=[...new Set(teams.filter(n=>n.length>=3))].sort((a,b)=>b.length-a.length);
 const escape=(x:string)=>Array.from(x).map(ch=>"\\^$.*+?()[]{}|".includes(ch)?"\\"+ch:ch).join("");
 const pattern=new RegExp((names.length?names.map(escape).join("|")+"|":"")+"(?:[+−-]?\\d+(?:[.,:/-]\\d+)*(?:[ \\t]*%)?)","gu");
 const text=s.replace(pattern,save);return {text,items};
}
function unmask(s:string,items:string[]){
 for(let i=0;i<items.length;i++){const k="[[BI_"+i+"_KEEP]]";if(s.split(k).length!==2)throw Error("NUMBER_OR_NAME_CHANGED");}
 if(/\p{Nd}/u.test(s.replace(/\[\[BI_\d+_KEEP\]\]/g,"")))throw Error("UNEXPECTED_NUMBER");
 const out=s.replace(/\[\[BI_(\d+)_KEEP\]\]/g,(_,i)=>{if(Number(i)>=items.length)throw Error("UNEXPECTED_PLACEHOLDER");return items[Number(i)]});
 if(/\[\[BI_/.test(out))throw Error("INVALID_PLACEHOLDER");return out;
}

const workers="betinsight_analysis_translation_workers_v1";
const teamList=(v:unknown)=>clean(v).split(/\s+[–—-]\s+|\s+\+\s+/).map(clean).filter(x=>x.length>0&&x.length<=150).slice(0,30);
async function job(source:string,teams:string[],lang:string,priority:number){
 return {source_hash:await sha(JSON.stringify([source,teams])),target_language:lang,source_text:source,team_names:teams,state:"pending",priority};
}
async function worker(req:Request,b:any,reply:(d:unknown,s?:number)=>Response){
 const bearer=req.headers.get("authorization")||"",token=bearer.startsWith("Bearer ")?bearer.slice(7):"";
 if(!/^[a-f0-9]{64}$/.test(token))return reply({ok:false,error:"WORKER_AUTH_REQUIRED"},401);
 const w=await db.from(workers).select("worker_id").eq("token_hash",await sha(token)).eq("active",true).maybeSingle();
 if(w.error||!w.data)return reply({ok:false,error:"WORKER_AUTH_REQUIRED"},401);
 if(!await rate("analysis-i18n:worker:"+w.data.worker_id,180,60))return reply({ok:false,error:"RATE_LIMIT"},429);
 const seen=await db.from(workers).update({last_seen_at:new Date().toISOString()}).eq("worker_id",w.data.worker_id);
 if(seen.error)throw Error("HEARTBEAT_FAILED");
 if(b.action==="worker_ping")return reply({ok:true,provider:"contabo-local"});
 if(b.action==="worker_seed"){
  // Upcoming published fixtures only; historic unlocked snapshots are handled on demand.
  const q=await db.from("betinsight_tips").select("spiel,analyse_text,spiel_datum,anpfiff").eq("status","veröffentlicht").not("analyse_text","is",null).order("created_at",{ascending:false}).limit(250);
  if(q.error)throw Error("SEED_LOOKUP");
  const formatter=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const key=(date:Date)=>{const p=Object.fromEntries(formatter.formatToParts(date).map(x=>[x.type,x.value]));return p.year+p.month+p.day+p.hour+p.minute;};
  const now=key(new Date()),until=key(new Date(Date.now()+14*86400000));
  const rows=[];
  for(const x of q.data||[]){
   const s=clean(x.analyse_text),m=clean(x.spiel_datum).match(/^(\d{2})\.(\d{2})\.(\d{4})$/),t=clean(x.anpfiff).match(/^([01]\d|2[0-3]):([0-5]\d)$/);
   if(!s||s.length>4000||s.includes("[[BI_")||!m||!t)continue;
   const kickoff=m[3]+m[2]+m[1]+t[1]+t[2];
   if(kickoff<=now||kickoff>until)continue;
   for(const l of Object.keys(langs))rows.push(await job(s,teamList(x.spiel),l,0));
  }
  const unique=[...new Map(rows.map(x=>[x.source_hash+":"+x.target_language,x])).values()];
  if(unique.length){
   const saved=await db.from(table).upsert(unique,{onConflict:"source_hash,target_language",ignoreDuplicates:true});
   if(saved.error)throw Error("SEED_WRITE");
  }
  return reply({ok:true,candidates:unique.length});
 }
 if(b.action==="worker_claim"){
  const q=await db.rpc("betinsight_analysis_translation_claim_v1");
  if(q.error)throw Error("CLAIM_FAILED");
  const j=q.data?.[0];if(!j)return reply({ok:true,job:null});
  const m=mask(j.source_text,j.team_names||[]);
  return reply({ok:true,job:{source_hash:j.source_hash,target_language:j.target_language,lease_id:j.lease_id,original:j.source_text,masked:m.text,protected_count:m.items.length}});
 }
 if(b.action==="worker_finish"||b.action==="worker_fail"){
  const hash=clean(b.source_hash),lang=clean(b.lang),lease=clean(b.lease_id);
  if(!/^[a-f0-9]{64}$/.test(hash)||!Object.hasOwn(langs,lang)||!/^[a-f0-9-]{36}$/.test(lease))return reply({ok:false,error:"INVALID_LEASE"},400);
  const q=await db.from(table).select("source_text,team_names,attempts").eq("source_hash",hash).eq("target_language",lang).eq("state","pending").eq("lease_id",lease).gt("lease_until",new Date().toISOString()).maybeSingle();
  if(q.error)throw Error("LEASE_LOOKUP");if(!q.data)return reply({ok:false,error:"LEASE_EXPIRED"},409);
  let output="",err="";
  if(b.action==="worker_finish"){
   try{
    const candidate=clean(b.translation);if(!candidate||candidate.length>20000)throw Error("INVALID_TRANSLATION");
    output=unmask(candidate,mask(q.data.source_text,q.data.team_names||[]).items);
   }catch(e){err=clean((e as Error)?.message)||"VALIDATION_FAILED";}
  }else err=clean(b.error).match(/^[A-Z_0-9]{1,80}$/)?.[0]||"LOCAL_TRANSLATION_FAILED";
  const changes=err?{state:Number(q.data.attempts)>=3?"failed":"pending",translation:null,last_error:err,lease_id:null,lease_until:null,not_before:new Date(Date.now()+60000).toISOString(),updated_at:new Date().toISOString()}:{state:"ready",translation:output,last_error:null,lease_id:null,lease_until:null,updated_at:new Date().toISOString()};
  const saved=await db.from(table).update(changes).eq("source_hash",hash).eq("target_language",lang).eq("state","pending").eq("lease_id",lease).gt("lease_until",new Date().toISOString()).select("state").maybeSingle();
  if(saved.error||!saved.data)throw Error("SAVE_FAILED");
  return reply({ok:!err,state:saved.data.state,...(err?{error:err}:{})},err?422:200);
 }
 return reply({ok:false,error:"INVALID_ACTION"},400);
}

Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"",cors={"Access-Control-Allow-Origin":allowed.has(origin)?origin:"","Vary":"Origin","Access-Control-Allow-Headers":"content-type","Access-Control-Allow-Methods":"POST,OPTIONS","Cache-Control":"no-store"};
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:cors});
 if(req.method==="OPTIONS")return allowed.has(origin)?new Response(null,{status:204,headers:cors}):reply({ok:false},403);
 if(req.method==="GET"&&new URL(req.url).searchParams.get("health")==="1")return reply({ok:true,provider:"contabo-local"});
 if(req.method!=="POST")return reply({ok:false,error:"REQUEST_NOT_ALLOWED"},403);
 if(Number(req.headers.get("content-length")||0)>30000)return reply({ok:false,error:"TOO_LARGE"},413);
 try{
  const raw=await req.text();if(raw.length>30000)return reply({ok:false,error:"TOO_LARGE"},413);
  const b=JSON.parse(raw);
  if(typeof b.action==="string"&&b.action.startsWith("worker_"))return await worker(req,b,reply);
  if(!allowed.has(origin))return reply({ok:false,error:"REQUEST_NOT_ALLOWED"},403);
  const ip=clean(req.headers.get("x-forwarded-for")||req.headers.get("cf-connecting-ip")||"unknown").split(",")[0].slice(0,80);
  if(!await rate("analysis-i18n:ip:"+ip,180,300))return reply({ok:false,error:"RATE_LIMIT"},429);
  const lang=clean(b.lang).toLowerCase();
  if(!Object.hasOwn(langs,lang))return reply({ok:false,error:"INVALID_LANGUAGE"},400);
  let source="",teams:string[]=[],actor="";
  if(b.action==="member"){
   const token=clean(b.token),id=clean(b.tipp_id);
   if(token.length<16||token.length>200||!id||id.length>100)return reply({ok:false,error:"AUTH_REQUIRED"},401);
   const uid=await member(token);if(!uid)return reply({ok:false,error:"AUTH_REQUIRED"},401);
   actor="member:"+uid;
   const r=await db.from("betinsight_tip_unlocks").select("analyse_text,spiel").eq("user_id",String(uid)).eq("tipp_id",id).order("datum",{ascending:false}).limit(1).maybeSingle();
   if(r.error)throw Error("LOOKUP");if(!r.data)return reply({ok:false,error:"NOT_UNLOCKED"},403);
   source=clean(r.data.analyse_text);teams=teamList(r.data.spiel);
  }else if(b.action==="preview"){
   const session=clean(b.session_hash);if(!/^[a-f0-9]{64}$/.test(session))return reply({ok:false,error:"AUTH_REQUIRED"},401);
   const v=await db.rpc("betinsight_admin_verify_v1",{p_session_hash:session});if(v.error||v.data?.ok!==true)return reply({ok:false,error:"AUTH_REQUIRED"},401);
   actor="admin:"+clean(v.data.admin_id||session);source=clean(b.text);
  }else return reply({ok:false,error:"INVALID_ACTION"},400);
  if(!source)return reply({ok:true,translation:"",unchanged:true});
  if(source.length>4000||source.includes("[[BI_"))return reply({ok:false,error:"UNSUPPORTED_TEXT"},422);
  if(!await rate("analysis-i18n:read:"+actor,120,300))return reply({ok:false,error:"RATE_LIMIT"},429);
  const hash=await sha(JSON.stringify([source,teams])),cached=await db.from(table).select("state,translation,updated_at").eq("source_hash",hash).eq("target_language",lang).maybeSingle();
  if(cached.error)throw Error("CACHE_READ");
  if(cached.data?.state==="ready")return reply({ok:true,translation:cached.data.translation,unchanged:cached.data.translation===source,cached:true});
  if(cached.data?.state==="failed")return reply({ok:false,error:"TRANSLATION_UNAVAILABLE"},422);
  if(cached.data?.state==="pending"){
   await db.from(table).update({priority:10}).eq("source_hash",hash).eq("target_language",lang).eq("state","pending").lt("priority",10);
   return reply({ok:false,error:"PENDING"},202);
  }
  if(!await rate("analysis-i18n:generate:"+actor,b.action==="preview"?10:30,300))return reply({ok:false,error:"RATE_LIMIT"},429);
  const ins=await db.from(table).upsert(await job(source,teams,lang,10),{onConflict:"source_hash,target_language",ignoreDuplicates:true});
  if(ins.error)throw Error("QUEUE_WRITE");
  return reply({ok:false,error:"PENDING"},202);
 }catch(e){
  console.warn("analysis-translation",e instanceof Error?e.message.slice(0,80):"FAILED");
  return reply({ok:false,error:"TRANSLATION_UNAVAILABLE"},503);
 }
});