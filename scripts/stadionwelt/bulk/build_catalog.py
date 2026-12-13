#!/usr/bin/env python3
"""Build a deterministic, non-published venue batch from reviewed official inputs."""
import argparse
from collections import Counter, defaultdict
import csv
import hashlib
import json
import math
from pathlib import Path
import re
import statistics
import unicodedata

FRANCE = ('Ministère chargé des Sports — Data ES', 'https://www.data.gouv.fr/datasets/data-es-recensement-des-equipements-sportifs-et-lieux-de-pratique-complet-1', 'etalab-2.0')
VIENNA = ('Stadt Wien — Sport Wien (MA 51)', 'https://www.wien.gv.at/inhalt/viennagis-datenquellen', 'CC-BY-4.0')
WIKIDATA = 'https://www.wikidata.org/wiki/'
EXACT = {'court de tennis': 'tennis', 'autres terrains de pratique de tennis': 'tennis',
         'terrain de basket-ball': 'basketball', 'terrain de basket-ball 3x3': 'basketball',
         'salle de basket': 'basketball'}
MULTI = {'salle multisports (gymnase)', 'multisports/city-stades'}
FR_AREAS = {'971':(15.7,16.6,-62,-60.9),'972':(14.3,15,-61.4,-60.7),
            '973':(2,6,-55,-51),'974':(-21.5,-20.7,55,56),
            '976':(-13.1,-12.5,44.9,45.4),'975':(46.7,47.3,-56.5,-55.7),
            '977':(17.8,18.1,-63,-62.7),'978':(17.9,18.2,-63.2,-62.9),
            '986':(-15,-13,-179,-175),'987':(-29,-7,-155,-134),'988':(-24,-18,162,169)}

def plain(value):
    return ' '.join(str(value or '').split())

def fold(value):
    raw = unicodedata.normalize('NFKD', plain(value).casefold())
    return ''.join(x for x in raw if not unicodedata.combining(x))

def xy(latitude, longitude):
    if isinstance(latitude, bool) or isinstance(longitude, bool): return None
    try: a, b = float(latitude), float(longitude)
    except (ValueError, TypeError): return None
    if math.isfinite(a) and math.isfinite(b) and -90 <= a <= 90 and -180 <= b <= 180 and (a or b):
        return round(a, 6), round(b, 6)
    return None

def inside(point, box):
    return bool(point and box[0] <= point[0] <= box[1] and box[2] <= point[1] <= box[3])

def stable_id(key):
    # Dedicated large, JS-safe positive ID range, never used by the historic sequential import.
    return 2_000_000_000_000 + int.from_bytes(hashlib.sha256(key.encode()).digest()[:6], 'big')

def row(key, name, city, country, sport, point, source, details):
    assert name and city and point and sport in {'tennis', 'basketball', 'harness_racing'}
    return dict(id=stable_id(key), source_key=key, name=name, city=city, country=country,
                latitude=point[0], longitude=point[1], sport=sport, source_name=source[0],
                source_url=source[1], source_license=source[2], is_verified=True,
                is_published=False, details=details)

def french_sports(equipment):
    kind = fold(equipment.get('equip_type_name'))
    if kind in EXACT:
        return [EXACT[kind]]
    if kind not in MULTI:
        return []
    sports = {fold(s) for s in (equipment.get('aps_name') or [])}
    return [sport for sport,label in [('basketball','basket-ball'),('tennis','tennis')] if label in sports]

def french_layout(kind):
    return {'interieur':'indoor', 'decouvert':'outdoor','exterieur couvert':'covered',
            'decouvrable':'retractable'}.get(fold(kind),'unknown')

def france(equipment, version, stats):
    groups = defaultdict(dict)
    stats['france_source_rows'] = len(equipment)
    for rec in equipment:
        sports = french_sports(rec)
        if not sports: continue
        if fold(rec.get('inst_hs_bool')) != 'non':
            stats['france_inactive_or_unknown_equipment'] += 1
            continue
        inst, eq = plain(rec.get('inst_numero')), plain(rec.get('equip_numero'))
        name, city = plain(rec.get('inst_nom')), plain(rec.get('new_name'))
        raw = rec.get('equip_coordonnees') or {}
        point = xy(raw.get('lat'),raw.get('lon'))
        dept = plain(rec.get('dep_code'))
        box = FR_AREAS.get(dept, (41.2,51.3,-5.5,10) if re.fullmatch(r'(?:[0-9]{2}|2[AB])',dept) else None)
        if not (re.fullmatch(r'I[A-Z0-9]+',inst) and re.fullmatch(r'E[A-Z0-9]+',eq)
                and name and city and box and inside(point,box)):
            stats['france_insufficient_equipment'] += 1
            continue
        for sport in sports:
            groups[inst,sport][eq]=(name,city,point,french_layout(rec.get('equip_nature')))
    for (inst,sport), indexed in sorted(groups.items()):
        vals = [value for _,value in sorted(indexed.items())]
        if len({fold(v[1]) for v in vals})>1 or max(v[2][0] for v in vals)-min(v[2][0] for v in vals)>.006 or max(v[2][1] for v in vals)-min(v[2][1] for v in vals)>.009:
            stats['france_held_conflicting_sites'] += 1
            continue
        med = [statistics.median(v[2][i] for v in vals) for i in (0,1)]
        nearest = min(vals, key=lambda v: (v[2][0]-med[0])**2+(v[2][1]-med[1])**2)
        name, city, point, _ = nearest
        layouts=sorted({v[3] for v in vals}-{'unknown'})
        yield row(f'dataes-fr:{inst}:{sport}',name,city,'France',sport,point,FRANCE,
                  {'batch':'global-2026-12-13','source_version':version,'equipment_count':len(vals),'layouts':layouts})

def vienna_sports(description):
    x = fold(re.sub(r'<[^>]+>', ' ', plain(description)))
    return [sport for sport,pat in (
        ('tennis',r'\b(?:freiluft)?tennis(?:halle[n]?|anlage[n]?|platz|platze|-sandplatze)?\b'),
        ('basketball',r'\b(?:street)?basketball(?:halle[n]?|platz|platze)?\b')) if re.search(pat,x)]

def vienna(data, version, stats):
    stats['vienna_source_rows'] = len(data['features'])
    for f in data['features']:
        p = f['properties']
        coords = (f.get('geometry') or {}).get('coordinates')
        point = xy(*reversed(coords)) if isinstance(coords,list) and len(coords)==2 else None
        address = plain(p.get('ADRESSE'))
        ident = str(p.get('OBJECTID',''))
        if not re.fullmatch(r'\d+',ident) or not address or not inside(point,(48.0,48.4,16.1,16.7)):
            stats['vienna_insufficient_sites'] += 1
            continue
        layout = plain(p.get('KATEGORIE_TXT')).casefold().split()[-1:] 
        for sport in vienna_sports(p.get('SPORTSTAETTEN_ART')):
            label = ('Tennisanlage' if sport=='tennis' else 'Basketballanlage') + ' · ' + address
            yield row(f'wien-ogd:{ident}:{sport}',label,'Wien','Austria',sport,point,VIENNA,
                      {'batch':'global-2026-12-13','source_version':version,
                       'layouts':layout if layout and layout[0] in {'indoor','outdoor'} else []})

def harness(entries, stats):
    for item in entries:
        q=item['qid']
        point=xy(item['latitude'],item['longitude'])
        if not re.fullmatch(r'Q[1-9][0-9]*',q) or not point or not item['confirmation_url'].startswith('https://'):
            raise ValueError(f'Unconfirmed harness venue {q}')
        yield row(f'wikidata:{q}',item['name'],item['city'],item['country'],'harness_racing',point,
                  ('Wikidata',WIKIDATA+q,'CC0-1.0'),
                  {'batch':'global-2026-12-13','confirmation_url':item['confirmation_url']})

def italy(pilot, review, stats):
    for item in [*pilot,*review['venues']]:
        if item['sport']=='football':
            stats['italy_football_kept_separate'] += 1
            continue
        key=item['source_key']
        details={'batch':'global-2026-12-13'}
        if item.get('confirmation_url'):details['confirmation_url']=item['confirmation_url']
        yield row(key,item['name'],item['city'],item['country'],item['sport'],
                  xy(item['latitude'],item['longitude']),
                  (item['source_name'],item['source_url'],item['source_license']),details)

FIELDS=('id','source_key','name','city','country','latitude','longitude','sport','source_name',
        'source_url','source_license','is_verified','is_published','details')

def build(args):
    stats=Counter()
    fr=Path(args.france); vv=Path(args.vienna); hh=Path(args.harness); ip=Path(args.italy_pilot); ir=Path(args.italy_review)
    version=json.loads(Path(args.france_metadata).read_text())['metas']['default']['data_processed'][:10]
    if not re.fullmatch(r'\d{4}-\d\d-\d\d',version):raise ValueError('missing Data ES edition date')
    all_rows=sorted([*france(json.loads(fr.read_text()),version,stats),
                     *vienna(json.loads(vv.read_text()),args.vienna_date,stats),
                     *harness(json.loads(hh.read_text()),stats),
                     *italy(json.loads(ip.read_text()),json.loads(ir.read_text()),stats)],key=lambda x:x['source_key'])
    if len({v['source_key'] for v in all_rows})!=len(all_rows) or len({v['id'] for v in all_rows})!=len(all_rows):
        raise ValueError('source key or stable ID collision')
    target=Path(args.out);target.mkdir(parents=True,exist_ok=True)
    with (target/'venue-batch.csv').open('w',encoding='utf-8',newline='') as fh:
        writer=csv.DictWriter(fh,fieldnames=FIELDS)
        writer.writeheader()
        for r in all_rows:
            writer.writerow(dict(r,details=json.dumps(r['details'],ensure_ascii=False,separators=(',',':'))))
    report={'count':len(all_rows),'by_sport':dict(Counter(v['sport'] for v in all_rows)),
      'by_country':dict(Counter(v['country'] for v in all_rows)),
      'by_source':dict(Counter(v['source_key'].split(':')[0] for v in all_rows)),
      'tennis_sites_with_indoor':sum(v['sport']=='tennis' and 'indoor' in v['details'].get('layouts',[]) for v in all_rows),
      'source_editions':{'dataes-fr':version,'wien-ogd':args.vienna_date},
      'screening':dict(stats),'input_sha256':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [fr,vv,hh,ip,ir]},
      'csv_sha256':hashlib.sha256((target/'venue-batch.csv').read_bytes()).hexdigest()}
    (target/'manifest.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return report

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for a in ('france','france-metadata','vienna','vienna-date','harness','italy-pilot','italy-review','out'):p.add_argument('--'+a,required=True)
    print(json.dumps(build(p.parse_args()),ensure_ascii=False,indent=2))
