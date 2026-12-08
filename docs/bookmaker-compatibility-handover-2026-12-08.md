# BetInsight – Buchmacher-Erweiterung: Übergabestand 2026-12-08

**PAUSED: priority V6 tipster production commission / Salem ADM-004 and Antonio ADM-005.** Do not modify the V6 billing logic in this branch. The separate V6 conversation is already implementing it.

## Verified state at handover
- Draft PR #196; branch feature/tip-bookmaker-compatibility-v1; previous HEAD dd220438d18a2ab299f391ed3d6623fef5bfff84 (8 commits). Not merged.
- 3/10 initial design/source steps and step 4 basic DB/API completed. Step 5 in progress. No claim of production-ready bookmaker feature.
- Supabase: betinsight_tip_bookmaker_access_v1, betinsight_bookmaker_country_v1, betinsight_tip_bookmaker_match_v1, betinsight_tip_bookmaker_metadata_v1 installed; no live restrictions or approved providers inserted.
- betinsight-tips-api v22: real HTTP 200, 99 standard rows, zero protected fields exposed at test time. Results endpoint HTTP 200. Country-neutral only; no verified customer country.
- Existing unlock function betinsight_tip_unlock_v1 retains BI_BOOKMAKER_ACCESS_V1_PRELAUNCH_GUARD, confirmed even after concurrent V6 changes. Do not overwrite current function with historical definition. Restricted tips remain blocked before charge; ordinary tips unaffected by this guard.
- Step 5: private betinsight_tipster_bookmaker_drafts_v1 table and session-authorized RPC betinsight_tipster_bookmaker_draft_v1 deployed. SQL rollback tests passed save/list/update/delete, owner isolation, invalid session, validation and deduplication. No test drafts persisted. Admin edge betinsight-admin-tipster-access v3 deployed. HTTP test still outstanding. Existing terminal bridge committed in admin-tipps/laliga2.html; editor JS still lacks save/list/delete UI and bridge invocation. Do NOT merge as-is or assume completed. Private draft storage is not publication.
- Three existing provider links verified against existing source; catalog and review-only whitelist importer in branch. Full 93-file processing and actual regulatory/country eligibility integration outstanding. No provider automatically approved. Server-side authorization mandatory; no Brazil links.
- No AI submission integration, no browser end-to-end test, no real special-market publication, no verified settlement rules.

## Resume order
1. Re-read latest main and Supabase state (especially V6 changes), inspect PR and avoid stale overwrites.
2. Complete editor CRUD and HTTP/auth/ownership/browser tests. Keep draft vs live publish explicitly separate; connect to actual tip lifecycle and AI path without duplicating publishing logic.
3. Finish country/region/eligibility review and actual safe API link authorization, no assumptions.
4. Complete verified compatibility and customer acknowledgment transactionally, preserving the V6 commission path. Do not bypass guard.
5. Implement verified Bet Builder / BetBuilder+ / substitution settlement rules, full regression and release.
6. Close step only with verified evidence. No test data, no charges, no production flags changed during handover.

## V6 priority
Read-only check: readiness RPC returned false; both ADM-004 and ADM-005 signed V6, practice enabled, tips_allowed=false, contract settings inactive. V6 allocation posting call exists in central unlock function. The other chat is already working on V6; do not create competing migrations. Martin/Frank unchanged by handover.
