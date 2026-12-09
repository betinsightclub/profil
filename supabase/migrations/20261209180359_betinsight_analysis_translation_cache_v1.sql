create table public.betinsight_analysis_translation_cache_v1 (
 source_hash text not null check (source_hash ~ '^[a-f0-9]{64}$'),
 target_language text not null check (target_language in ('de','en','es','pt','it','fr','nl','zh-tw')),
 state text not null check (state in ('pending','ready','failed')),
 translation text,
 updated_at timestamptz not null default now(),
 primary key(source_hash,target_language),
 check (state <> 'ready' or (translation is not null and length(translation) between 1 and 20000))
);
alter table public.betinsight_analysis_translation_cache_v1 enable row level security;
revoke all on public.betinsight_analysis_translation_cache_v1 from public, anon, authenticated;
grant select, insert, update, delete on public.betinsight_analysis_translation_cache_v1 to service_role;
