# BetInsight — availability rollout, phase 1

Status: isolated shadow evaluator; no production wiring. Existing tip IDs, historical tips, publication, unlock RPCs, Units ledger, refunds, tipster allocations, AI jobs and country restrictions remain untouched.

## Data sources and credentials
- Keep existing The Odds API transport and key server-side. Event markets endpoint gives recently observed market keys, not evidence of exact outcome availability. Detailed odds and verified bookmaker/market mapping are necessary.
- OddsPapi and OddFeeds: disabled until individual free keys, usage permission and live coverage are verified. No payment plan or scraping. Never put keys in client JS or GitHub.
- Reuse existing country and provider whitelist after verifying exact licensed domain and market coverage. No automatic brand-to-country inference.

## Integration contract
Server-side adapters normalize trusted observations using canonical fixture ID, sport, market, period, settlement definition, subject type/id, outcome and line. Provider-specific fixture and subject mapping must be verified, not inferred from fuzzy names. Unknown or legacy free-text selections stay unmapped; no migration or rewriting existing tips. The pilot returns only a status and count, never the selection, names of players, odds or raw provider data to locked clients.

Cache shared server-side by source, canonical selection and country; coalesce concurrent identical requests and use provider-specific TTL/quotas. Broader fixture-level source responses may populate multiple exact selections. Preserve quota for existing odds workflows. Missing, stale, partial or failed source responses are unknown, not proof a market does not exist.

## Rollout gates
1. Run unit tests (21 assertions in tests/availability-shadow-v1.mjs).
2. Verify current profile country ownership and regional restrictions; use existing country field rather than duplicating it.
3. Verify actual provider responses, market semantics, licensing permissions and quotas.
4. Add private persistent cache and run shadow comparisons on current tips, without any changes to debits or visibility. Legacy tips remain unchanged.
5. Compare existing normal/AI/special/combo publishing, unlock idempotency, ledger, commission and refund tests before enforcing any new availability rule.
6. Introduce opt-in UI status, then explicitly approve transition to server-side enforcement before debits. Country restrictions already in force must never be bypassed. Existing unlocks remain accessible subject to existing restrictions.
