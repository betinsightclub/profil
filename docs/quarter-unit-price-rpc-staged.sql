-- STAGED ONLY: verify in isolated DB before applying to production.
-- Preserves function identities, privileges, existing source and history.
BEGIN;
DO $patch$
DECLARE
  src text;
  old_check text;
  new_check text;
  marker text;
BEGIN
  src := pg_get_functiondef('public.betinsight_admin_tip_publish_v1(text,jsonb)'::regprocedure);
  old_check := 'if quote_v<=1 or units_v<=0 or units_v>100 or valid_minutes<0 or valid_minutes>1440 then';
  new_check := 'if quote_v<=1 or units_v<0.25 or units_v>100 or (units_v<=5 and mod(units_v*4,1)<>0) or (units_v>5 and mod(units_v,1)<>0) or valid_minutes<0 or valid_minutes>1440 then';
  marker := 'if target_admin=''ADM-001'' then creator:=''Luciano'';';
  IF strpos(src,old_check)=0 OR strpos(src,marker)=0 THEN
    RAISE EXCEPTION 'Publish RPC changed; review patch';
  END IF;
  src := replace(src,old_check,new_check);
  src := replace(src,marker,'if target_admin=''ADM-003'' and units_v>1 then return jsonb_build_object(''ok'',false,''error'',''INVALID_PRICE_UNITS''); end if;'||E'\n  '||marker);
  EXECUTE src;
  src := pg_get_functiondef('public.betinsight_admin_tip_manage_edit_v1(text,text,text,text,text,text,numeric,numeric,text,text,text,text)'::regprocedure);
  marker := 'oldj:=to_jsonb(t);';
  IF strpos(src,marker)=0 THEN RAISE EXCEPTION 'Edit RPC changed; review patch'; END IF;
  -- Keep legacy prices editable without rewriting their price; only validate changes.
  src := replace(src,marker,'if pu is distinct from t.preis_units and (pu<0.25 or pu>100 or (pu<=5 and mod(pu*4,1)<>0) or (pu>5 and mod(pu,1)<>0) or (actor=''ADM-003'' and pu>1)) then return jsonb_build_object(''ok'',false,''error'',''INVALID_PRICE_UNITS''); end if;'||E'\n  '||marker);
  EXECUTE src;
END
$patch$;
-- No real booking tests in production. This script is not deployed.
ROLLBACK;
