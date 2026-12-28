-- ============================================================
-- REVENUE OPERATIONS (see REVENUE_OPERATIONS.md)
--
--   promotion_payments     one row per verified movement of money (ledger)
--   stripe_events          every Stripe event handled, so none counts twice
--   promotion_campaigns    + subscription detail, advertiser link, site sponsor
--   sales_prospects        CRM, with contact eligibility and opt-outs
--   ops_tokens/_audit_log  scoped, revocable access for Grok; no master keys
--
-- Additive and safe to re-run. Deletes nothing and sends nothing.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Campaigns
-- ------------------------------------------------------------
alter table public.promotion_campaigns
  add column if not exists stripe_customer_id       text,
  add column if not exists stripe_payment_intent_id text,
  -- What the subscription charged most recently, per month. MRR is the sum of these.
  add column if not exists monthly_price_pence      integer check (monthly_price_pence >= 0),
  add column if not exists cancel_at_period_end     boolean not null default false,
  add column if not exists current_period_end       timestamptz,
  add column if not exists subscription_started_on  date,
  add column if not exists cancelled_on             date,
  -- The Sunday this campaign is booked into the newsletter's single promotion slot.
  add column if not exists newsletter_issue_on      date check (extract(isodow from newsletter_issue_on) = 7),
  -- Unguessable key in the advertiser's private report link. Change it to revoke the link.
  add column if not exists advertiser_token         text not null default encode(extensions.gen_random_bytes(24), 'hex');

create unique index if not exists promotion_campaigns_advertiser_token_idx on public.promotion_campaigns (advertiser_token);
create index if not exists promotion_campaigns_payment_intent_idx on public.promotion_campaigns (stripe_payment_intent_id) where stripe_payment_intent_id is not null;

-- One promotion per issue, enforced by the database so it can't be double-booked.
create unique index if not exists promotion_campaigns_issue_idx on public.promotion_campaigns (newsletter_issue_on)
  where newsletter_issue_on is not null and status <> 'cancelled';

alter table public.promotion_campaigns drop constraint if exists promotion_campaigns_package_check;
alter table public.promotion_campaigns add constraint promotion_campaigns_package_check
  check (package in ('featured', 'newsletter', 'package', 'site_sponsor'));

alter table public.promotion_campaigns drop constraint if exists promotion_campaigns_payment_status_check;
alter table public.promotion_campaigns add constraint promotion_campaigns_payment_status_check
  check (payment_status in ('none', 'pending', 'invoiced', 'paid', 'failed', 'cancelled', 'waived', 'refunded', 'disputed'));

-- A site-wide sponsor can be a brand with no podcast listing.
alter table public.promotion_campaigns drop constraint if exists promotion_campaigns_runnable;
alter table public.promotion_campaigns add constraint promotion_campaigns_runnable check (
  status not in ('active', 'paused', 'completed')
  or ((podcast_id is not null or package = 'site_sponsor') and starts_on is not null and ends_on is not null));

-- ------------------------------------------------------------
-- 2. Payments ledger. Amounts are always positive; kind gives the direction.
-- ------------------------------------------------------------
create table if not exists public.promotion_payments (
  id                uuid primary key default uuid_generate_v4(),
  created_at        timestamptz not null default now(),
  campaign_id       uuid references public.promotion_campaigns(id) on delete restrict,
  -- Invoice, payment, refund or dispute id. Unique, so a redelivered event is ignored.
  external_id       text not null unique,
  source            text not null default 'stripe' check (source in ('stripe', 'manual')),
  kind              text not null check (kind in ('payment', 'refund', 'dispute', 'dispute_won')),
  billing           text not null check (billing in ('recurring', 'one_off')),
  product           text not null,
  amount_pence      integer not null check (amount_pence >= 0),
  currency          text not null default 'gbp',
  occurred_at       timestamptz not null,
  livemode          boolean not null,
  payment_intent_id text,
  note              text check (char_length(note) <= 500)
);
create index if not exists promotion_payments_campaign_idx on public.promotion_payments (campaign_id, occurred_at);
create index if not exists promotion_payments_occurred_idx on public.promotion_payments (occurred_at);
create index if not exists promotion_payments_intent_idx on public.promotion_payments (payment_intent_id) where payment_intent_id is not null;

create table if not exists public.stripe_events (
  event_id     text primary key,
  type         text not null,
  livemode     boolean not null,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  error        text
);

-- ------------------------------------------------------------
-- 3. Nothing runs without a verified payment. Enforced here so that no page,
--    script or token can bypass it.
-- ------------------------------------------------------------
create or replace function public.promotion_requires_payment()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status <> 'active' then return new; end if;
  if new.payment_status in ('refunded', 'disputed') then
    raise exception 'This campaign cannot run: its payment was refunded or is disputed';
  end if;
  if new.is_trial or new.payment_status = 'waived' then return new; end if;
  if not exists (
    select 1 from public.promotion_payments p
    where p.campaign_id = new.id and p.kind = 'payment' and p.amount_pence > 0 and (p.livemode or p.source = 'manual')
  ) then
    raise exception 'This campaign cannot run: no verified payment is recorded for it';
  end if;
  return new;
end $$;

drop trigger if exists promotion_campaigns_requires_payment on public.promotion_campaigns;
create trigger promotion_campaigns_requires_payment
  before insert or update on public.promotion_campaigns
  for each row execute procedure public.promotion_requires_payment();

-- ------------------------------------------------------------
-- 4. Newsletter: a site-wide sponsor callout beside the single promotion slot,
--    and one row per SendGrid event however often it is delivered.
-- ------------------------------------------------------------
alter table public.newsletters
  add column if not exists site_sponsor_ad_id uuid references public.ads(id) on delete set null,
  add column if not exists sending_started_at timestamptz;
alter table public.newsletter_events add column if not exists sg_event_id text;
create unique index if not exists newsletter_events_sg_event_idx on public.newsletter_events (sg_event_id);

-- Country only (two letters, from the hosting provider). Still no IP address or visitor id.
alter table public.affiliate_clicks add column if not exists country text check (country ~ '^[A-Z]{2}$');

-- ------------------------------------------------------------
-- 5. CRM
-- ------------------------------------------------------------
create table if not exists public.sales_prospects (
  id                    uuid primary key default uuid_generate_v4(),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  name                  text not null check (char_length(name) between 1 and 200),
  business_type         text not null default 'podcast' check (business_type in ('podcast', 'network', 'brand', 'publisher', 'agency', 'event', 'other')),
  website               text,
  country               text,
  contact_name          text,
  contact_email         text check (contact_email = lower(contact_email)),
  contact_source        text not null check (char_length(contact_source) between 1 and 300),
  proposed_package      text not null default 'not_sure' check (proposed_package in ('featured', 'newsletter', 'package', 'site_sponsor', 'free_listing', 'not_sure')),
  estimated_value_pence integer not null default 0 check (estimated_value_pence >= 0),
  stage                 text not null default 'new' check (stage in ('new', 'qualified', 'contacted', 'replied', 'proposal', 'won', 'lost')),
  next_follow_up_on     date,
  -- Why we may email them. 'not_assessed' blocks every email.
  contact_basis         text not null default 'not_assessed' check (contact_basis in ('not_assessed', 'inbound_enquiry', 'consent', 'corporate_address')),
  contact_basis_note    text check (char_length(contact_basis_note) <= 1000),
  unsubscribe_token     text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  enquiry_id            uuid unique references public.podcast_promotion_enquiries(id) on delete set null,
  campaign_id           uuid references public.promotion_campaigns(id) on delete set null,
  notes                 text check (char_length(notes) <= 5000)
);
create unique index if not exists sales_prospects_email_idx on public.sales_prospects (contact_email) where contact_email is not null and enquiry_id is null;
create index if not exists sales_prospects_stage_idx on public.sales_prospects (stage, next_follow_up_on);
drop trigger if exists sales_prospects_set_updated_at on public.sales_prospects;
create trigger sales_prospects_set_updated_at before update on public.sales_prospects
  for each row execute procedure public.set_updated_at();

create table if not exists public.sales_activities (
  id          uuid primary key default uuid_generate_v4(),
  created_at  timestamptz not null default now(),
  prospect_id uuid not null references public.sales_prospects(id) on delete cascade,
  type        text not null check (type in ('note', 'email_sent', 'email_received', 'call', 'message', 'stage_change')),
  summary     text not null check (char_length(summary) between 1 and 5000),
  actor       text not null
);
create index if not exists sales_activities_prospect_idx on public.sales_activities (prospect_id, created_at desc);
create index if not exists sales_activities_type_idx on public.sales_activities (type, created_at);

-- Anyone here is never sent a sales email, whatever their record says.
create table if not exists public.contact_suppressions (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now(),
  reason     text not null check (reason in ('opted_out', 'complaint', 'bounced', 'manual')),
  source     text not null
);

-- ------------------------------------------------------------
-- 6. Things that must be sent once
-- ------------------------------------------------------------
create table if not exists public.report_deliveries (
  report_key text primary key,           -- 'weekly:2026-12-21', 'advertiser:<campaign>:2026-12', 'link:<campaign>'
  created_at timestamptz not null default now(),
  sent_at    timestamptz
);

-- ------------------------------------------------------------
-- 7. Scoped access for Grok. Only a SHA-256 hash of each token is stored.
-- ------------------------------------------------------------
create table if not exists public.ops_tokens (
  id           uuid primary key default uuid_generate_v4(),
  created_at   timestamptz not null default now(),
  name         text not null check (char_length(name) between 1 and 80),
  token_hash   text not null unique,
  scopes       text[] not null,
  expires_at   timestamptz not null,
  last_used_at timestamptz,
  revoked_at   timestamptz
);
create table if not exists public.ops_audit_log (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor      text not null,
  action     text not null,
  target     text,
  detail     jsonb not null default '{}'::jsonb
);
create index if not exists ops_audit_log_created_idx on public.ops_audit_log (created_at desc);

-- ------------------------------------------------------------
-- 8. Server and admins only
-- ------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['promotion_payments', 'stripe_events', 'sales_prospects', 'sales_activities',
                           'contact_suppressions', 'report_deliveries', 'ops_tokens', 'ops_audit_log']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- ------------------------------------------------------------
-- 9. Bring existing paid-interest enquiries into the CRM. They contacted us, so
--    replying is allowed; free listings are not sales leads.
-- ------------------------------------------------------------
insert into public.sales_prospects (name, website, contact_name, contact_email, contact_source, proposed_package,
  estimated_value_pence, stage, contact_basis, contact_basis_note, enquiry_id, created_at)
select left(e.podcast_name, 200), e.podcast_website, e.name, lower(e.email), 'Website enquiry form', e.package_interest,
  case e.package_interest when 'featured' then 4900 when 'newsletter' then 7500 when 'package' then 14900 when 'site_sponsor' then 25000 else 0 end,
  case e.status when 'new' then 'new' when 'contacted' then 'contacted' when 'quoted' then 'proposal' when 'won' then 'won' when 'completed' then 'won' else 'lost' end,
  'inbound_enquiry', 'Contacted us through the website', e.id, e.created_at
from public.podcast_promotion_enquiries e
where e.package_interest <> 'free_listing'
on conflict (enquiry_id) do nothing;

notify pgrst, 'reload schema';
