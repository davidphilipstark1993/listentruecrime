-- ============================================================
-- 054: add Unsolved Couple + Ontario Cold Cases - The Podcast
--      Free listings from Instagram outreach; both hosts said
--      yes to a free listing on 30 Dec 2026, Daveo approved
--      listing creation 31 Dec 2026.
--
-- File name: 054_unsolved_couple_ontario_cold_cases_2026_12_31.sql
-- Place in: supabase/migrations/
--
-- Numbering: main is at 052 (checked 31 Dec 2026); 053 is
-- held by open draft PR #220 (053_revenue_operations.sql),
-- so this takes 054. No other open PR (222-225 checked)
-- carries a migration. Re-check main before pushing; if
-- numbering has moved, renumber this file only.
--
-- Pattern: follows 047_fatal_orders_2026_12_15.sql exactly —
-- one WITH new_rows (...) VALUES block (two rows), insert-
-- select into public.podcasts, idempotency guard: skip a row
-- if its slug, or a podcast with the same title (ignoring
-- case and punctuation), already exists. Insert-only;
-- nothing existing is updated or deleted.
--
-- Sources, all verified 31 Dec 2026:
--   * Unsolved Couple (@unsolvedcouplepod): replied "Sure!!"
--     30 Dec 2026 to the free-listing DM.
--     - Not already listed: /podcasts/unsolved-couple 404
--       (checked 30 and 31 Dec 2026).
--     - Apple Podcasts via iTunes lookup: id 1765628508,
--       name/artist match, genre True Crime, 124 tracks,
--       latest release 29 Dec 2026, feed matches RSS below.
--     - RSS fetched and parsed: 124 items, weekly (Tuesdays),
--       latest 29 Dec 2026, recent-episode median length
--       about 102 minutes, language en. Feed description:
--       married hosts Ben and Sierra revisit episodes of the
--       original Unsolved Mysteries; independent, unofficial
--       recap, not affiliated with Unsolved Mysteries.
--       Contact in feed: unsolvedcouplepod@gmail.com.
--     - Spotify show https://open.spotify.com/show/1EvfikXOSG3QuwKsuZZCW2
--       title and description match.
--     - Website: Spreaker show page (RSS <link>). No
--       standalone website found. Hosts' country not stated
--       in feed; Apple storefront is US — country set to US
--       [VERIFY with hosts if it matters].
--   * Ontario Cold Cases - The Podcast (@ontariocoldcases):
--     replied "Yes please. That would be greatly
--     appreciated" 30 Dec 2026 to the free-listing DM.
--     - Not already listed: /podcasts/ontario-cold-cases and
--       /podcasts/ontario-cold-cases-the-podcast both 404
--       (checked 30 and 31 Dec 2026).
--     - Apple Podcasts: TWO listings share the same Podbean
--       feed — id 1714174047 (616 tracks, the ID the show's
--       own episode notes link to) and id 1752250521
--       (548 tracks). This migration uses 1714174047, the
--       show's own published link [VERIFY — ask Jay which
--       listing is canonical; duplicate may be a rebrand to
--       "Canada's True Crime Podcast"].
--     - RSS fetched and parsed: 548 items, latest episode
--       27 Dec 2026 ("The Cat Lady of Huntsville"), weekly
--       Sundays plus short trailers/updates; full episodes
--       typically 12-44 minutes (recent median about 18).
--       Feed description: cold cases, homicides and missing
--       persons across Ontario/Canada, from Nicoll
--       Investigations. Host Jay Nicoll, licensed private
--       investigator (Richmond Hill, Ontario, per show
--       notes). Contact jaynicoll@protonmail.com.
--     - Spotify: show notes link
--       https://open.spotify.com/show/6tlSP3Zkkql2wRzQP486Fy
--       (used here); a recent partner promo instead cited
--       show/42FUcNNH4qA0fy6OMnGpwx [VERIFY with Jay].
--     - Website: https://jaynicoll.podbean.com (RSS <link>);
--       Nicoll Investigations: nicollinvestigations.ca.
--     - Country CA (Ontario, Canada) — Apple storefront
--       showing US does not change the show's country.
--
-- Decided (standing pattern for free-listing installs):
--   * rating 7 provisional, quick_verdict NULL — left for
--     Daveo to set later in Admin after listening.
--   * best_episode_to_start NULL — none chosen by the hosts.
--   * host_bio and producer NULL — not supplied/verified
--     beyond the feed descriptions used below.
--   * case_types are editorial suggestions using ONLY values
--     seen in 045/047 (Admin CASE_TYPES_LIST). Daveo to
--     confirm or change in Admin.
--
-- Apply: PR -> merge -> Daveo/Claude Code in terminal applies
-- only 054 in one transaction, verifies both slugs, checks
-- both live pages return 200. Do NOT re-apply earlier
-- migrations. Then DM both hosts their listing links.
-- ============================================================

with new_rows (title, slug, short_description, description, country, country_name,
               case_types, format_type, host_style, host_name, host_bio, producer,
               episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, spotify_url, rss_url, website_url, image_url) as (
  values
  ('Unsolved Couple', 'unsolved-couple',
   'Married hosts Ben and Sierra revisit episodes of the original Unsolved Mysteries each week — what the show covered, and what has happened since the cameras stopped rolling.',
   'Unsolved Couple is a weekly true crime podcast in which married hosts Ben and Sierra revisit an episode of the original Unsolved Mysteries, breaking down the cases, separating fact from folklore, and exploring the updates, evidence and twists the show could never have covered. The cases range from cold cases and wrongful convictions to missing persons, paranormal encounters and bizarre historical mysteries, and every episode asks the same question: what do we know now? It is an independent, unofficial recap and discussion podcast, not affiliated with Unsolved Mysteries, with new episodes every week.',
   'US', 'United States',
   array['Cold Case','Murder','Historical Crime'], 'Episodic', 'Dual Host',
   'Ben and Sierra',
   null,
   null,
   '120+ episodes', 'About 100 min', null,
   'https://podcasts.apple.com/us/podcast/id1765628508', 1765628508,
   'https://open.spotify.com/show/1EvfikXOSG3QuwKsuZZCW2',
   'https://www.spreaker.com/show/6745609/episodes/feed',
   'https://www.spreaker.com/podcast/unsolved-couple--6745609',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/d0/62/65/d062657b-4804-5c4a-101a-0f9271d7b96f/mza_13084799051112990321.jpg/600x600bb.jpg'),
  ('Ontario Cold Cases - The Podcast', 'ontario-cold-cases',
   'Licensed private investigator Jay Nicoll examines unsolved cold cases, homicides and missing persons across Ontario and Canada, one case at a time.',
   'Ontario Cold Cases - The Podcast explores the unsolved mysteries of Ontario, Canada. Host Jay Nicoll, a licensed private investigator with Nicoll Investigations in Richmond Hill, Ontario, investigates cold cases, homicides, missing persons and other crimes across Canada, with new episodes every Sunday alongside short trailers and case updates. The aim, in the show''s own words, is to remember the victims and help bring justice and, hopefully, peace to their families.',
   'CA', 'Canada',
   array['Cold Case','Murder','Investigative'], 'Episodic', 'Solo Host',
   'Jay Nicoll',
   null,
   null,
   '500+ episodes', 'About 20 min', null,
   'https://podcasts.apple.com/ca/podcast/id1714174047', 1714174047,
   'https://open.spotify.com/show/6tlSP3Zkkql2wRzQP486Fy',
   'https://feed.podbean.com/jaynicoll/feed.xml',
   'https://jaynicoll.podbean.com',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/54/ce/3b/54ce3bb5-1b09-cd28-70cb-b70fc52bf972/mza_1627615753813112920.jpeg/600x600bb.jpg')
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
where slug in ('unsolved-couple', 'ontario-cold-cases')
order by slug;
