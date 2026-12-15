-- 046: advertising eligibility register + podcast feed facts (14 Dec 2026)
--
-- ad_eligibility  one row per public page that has been assessed for Google ads.
--                 A page with no row is "pending review" and never loads ad code.
--                 See ADSENSE_COMPLIANCE.md and lib/adsense/eligibility.ts.
-- podcast_feed_facts  facts read from a show's own RSS feed / Apple listing, with
--                 the date they were read, so pages can cite them instead of guessing.
--
-- Both tables are service-role only: RLS is on with no policies, so the anon key
-- can neither read nor write them. Safe to re-run.

create table if not exists public.ad_eligibility (
  path            text primary key,
  page_type       text not null,
  title           text,
  status          text not null default 'pending'
                  check (status in ('eligible','restricted','ineligible','pending')),
  reasons         text[] not null default '{}',
  content_hash    text,
  word_count      integer,
  assessed_at     timestamptz not null default now(),
  override_status text check (override_status in ('eligible','restricted','ineligible','pending')),
  override_reason text,
  override_by     text,
  override_at     timestamptz,
  constraint ad_eligibility_override_has_reason
    check (override_status is null or length(trim(coalesce(override_reason,''))) > 0)
);
create index if not exists ad_eligibility_status_idx on public.ad_eligibility (status);
create index if not exists ad_eligibility_type_idx on public.ad_eligibility (page_type);
alter table public.ad_eligibility enable row level security;
revoke all on public.ad_eligibility from anon, authenticated;
grant all on public.ad_eligibility to service_role;

create table if not exists public.podcast_feed_facts (
  podcast_id       uuid primary key references public.podcasts(id) on delete cascade,
  apple_id         bigint,
  apple_url        text,
  feed_url         text,
  match_basis      text[] not null default '{}',
  feed_title       text,
  publisher        text,
  episode_count    integer,
  first_episode_on date,
  latest_episode_on date,
  median_minutes   integer,
  short_minutes    integer,
  long_minutes     integer,
  episodes_last_90 integer,
  season_count     integer,
  is_explicit      boolean,
  recent_episodes  jsonb not null default '[]',
  first_episode_title text,
  copied_fields    text[] not null default '{}',
  checked_on       date not null default current_date
);
alter table public.podcast_feed_facts enable row level security;
revoke all on public.podcast_feed_facts from anon, authenticated;
grant all on public.podcast_feed_facts to service_role;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- Community scores must come from the community. On 14 Dec 2026, 532 of 563 ratings
-- had been added in bulk by an admin account and were being published as listener
-- ratings. They are kept, but no longer counted. The view keeps the same columns and
-- a plain WHERE on its own table, so PostgREST can still trace the podcasts embed
-- (a UNION rebuild broke that once: see migration 015).
-- Undo: update public.ratings set counts_publicly = true;
-- ---------------------------------------------------------------------------
alter table public.ratings add column if not exists counts_publicly boolean not null default true;

update public.ratings r set counts_publicly = false
from public.profiles p
where p.id = r.user_id and p.is_admin and r.counts_publicly;

create or replace function public.ratings_exclude_admins() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null and exists (select 1 from public.profiles where id = new.user_id and is_admin) then
    new.counts_publicly := false;
  end if;
  return new;
end $$;
drop trigger if exists ratings_exclude_admins on public.ratings;
create trigger ratings_exclude_admins before insert or update on public.ratings
  for each row execute function public.ratings_exclude_admins();

create or replace view public.podcast_rating_stats as
select
  podcast_id,
  count(*)::integer                              as rating_count,
  round(avg(storytelling_score)::numeric, 1)     as avg_storytelling,
  round(avg(research_score)::numeric, 1)         as avg_research,
  round(avg(host_quality_score)::numeric, 1)     as avg_host_quality,
  round(avg(production_score)::numeric, 1)       as avg_production,
  round(avg(binge_factor_score)::numeric, 1)     as avg_binge_factor,
  round(avg(factual_accuracy_score)::numeric, 1) as avg_factual_accuracy,
  round(avg(overall_score)::numeric, 1)          as avg_overall
from public.ratings
where counts_publicly = true
group by podcast_id;

notify pgrst, 'reload schema';
