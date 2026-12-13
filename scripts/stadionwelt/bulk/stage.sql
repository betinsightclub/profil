-- Begin a transaction before executing this file. Import the CSV into the temp table in the same session.
CREATE TEMP TABLE venue_import_stage
  (LIKE public.stadium_world_stadiums INCLUDING DEFAULTS INCLUDING CONSTRAINTS)
  ON COMMIT DROP;
ALTER TABLE venue_import_stage ADD PRIMARY KEY (id), ADD UNIQUE (source_key);
