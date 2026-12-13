-- The caller controls the transaction. This never publishes, updates, or removes a production venue.
DO $guard$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM venue_import_stage) THEN RAISE EXCEPTION 'Empty venue batch'; END IF;
 IF EXISTS (
   SELECT 1 FROM venue_import_stage
   WHERE is_published OR NOT is_verified OR sport NOT IN ('tennis','basketball','harness_racing')
     OR latitude NOT BETWEEN -90 AND 90 OR longitude NOT BETWEEN -180 AND 180
     OR (latitude=0 AND longitude=0) OR id NOT BETWEEN 2000000000000 AND 283474976710655
     OR coalesce(details->>'batch','') <> 'global-2026-12-13'
     OR nullif(trim(name),'') IS NULL OR nullif(trim(city),'') IS NULL OR nullif(trim(source_license),'') IS NULL
 ) THEN RAISE EXCEPTION 'Invalid venue candidate'; END IF;
 IF EXISTS (
   SELECT 1 FROM venue_import_stage c
   JOIN public.stadium_world_stadiums v ON v.id=c.id OR v.source_key=c.source_key
   WHERE v.id<>c.id OR v.source_key<>c.source_key
     OR (v.sport,v.name,v.city,v.country,v.latitude,v.longitude,v.source_license)
        IS DISTINCT FROM (c.sport,c.name,c.city,c.country,c.latitude,c.longitude,c.source_license)
 ) THEN RAISE EXCEPTION 'Existing venue conflict: stop and review'; END IF;
END
$guard$;
INSERT INTO public.stadium_world_stadiums (
 id,source_key,name,city,country,latitude,longitude,sport,source_name,
 source_url,source_license,is_verified,is_published,details
)
SELECT id,source_key,name,city,country,latitude,longitude,sport,source_name,
 source_url,source_license,is_verified,false,details
FROM venue_import_stage ON CONFLICT (source_key) DO NOTHING;
