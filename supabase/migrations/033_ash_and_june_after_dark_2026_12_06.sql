-- ============================================================
-- 033: add Ash and June After Dark
--      Submitted 5 Dec 2026 (free listing only);
--      details received 6 Dec 2026 16:00 from
--      tips@ashandjuneafterdark.com
--
-- File name: 033_ash_and_june_after_dark_2026_12_06.sql
-- Place in: supabase/migrations/
--
-- Pattern: follows 031_wet_media_podcasts_2026_12_03.sql exactly
-- — one WITH new_rows (...) VALUES block, insert-select into
-- public.podcasts, idempotency guard: skip a row if its slug, or a
-- podcast with the same title (ignoring case and punctuation),
-- already exists. Insert-only; nothing existing is updated or
-- deleted.
--
-- Sources, all verified 6 Dec 2026 (not from the hosts alone):
--   * Promotion enquiry 5 Dec 14:21 + Daveo's reply 5 Dec 14:24
--     asking for hosts, bio, location, best episode, producer,
--     YouTube. Hosts' answers 6 Dec 16:00 (info@ inbox).
--   * Apple Podcasts via iTunes lookup: id 6837807221,
--     feedUrl https://anchor.fm/s/11a6d1ad0/podcast/rss,
--     artworkUrl600, HTTP 200, 600x600.
--   * RSS feed fetched and parsed: 13 items including trailers/
--     teasers; 6 full episodes as of 6 Dec 2026 — Asha Degree
--     11:20, Mary Vincent 17:59, Skelton Brothers Part 1 39:38,
--     Springfield Three 13:30, Colleen Stan 54:21,
--     Brandon Lawson 44:51. Average of the 6 full episodes
--     30m 17s, so episode_length 'About 30 min'.
--     A 0:59 trailer for 'Off Grid: The Chelsea Grimm Story'
--     was published 6 Dec — a 7th episode is coming, not counted.
--   * Spotify show https://open.spotify.com/show/6dDePX7OMb4AfiKvBzfU9i
--     given by the hosts, confirmed. Best-episode Spotify link
--     https://open.spotify.com/episode/5nN4OVtFonAiiLKLMyHkNn
--     returns 200 — use that, NOT the episode link on their
--     own website (https://open.spotify.com/episode/2aCY3Qz9p2O7H6RqJqk3t3S),
--     which returns 400.
--   * Website: https://ashandjuneafterdark.com (RSS <link>).
--   * No YouTube channel — confirmed by the hosts 6 Dec.
--
-- Decided by Daveo 6 Dec 2026:
--   * rating 7 provisional, quick_verdict NULL — left for
--     Daveo to set later in Admin after listening.
--   * best_episode_to_start: Episode 2 — The Luckiest Woman
--     Alive: The Mary Vincent Story, as chosen by the hosts.
--
-- Left NULL on purpose:
--   * host_bio: NULL — no host bios supplied or verified.
--     Hosts are first names only: Ash and June, no surnames
--     given.
--   * case_types and format_type are editorial suggestions
--     from the episode subjects, using ONLY values from the
--     Admin form's CASE_TYPES_LIST. Daveo to confirm or
--     change in Admin after insert.
--
-- Notes:
--   * country 'US' / 'United States', location Griffin,
--     Georgia, USA — given by the hosts 6 Dec.
--   * producer 'Eraste Trahan' — as given by the hosts 6 Dec.
--   * Schedule: hosts say Wednesdays and Saturdays at 8pm
--     Eastern (survival Wednesdays, murder cases Saturdays).
--
-- Apply: PR -> merge -> Claude Code in terminal applies only
-- 033 in one transaction, verifies the slug, checks the live
-- page returns 200. Do NOT re-apply 026-032.
-- ============================================================

with new_rows (title, slug, short_description, description, country, country_name,
               case_types, format_type, host_style, host_name, host_bio, producer,
               episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, spotify_url, rss_url, website_url, image_url) as (
  values
  ('Ash and June After Dark', 'ash-and-june-after-dark',
   'Two friends on a front porch in Griffin, Georgia, telling true crime and incredible survival stories — the missing, the murdered, and the ones who made it out.',
   'Ash and June After Dark is a true crime and survival stories podcast from Griffin, Georgia. Two friends on a front porch, telling real cases — the missing, the murdered, and the ones who made it out. Every episode, Ash and June pull up the rocking chairs after dark to walk through a true crime story the way it deserves to be told — the people first, the details straight, and no punches pulled. Mostly true crime, with the occasional survival story. New episodes Wednesdays and Saturdays at 8:00 PM Eastern: a murder case every Saturday, a survival story every Wednesday.',
   'US', 'United States',
   array['Murder','Missing Person','Cold Case','Investigative'], 'Episodic', 'Dual Host',
   'Ash and June', null, 'Eraste Trahan',
   '6 episodes', 'About 30 min', 'Episode 2 — The Luckiest Woman Alive: The Mary Vincent Story',
   'https://podcasts.apple.com/us/podcast/ash-and-june-after-dark/id6837807221', 6837807221,
   'https://open.spotify.com/show/6dDePX7OMb4AfiKvBzfU9i',
   'https://anchor.fm/s/11a6d1ad0/podcast/rss',
   'https://ashandjuneafterdark.com',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/98/07/13/9807137a-43d1-9aa7-c0b2-9fe44c075b30/mza_9469950044553122750.jpg/600x600bb.jpg')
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
where slug in ('ash-and-june-after-dark')
order by slug;
