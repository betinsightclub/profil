-- Staged change; apply only after browser integration and authorization regression tests pass.
-- Preserves the existing session check, EU region, timeout, grants and vault-backed key handling.
BEGIN;
DO $patch$
DECLARE
  target regprocedure := 'public.betinsight_odds_event_odds_admin(text,text,text,text)'::regprocedure;
  old_def text;
  new_def text;
  anchor text := '''correct_score'',''halftime_fulltime'',''alternate_totals_corners'',''alternate_totals_cards''';
BEGIN
  SELECT pg_get_functiondef(target) INTO old_def;
  IF position('''alternate_team_totals_corners''' IN old_def) > 0 THEN
    RAISE NOTICE 'Market already allowed';
    RETURN;
  END IF;
  IF (length(old_def)-length(replace(old_def,anchor,'')))/length(anchor) <> 1 THEN
    RAISE EXCEPTION 'Unexpected function signature; abort';
  END IF;
  IF position('analysis.verify_admin_session_cached' IN old_def)=0 OR position('''regions'',''eu''' IN old_def)=0 THEN
    RAISE EXCEPTION 'Existing security/region guard not found; abort';
  END IF;
  new_def := replace(old_def,anchor,anchor||',''alternate_team_totals_corners''');
  EXECUTE new_def;
END;
$patch$;
COMMIT;
