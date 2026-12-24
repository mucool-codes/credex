-- Lets the admin dashboard show today's LLM spend. Read-only, service_role only. Safe to run more than once.
grant select on table public.llm_spend to service_role;
