#!/usr/bin/env bash
set -euo pipefail
# Only an explicitly named disposable CI database may be used.
[[ "$PGDATABASE" == "result_review_ci" && "$PGHOST" == "127.0.0.1" ]] || { echo "Refusing non-CI database"; exit 1; }
psql -X -v ON_ERROR_STOP=1 <<'SQL'
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA betinsight_internal;
CREATE TABLE public.betinsight_tips (
  tipp_id text PRIMARY KEY, tippgeber_id text, spiel text, liga text, sportart text,
  spiel_datum text, anpfiff text, markt text, tipp text, quote numeric, preis_units numeric,
  status text, tipp_quelle text, updated_at timestamptz DEFAULT now()
);
CREATE TABLE public.betinsight_tip_results (
  tipp_id text PRIMARY KEY, ergebnis_status text, bestaetigungsstatus text, listen_status text,
  updated_at timestamptz DEFAULT now()
);
CREATE TABLE public.betinsight_tip_result_sheet_sync_v1(tipp_id text PRIMARY KEY,status text);
CREATE TABLE public.betinsight_public_match_stories(tipp_id text PRIMARY KEY,status text);
CREATE TABLE public.betinsight_editorial_jobs_v1(tipp_id text,status text,updated_at timestamptz,revision text);
CREATE FUNCTION public.betinsight_admin_backoffice_snapshot_v1(p_session_hash text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $body$
DECLARE outp jsonb; aid text;
BEGIN
  if p_session_hash='synthetic-master' then
    aid:='ADM-001';
    outp:=jsonb_build_object('ok',true,'role','MASTER','admin_id',aid,'tip_results',jsonb_build_array(jsonb_build_object('tipp_id','CI-A'),jsonb_build_object('tipp_id','CI-B')));
  elsif p_session_hash='synthetic-admin' then
    aid:='ADM-002';
    outp:=jsonb_build_object('ok',true,'role','ADMIN','admin_id',aid,'tip_results',jsonb_build_array(jsonb_build_object('tipp_id','CI-A')));
  else
    return jsonb_build_object('ok',false,'error','INVALID_SESSION');
  end if;
  return outp;
end;
$body$;
INSERT INTO public.betinsight_tips(tipp_id,tippgeber_id,spiel,liga,sportart,spiel_datum,anpfiff,markt,tipp,quote,preis_units,status,tipp_quelle)
SELECT id,'ADM-002','Synthetic A – B','Test League','Fußball','09.12.2026','18:45','1X2','1',1.85,2,'veröffentlicht',src
FROM (VALUES ('CI-A','TIPPGEBER'),('CI-B','TIPPGEBER'),('CI-TEST','SYSTEMTEST'),('CI-HIDDEN','TIPPGEBER')) v(id,src);
INSERT INTO public.betinsight_tip_results(tipp_id,ergebnis_status,bestaetigungsstatus,listen_status)
SELECT tipp_id,'OFFEN','OFFEN','AKTIV' FROM public.betinsight_tips;
INSERT INTO public.betinsight_tip_result_sheet_sync_v1 VALUES ('CI-A','SYNCED');
INSERT INTO public.betinsight_public_match_stories VALUES ('CI-A','READY');
INSERT INTO public.betinsight_editorial_jobs_v1 VALUES ('CI-A','FAILED',now(),'test-revision');
SQL
# Transform hash guard and rollback ONLY inside the disposable fixture database.
hash="$(psql -X -At -v ON_ERROR_STOP=1 -c "select md5(pg_get_functiondef('public.betinsight_admin_backoffice_snapshot_v1(text)'::regprocedure))")"
[[ "$hash" =~ ^[0-9a-f]{32}$ ]]
sed -e "s/c4908f7fe40f67b35d264148480ff4cd/$hash/g" -e 's/^ROLLBACK;$/COMMIT;/' docs/result-center-master-read-review-candidate.sql | psql -X -v ON_ERROR_STOP=1
psql -X -v ON_ERROR_STOP=1 <<'SQL'
DO $test$
DECLARE
  rev text; answer jsonb; retry jsonb; view_data jsonb;
  observed timestamptz:=now()-interval '10 minutes';
  expires timestamptz:=now()+interval '2 hours';
  proof jsonb:='[{"url":"https://example.org/synthetic","label":"Synthetic source","observation":"2:0 (test only)"}]';
  fn text:='betinsight_internal.result_review_submit_v1(text,text,text,text,text,text,text,jsonb,timestamptz,timestamptz)';
BEGIN
  ASSERT (select count(*) from betinsight_internal.result_review_queue_v1(50))=3, 'Test tips excluded from queue';
  SELECT tip_revision INTO rev FROM betinsight_internal.result_review_queue_v1(50) WHERE tipp_id='CI-A';
  ASSERT rev is not null, 'Current revision available';
  ASSERT not has_function_privilege('anon',fn,'EXECUTE'), 'No anon writer';
  ASSERT not has_function_privilege('authenticated',fn,'EXECUTE'), 'No authenticated writer';
  ASSERT not has_function_privilege('service_role',fn,'EXECUTE'), 'No service-role writer';
  ASSERT not has_table_privilege('anon','betinsight_internal.result_review_proposals_v1','SELECT'), 'No anon table read';
  ASSERT not has_table_privilege('authenticated','betinsight_internal.result_review_proposals_v1','INSERT'), 'No authenticated insert';
  ASSERT not has_table_privilege('service_role','betinsight_internal.result_review_proposals_v1','INSERT'), 'No service-role insert';
  answer:=betinsight_internal.result_review_submit_v1('request-1','CI-A',rev,'GEWONNEN','FINAL','2:0','Synthetic result',proof,observed,expires);
  ASSERT answer->>'ok'='true', answer::text;
  retry:=betinsight_internal.result_review_submit_v1('request-1','CI-A',rev,'GEWONNEN','FINAL','2:0','Synthetic result',proof,observed,expires);
  ASSERT retry->>'idempotent'='true' AND retry->>'proposal_id'=answer->>'proposal_id', 'Retry does not duplicate';
  retry:=betinsight_internal.result_review_submit_v1('request-1','CI-A',rev,'VERLOREN','FINAL','2:0','Different',proof,observed,expires);
  ASSERT retry->>'error'='REQUEST_ID_CONFLICT', 'Reject changed retry';
  retry:=betinsight_internal.result_review_submit_v1('request-2','CI-A',rev,'GEWONNEN','FINAL','2:0','Older',proof,observed-interval '1 minute',expires);
  ASSERT retry->>'error'='OLDER_OBSERVATION', 'Reject older evidence';
  retry:=betinsight_internal.result_review_submit_v1('request-3','CI-A',rev,'GEWONNEN','LIVE','2:0','Live',proof,observed,expires);
  ASSERT retry->>'error'='INSUFFICIENT_EVIDENCE', 'No live win';
  retry:=betinsight_internal.result_review_submit_v1('request-4','CI-A',rev,'GEWONNEN','FINAL','2:0','No sources','[]',observed,expires);
  ASSERT retry->>'error'='INSUFFICIENT_EVIDENCE', 'Require source';
  retry:=betinsight_internal.result_review_submit_v1('request-5','CI-A',rev,'GEWONNEN','FINAL','2:0','Unsafe','[{"url":"https://user:pass@example.org","label":"x","observation":"y"}]',observed,expires);
  ASSERT retry->>'error'='INVALID_SOURCE', 'Reject credentials';
  retry:=betinsight_internal.result_review_submit_v1('request-6','CI-A',rev,'GEWONNEN','FINAL','2:0','Expired',proof,observed,now()-interval '1 minute');
  ASSERT retry->>'error'='INVALID_PROPOSAL', 'Reject expired';
  ASSERT (select count(*) from betinsight_internal.result_review_proposals_v1)=1, 'Exactly one stored proposal';
  ASSERT (select ergebnis_status from public.betinsight_tip_results where tipp_id='CI-A')='OFFEN', 'Official result untouched';
  ASSERT (select status from public.betinsight_tip_result_sheet_sync_v1 where tipp_id='CI-A')='SYNCED', 'Sheets untouched';
  view_data:=public.betinsight_admin_backoffice_snapshot_v1('synthetic-master');
  ASSERT jsonb_array_length(view_data->'master_result_review_context_v1')=2, 'Only authorized response IDs';
  ASSERT view_data#>>'{master_result_review_context_v1,0,proposal,proposed_status}'='GEWONNEN', 'Proposal visible to master';
  ASSERT view_data#>>'{master_result_review_context_v1,0,anpfiff}'='18:45', 'Kickoff projected';
  ASSERT NOT (public.betinsight_admin_backoffice_snapshot_v1('synthetic-admin') ? 'master_result_review_context_v1'), 'No tipster proposal visibility';
  ASSERT NOT (public.betinsight_admin_backoffice_snapshot_v1('invalid') ? 'master_result_review_context_v1'), 'No invalid session visibility';
  UPDATE public.betinsight_tips SET tipp='2',updated_at=now()+interval '1 second' WHERE tipp_id='CI-A';
  retry:=betinsight_internal.result_review_submit_v1('request-7','CI-A',rev,'GEWONNEN','FINAL','2:0','Stale',proof,observed,expires);
  ASSERT retry->>'error'='STALE_TIP_REVISION', 'Reject changed original';
  view_data:=public.betinsight_admin_backoffice_snapshot_v1('synthetic-master');
  ASSERT view_data#>'{master_result_review_context_v1,0,proposal}'='null'::jsonb, 'Hide stale proposal';
  UPDATE public.betinsight_tip_results SET ergebnis_status='GEWONNEN',bestaetigungsstatus='BESTAETIGT' WHERE tipp_id='CI-A';
  retry:=betinsight_internal.result_review_submit_v1('request-8','CI-A',rev,'GEWONNEN','FINAL','2:0','Confirmed',proof,observed,expires);
  ASSERT retry->>'error'='TIP_NOT_REVIEWABLE', 'Confirmed results cannot be proposed';
  RAISE NOTICE 'SQL proposal safety checks passed (synthetic fixture only)';
END;
$test$;
SQL
