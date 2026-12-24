-- Least-privilege access for the server-side `service_role` only.
-- New Supabase projects can ship without default table privileges for this role, so a fresh setup
-- needs these explicit grants. anon and authenticated get nothing (RLS is on with no policies).
-- Safe to run more than once.

grant usage on schema public to service_role;

grant select, insert, update on table public.leads to service_role;
grant select, insert on table public.reports to service_role;
-- rate_limits and llm_spend are only touched through the security definer functions below, so the
-- service role needs no direct table access to them.

grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant execute on function public.reserve_llm_spend(bigint, bigint) to service_role;
grant execute on function public.adjust_llm_spend(bigint) to service_role;
