-- REVIEW CANDIDATE ONLY. Do not run on production before isolated role/contract/E2E tests.
-- Extends the existing session-checked read response, not grading, ledger, or public APIs.
-- Save the current pg_get_functiondef as rollback artifact before any deployment.
BEGIN;
-- Internal-only append-only proposal store. No trigger or cascade into grading,
-- credits, refunds, performance, or report generation.
CREATE TABLE betinsight_internal.result_review_proposals_v1 (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id text NOT NULL UNIQUE CHECK (length(btrim(request_id)) BETWEEN 1 AND 160),
  tipp_id text NOT NULL CHECK (length(btrim(tipp_id)) BETWEEN 1 AND 200),
  tip_revision text NOT NULL CHECK (tip_revision ~ '^[0-9a-f]{32}$'),
  proposed_status text NOT NULL CHECK (proposed_status IN ('GEWONNEN','VERLOREN','VOID','ABGESAGT','HALB_GEWONNEN','HALB_VERLOREN','UNKLAR')),
  event_status text NOT NULL CHECK (event_status IN ('FINAL','CANCELLED','LIVE','SCHEDULED','UNKNOWN')),
  score text NOT NULL DEFAULT '' CHECK (length(score)<=200),
  reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 2000),
  evidence jsonb NOT NULL CHECK (CASE WHEN jsonb_typeof(evidence)='array' THEN jsonb_array_length(evidence) BETWEEN 0 AND 12 ELSE false END),
  checked_at timestamptz NOT NULL,
  valid_until timestamptz NOT NULL CHECK (valid_until>checked_at AND valid_until<=checked_at+interval '72 hours'),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (checked_at<=created_at),
  CHECK (event_status='UNKNOWN' OR evidence<>'[]'::jsonb),
  CHECK (event_status<>'FINAL' OR length(btrim(score))>0),
  CHECK (proposed_status<>'ABGESAGT' OR event_status='CANCELLED'),
  CHECK (proposed_status NOT IN ('GEWONNEN','VERLOREN','VOID','HALB_GEWONNEN','HALB_VERLOREN') OR event_status='FINAL')
);
ALTER TABLE betinsight_internal.result_review_proposals_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE betinsight_internal.result_review_proposals_v1 FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE betinsight_internal.result_review_proposals_v1_id_seq FROM PUBLIC, anon, authenticated, service_role;
CREATE INDEX ON betinsight_internal.result_review_proposals_v1 (tipp_id, id DESC);
-- No writer permission until a dedicated authenticated worker has passed its own
-- source and role tests. Do not expose the internal schema as a Data API schema.
CREATE FUNCTION betinsight_internal.result_review_revision_v1(
  t public.betinsight_tips, r public.betinsight_tip_results
) RETURNS text LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $revision$
  select md5(jsonb_build_array(
    t.tipp_id,t.tippgeber_id,t.spiel,t.liga,t.sportart,t.spiel_datum,t.anpfiff,
    t.markt,t.tipp,t.quote,t.preis_units,t.status,t.tipp_quelle,extract(epoch from t.updated_at),
    r.tipp_id,r.ergebnis_status,r.bestaetigungsstatus,r.listen_status,extract(epoch from r.updated_at)
  )::text)
$revision$;
REVOKE ALL ON FUNCTION betinsight_internal.result_review_revision_v1(public.betinsight_tips,public.betinsight_tip_results) FROM PUBLIC, anon, authenticated, service_role;
-- Owner-only research interface. The caller receives the exact current revision,
-- then submits an observation using that revision. No public API or worker grant.
CREATE FUNCTION betinsight_internal.result_review_queue_v1(p_limit integer DEFAULT 50)
RETURNS TABLE (tipp_id text, tip_revision text, spiel text, liga text, sportart text,
  spiel_datum text, anpfiff text, markt text, tipp text, quote text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $queue$
  select t.tipp_id, betinsight_internal.result_review_revision_v1(t,r),
    t.spiel,t.liga,t.sportart,t.spiel_datum,t.anpfiff,t.markt,t.tipp,t.quote
  from public.betinsight_tips t
  join public.betinsight_tip_results r on r.tipp_id=t.tipp_id
  where t.status='veröffentlicht' and r.ergebnis_status='OFFEN'
    and r.bestaetigungsstatus='OFFEN'
    and upper(coalesce(r.listen_status,'AKTIV'))<>'ARCHIVIERT'
    and upper(coalesce(t.tipp_quelle,'')) !~ 'TEST|SCHULUNG'
    and upper(coalesce(t.tipp_quelle,'')) <> 'SAISONWETTEN'
  order by t.updated_at desc nulls last,t.tipp_id desc
  limit greatest(1,least(coalesce(p_limit,50),200))
$queue$;
REVOKE ALL ON FUNCTION betinsight_internal.result_review_queue_v1(integer) FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION betinsight_internal.result_review_submit_v1(
  p_request_id text, p_tipp_id text, p_tip_revision text,
  p_proposed_status text, p_event_status text, p_score text, p_reason text,
  p_evidence jsonb, p_checked_at timestamptz, p_valid_until timestamptz
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $submit$
DECLARE
  t public.betinsight_tips%rowtype;
  r public.betinsight_tip_results%rowtype;
  old_proposal betinsight_internal.result_review_proposals_v1%rowtype;
  observation jsonb;
  new_id bigint;
BEGIN
  if p_request_id is null or length(btrim(p_request_id)) not between 1 and 160
     or p_tipp_id is null or length(btrim(p_tipp_id)) not between 1 and 200
     or p_tip_revision is null or p_tip_revision !~ '^[0-9a-f]{32}$'
     or p_proposed_status is null or p_proposed_status not in ('GEWONNEN','VERLOREN','VOID','ABGESAGT','HALB_GEWONNEN','HALB_VERLOREN','UNKLAR')
     or p_event_status is null or p_event_status not in ('FINAL','CANCELLED','LIVE','SCHEDULED','UNKNOWN')
     or p_score is null or length(p_score)>200
     or p_reason is null or length(btrim(p_reason)) not between 1 and 2000
     or p_checked_at is null or p_checked_at>now()
     or p_valid_until is null or p_valid_until<=now() or p_valid_until<=p_checked_at
     or p_valid_until>p_checked_at+interval '72 hours'
     or jsonb_typeof(p_evidence) is distinct from 'array'
  then return jsonb_build_object('ok',false,'error','INVALID_PROPOSAL'); end if;
  if jsonb_array_length(p_evidence)>12
     or (p_event_status<>'UNKNOWN' and jsonb_array_length(p_evidence)=0)
     or (p_event_status='FINAL' and length(btrim(p_score))=0)
     or (p_proposed_status='ABGESAGT' and p_event_status<>'CANCELLED')
     or (p_proposed_status in ('GEWONNEN','VERLOREN','VOID','HALB_GEWONNEN','HALB_VERLOREN') and p_event_status<>'FINAL')
  then return jsonb_build_object('ok',false,'error','INSUFFICIENT_EVIDENCE'); end if;
  for observation in select value from jsonb_array_elements(p_evidence) loop
    if jsonb_typeof(observation) is distinct from 'object'
       or jsonb_typeof(observation->'url') is distinct from 'string'
       or jsonb_typeof(observation->'label') is distinct from 'string'
       or jsonb_typeof(observation->'observation') is distinct from 'string'
       or (observation - array['url','label','observation']) <> '{}'::jsonb
       or length(observation->>'url')>2048
       or (observation->>'url') !~ '^https://[A-Za-z0-9][A-Za-z0-9.-]*(:[0-9]+)?([/?#]|$)'
       or (observation->>'url') ~ '[[:space:][:cntrl:]]'
       or position(chr(92) in observation->>'url')>0
       or length(btrim(observation->>'label')) not between 1 and 200
       or length(btrim(observation->>'observation')) not between 1 and 1000
    then return jsonb_build_object('ok',false,'error','INVALID_SOURCE'); end if;
  end loop;
  -- Serializes retries and proposals for the same tip without changing any official row.
  perform pg_advisory_xact_lock(hashtextextended('result-review-request|'||p_request_id,0));
  select * into old_proposal from betinsight_internal.result_review_proposals_v1 where request_id=p_request_id;
  if found then
    if (old_proposal.tipp_id,old_proposal.tip_revision,old_proposal.proposed_status,old_proposal.event_status,
        old_proposal.score,old_proposal.reason,old_proposal.evidence,old_proposal.checked_at,old_proposal.valid_until)
      is not distinct from
       (p_tipp_id,p_tip_revision,p_proposed_status,p_event_status,p_score,p_reason,p_evidence,p_checked_at,p_valid_until)
    then return jsonb_build_object('ok',true,'proposal_id',old_proposal.id,'idempotent',true); end if;
    return jsonb_build_object('ok',false,'error','REQUEST_ID_CONFLICT');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('result-review-tip|'||p_tipp_id,0));
  select * into t from public.betinsight_tips where tipp_id=p_tipp_id for share;
  if not found then return jsonb_build_object('ok',false,'error','TIP_NOT_FOUND'); end if;
  select * into r from public.betinsight_tip_results where tipp_id=p_tipp_id for share;
  if not found then return jsonb_build_object('ok',false,'error','RESULT_NOT_FOUND'); end if;
  if t.status is distinct from 'veröffentlicht' or r.ergebnis_status is distinct from 'OFFEN'
     or r.bestaetigungsstatus is distinct from 'OFFEN'
     or upper(coalesce(r.listen_status,'AKTIV'))='ARCHIVIERT'
     or upper(coalesce(t.tipp_quelle,'')) ~ 'TEST|SCHULUNG'
     or upper(coalesce(t.tipp_quelle,''))='SAISONWETTEN'
  then return jsonb_build_object('ok',false,'error','TIP_NOT_REVIEWABLE'); end if;
  if betinsight_internal.result_review_revision_v1(t,r) is distinct from p_tip_revision
  then return jsonb_build_object('ok',false,'error','STALE_TIP_REVISION'); end if;
  if exists(select 1 from betinsight_internal.result_review_proposals_v1 j
    where j.tipp_id=p_tipp_id and j.checked_at>=p_checked_at)
  then return jsonb_build_object('ok',false,'error','OLDER_OBSERVATION'); end if;
  insert into betinsight_internal.result_review_proposals_v1(
    request_id,tipp_id,tip_revision,proposed_status,event_status,score,reason,evidence,checked_at,valid_until
  ) values (
    p_request_id,p_tipp_id,p_tip_revision,p_proposed_status,p_event_status,p_score,p_reason,p_evidence,p_checked_at,p_valid_until
  ) returning id into new_id;
  return jsonb_build_object('ok',true,'proposal_id',new_id,'idempotent',false);
END;
$submit$;
REVOKE ALL ON FUNCTION betinsight_internal.result_review_submit_v1(text,text,text,text,text,text,text,jsonb,timestamptz,timestamptz)
  FROM PUBLIC, anon, authenticated, service_role;

DO $patch$
DECLARE
  old_def text;
  anchor text := E'  return outp;\nend;';
  extension text := $extension$
  -- The live read has already authenticated the session. Only the current master
  -- sees the extra metadata; use ONLY IDs in that same authenticated payload.
  if aid='ADM-001' and upper(coalesce(outp->>'role',''))='MASTER' then
    begin
      outp := outp || jsonb_build_object(
        'master_result_review_context_v1',
        coalesce((
          select jsonb_agg(jsonb_build_object(
            'tipp_id', ids.tipp_id,
            'anpfiff', coalesce(t.anpfiff,''),
            'sheet_status', coalesce(s.status,''),
            'story_status', coalesce(m.status,''),
            'editorial_status', coalesce(e.status,''),
            'proposal', case when p.tip_revision=betinsight_internal.result_review_revision_v1(t,r)
                  and p.checked_at<=now() and p.valid_until>now()
                  and r.ergebnis_status='OFFEN' and r.bestaetigungsstatus='OFFEN'
                  and t.status='veröffentlicht'
                then jsonb_build_object('proposed_status',p.proposed_status,'event_status',p.event_status,
                  'score',p.score,'reason',p.reason,'evidence',p.evidence,'checked_at',p.checked_at,'valid_until',p.valid_until)
                else null end
          ) order by ids.tipp_id)
          from (
            select distinct x->>'tipp_id' as tipp_id
            from jsonb_array_elements(coalesce(outp->'tip_results','[]'::jsonb)) x
            where nullif(x->>'tipp_id','') is not null
          ) ids
          join public.betinsight_tip_results r on r.tipp_id=ids.tipp_id
          left join public.betinsight_tips t on t.tipp_id=ids.tipp_id
          left join public.betinsight_tip_result_sheet_sync_v1 s on s.tipp_id=ids.tipp_id
          left join public.betinsight_public_match_stories m on m.tipp_id=ids.tipp_id
          left join lateral (
            select j.status
            from public.betinsight_editorial_jobs_v1 j
            where j.tipp_id=ids.tipp_id
            order by j.updated_at desc nulls last,j.revision desc
            limit 1
          ) e on true
          left join lateral (
            -- Latest observation only: invalidation never resurrects an older one.
            select j.* from betinsight_internal.result_review_proposals_v1 j
            where j.tipp_id=ids.tipp_id order by j.id desc limit 1
          ) p on true
          where upper(coalesce(r.listen_status,'AKTIV'))<>'ARCHIVIERT'
        ),'[]'::jsonb)
      );
    exception when others then
      -- An unavailable supplementary read must not break the existing backoffice.
      -- No provider error, secret, or raw database details are returned.
      outp := outp || jsonb_build_object('master_result_review_context_v1','[]'::jsonb);
    end;
  end if;
  return outp;
end;
$extension$;
BEGIN
  select pg_get_functiondef('public.betinsight_admin_backoffice_snapshot_v1(text)'::regprocedure) into old_def;
  if md5(old_def)<>'c4908f7fe40f67b35d264148480ff4cd' then
    raise exception 'Snapshot function changed; review against latest definition';
  end if;
  if (length(old_def)-length(replace(old_def,anchor,'')))/length(anchor)<>1 then
    raise exception 'Unexpected patch anchor';
  end if;
  execute replace(old_def,anchor,extension);
END;
$patch$;
-- Deliberately roll back even if run accidentally. For a staging deployment,
-- a reviewed migration must be prepared with appropriate approval and tests.
ROLLBACK;
