-- Meterline LLM Cost Optimizer: schema for rate limits, LLM spend cap, leads and public reports.
-- Run once in the Supabase SQL editor. All access is server-side with the service role key.

create table if not exists rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

create table if not exists llm_spend (
  day date primary key,
  micro_usd bigint not null default 0 check (micro_usd >= 0)
);

-- Public, anonymous report data. Never holds email, company or any lead field.
create table if not exists reports (
  id text primary key,
  workload jsonb not null,
  result jsonb not null,
  pricing_version text not null,
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  company text,
  role text,
  spend_band text,
  report_id text references reports(id) on delete set null,
  wants_price_alerts boolean not null default false,
  email_status text not null default 'pending' check (email_status in ('pending','sent','failed','skipped')),
  created_at timestamptz not null default now()
);
create index if not exists leads_created_at_idx on leads (created_at desc);

-- Row level security on with no policies: the anon and authenticated roles can read nothing.
alter table rate_limits enable row level security;
alter table llm_spend enable row level security;
alter table reports enable row level security;
alter table leads enable row level security;

-- Fixed-window per-key counter. One atomic upsert, so concurrent requests cannot undercount.
create or replace function hit_rate_limit(p_key text, p_window_seconds integer, p_max integer)
returns table (allowed boolean, hits integer, retry_after integer)
language plpgsql security definer set search_path = public as $$
declare
  v_start timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_count integer;
begin
  insert into rate_limits as r (key, window_start, count) values (p_key, v_start, 1)
  on conflict (key, window_start) do update set count = r.count + 1
  returning r.count into v_count;

  if random() < 0.02 then
    delete from rate_limits where window_start < now() - interval '2 days';
  end if;

  return query select v_count <= p_max, v_count,
    greatest(1, ceil(extract(epoch from (v_start + make_interval(secs => p_window_seconds) - now())))::integer);
end $$;

-- Atomically add to today's (UTC) LLM spend only if it stays within the cap. The UPDATE takes a row
-- lock and re-checks the condition after waiting, so parallel requests cannot overshoot the cap.
create or replace function reserve_llm_spend(p_micro_usd bigint, p_cap_micro_usd bigint)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_rows integer;
begin
  if p_micro_usd < 0 or p_micro_usd > p_cap_micro_usd then
    return false;
  end if;
  insert into llm_spend (day, micro_usd) values (v_day, 0) on conflict (day) do nothing;
  update llm_spend set micro_usd = micro_usd + p_micro_usd
    where day = v_day and micro_usd + p_micro_usd <= p_cap_micro_usd;
  get diagnostics v_rows = row_count;
  return v_rows = 1;
end $$;

-- Correct a reservation once the real cost is known (delta may be negative). Never goes below zero.
create or replace function adjust_llm_spend(p_delta_micro_usd bigint)
returns void
language plpgsql security definer set search_path = public as $$
declare v_day date := (now() at time zone 'utc')::date;
begin
  insert into llm_spend (day, micro_usd) values (v_day, 0) on conflict (day) do nothing;
  update llm_spend set micro_usd = greatest(0, micro_usd + p_delta_micro_usd) where day = v_day;
end $$;

revoke all on function hit_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function reserve_llm_spend(bigint, bigint) from public, anon, authenticated;
revoke all on function adjust_llm_spend(bigint) from public, anon, authenticated;
