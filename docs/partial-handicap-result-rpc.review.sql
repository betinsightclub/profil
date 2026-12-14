-- REVIEW ONLY: not deployed. Release together with partial-result consumers.
-- Preserve existing authentication, request-id handling, audit history and review validation.
-- This changes only manual status validation and quality inclusion in the current RPC.
-- The four-argument wrapper continues to delegate to the five-argument implementation.
BEGIN;
DO $patch$
DECLARE
  ddl text;
  old_status text := 'if st not in (''OFFEN'',''GEWONNEN'',''VERLOREN'',''VOID'',''ABGESAGT'') then';
  new_status text := 'if st not in (''OFFEN'',''GEWONNEN'',''VERLOREN'',''HALB_GEWONNEN'',''HALB_VERLOREN'',''VOID'',''ABGESAGT'') then';
  old_quality text := 'when st in (''GEWONNEN'',''VERLOREN'')';
  new_quality text := 'when st in (''GEWONNEN'',''VERLOREN'',''HALB_GEWONNEN'',''HALB_VERLOREN'')';
BEGIN
  ddl := pg_get_functiondef('public.betinsight_admin_tip_result_confirm_v1(text,text,text,text,text)'::regprocedure);
  IF (length(ddl)-length(replace(ddl,old_status,''))) <> length(old_status)
    OR (length(ddl)-length(replace(ddl,old_quality,''))) <> length(old_quality) THEN
    RAISE EXCEPTION 'Unexpected RPC revision; re-review partial settlement migration';
  END IF;
  ddl := replace(replace(ddl,old_status,new_status),old_quality,new_quality);
  EXECUTE ddl;
END
$patch$;
COMMIT;
-- Before applying: verify all downstream status consumers including member and public
-- performance, tipster quality and bonus calculations, result story, MatchRadar,
-- Sheets sync, unlocking history, and all refund/ledger rules. No automatic
-- unlock-fee refund is introduced by this patch. Do not merge until integration tested.
