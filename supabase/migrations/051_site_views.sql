-- ============================================================
-- FIRST-PARTY PAGEVIEW COUNTS -> growth_daily (043)
--
-- GA4 only runs after consent in the UK/EEA, so most traffic is invisible to
-- it. /api/analytics/pageview counts each page load here instead: one counter
-- for the site total (dimension '') and one per page path. Counts only. No
-- cookie, IP address, user agent or visitor identifier is read into or
-- stored by anything in this migration.
--
--   source 'site_views', metric 'pageviews', date = UK calendar day
--
-- Both functions are SECURITY INVOKER, so row-level security still applies:
--   record_pageview      service role only (called by the server route)
--   site_views_top_pages admins only, through growth_daily's existing policy
-- Additive and safe to re-run.
-- ============================================================

create or replace function public.record_pageview(p_path text)
returns void
language sql
security invoker
set search_path = public
as $$
  insert into public.growth_daily (source, metric, date, dimension, value, synced_at)
  select 'site_views', 'pageviews', (now() at time zone 'Europe/London')::date, d, 1, now()
  from unnest(array['', p_path]) as d
  -- One atomic statement: concurrent views of the same page never lose a count.
  on conflict (source, metric, date, dimension)
  do update set value = public.growth_daily.value + 1, synced_at = excluded.synced_at
$$;

revoke execute on function public.record_pageview(text) from public, anon, authenticated;
grant execute on function public.record_pageview(text) to service_role;

-- Top pages for a date range, summed in the database so the admin page never
-- has to download one row per page per day.
create or replace function public.site_views_top_pages(p_from date, p_to date, p_limit integer default 20)
returns table (page_path text, pageviews numeric)
language sql
stable
security invoker
set search_path = public
as $$
  select dimension, sum(value)
  from public.growth_daily
  where source = 'site_views' and metric = 'pageviews' and dimension <> ''
    and date between p_from and p_to
  group by dimension
  order by 2 desc, 1
  limit least(greatest(p_limit, 1), 100)
$$;

revoke execute on function public.site_views_top_pages(date, date, integer) from public, anon;
grant execute on function public.site_views_top_pages(date, date, integer) to authenticated, service_role;

notify pgrst, 'reload schema';
