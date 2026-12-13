// Read-only action for the existing Stadium World Edge Function.
const categories = new Set(["tennis", "basketball", "harness_racing"]);
export async function publicVenues(db, body) {
 const {sport,south,north,west,east}=body;
 if(!categories.has(sport)||![south,north,west,east].every(Number.isFinite)
  || south < -90 || north > 90 || south >= north
  || west < -180 || west > 180 || east < -180 || east > 180 || west === east) return null;
 let q=db.from("stadium_world_stadiums")
  .select("id,name,city,country,latitude,longitude,sport,source_key,layouts:details->layouts,source_version:details->>source_version")
  .eq("sport",sport).eq("is_published",true).eq("is_verified",true)
  .gte("latitude",south).lte("latitude",north);
 q=west<east?q.gte("longitude",west).lte("longitude",east):q.or(`longitude.gte.${west},longitude.lte.${east}`);
 const {data,error}=await q.order("id",{ascending:true}).limit(501);
 if(error)throw error;
 const venues=(data||[]).slice(0,500).map(v=>{
  const {id,name,city,country,latitude,longitude,sport,source_key}=v;
  return {id,name,city,country,latitude,longitude,sport,source_key,
   layouts:["indoor","outdoor","covered","retractable"].filter(kind=>Array.isArray(v.layouts)&&v.layouts.includes(kind)),
   source_version:typeof v.source_version==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v.source_version)?v.source_version:null};
 });
 return {ok:true,venues,truncated:(data||[]).length>500};
}
