-- ============================================================
-- AFFILIATE MARKETPLACE LINKS + FEATURED / AVAILABILITY FLAGS
-- Per-marketplace Amazon Associates URLs for a product (the UK
-- affiliate_url on affiliate_products stays as the default). Only
-- tracking IDs copied from Associates Central are ever stored —
-- nothing here generates or invents one.
--
-- Marketplaces: 'uk' | 'us' | 'ca' | 'au' | 'ie'. New Zealand and
-- South Africa have no Associates programme; their visitors are
-- served the AU (NZ) or UK/US (ZA) link — see AFFILIATES.md.
--
-- Apply in the Supabase SQL editor (or `supabase db push`).
-- The site reads these tables server-side with the service role
-- and fails soft when they are absent, so the code can deploy
-- before this migration is applied.
-- ============================================================

create table public.affiliate_product_links (
  id            uuid primary key default uuid_generate_v4(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  product_id    uuid not null references public.affiliate_products(id) on delete cascade,
  -- 'uk' | 'us' | 'ca' | 'au' | 'ie'
  marketplace   text not null check (marketplace in ('uk', 'us', 'ca', 'au', 'ie')),
  -- Full URL carrying that marketplace's Associates tracking tag,
  -- exactly as supplied by Associates Central.
  affiliate_url text not null,
  -- The tracking ID from the URL's tag= parameter, copied from
  -- Associates Central. Stored for the missing-tag report and for
  -- matching clicks to programmes; never invented.
  tracking_id   text not null,
  -- One marketplace per product is the fallback when the visitor's
  -- marketplace has no link (normally the UK link).
  is_default    boolean not null default false,
  unique (product_id, marketplace)
);

create index affiliate_product_links_product_idx on public.affiliate_product_links (product_id);

create trigger affiliate_product_links_set_updated_at
  before update on public.affiliate_product_links
  for each row execute procedure public.set_updated_at();

alter table public.affiliate_products
  add column is_featured boolean not null default false,
  add column last_verified_at timestamptz,
  add column availability_status text not null default 'unverified'
    check (availability_status in ('unverified', 'available', 'unavailable', 'discontinued'));

-- RLS: same pattern as affiliate_products — the site reads these
-- server-side with the service role; admins get full access through
-- the normal client.
alter table public.affiliate_product_links enable row level security;

create policy "Admins can do everything on affiliate_product_links"
  on public.affiliate_product_links for all using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );
