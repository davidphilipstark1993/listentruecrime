-- ============================================================
-- 036: add five case podcasts linked from case pages and the
--      December 2026 Netflix documentary guides
--
-- File name: 036_documentary_case_podcasts_2026_12_10.sql
-- Place in: supabase/migrations/
--
-- Pattern: follows 035_florida_podcasts_2026_12_07.sql exactly —
-- one WITH new_rows (...) VALUES block, insert-select into
-- public.podcasts, idempotency guard: skip a row if its slug, or a
-- podcast with the same title (ignoring case and punctuation),
-- already exists. Insert-only; nothing existing is updated or
-- deleted. Do NOT re-apply 026-035.
--
-- Why: content/cases/data.ts already lists the three Idaho slugs on
-- /cases/idaho-student-murders-bryan-kohberger, but they were never
-- imported, so that page silently shows none of its podcast picks.
-- The Ruby Franke and Murdaugh shows are recommended in the new
-- guides (evil-influencer-ruby-franke-jodi-hildebrandt-netflix and
-- alex-murdaugh-netflix-documentary-murdaugh-murders).
--
-- Sources, all verified 10 Dec 2026:
--   * Apple Podcasts via iTunes lookup (country US): ids
--     1687357696, 1822791910, 1669405956, 1726465829, 1668258783 —
--     collectionName, artistName, feedUrl, artworkUrl600,
--     trackCount, latest releaseDate.
--   * RSS feeds fetched 10 Dec 2026; descriptions below are taken
--     from each feed's own channel description, not invented:
--       King Road Killings (ABC News): 20 items, latest 26 Nov 2026;
--         correspondent Kayna Whitworth.
--       Inside the Bryan Kohberger Case (48 Hours): 4 items, latest
--         30 Jul 2025; correspondent Peter Van Sant.
--       The Idaho Murders | The Case Against Bryan Kohberger (True
--         Crime Today): Apple trackCount 846, latest 6 Dec 2026.
--       The Rise and Fall of Ruby Franke (Law&Crime | Wondery):
--         11 items, latest 28 Apr 2025.
--       The Re-Trial Of Alex Murdaugh (True Crime Today): Apple
--         trackCount 821, latest 9 Dec 2026; host Tony Brueski.
--   * Slugs checked against public.podcasts on 10 Dec 2026: none of
--     the five slugs exists.
--   * Spotify URLs were not verified, so none is stored; platforms
--     are Apple Podcasts and RSS only. Ratings and verdicts are left
--     null for editorial review.
-- ============================================================

with new_rows (title, slug, short_description, description, country, country_name,
               case_types, format_type, host_style, host_name, host_bio, producer,
               episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, spotify_url, rss_url, website_url, image_url) as (
  values
  ('The King Road Killings: An Idaho Murder Mystery', 'the-king-road-killings',
   'ABC News''s reported series on the 2022 University of Idaho murders, from correspondent Kayna Whitworth.',
   'The King Road Killings is an immersive, reported series from ABC News about the November 2022 stabbing of four University of Idaho students in their off-campus house on King Road in Moscow, Idaho. ABC News correspondent Kayna Whitworth takes listeners behind the scenes of the investigation and the prosecution of Bryan Kohberger, who pleaded guilty in July 2025.',
   'US', 'United States',
   array['Murder','Investigative'], 'Serialized', 'Solo Host',
   'Kayna Whitworth', null, 'ABC News',
   '20 episodes', null, 'Episode 1',
   'https://podcasts.apple.com/us/podcast/the-king-road-killings-an-idaho-murder-mystery/id1687357696', 1687357696,
   null,
   'https://feeds.megaphone.fm/ESP2373444575',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/8b/31/aa/8b31aae3-2f08-e679-7ae2-845390223314/mza_15160196913028511690.jpg/600x600bb.jpg'),
  ('Inside the Bryan Kohberger Case: The Idaho Student Murders', 'inside-the-bryan-kohberger-case',
   '48 Hours correspondent Peter Van Sant''s short limited series of updates and analysis from inside the Kohberger case.',
   'Inside the Bryan Kohberger Case is a four-episode limited series from CBS''s 48 Hours. Correspondent Peter Van Sant brings updates, expert analysis and reporting from inside the courtroom on the case against Bryan Kohberger, who pleaded guilty in July 2025 to the murders of four University of Idaho students.',
   'US', 'United States',
   array['Murder','Investigative'], 'Serialized', 'Solo Host',
   'Peter Van Sant', null, '48 Hours (CBS News)',
   '4 episodes', null, 'Episode 1',
   'https://podcasts.apple.com/us/podcast/inside-the-bryan-kohberger-case-the-idaho-student-murders/id1822791910', 1822791910,
   null,
   'https://rss.amperwave.net/v2/feed/audacynetwork/df8bca663255f599efd1960efe875821',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/38/63/d5/3863d559-ef3d-ea58-3dc9-cf5a9bbafe5e/mza_10692492020661679847.jpeg/600x600bb.jpg'),
  ('The Idaho Murders | The Case Against Bryan Kohberger', 'the-idaho-murders-case-against-kohberger',
   'True Crime Today''s high-volume news and commentary feed on the Idaho student murders and the Kohberger case.',
   'The Idaho Murders: The Case Against Bryan Kohberger is a news-commentary feed from True Crime Today focused on the capture and prosecution of Bryan Kohberger for the murders of four University of Idaho students in Moscow, Idaho. It publishes frequent short episodes, which makes it best for following each court development rather than for a single narrative account.',
   'US', 'United States',
   array['Murder','Investigative'], 'Episodic', null,
   null, null, 'True Crime Today',
   '846 episodes', null, null,
   'https://podcasts.apple.com/us/podcast/the-idaho-murders-the-case-against-bryan-kohberger/id1669405956', 1669405956,
   null,
   'https://audioboom.com/channels/5098223.rss',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts126/v4/07/60/99/0760993c-eaaa-28f0-021c-ace3890f164c/mza_18194260901642205411.jpg/600x600bb.jpg'),
  ('The Rise and Fall of Ruby Franke', 'the-rise-and-fall-of-ruby-franke',
   'Law&Crime and Wondery''s limited series on YouTube parenting creator Ruby Franke, Jodi Hildebrandt and the child abuse case against them.',
   'The Rise and Fall of Ruby Franke is a limited series from Law&Crime and Wondery about Ruby Franke, the Utah parenting creator whose YouTube channel amassed millions of subscribers, and her business partner Jodi Hildebrandt. It follows the case from the August 2023 escape of Franke''s son from Hildebrandt''s home to the criminal case against both women, who pleaded guilty to aggravated child abuse.',
   'US', 'United States',
   array['Investigative'], 'Serialized', null,
   null, null, 'Law&Crime | Wondery',
   '11 episodes', null, 'Episode 1',
   'https://podcasts.apple.com/us/podcast/the-rise-and-fall-of-ruby-franke/id1726465829', 1726465829,
   null,
   'https://rss.art19.com/the-rise-and-fall-of-ruby-franke',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/92/cd/d8/92cdd88c-2b21-09ba-f145-529da2a6018f/mza_10360712169602896953.jpeg/600x600bb.jpg'),
  ('The Re-Trial Of Alex Murdaugh', 'the-re-trial-of-alex-murdaugh',
   'True Crime Today''s running coverage of Alex Murdaugh''s retrial after the South Carolina Supreme Court overturned his murder convictions.',
   'The Re-Trial Of Alex Murdaugh is a news-commentary feed from True Crime Today, hosted by Tony Brueski. After the South Carolina Supreme Court threw out Alex Murdaugh''s murder convictions, the show follows the case as it starts over, with legal analysis, courtroom coverage and expert interviews. It publishes frequently, so it suits listeners who want each development as it happens.',
   'US', 'United States',
   array['Murder','Investigative'], 'Episodic', 'Solo Host',
   'Tony Brueski', null, 'True Crime Today',
   '821 episodes', null, null,
   'https://podcasts.apple.com/us/podcast/the-re-trial-of-alex-murdaugh/id1668258783', 1668258783,
   null,
   'https://audioboom.com/channels/5097527.rss',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/34/57/3e/34573e54-2964-e988-c2b3-6a14813ebc46/mza_17221650907242545936.png/600x600bb.jpg')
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
where slug in ('the-king-road-killings',
               'inside-the-bryan-kohberger-case',
               'the-idaho-murders-case-against-kohberger',
               'the-rise-and-fall-of-ruby-franke',
               'the-re-trial-of-alex-murdaugh')
order by slug;
