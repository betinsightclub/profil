-- Review candidate. Existing four-argument confirmation remains authoritative
-- for manual grading. The five-argument extension is the same writer, with
-- additional proposal validation and proof fields in the same transaction.
-- No finance logic, trigger, ledger, or visibility rule is replaced.
BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='30s';
DO $patch$
DECLARE
  old_def text;
  snapshot_def text;
  patched text;
  old_sig text := 'p_request_id text)';
  new_sig text := 'p_request_id text, p_proposal_id text)';
  lock_anchor text := $a$  perform pg_advisory_xact_lock(hashtextextended('tip-result|'||tid,0));$a$;
  guard_anchor text := $a$  oldj:=to_jsonb(r);$a$;
  guard_code text := $g$
  -- Bind acceptance to the most recent exact observation. This lock is the
  -- same one used by the proposal submitter; row locks already protect t/r.
  if review_id is not null then
    if review_id !~ '^[1-9][0-9]{0,18}$' or st not in ('GEWONNEN','VERLOREN','VOID','ABGESAGT') then
      return jsonb_build_object('ok',false,'error','INVALID_REVIEW_ACCEPTANCE');
    end if;
    select * into proposal
      from betinsight_internal.result_review_proposals_v1
      where tipp_id=tid order by id desc limit 1;
    if not found or proposal.id::text is distinct from review_id
      or proposal.tip_revision is distinct from betinsight_internal.result_review_revision_v1(t,r)
      or proposal.proposed_status is distinct from st
      or proposal.checked_at>clock_timestamp()
      or proposal.valid_until<=clock_timestamp()
      or r.ergebnis_status is distinct from 'OFFEN'
      or r.bestaetigungsstatus is distinct from 'OFFEN'
      or t.status is distinct from 'veröffentlicht'
      or upper(coalesce(r.listen_status,'AKTIV'))='ARCHIVIERT'
      or upper(coalesce(t.tipp_quelle,'')) ~ 'TEST|SCHULUNG|SAISONWETTEN'
      or jsonb_array_length(proposal.evidence)=0
      or (st='ABGESAGT' and proposal.event_status<>'CANCELLED')
      or (st<>'ABGESAGT' and (proposal.event_status<>'FINAL' or btrim(proposal.score)=''))
    then return jsonb_build_object('ok',false,'error','STALE_OR_INVALID_REVIEW'); end if;
    if nullif(btrim(r.endergebnis),'') is not null
      and nullif(btrim(proposal.score),'') is not null
      and regexp_replace(r.endergebnis,'[[:space:]]','','g')<>regexp_replace(proposal.score,'[[:space:]]','','g')
    then return jsonb_build_object('ok',false,'error','RESULT_SCORE_CONFLICT'); end if;
  end if;
  oldj:=to_jsonb(r);$g$;
  replay_anchor text := $a$      return resp||jsonb_build_object('idempotent',true);$a$;
  replay_code text := $g$      if review_id is not null and (
          resp->>'tipp_id' is distinct from tid or resp->>'ergebnis_status' is distinct from st
          or resp->>'review_proposal_id' is distinct from review_id)
      then return jsonb_build_object('ok',false,'error','REQUEST_ID_CONFLICT'); end if;
      return resp||jsonb_build_object('idempotent',true);$g$;
  history_anchor text := $a$  if found then
    return jsonb_build_object(
      'ok',true,
      'action','confirm_tip_result',$a$;
  history_code text := $g$  if found then
    if review_id is not null then
      return jsonb_build_object('ok',false,'error','REQUEST_ID_CONFLICT');
    end if;
    return jsonb_build_object(
      'ok',true,
      'action','confirm_tip_result',$g$;
  score_anchor text := $a$  set ergebnis_status=st,$a$;
  score_code text := $g$  set ergebnis_status=st,
      endergebnis=case when review_id is not null and nullif(btrim(proposal.score),'') is not null
        then proposal.score else r.endergebnis end,$g$;
  audit_anchor text := $a$  insert into public.betinsight_admin_audit_log($a$;
BEGIN
  select pg_get_functiondef('public.betinsight_admin_tip_result_confirm_v1(text,text,text,text)'::regprocedure)
    into old_def;
  if md5(old_def)<>'74132697c93051a85f023040a8e7b41e' then raise exception 'Confirmation source changed'; end if;
  select pg_get_functiondef('public.betinsight_admin_backoffice_snapshot_v1(text)'::regprocedure)
    into snapshot_def;
  if md5(snapshot_def)<>'4049211ea72b355b36c815c76c2c2b79' then raise exception 'Snapshot source changed'; end if;
  if to_regprocedure('public.betinsight_admin_tip_result_confirm_v1(text,text,text,text,text)') is not null then
    raise exception 'Review overload already exists';
  end if;
  patched:=old_def;
  -- Every expected anchor must occur exactly once.
  if exists(select 1 from unnest(array[old_sig,lock_anchor,guard_anchor,replay_anchor,history_anchor,score_anchor,audit_anchor,
    '  hist_id text;', 'r.endergebnis,r.endergebnis,']) x
    where (length(patched)-length(replace(patched,x,'')))/length(x)<>1)
  then raise exception 'Confirmation anchor mismatch'; end if;
  patched:=replace(patched,old_sig,new_sig);
  patched:=replace(patched,'  hist_id text;',E'  hist_id text;\n  review_id text:=nullif(btrim(coalesce(p_proposal_id,'''')),'''');\n  proposal betinsight_internal.result_review_proposals_v1%rowtype;');
  patched:=replace(patched,lock_anchor,lock_anchor||E'\n  if review_id is not null then\n    perform pg_advisory_xact_lock(hashtextextended(''result-review-tip|''||tid,0));\n  end if;');
  patched:=replace(patched,guard_anchor,guard_code);
  patched:=replace(patched,replay_anchor,replay_code);
  patched:=replace(patched,history_anchor,history_code);
  patched:=replace(patched,score_anchor,score_code);
  patched:=replace(patched,'r.endergebnis,r.endergebnis,','r.endergebnis,newj->>''endergebnis'',');
  patched:=replace(patched,audit_anchor,E'  if review_id is not null then\n    resp:=resp||jsonb_build_object(''review_proposal_id'',review_id);\n    newj:=newj||jsonb_build_object(''review_proposal_id'',review_id);\n  end if;\n\n'||audit_anchor);
  execute patched;
  execute 'REVOKE ALL ON FUNCTION public.betinsight_admin_tip_result_confirm_v1(text,text,text,text,text) FROM PUBLIC,anon,authenticated,service_role';
  execute 'GRANT EXECUTE ON FUNCTION public.betinsight_admin_tip_result_confirm_v1(text,text,text,text,text) TO service_role';
  -- One canonical body, old callers keep the existing RPC signature and ACL.
  execute $wrapper$
    CREATE OR REPLACE FUNCTION public.betinsight_admin_tip_result_confirm_v1(p_session_hash text,p_tipp_id text,p_ergebnis_status text,p_request_id text)
    RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO ''
    AS $body$ select public.betinsight_admin_tip_result_confirm_v1(p_session_hash,p_tipp_id,p_ergebnis_status,p_request_id,NULL::text) $body$
  $wrapper$;
  if (length(snapshot_def)-length(replace(snapshot_def,'''proposed_status'',p.proposed_status','')))/length('''proposed_status'',p.proposed_status')<>1 then
    raise exception 'Snapshot proposal anchor mismatch';
  end if;
  execute replace(snapshot_def,'''proposed_status'',p.proposed_status','''proposal_id'',p.id::text,''proposed_status'',p.proposed_status');
END;
$patch$;
-- Rollback-only until isolated tests and role checks pass.
ROLLBACK;
