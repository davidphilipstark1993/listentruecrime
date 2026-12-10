-- ============================================================
-- 037: add two podcasts that case pages already recommend but
--      that were never imported
--
-- File name: 037_case_page_missing_podcasts_2026_12_10.sql
-- Place in: supabase/migrations/
--
-- Pattern: follows 036_documentary_case_podcasts_2026_12_10.sql —
-- one WITH new_rows (...) VALUES block, insert-select into
-- public.podcasts, idempotency guard: skip a row if its slug, or a
-- podcast with the same title (ignoring case and punctuation),
-- already exists. Insert-only; nothing existing is updated or
-- deleted. Do NOT re-apply 026-036.
--
-- Why: content/cases/data.ts lists
--   monster-hunting-the-long-island-serial-killer
--     (on /cases/gilgo-beach-long-island-serial-killer, as bestStart)
--   watts-up-chris-watts-family-murder
--     (on /cases/chris-watts-family-murders)
-- but neither slug exists in public.podcasts, so both picks are
-- silently dropped from those pages. A full check of every podcast
-- slug in data.ts on 10 Dec 2026 found no other missing slugs.
--
-- Sources, all verified 10 Dec 2026:
--   * Apple Podcasts via iTunes lookup (country US): ids
--     1850397092 and 1541466659 — collectionName, artistName,
--     feedUrl, artworkUrl600, trackCount, latest releaseDate.
--   * RSS feeds fetched 10 Dec 2026; descriptions below are taken
--     from each feed's own channel description, not invented:
--       Monster: Hunting the Long Island Serial Killer (iHeartPodcasts
--         and Tenderfoot TV): 15 items, latest 6 Jul 2026; channel
--         description names filmmaker Josh Zeman.
--       Watts Up? (Chris Watts Family Murder) (author "Joy",
--         Spreaker): 97 items, latest 2 Dec 2026.
--   * Spotify URLs were not verified, so none is stored; platforms
--     are Apple Podcasts and RSS only. Ratings and verdicts are left
--     null for editorial review.
-- ============================================================

with new_rows (title, slug, short_description, description, country, country_name,
               case_types, format_type, host_style, host_name, host_bio, producer,
               episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, spotify_url, rss_url, website_url, image_url) as (
  values
  ('Monster: Hunting the Long Island Serial Killer', 'monster-hunting-the-long-island-serial-killer',
   'Filmmaker Josh Zeman''s investigation into the Gilgo Beach murders, from Tenderfoot TV and iHeartPodcasts.',
   'A decade ago, filmmaker Josh Zeman was on the hunt for the killer who left nearly a dozen bodies along the beaches of Long Island. Authorities did not make an arrest until 2023. This installment of the Monster franchise from Tenderfoot TV and iHeartPodcasts asks why it took so long to catch him, and how many lives could have been saved.',
   'US', 'United States',
   array['Serial Killer','Investigative'], 'Serialized', 'Solo host',
   'Josh Zeman', null, 'iHeartPodcasts and Tenderfoot TV',
   '15 episodes', null, 'Episode 1',
   'https://podcasts.apple.com/us/podcast/monster-hunting-the-long-island-serial-killer/id1850397092', 1850397092,
   null,
   'https://www.omnycontent.com/d/playlist/e73c998e-6e60-432f-8610-ae210140c5b1/d600ec7a-f482-459f-a144-b387013701c5/23d93f9c-b9d4-4e86-8680-b387013705d4/podcast.rss',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/7c/01/88/7c01882f-f9a4-d369-8d40-80b2abbc2f29/mza_9900732509099165873.jpg/600x600bb.jpg'),
  ('Watts Up? (Chris Watts Family Murder)', 'watts-up-chris-watts-family-murder',
   'An independent, case-focused show analysing every aspect of the Chris Watts family murders.',
   'A detailed analysis of every aspect of the Chris Watts case: the key players, the night of the murders, the confession, and the conspiracy theories that followed.',
   'US', 'United States',
   array['Murder','Domestic homicide'], 'Episodic', 'Solo host',
   null, null, null,
   '97 episodes', null, null,
   'https://podcasts.apple.com/us/podcast/watts-up-chris-watts-family-murder/id1541466659', 1541466659,
   null,
   'https://www.spreaker.com/show/4657995/episodes/feed',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/36/31/e8/3631e8c7-f1d7-c6e9-95ba-1553ce6da647/mza_12955249336951126183.jpg/600x600bb.jpg')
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
  r.image_url, null, false, null, true, false
from new_rows r
where not exists (
  select 1 from public.podcasts p
  where p.slug = r.slug
     or regexp_replace(lower(p.title), '[^a-z0-9]', '', 'g') = regexp_replace(lower(r.title), '[^a-z0-9]', '', 'g')
);

select slug, title, episode_count, is_published
from public.podcasts
where slug in ('monster-hunting-the-long-island-serial-killer',
               'watts-up-chris-watts-family-murder')
order by slug;
