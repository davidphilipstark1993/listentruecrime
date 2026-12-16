-- ============================================================
-- 048: The Compendium website URL (Kyle Risi, 16 Dec 2026)
--
-- File name: 048_the_compendium_website_2026_12_16.sql
-- Place in: supabase/migrations/
--
-- Kyle reported the show's website missing from the listing.
-- Migration 045 already stored website_url, but the profile
-- page never rendered it; the accompanying code change adds
-- a Website button beside the listening links for every show
-- with a website_url. This migration is belt-and-braces: it
-- sets the exact URL Kyle supplied (with trailing slash).
-- Idempotent: safe to run more than once; updates one row.
-- ============================================================

update public.podcasts
set website_url = 'https://thecompendiumpodcast.com/'
where slug = 'the-compendium'
  and website_url is distinct from 'https://thecompendiumpodcast.com/';
