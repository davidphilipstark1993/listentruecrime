-- ============================================================
-- SELF-SERVE PROMOTION CHECKOUT (/promote-your-podcast "Book & Pay Now")
--
-- Extends promotion_campaigns (044) so a booking can be paid through Stripe
-- Checkout. Every self-serve booking still gets a podcast_promotion_enquiries
-- row (012) as its lead record, so the admin and campaign rules keep working.
--
--   status          + 'pending_payment'  checkout started, not paid
--                   + 'booked'           paid; an admin still sets dates and runs it
--   payment_status  + 'pending'          checkout started
--                   + 'failed'           a renewal invoice failed
--                   + 'cancelled'        the Featured subscription ended
--
-- Nothing here takes payment or emails anyone. Additive and safe to re-run.
-- ============================================================

alter table public.promotion_campaigns
  add column if not exists stripe_checkout_session_id text,
  add column if not exists stripe_subscription_id     text,
  add column if not exists requested_start_on         date;

create unique index if not exists promotion_campaigns_checkout_session_idx
  on public.promotion_campaigns (stripe_checkout_session_id) where stripe_checkout_session_id is not null;
create index if not exists promotion_campaigns_subscription_idx
  on public.promotion_campaigns (stripe_subscription_id) where stripe_subscription_id is not null;

alter table public.promotion_campaigns drop constraint if exists promotion_campaigns_status_check;
alter table public.promotion_campaigns add constraint promotion_campaigns_status_check
  check (status in ('draft', 'pending_payment', 'offer_sent', 'booked', 'agreed', 'active', 'paused', 'completed', 'cancelled'));

alter table public.promotion_campaigns drop constraint if exists promotion_campaigns_payment_status_check;
alter table public.promotion_campaigns add constraint promotion_campaigns_payment_status_check
  check (payment_status in ('none', 'pending', 'invoiced', 'paid', 'failed', 'cancelled', 'waived'));

notify pgrst, 'reload schema';
