# Stadionwelt: first bulk catalog, 2026-12-13
The batch contains 38,218 source-checked venue/sport records in seven countries. It is an import draft, not a live release or a claim of global completeness. Each tennis site is counted once per source installation, not once per individual court. "Indoor" means the source records at least one indoor facility; it does not verify opening hours, booking or public access. The existing 2,496 football records are not modified. The 23 Bologna football grounds remain separate from the stadium layer.

## Sources and scope
* [France Data ES](https://www.data.gouv.fr/datasets/data-es-recensement-des-equipements-sportifs-et-lieux-de-pratique-complet-1), Ministère chargé des Sports, Licence Ouverte / Etalab 2.0, 2026-12-13 edition from the live data-catalog metadata. Include dedicated tennis/basketball equipment and explicitly listed tennis/basketball disciplines in gymnasiums or multisport courts. No table tennis, padel, training walls, single baskets or unqualified hippodromes. Installation status, source ID, geographic ranges and inconsistent equipment coordinates are screened; exact equipment IDs collapse within each installation and sport.
* [Vienna GIS sport locations](https://www.wien.gv.at/inhalt/viennagis-datenquellen), Stadt Wien – Sport Wien (MA 51), [CC BY 4.0 WFS](https://www.data.gv.at/katalog/dataset/45a55c97-2122-42a6-823d-f374f1a8bd48), retrieved 2026-12-13. An explicit sport is required; address identifies facilities because this export has no separate venue name. Not a guarantee of public access. The Vienna record for equestrian use alone was not imported as a harness racetrack.
* Italy: three previously verified pilot venues and fourteen extras, including the nine municipal locations with CC BY 4.0 attribution. The other eight harness venues have CC0 Wikidata coordinates and distinct governing-body or operator references in harness-verified.json. The track sources verify the discipline, not today's calendar, opening or booking.
* The old Norfolk regional cache was not accepted for this first batch: inspecting its sample showed old facility audit dates. A newer authoritative export should be preferred.

## Rebuild and test
1. Run the following from this directory. The online sources change; compare the output with manifest.json before reusing an earlier acceptance result. For a different release date, version the batch, date and SQL guard together. No credentials or production mutations are needed.

```sh
bash fetch-inputs.sh inputs
python3 build_catalog.py --france inputs/france-target.json \
  --france-metadata inputs/fr-metadata.json --vienna inputs/vienna.json \
  --vienna-date 2026-12-13 --harness harness-verified.json \
  --italy-pilot ../pilot-italy.json --italy-review ../expansion/italy-import-reviewed.json --out release
```

2. With the pinned test dependency PGlite 0.3.15 installed in an isolated test directory, point PGLITE_MODULE at its dist/index.js; then run node full-batch-test.mjs release. The test loads every row into a disposable Postgres database, runs the draft insert twice, checks the old football fixture, tests the real public-venues adapter with SQL bounds and a 500-row cap, and rolls the entire catalog back. It never uses a live database.
3. For native PostgreSQL in an isolated test database with the existing stadium schema, keep stage.sql, apply-draft.sql, dry-run.psql and venue-batch.csv in one working directory and run psql -X -f dry-run.psql. This always rolls back. The production target schema and existing source key namespaces were inspected read-only: IDs 1–2,496; zero keys matching the new namespaces.
4. Release gates: approve production separately; compare the current Edge Function to the checked v13 patch; stage only drafts and check exact import counts; verify the edge adapter with real PostgREST JSON projections and the real browser viewport; verify unchanged football and zero unpublished records exposed; activate just the rows from this batch, verify the map again, and retain batch-scoped rollback. Do not assume a simulated endpoint is the live browser. Do not enable or redesign visits, betting, rankings, or unrelated features in this release.
