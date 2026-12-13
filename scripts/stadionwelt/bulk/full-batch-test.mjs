import fs from "node:fs/promises";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const base=new URL("./",import.meta.url);
const {PGlite}=await import(process.env.PGLITE_MODULE?pathToFileURL(process.env.PGLITE_MODULE).href:"@electric-sql/pglite");
const {publicVenues}=await import(process.env.VENUE_API?pathToFileURL(process.env.VENUE_API).href:new URL("../venue-catalog.mjs",base));
const input=process.argv[2];
if (!input) throw new Error("Pass the built batch directory");
const manifest=JSON.parse(await fs.readFile(input+"/manifest.json","utf8"));
const csv=new Blob([await fs.readFile(input+"/venue-batch.csv")]);
const pg=await PGlite.create();
const batch="details->>'batch'='global-2026-12-13'";
const fields='id,source_key,name,city,country,latitude,longitude,sport,source_name,source_url,source_license,is_verified,is_published,details';
const queryBuilder={
 from(table){
  assert.equal(table,'stadium_world_stadiums');const args=[],filters=[];
  const keys=new Set(['sport','is_published','is_verified','latitude','longitude']);
  const add=(k,op,v)=>{assert.ok(keys.has(k));args.push(v);filters.push(k+op+'$'+args.length);return q};
  const q={select(s){assert.match(s,/layouts:details->layouts,source_version:details->>source_version/);return q},
   eq:(k,v)=>add(k,'=',v),gte:(k,v)=>add(k,'>=',v),lte:(k,v)=>add(k,'<=',v),
   order(k,opts){assert.equal(k,'id');assert.equal(opts.ascending,true);return q},
   limit:async n=>{assert.equal(n,501);const data=(await pg.query("SELECT id,name,city,country,latitude,longitude,sport,source_key,details->'layouts' AS layouts,details->>'source_version' as source_version FROM stadium_world_stadiums WHERE "+filters.join(' AND ')+" ORDER BY id LIMIT "+n,args)).rows;return {data}}};
  return q;
 }
};
try{
 await pg.exec(`CREATE TABLE stadium_world_stadiums (
  id bigint PRIMARY KEY, source_key text NOT NULL UNIQUE, name text NOT NULL, city text, country text NOT NULL,
  latitude numeric NOT NULL, longitude numeric NOT NULL, capacity integer, sport text NOT NULL DEFAULT 'football',
  source_name text NOT NULL,source_url text,source_license text,is_verified boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,details jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now()
 );
 CREATE INDEX stadium_world_stadiums_country_capacity_idx ON stadium_world_stadiums(country,capacity DESC);
 CREATE INDEX stadium_world_stadiums_geopoint_idx ON stadium_world_stadiums(latitude,longitude);
 INSERT INTO stadium_world_stadiums(id,source_key,name,city,country,latitude,longitude,source_name,is_published)
 VALUES(101,'old:football','Unchanged football','Paris','France',48.8,2.4,'fixture',true);
 `);
 await pg.exec("BEGIN");
 await pg.exec(await fs.readFile(new URL("stage.sql",base),"utf8"));
 await pg.exec("COPY venue_import_stage("+fields+") FROM '/dev/blob' WITH (FORMAT csv, HEADER true)",{blob:csv});
 const apply=await fs.readFile(new URL("apply-draft.sql",base),"utf8");
 await pg.exec(apply);
 await pg.exec(apply);
 const result=await pg.query("select sport,count(*)::int as n from stadium_world_stadiums where "+batch+" group by sport");
 assert.deepEqual(Object.fromEntries(result.rows.map(r=>[r.sport,r.n])),manifest.by_sport);
 const area={sport:'tennis',south:40,north:53,west:-6,east:11};
 assert.equal((await publicVenues(queryBuilder,area)).venues.length,0);
 // Exercise the public endpoint with a simulated, isolated release. No live connection is used.
 await pg.exec("UPDATE stadium_world_stadiums SET is_published=true WHERE "+batch);
 const large=await publicVenues(queryBuilder,area);
 assert.equal(large.venues.length,500);assert.equal(large.truncated,true);
 const small=await publicVenues(queryBuilder,{sport:'tennis',south:48.84,north:48.86,west:2.32,east:2.35});
 assert.ok(small.venues.length>0&&small.venues.length<500);assert.equal(small.truncated,false);
 assert.ok(small.venues.every(v=>v.source_key.startsWith('dataes-fr:')&&v.source_version===manifest.source_editions['dataes-fr']&&Array.isArray(v.layouts)&&!Object.hasOwn(v,'details')));
 const yonkers=await publicVenues(queryBuilder,{sport:'harness_racing',south:40.9,north:40.93,west:-73.9,east:-73.84});
 assert.ok(yonkers.venues.some(v=>v.name==='Yonkers Raceway'));
 assert.equal((await pg.query("select count(*)::int n from stadium_world_stadiums where sport='football' and source_key='old:football'")).rows[0].n,1);
 await pg.exec("ROLLBACK");
 assert.equal((await pg.query("select count(*)::int n from stadium_world_stadiums")).rows[0].n,1);
 console.log(JSON.stringify({draft_import:manifest.count,idempotent:true,fixture_unaffected:true,visible_before_release:0,large_view:500,large_view_truncated:true,small_view:small.venues.length,rollback:true}));
} finally {await pg.close()}
