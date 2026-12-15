-- ============================================================
-- 047: add Fatal Orders: Medical Crimes with DR GPT™
--      Free-listing submission from the host, Harvey Castro,
--      MD, MBA, passed on by Daveo 15 Dec 2026.
--
-- File name: 047_fatal_orders_2026_12_15.sql
-- Place in: supabase/migrations/
--
-- Pattern: follows 045_the_compendium_2026_12_14.sql
-- exactly — one WITH new_rows (...) VALUES block, insert-select
-- into public.podcasts, idempotency guard: skip a row if its
-- slug, or a podcast with the same title (ignoring case and
-- punctuation), already exists. Insert-only; nothing existing
-- is updated or deleted.
--
-- Sources, all verified 15 Dec 2026 (not from the host alone):
--   * Submission: solo host, one case per episode, scripted;
--     real medical crimes from the public record, medicine
--     explained in plain words; Season 1 a trailer and 13
--     episodes; narrated in the host's AI voice clone,
--     disclosed in the show notes.
--   * Not already listed: listentruecrime.com/podcasts/
--     fatal-orders and the full-title slug both 404.
--   * Apple Podcasts via iTunes lookup: id 6847103789, name
--     and artist match, genres True Crime and Health &
--     Fitness, 27 tracks, feed matches the submitted RSS.
--   * RSS feed fetched and parsed: 27 items, Season 1
--     complete, Season 2 releasing Dec 2026, episodes
--     about 11-18 minutes, language en-us. Feed description
--     itself discloses the AI voice-clone narration.
--   * Spotify show https://open.spotify.com/show/1cpVcIKdy4uuPjWjoP1yHE
--     title matches.
--   * Website: https://www.harveycastromd.com/fatal-orders
--     (RSS <link>).
--
-- Host credentials (board-certified emergency physician,
-- about 20 years of ER experience, author of more than 45
-- books) are the host's own bio claims, presented as such;
-- not independently embellished.
--
-- Decided (standing pattern for free-listing installs):
--   * rating 7 provisional, quick_verdict NULL — left for
--     Daveo to set later in Admin after listening.
--   * best_episode_to_start NULL — none chosen by the host;
--     Daveo or Harvey can set one in Admin.
--   * producer NULL — not supplied or verified.
--   * case_types are editorial suggestions from the episode
--     subjects, using ONLY values from the Admin form's
--     CASE_TYPES_LIST. Daveo to confirm or change in Admin.
--
-- Apply: PR -> merge -> Claude Code in terminal applies only
-- 047 in one transaction, verifies the slug, checks the live
-- page returns 200. Do NOT re-apply earlier migrations.
-- Then: send the you're-live email once Daveo confirms
-- Harvey's contact address.
-- ============================================================

with new_rows (title, slug, short_description, description, country, country_name,
               case_types, format_type, host_style, host_name, host_bio, producer,
               episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, spotify_url, rss_url, website_url, image_url) as (
  values
  ('Fatal Orders: Medical Crimes with DR GPT™', 'fatal-orders',
   'Real medical crimes from the public record, one case per episode, with the medicine explained in plain words by an emergency physician. Narrated in the host''s AI voice clone.',
   'Fatal Orders: Medical Crimes with DR GPT™ is a scripted solo-host true crime podcast about real medical crimes from the public record. Host Harvey Castro, MD, MBA — a board-certified emergency physician with about 20 years of ER experience and the author of more than 45 books, by his own bio — takes one case per episode, explains the medicine in plain words, counts every door where someone could have stopped the harm, and ends by asking whether AI could have caught it. Episodes are short, around 11 to 18 minutes, and every episode page lists its public sources. The show is narrated in the host''s AI voice clone, and the show notes say so.',
   'US', 'United States',
   array['Murder','Investigative','Systemic Injustice'], 'Episodic', 'Solo Host',
   'Harvey Castro, MD, MBA',
   'Harvey Castro, MD, MBA is a board-certified emergency physician with about 20 years of ER experience and the author of more than 45 books (host''s own bio).',
   null,
   '25+ episodes', 'About 15 min', null,
   'https://podcasts.apple.com/us/podcast/id6847103789', 6847103789,
   'https://open.spotify.com/show/1cpVcIKdy4uuPjWjoP1yHE',
   'https://feed.harveycastromd.com/feed.xml',
   'https://www.harveycastromd.com/fatal-orders',
   'https://fatal-orders-feed.hacastro.workers.dev/art/FatalOrders_ShowCover_3000_2026-12-14_v3.jpg')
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
where slug in ('fatal-orders')
order by slug;
