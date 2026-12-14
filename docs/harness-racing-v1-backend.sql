-- Candidate migration; apply only with tested harness frontend and staged regression.
-- The active V6 auth, ownership, contract, commission and payout rules remain in place.
BEGIN;
DO $migration$
DECLARE
  f text;
  old_sport text := $old$      when lower(btrim(sport))='basketball' then 'basketball'
      else null end;$old$;
  new_sport text := $new$      when lower(btrim(sport))='basketball' then 'basketball'
      when lower(btrim(sport))='trabrennen' then 'harness_racing'
      else null end;$new$;
  anchor text := $anchor$  if upper(source_type)='BETINSIGHT_WOCHEN_SPEZIAL' and units_v<>1 then$anchor$;
  guard text := $guard$  if lower(btrim(sport))='trabrennen' then
    if coalesce(p_payload->>'race_country_code','')<>'IT'
       or not exists (select 1 from betinsight_provider_directory.racing_scopes where sport_key='harness-racing' and race_country_code='IT' and integration_enabled)
       or historical or live_alarm<>'NEIN' or upper(coalesce(p_payload->>'kombi','NEIN'))<>'NEIN'
       or coalesce(p_payload->>'event_source','')<>'MANUAL_HARNESS_RACING'
       or quote_v::text in ('NaN','Infinity','-Infinity') or units_v::text in ('NaN','Infinity','-Infinity')
       or quote_v not between 1.01 and 1000000 or units_v not between 0.25 and 8
       or (units_v<=5 and mod(units_v,0.25)<>0) or (units_v>5 and mod(units_v,1)<>0)
       or game<>league||' – Rennen '||substring(game from 'Rennen ([1-9][0-9]?)$')
       or substring(game from 'Rennen ([1-9][0-9]?)$') is null
       or length(league)>100 or league ~ '[<>|;]'
       or not (
         (market='Trabrennen · Sieg / Win' and pick ~ '^#[1-9][0-9]?$')
         or (market='Trabrennen · Zweierwette / Exacta' and pick ~ '^#[1-9][0-9]? – #[1-9][0-9]?$')
         or (market='Trabrennen · Dreierwette / Trifecta' and pick ~ '^#[1-9][0-9]? – #[1-9][0-9]? – #[1-9][0-9]?$')
       )
       or (select count(*)<>count(distinct horse) from unnest(string_to_array(pick,' – ')) as x(horse))
    then return jsonb_build_object('ok',false,'error','HARNESS_INVALID_SELECTION'); end if;
  end if;
$guard$;
BEGIN
  f:=pg_get_functiondef('public.betinsight_admin_tip_publish_v1(text,jsonb)'::regprocedure);
  IF strpos(f,old_sport)=0 OR strpos(f,anchor)=0 OR strpos(f,'HARNESS_INVALID_SELECTION')>0 THEN
    RAISE EXCEPTION 'Unexpected publish function version; stop rather than overwrite concurrent changes';
  END IF;
  f:=replace(replace(f,old_sport,new_sport),anchor,guard||anchor);
  EXECUTE f;

  f:=pg_get_functiondef('public.betinsight_admin_tipster_contract_v6(text,text,jsonb,text)'::regprocedure);
  IF strpos(f,$a$practice_sport not in ('football','tennis','basketball')$a$)=0
     OR strpos(f,$a$cardinality(sports)>3 or exists(select 1 from unnest(sports) as x(sport) where sport not in ('football','tennis','basketball'))$a$)=0 THEN
    RAISE EXCEPTION 'Unexpected contract function version; stop rather than overwrite concurrent changes';
  END IF;
  f:=replace(f,$a$practice_sport not in ('football','tennis','basketball')$a$,$a$practice_sport not in ('football','tennis','basketball','harness_racing')$a$);
  f:=replace(f,$a$cardinality(sports)>3 or exists(select 1 from unnest(sports) as x(sport) where sport not in ('football','tennis','basketball'))$a$,$a$cardinality(sports)>4 or exists(select 1 from unnest(sports) as x(sport) where sport not in ('football','tennis','basketball','harness_racing'))$a$);
  EXECUTE f;
END;
$migration$;
ALTER TABLE public.betinsight_tipster_v6_practice_tips
  DROP CONSTRAINT betinsight_tipster_v6_practice_tips_sport_check,
  ADD CONSTRAINT betinsight_tipster_v6_practice_tips_sport_check
  CHECK (sport IN ('football','tennis','basketball','harness_racing'));
COMMIT;
