import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const SOURCE='https://opendata.comune.bologna.it/explore/dataset/impianti_sportivi_comunali/';
const clean=value=>typeof value==='string'?value.trim().replace(/\s+/g,' '):'';

export function normalizeBologna(rows){
 if(!Array.isArray(rows))throw new TypeError('Expected Bologna export rows');
 const groups=new Map(), excluded={ambiguous:0,badCoordinates:0,outsideScope:0};
 for(const row of rows){
  const facility=clean(row?.impianto_sportivo), complex=clean(row?.complesso_sportivo);
  const type=clean(row?.tipologia_impianto);
  const label=facility.toUpperCase(), kind=type.toUpperCase();
  // Never infer a sport from a general gym or a single hoop.
  const names=[[/\bTENNIS\b/,'tennis'],[/\b(?:BASKET|PALLACANESTRO)\b/,'basketball'],[/\b(?:CALCIO|CALCETTO)\b/,'football']];
  const matching=names.filter(([re])=>re.test(label)||re.test(kind));
  if(!matching.length){excluded.outsideScope++;continue}
  if(matching.length!==1||/\b(VOLLEY|BASEBALL|RUGBY|TAVOLO|PADEL|PATTINAGGIO|AMERICANO)\b/.test(label+' '+kind)){
   excluded.ambiguous++;continue;
  }
  const coords=row.geo_point_2d;
  if(!coords||!Number.isFinite(coords.lat)||!Number.isFinite(coords.lon)||coords.lat<44.35||coords.lat>44.65||coords.lon<11.15||coords.lon>11.55){
   excluded.badCoordinates++;continue;
  }
  const sport=matching[0][1], lat=+coords.lat.toFixed(6), lon=+coords.lon.toFixed(6);
  // City points are often shared entrances; show one marker per sport/site,
  // not one marker per numbered court at exactly the same location.
  const key=JSON.stringify([sport,complex||facility,lat,lon]);
  const group=groups.get(key)||{sport,complex:complex||facility,lat,lon,facilities:new Set()};
  group.facilities.add(facility);
  groups.set(key,group);
 }
 const venues=[...groups].map(([key,g])=>({
  source_key:'comune-bologna:'+createHash('sha256').update(key).digest('hex').slice(0,24),
  name:g.complex, city:'Bologna', country:'Italy',sport:g.sport,latitude:g.lat,longitude:g.lon,
  source_name:'Comune di Bologna',source_url:SOURCE,source_license:'CC-BY-4.0',
  is_published:false,
  details:{import_kind:'municipal_complex',listed_facilities:[...g.facilities].sort(),coordinates_are:'municipal_site_point'}
 })).sort((a,b)=>a.source_key.localeCompare(b.source_key));
 return {source:SOURCE, counts:Object.fromEntries(['tennis','basketball','football'].map(s=>[s,venues.filter(v=>v.sport===s).length])),excluded,venues};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==4)throw new Error('Usage: node normalize-bologna.mjs EXPORT.json OUTPUT.json');
 const report=normalizeBologna(JSON.parse(readFileSync(process.argv[2],'utf8')));
 writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({counts:report.counts,excluded:report.excluded}));
}
