-- ============================================================
-- GROWTH REPORTING (/admin/growth) — see GROWTH_REPORTING.md
--
-- Aggregates only: no email addresses, order details or visitor
-- identifiers are ever written here. Written by the daily GitHub
-- Action with the service role; admins get SELECT and nothing else.
-- Every table has a natural primary key, so syncs upsert in place.
-- Additive and safe to re-run.
-- ============================================================

-- One row per source: health, freshness and the latest structured detail.
create table if not exists public.growth_sources (
  source           text primary key,
  status           text not null check (status in ('ok', 'partial', 'failed', 'not_configured', 'unavailable')),
  last_attempt_at  timestamptz not null,
  last_success_at  timestamptz,           -- only moves on a successful sync
  data_from        date,
  data_through     date,                  -- last complete reporting day held
  error_kind       text,
  error            text,                  -- redacted before storage
  warnings         text[] not null default '{}',
  detail           jsonb not null default '{}'::jsonb,
  alerted_key      text,
  alerted_at       timestamptz
);

-- One number per source/metric/day/dimension. dimension '' is the day's total;
-- a missing total row means "not known", never zero.
create table if not exists public.growth_daily (
  source     text not null,
  metric     text not null,
  date       date not null,
  dimension  text not null default '',
  value      numeric not null,
  synced_at  timestamptz not null,
  primary key (source, metric, date, dimension)
);
create index if not exists growth_daily_source_date_idx on public.growth_daily (source, date);

-- Search Console top lists per reporting window ('7d', '28d_prev', 'week:2026-12-07'…).
create table if not exists public.growth_breakdowns (
  source        text not null,
  window_key    text not null,
  dimension     text not null,
  key           text not null,
  period_start  date not null,
  period_end    date not null,
  clicks        numeric not null,
  impressions   numeric not null,
  position      numeric not null,
  synced_at     timestamptz not null,
  primary key (source, window_key, dimension, key)
);

-- Latest URL Inspection result per sampled URL.
create table if not exists public.growth_url_inspections (
  url               text primary key,
  inspected_at      timestamptz not null,
  verdict           text,
  coverage_state    text,
  indexing_state    text,
  robots_state      text,
  page_fetch_state  text,
  google_canonical  text,
  user_canonical    text,
  last_crawl_at     timestamptz
);

-- One aggregate per UK week (Monday start), updated in place.
create table if not exists public.growth_weekly (
  week_start   date primary key check (extract(isodow from week_start) = 1),
  week_end     date not null,
  status       text not null check (status in ('provisional', 'complete')),
  payload      jsonb not null,
  computed_at  timestamptz not null
);

create table if not exists public.growth_runs (
  run_key      text primary key,
  started_at   timestamptz not null,
  finished_at  timestamptz,
  status       text not null check (status in ('running', 'ok', 'partial', 'failed')),
  results      jsonb not null default '{}'::jsonb
);

do $$
declare t text;
begin
  foreach t in array array['growth_sources', 'growth_daily', 'growth_breakdowns',
                           'growth_url_inspections', 'growth_weekly', 'growth_runs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('drop policy if exists "Admins can read %s" on public.%I', t, t);
    execute format(
      'create policy "Admins can read %s" on public.%I for select to authenticated using (
         exists (select 1 from public.profiles where id = auth.uid() and is_admin = true))', t, t);
  end loop;
end $$;

notify pgrst, 'reload schema';
