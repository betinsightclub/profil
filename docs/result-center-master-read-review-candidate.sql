-- REVIEW CANDIDATE ONLY. Do not run on production before isolated role/contract/E2E tests.
-- Extends the existing session-checked read response, not grading, ledger, or public APIs.
-- Save the current pg_get_functiondef as rollback artifact before any deployment.
BEGIN;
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
            'editorial_status', coalesce(e.status,'')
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
