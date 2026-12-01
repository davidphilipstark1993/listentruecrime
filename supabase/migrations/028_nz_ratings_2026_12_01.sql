-- ============================================================
-- 028: set provisional 7.0 ratings on the eight NZ podcasts
--      added by migration 026 (1 Dec 2026)
--
-- David decided: all eight NZ profiles get rating 7.0, provisional,
-- and he will change them manually later. quick_verdict is left
-- NULL on purpose — David will set the verdict labels in
-- Admin -> Podcasts.
--
-- Apply AFTER 026 to take effect. Safe if run before 026: the
-- UPDATE matches no rows, updates nothing, and can simply be
-- re-run after 026 is applied. Nothing is deleted.
--
-- Apply: GitHub -> Actions -> "Apply Supabase migration" -> Run workflow
--        -> file: 028_nz_ratings_2026_12_01.sql
-- ============================================================

update public.podcasts
set rating = 7.0,
    rating_is_provisional = true
where slug in ('guilt','crimes-nz','the-commune','gone-fishing',
               'the-trial-stuff','the-lost-rnz','the-lost-boy-stuff',
               'chasing-ghosts');

-- Show the result.
select slug, title, rating, rating_is_provisional, quick_verdict
from public.podcasts
where slug in ('guilt','crimes-nz','the-commune','gone-fishing',
               'the-trial-stuff','the-lost-rnz','the-lost-boy-stuff',
               'chasing-ghosts')
order by slug;
