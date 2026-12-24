-- Adds the Site-Wide Sponsor tier to the enquiry form's "package_interest".
-- Widens the check constraint only: every existing value stays valid. Safe to re-run.
--
-- Until this is applied, /api/promotion-enquiries saves a site_sponsor enquiry
-- as 'not_sure' with "[Site-Wide Sponsor]" at the start of the message, so no
-- lead is lost either way.

alter table public.podcast_promotion_enquiries
  drop constraint if exists podcast_promotion_enquiries_package_interest_check;

alter table public.podcast_promotion_enquiries
  add constraint podcast_promotion_enquiries_package_interest_check
  check (package_interest in ('featured', 'newsletter', 'package', 'site_sponsor', 'free_listing', 'not_sure'));
