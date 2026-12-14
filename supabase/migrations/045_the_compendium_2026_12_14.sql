-- ============================================================
-- 045: add The Compendium: An Assembly of Fascinating Things
--      Submitted 13 Dec 2026 via Admin -> Promotion enquiries
--      (free listing only, as soon as possible);
--      Kyle Risi, thecompendiumpod@gmail.com
--
-- File name: 045_the_compendium_2026_12_14.sql
-- Place in: supabase/migrations/
--
-- Pattern: follows 033_ash_and_june_after_dark_2026_12_06.sql
-- exactly — one WITH new_rows (...) VALUES block, insert-select
-- into public.podcasts, idempotency guard: skip a row if its
-- slug, or a podcast with the same title (ignoring case and
-- punctuation), already exists. Insert-only; nothing existing
-- is updated or deleted.
--
-- Sources, all verified 14 Dec 2026 (not from the hosts alone):
--   * Promotion enquiry 13 Dec 2026 (Admin -> Promotion
--     enquiries, status new): weekly British comedy true crime
--     and strange history, hosted by Kyle Risi and Adam Cox,
--     standalone researched stories, new every Tuesday.
--   * Not already listed: listentruecrime.com/podcasts/
--     the-compendium and the full-title slug both 404.
--   * Apple Podcasts via iTunes lookup: id 1676817109, name
--     and artist (Kyle Risi & Adam Cox) match, feedUrl
--     https://feeds.simplecast.com/Sci7Fqgp, artworkUrl600,
--     genres include True Crime, trackCount 167.
--   * RSS feed fetched and parsed: 158 episodes in feed,
--     first 27 Mar 2023, latest 8 Dec 2026, last six all
--     Tuesdays — weekly Tuesday cadence since 2023 confirmed.
--     Recent durations 69-93 min, average about 80 min.
--     Episode count stated as '150+ episodes' (feed 158,
--     Apple 167; hosts said around 180).
--   * Spotify show https://open.spotify.com/show/30Hh0xbotgbIyCL5tJE4zJ
--     found via Spotify search, title and hosts match.
--   * Website: https://thecompendiumpodcast.com (RSS <link>).
--   * Feed language en-gb; British show per submission, so
--     country 'GB' / 'United Kingdom'.
--
-- Not used: the submission's "1M+ downloads" and "featured by
-- Rolling Stone" claims were not verified from a reliable
-- source, so they are left out of the profile copy.
--
-- Decided (standing pattern for free-listing installs):
--   * rating 7 provisional, quick_verdict NULL — left for
--     Daveo to set later in Admin after listening.
--   * best_episode_to_start NULL — none chosen by the hosts;
--     Daveo or Kyle can set one in Admin.
--   * host_bio and producer NULL — not supplied or verified.
--   * case_types are editorial suggestions from the episode
--     subjects, using ONLY values from the Admin form's
--     CASE_TYPES_LIST (no comedy value exists; comedy is in
--     the description). Daveo to confirm or change in Admin.
--
-- Apply: PR -> merge -> Claude Code in terminal applies only
-- 045 in one transaction, verifies the slug, checks the live
-- page returns 200. Do NOT re-apply earlier migrations.
-- Then: mark the promotion enquiry completed in Admin and
-- send the you're-live email to thecompendiumpod@gmail.com.
-- ============================================================

with new_rows (title, slug, short_description, description, country, country_name,
               case_types, format_type, host_style, host_name, host_bio, producer,
               episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, spotify_url, rss_url, website_url, image_url) as (
  values
  ('The Compendium: An Assembly of Fascinating Things', 'the-compendium',
   'British comedy true crime and strange history — one thoroughly researched standalone story each week, told to a co-host hearing it for the first time.',
   'The Compendium: An Assembly of Fascinating Things is a weekly British comedy true crime and strange history podcast hosted by Kyle Risi and Adam Cox. Each episode is one complete, thoroughly researched standalone story — infamous crimes, cults, serial killers, heists, scams, unsolved mysteries, disasters and remarkable people — told with humour to a co-host hearing it for the first time. Running since 2023 with new episodes every Tuesday, it is true crime, weird history and incredible people: strange true stories to impress your friends at any social gathering.',
   'GB', 'United Kingdom',
   array['Serial Killer','Cold Case','Fraud','Historical Crime'], 'Episodic', 'Dual Host',
   'Kyle Risi and Adam Cox', null, null,
   '150+ episodes', 'About 80 min', null,
   'https://podcasts.apple.com/us/podcast/the-compendium-an-assembly-of-fascinating-things/id1676817109', 1676817109,
   'https://open.spotify.com/show/30Hh0xbotgbIyCL5tJE4zJ',
   'https://feeds.simplecast.com/Sci7Fqgp',
   'https://thecompendiumpodcast.com',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/f7/d8/1e/f7d81eba-bb1e-f527-ee06-5e9fa5b421e7/mza_18286841074544777123.jpg/600x600bb.jpg')
)
insert into public.podcasts
  (title, slug, short_description, description, country, country_name, case_types, format_type,
   host_style, host_name, host_bio, producer, episode_count, episode_length, best_episode_to_start,
   platforms, platform_urls, apple_collection_id, rss_url, website_url,
   image_url, rating, rating_is_provisional, quick_verdict, is_published, is_featured)
select
  r.title, r.slug, r.short_description, r.description, r.country, r.country_name, r.case_types, r.format_type,
  r.host_style, r.host_name, r.host_bio, r.producer, r.episode_count, r.episode_length, r.best_episode_to_start,
  case when r.spotify_url is null
       then array['Apple Podcasts','RSS']
       else array['Apple Podcasts','Spotify','RSS'] end,
  case when r.spotify_url is null
       then jsonb_build_object('Apple Podcasts', r.apple_url,
                               'RSS', r.rss_url)
       else jsonb_build_object('Apple Podcasts', r.apple_url,
                               'Spotify', r.spotify_url,
                               'RSS', r.rss_url) end,
  r.apple_collection_id, r.rss_url, r.website_url,
  r.image_url, 7, true, null, true, false
from new_rows r
where not exists (
  select 1 from public.podcasts p
  where p.slug = r.slug
     or regexp_replace(lower(p.title), '[^a-z0-9]', '', 'g') = regexp_replace(lower(r.title), '[^a-z0-9]', '', 'g')
);

-- Show what this migration added (or that it had already run).
select slug, title, country, episode_count, episode_length, rating, quick_verdict, is_published
from public.podcasts
where slug in ('the-compendium')
order by slug;
