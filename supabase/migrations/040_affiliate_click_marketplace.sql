-- ============================================================
-- AFFILIATE CLICKS: MARKETPLACE DIMENSION + AVAILABILITY CHECKS
-- + MISSING-TRACKING-TAG VIEW
--
-- affiliate_clicks.marketplace records which marketplace link was
-- clicked ('uk' | 'us' | 'ca' | 'au' | 'ie'). It is nullable so
-- clicks recorded before this migration stay valid, and so a
-- missing migration can never break click logging.
--
-- affiliate_product_checks is the history of manual availability
-- checks: a plain HTTP HEAD request to the product URL (no body is
-- ever read — no scraping), plus a human-confirmed availability
-- status set in /admin/affiliates.
--
-- affiliate_products_missing_tag lists live products whose default
-- affiliate URL carries no tracking tag, for the admin alert list.
-- Per-marketplace links are checked the same way in admin code.
--
-- Apply in the Supabase SQL editor (or `supabase db push`).
-- ============================================================

alter table public.affiliate_clicks
  add column marketplace text
    check (marketplace is null or marketplace in ('uk', 'us', 'ca', 'au', 'ie'));

create index affiliate_clicks_marketplace_idx on public.affiliate_clicks (marketplace, created_at desc);

create table public.affiliate_product_checks (
  id           uuid primary key default uuid_generate_v4(),
  checked_at   timestamptz not null default now(),
  product_id   uuid not null references public.affiliate_products(id) on delete cascade,
  marketplace  text not null check (marketplace in ('uk', 'us', 'ca', 'au', 'ie')),
  http_status  integer,
  available    boolean not null default false,
  -- 'admin' (manual check from /admin/affiliates) or 'api' (a future
  -- programme API check). Never a scraper.
  checked_by   text not null default 'admin' check (checked_by in ('admin', 'api')),
  note         text
);

create index affiliate_product_checks_product_idx on public.affiliate_product_checks (product_id, checked_at desc);

alter table public.affiliate_product_checks enable row level security;

create policy "Admins can do everything on affiliate_product_checks"
  on public.affiliate_product_checks for all using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

-- Live products with no tracking tag in their default affiliate URL.
-- security_invoker so the view respects affiliate_products' admin-only
-- RLS (same pattern as affiliate_product_click_stats).
create view public.affiliate_products_missing_tag
with (security_invoker = true) as
select
  id,
  slug,
  title,
  provider,
  affiliate_url
from public.affiliate_products
where active = true
  and (affiliate_url is null or affiliate_url not like '%tag=%');
