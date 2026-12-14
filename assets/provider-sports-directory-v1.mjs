// BetInsight global provider sports directory v1 — standalone, not integrated.
// Only consume a trusted server-approved projection. Client filtering is not authorization.
// Deliberately returns names only; existing country controls remain authoritative.
export function eligibleSportOffers(rows, context) {
  const jurisdiction = String(context?.jurisdiction_key || "").toUpperCase();
  const sport = String(context?.sport_key || "");
  const now = Date.parse(context?.now || "");
  if (!Array.isArray(rows) || !/^[A-Z]{2}(-[A-Z0-9]+)?$/.test(jurisdiction) || jurisdiction === "BR" || jurisdiction.startsWith("BR-") || !sport || !Number.isFinite(now) || context?.regional_access_allowed !== true) return [];
  return rows.filter(r => r && r.jurisdiction_key === jurisdiction && r.sport_key === sport && r.license_status === "listed" && r.sport_status === "confirmed" && r.public_directory_approved === true && Date.parse(r.license_review_due_at) > now && Date.parse(r.sport_review_due_at) > now).map(r=>({provider_key:r.provider_key,display_name:r.display_name,sport_key:r.sport_key,jurisdiction_key:r.jurisdiction_key}));
}

export function verifiedEventOffers(rows,context) {
  if (!context?.event_key || !context?.market_key || !Number.isFinite(Date.parse(context?.now || ""))) return [];
  const now = Date.parse(context.now);
  const isHarness = context.sport_key === "harness-racing";
  if (isHarness && context.race_country_code !== "IT") return [];
  const valid = (Array.isArray(rows)?rows:[]).filter(r=>r && (!isHarness || r.race_country_code === context.race_country_code) && r.event_key===context.event_key && r.market_key===context.market_key && r.event_status==="confirmed" && Date.parse(r.event_valid_until)>now);
  return eligibleSportOffers(valid,context);
}
