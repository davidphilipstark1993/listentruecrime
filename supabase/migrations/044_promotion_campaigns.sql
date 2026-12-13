-- ============================================================
-- PROMOTION CAMPAIGNS (fulfilment for /promote-your-podcast)
-- One admin-only record per agreed (or offered) promotion, tied to the
-- enquiry it came from and the podcast listing it promotes.
--
-- Deliberately reuses what already exists instead of duplicating it:
--   enquiry / lead   -> podcast_promotion_enquiries (012)
--   placements       -> ads, linked by the new ads.campaign_id (025)
--   reporting events -> ad_events, deduped and anonymous (025)
--   newsletter slot  -> newsletters.sponsor_ad_id, one per issue (007)
--
-- Nothing here bills, emails, publishes or changes an editorial score.
-- Safe to re-run. Additive, except that the public read policy on ads is
-- narrowed so campaign adverts are never readable with the public key.
-- ============================================================

create table if not exists public.promotion_campaigns (
  id                  uuid primary key default uuid_generate_v4(),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  name                text not null check (char_length(name) between 1 and 200),
  enquiry_id          uuid not null references public.podcast_promotion_enquiries(id) on delete restrict,
  -- Null until the podcast has a listing; required before a campaign can run
  podcast_id          uuid references public.podcasts(id) on delete restrict,
  package             text not null check (package in ('featured', 'newsletter', 'package')),
  status              text not null default 'draft'
                      check (status in ('draft', 'offer_sent', 'agreed', 'active', 'paused', 'completed', 'cancelled')),
  -- Agreed dates, UK time, both inclusive. 'active' only shows between them.
  starts_on           date,
  ends_on             date,
  -- When the podcast owner accepted. Entered by hand, never inferred.
  accepted_on         date,
  is_trial            boolean not null default false,
  agreed_price_pence  integer check (agreed_price_pence >= 0),
  -- A record of what the owner said. Nothing renews by itself.
  renewal_consent     text not null default 'not_asked' check (renewal_consent in ('not_asked', 'given', 'declined')),
  renewal_consent_on  date,
  payment_status      text not null default 'none' check (payment_status in ('none', 'invoiced', 'paid', 'waived')),
  payment_reference   text check (char_length(payment_reference) <= 200),
  admin_notes         text check (char_length(admin_notes) <= 5000),
  constraint promotion_campaigns_dates check (ends_on >= starts_on),
  constraint promotion_campaigns_accepted check (
    status not in ('agreed', 'active', 'paused', 'completed') or accepted_on is not null),
  constraint promotion_campaigns_runnable check (
    status not in ('active', 'paused', 'completed')
    or (podcast_id is not null and starts_on is not null and ends_on is not null)),
  constraint promotion_campaigns_renewal check (renewal_consent <> 'given' or renewal_consent_on is not null),
  constraint promotion_campaigns_payment check (payment_status not in ('invoiced', 'paid') or payment_reference is not null)
);

create index if not exists promotion_campaigns_enquiry_idx on public.promotion_campaigns (enquiry_id);
create index if not exists promotion_campaigns_podcast_idx on public.promotion_campaigns (podcast_id);

drop trigger if exists promotion_campaigns_set_updated_at on public.promotion_campaigns;
create trigger promotion_campaigns_set_updated_at
  before update on public.promotion_campaigns
  for each row execute procedure public.set_updated_at();

alter table public.promotion_campaigns enable row level security;
revoke all on public.promotion_campaigns from anon;

drop policy if exists "Admins can do everything on promotion_campaigns" on public.promotion_campaigns;
create policy "Admins can do everything on promotion_campaigns"
  on public.promotion_campaigns for all
  using (exists (select 1 from public.profiles where id = auth.uid() and is_admin = true))
  with check (exists (select 1 from public.profiles where id = auth.uid() and is_admin = true));

-- ------------------------------------------------------------
-- Placements: an advert that belongs to a campaign. Null = house advert.
-- ------------------------------------------------------------
alter table public.ads
  add column if not exists campaign_id uuid references public.promotion_campaigns(id) on delete restrict;
create index if not exists ads_campaign_idx on public.ads (campaign_id) where campaign_id is not null;

-- The site renders adverts with the service role, after checking the
-- campaign's status and dates. The public key must not see campaign adverts.
drop policy if exists "Public can read live ads" on public.ads;
create policy "Public can read live ads"
  on public.ads for select
  using (
    campaign_id is null
    and is_active
    and archived_at is null
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
  );

-- ------------------------------------------------------------
-- Newsletter: at most one sponsored slot per issue. Set by an admin, and
-- only ever sent through the existing approve-for-sending step.
-- ------------------------------------------------------------
alter table public.newsletters
  add column if not exists sponsor_ad_id uuid references public.ads(id) on delete set null;

-- ------------------------------------------------------------
-- Campaign report: daily totals per advert and placement, in UK time.
-- Counts only, no visitor data. Service role only.
-- ------------------------------------------------------------
create or replace function public.promotion_campaign_daily(p_campaign_id uuid, p_from date, p_to date)
returns table (day date, ad_id uuid, placement text, impressions bigint, clicks bigint)
language sql stable security invoker as $$
  select (e.created_at at time zone 'Europe/London')::date,
         e.ad_id,
         e.placement,
         count(*) filter (where e.event_type = 'impression'),
         count(*) filter (where e.event_type = 'click')
  from public.ad_events e
  join public.ads a on a.id = e.ad_id
  where a.campaign_id = p_campaign_id
    and e.created_at >= (p_from::timestamp at time zone 'Europe/London')
    and e.created_at < ((p_to + 1)::timestamp at time zone 'Europe/London')
  group by 1, 2, 3
  order by 1, 3
$$;

revoke execute on function public.promotion_campaign_daily(uuid, date, date) from public, anon, authenticated;
grant execute on function public.promotion_campaign_daily(uuid, date, date) to service_role;

-- ------------------------------------------------------------
-- Faded Ink: the enquiry already exists (11 Dec 2026), so this only adds the
-- campaign record, at "offer sent". No dates, acceptance, trial or payment
-- are recorded because none are known. Runs once.
-- ------------------------------------------------------------
with lead as (
  select id from public.podcast_promotion_enquiries
  where lower(trim(podcast_name)) = 'faded ink'
  order by created_at desc
  limit 1
)
insert into public.promotion_campaigns (name, enquiry_id, package, status, admin_notes)
select 'Faded Ink', lead.id, 'featured', 'offer_sent',
       'Offer sent, awaiting a reply. Not accepted, not invoiced, not paid, nothing running. The podcast has no listing yet, and needs one before a campaign can start.'
from lead
where not exists (select 1 from public.promotion_campaigns where lower(trim(name)) = 'faded ink');

-- Keep the enquiry list in step ('quoted' = offer sent)
update public.podcast_promotion_enquiries
set status = 'quoted'
where lower(trim(podcast_name)) = 'faded ink' and status = 'new';

-- Make the new columns visible to the API straight away
notify pgrst, 'reload schema';
