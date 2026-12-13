# Stadionwelt Italy pilot

Three source-checked locations for a pre-release smoke test. Coordinates and structured records are credited to Wikidata (CC0 1.0); the linked municipal, tourism or venue pages separately confirm the actual use. Separately licensed venue photos are shown only on the detail view.

`pilot-italy.json` is a fixture and import input, not a migration. `confirmation_url` is provenance metadata, not a stadium table column. Do not change pre-existing records or publish these rows implicitly. Before an approved import, check source keys, similar names and nearby same-sport rows, use the existing ID allocator and initially leave publication disabled. The candidate sets `is_verified` only after review and must be explicitly published for the venue endpoint to return it.

Browser test: `node scripts/stadionwelt/sport-layers-browser.cjs` with Playwright Chromium installed, or set `CHROMIUM_PATH`. The test uses these real venue records through an intercepted API and does not write to Supabase.

## Photo credits

- q3967935.webp: [Il Centrale](https://commons.wikimedia.org/wiki/File:Il_Centrale_(108607831).jpeg) by Stefano Cappa ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)); scaled and encoded as WebP without additional cropping.
- q367126.webp: [PalaDozza 2022](https://commons.wikimedia.org/wiki/File:PalaDozza_2022.jpg) by Nick.mon ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)); scaled and encoded as WebP without additional cropping.
- q11355193.webp: [Ippodromo di Agnano](https://commons.wikimedia.org/wiki/File:IppodromoAgnano.jpg) by Bardamu82 · Rjdeadly ([CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)); scaled and encoded as WebP without additional cropping.

The Agnano file uses the Commons revision straightened by Rjdeadly.
