
alter table public.betinsight_analysis_translation_cache_v1
 add column source_text text,
 add column team_names jsonb not null default '[]'::jsonb check (jsonb_typeof(team_names)='array'),
 add column priority smallint not null default 0,
 add column attempts smallint not null default 0 check (attempts between 0 and 3),
 add column not_before timestamptz not null default now(),
 add column lease_id uuid,
 add column lease_until timestamptz,
 add column last_error text,
 add column created_at timestamptz not null default now();

create index bi_analysis_translation_pending_v1 on public.betinsight_analysis_translation_cache_v1(priority desc,not_before,created_at) where state='pending' and source_text is not null;

create table public.betinsight_analysis_translation_workers_v1 (
 worker_id text primary key,
 token_hash text not null unique check(token_hash ~ '^[a-f0-9]{64}$'),
 active boolean not null default false,
 last_seen_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.betinsight_analysis_translation_workers_v1 enable row level security;
revoke all on public.betinsight_analysis_translation_workers_v1 from public,anon,authenticated;
grant select,insert,update,delete on public.betinsight_analysis_translation_workers_v1 to service_role;

create function public.betinsight_analysis_translation_claim_v1()
returns setof public.betinsight_analysis_translation_cache_v1
language plpgsql security invoker set search_path = ''
as $$
begin
 update public.betinsight_analysis_translation_cache_v1
 set state='failed',last_error='LEASE_RETRIES_EXHAUSTED',lease_id=null,lease_until=null,updated_at=now()
 where state='pending' and attempts>=3 and (lease_until is null or lease_until<=now());
 return query
 with candidate as (
 select c.source_hash,c.target_language
 from public.betinsight_analysis_translation_cache_v1 c
 where c.state='pending' and c.source_text is not null and c.attempts<3
 and c.not_before<=now() and (c.lease_until is null or c.lease_until<=now())
 order by c.priority desc,c.created_at,c.target_language
 limit 1 for update skip locked
 )
 update public.betinsight_analysis_translation_cache_v1 c
 set lease_id=gen_random_uuid(),lease_until=now()+interval '10 minutes',
 attempts=c.attempts+1,updated_at=now()
 from candidate q
 where c.source_hash=q.source_hash and c.target_language=q.target_language
 returning c.*;
end
$$;
revoke all on function public.betinsight_analysis_translation_claim_v1() from public,anon,authenticated;
grant execute on function public.betinsight_analysis_translation_claim_v1() to service_role;
