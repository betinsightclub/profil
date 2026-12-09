-- REVIEW CANDIDATE ONLY. Do not run on production before isolated role/contract/E2E tests.
-- Extends the existing session-checked read response, not grading, ledger, or public APIs.
-- Save the current pg_get_functiondef as rollback artifact before any deployment.
BEGIN;
-- Internal-only append-only proposal store. No trigger or cascade into grading,
-- credits, refunds, performance, or report generation.
CREATE TABLE betinsight_internal.result_review_proposals_v1 (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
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
