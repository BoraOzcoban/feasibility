-- SECURITY DEFINER functions are executable by PUBLIC unless revoked, so every
-- one of them was callable through PostgREST /rpc by anyone holding the anon key.
--
-- Two of them take a company id and do not check the caller:
--   calculate_operation_flow_schedule(company_id, ...) returns that company's
--     machine names and prices;
--   ensure_company_defaults(company_id) inserts default roles into any company.
-- They are only called from other SECURITY DEFINER functions (which run as the
-- owner), so nobody needs EXECUTE on them.
--
-- The trigger functions are never called directly either. The remaining
-- functions keep their checks and are limited to signed-in users.

revoke execute on function public.calculate_operation_flow_schedule(uuid, jsonb, numeric) from public, anon, authenticated;
revoke execute on function public.ensure_company_defaults(uuid) from public, anon, authenticated;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_company_assignment() from public, anon, authenticated;

revoke execute on function public.current_profile_company_id() from public, anon;
revoke execute on function public.current_profile_access_level() from public, anon;
revoke execute on function public.has_module_permission(text, text) from public, anon;
revoke execute on function public.save_operation_resource_plan(jsonb) from public, anon;
revoke execute on function public.save_operation_record(text, jsonb) from public, anon;
revoke execute on function public.save_sales_strategy(jsonb) from public, anon;
revoke execute on function public.save_financial_model_settings(jsonb) from public, anon;
revoke execute on function public.save_financial_extra_cost(jsonb) from public, anon;
revoke execute on function public.calculate_financial_model(text) from public, anon;
revoke execute on function public.delete_operation_record(text, uuid) from public, anon;
revoke execute on function public.delete_financial_extra_cost(uuid) from public, anon;
