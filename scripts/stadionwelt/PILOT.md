# Stadionwelt Italy pilot

Three source-checked locations for a pre-release smoke test. Coordinates and structured records are credited to Wikidata (CC0 1.0); the linked municipal, tourism or venue pages separately confirm the actual use. No source text or imagery is imported.

`pilot-italy.json` is a fixture and import input, not a migration. `confirmation_url` is provenance metadata, not a stadium table column. Do not change pre-existing records or publish these rows implicitly. Before an approved import, check source keys, similar names and nearby same-sport rows, use the existing ID allocator and initially leave publication disabled. The candidate sets `is_verified` only after review and must be explicitly published for the venue endpoint to return it.

Browser test: `node scripts/stadionwelt/sport-layers-browser.cjs` with Playwright Chromium installed, or set `CHROMIUM_PATH`. The test uses these real venue records through an intercepted API and does not write to Supabase.
