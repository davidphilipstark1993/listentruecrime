-- ============================================================
-- AFFILIATE EARNINGS: IMPORTED AMAZON ASSOCIATES REPORTS
--
-- affiliate_earnings stores rows imported from the official Amazon
-- Associates earnings/order reports (CSV download from Associates
-- Central), uploaded in /admin/affiliates. These are ACTUALS as
-- reported by Amazon — the site never estimates commissions and
-- never presents an estimate as earnings.
--
-- One row per report line: a day, marketplace and tracking ID,
-- optionally broken down by product (ASIN / title) when the report
-- includes it. dedupe_key is computed by the importer from the
-- natural key (report_date, marketplace, tracking_id, asin,
-- product_title, currency) and is unique, so re-importing the same
-- file updates rows in place instead of double-counting, and a
-- restated report from Amazon replaces the earlier figures.
--
-- Apply in the Supabase SQL editor (or `supabase db push`) from
-- Daveo's laptop. Until it is applied, /admin/affiliates shows a
-- banner in the earnings section and the import is refused with a
-- clear message; nothing else is affected.
-- ============================================================

create table public.affiliate_earnings (
  id              uuid primary key default uuid_generate_v4(),
  report_date     date not null,
  marketplace     text not null default 'uk'
                    check (marketplace in ('uk', 'us', 'ca', 'au', 'ie')),
  tracking_id     text,
  asin            text,
  product_title   text,
  clicks          integer not null default 0,
  ordered_items   integer not null default 0,
  shipped_items   integer not null default 0,
  -- Product revenue and advertising-fee earnings exactly as the
  -- Amazon report states them, in `currency`. Never calculated here.
  revenue         numeric(12, 2) not null default 0,
  earnings        numeric(12, 2) not null default 0,
  currency        text not null default 'GBP',
  source_filename text,
  imported_at     timestamptz not null default now(),
  dedupe_key      text not null unique
);

create index affiliate_earnings_date_idx
  on public.affiliate_earnings (report_date desc, marketplace);

create index affiliate_earnings_tracking_idx
  on public.affiliate_earnings (tracking_id, report_date desc);

alter table public.affiliate_earnings enable row level security;

create policy "Admins can do everything on affiliate_earnings"
  on public.affiliate_earnings for all using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );
