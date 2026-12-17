-- ============================================================
-- 049: Campaign tags (UTM) on newsletter signups
--
-- Adds three nullable columns. No existing row or column is changed, so
-- current subscribers keep NULL here ("not recorded").
-- Written only when a new signup is inserted (/api/newsletter).
-- Safe to run more than once.
-- ============================================================

alter table public.newsletter_subscribers
  add column if not exists utm_source   text,
  add column if not exists utm_medium   text,
  add column if not exists utm_campaign text;

comment on column public.newsletter_subscribers.utm_source   is 'utm_source of the visit that signed up; NULL = none or not recorded';
comment on column public.newsletter_subscribers.utm_medium   is 'utm_medium of the visit that signed up; NULL = none or not recorded';
comment on column public.newsletter_subscribers.utm_campaign is 'utm_campaign of the visit that signed up; NULL = none or not recorded';

-- Make the API see the new columns straight away.
notify pgrst, 'reload schema';
