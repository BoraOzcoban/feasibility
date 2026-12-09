-- Who may call the SECURITY DEFINER functions (see 20261209000000_lock_internal_functions.sql).
reset role;

create or replace function pg_temp.expect_denied(p_role text, p_sql text, p_label text) returns void
language plpgsql as $$
begin
  execute format('set local role %I', p_role);
  begin
    execute p_sql;
  exception when insufficient_privilege then
    reset role;
    raise notice 'PASS denied: %', p_label;
    return;
  end;
  reset role;
  raise exception 'FAIL not denied: %', p_label;
end $$;

begin;
select pg_temp.expect_denied('anon',
  $q$select public.calculate_operation_flow_schedule(gen_random_uuid(), '{}'::jsonb, 1)$q$,
  'anon reads another company''s machines');
select pg_temp.expect_denied('authenticated',
  $q$select public.calculate_operation_flow_schedule(gen_random_uuid(), '{}'::jsonb, 1)$q$,
  'signed-in user reads another company''s machines');
select pg_temp.expect_denied('anon',
  $q$select public.ensure_company_defaults(gen_random_uuid())$q$,
  'anon seeds roles into a company');
select pg_temp.expect_denied('authenticated',
  $q$select public.ensure_company_defaults(gen_random_uuid())$q$,
  'signed-in user seeds roles into a company');
select pg_temp.expect_denied('anon',
  $q$select public.save_financial_extra_cost('{}'::jsonb)$q$,
  'anon calls a save function');
select pg_temp.expect_denied('anon',
  $q$select public.calculate_financial_model('6m')$q$,
  'anon runs the financial model');
commit;

-- Signed-in users still reach the functions the app calls.
do $$
begin
  if not has_function_privilege('authenticated', 'public.calculate_financial_model(text)', 'execute')
    or not has_function_privilege('authenticated', 'public.save_operation_record(text, jsonb)', 'execute')
    or not has_function_privilege('authenticated', 'public.has_module_permission(text, text)', 'execute') then
    raise exception 'FAIL signed-in users lost access to app functions';
  end if;
end $$;
