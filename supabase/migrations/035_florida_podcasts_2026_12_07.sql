-- ============================================================
-- 035: add six Florida true crime podcasts
--      (the six Florida guide shows not yet in the directory)
--
-- File name: 035_florida_podcasts_2026_12_07.sql
-- Place in: supabase/migrations/
--
-- Pattern: follows 033_ash_and_june_after_dark_2026_12_06.sql
-- exactly — one WITH new_rows (...) VALUES block,
-- insert-select into public.podcasts, idempotency guard:
-- skip a row if its slug, or a podcast with the same title
-- (ignoring case and punctuation), already exists.
-- Insert-only; nothing existing is updated or deleted.
--
-- Migration number 035 as assigned. Confirm 034 is a
-- different batch (Texas profiles) before applying; do NOT
-- re-apply 026-034.
--
-- Sources, all verified 7 Dec 2026 (not from the guide
-- draft alone):
--   * Florida guide draft
--     workspace/proactivity/ltc-florida-guide-draft.md
--     (7 Dec 2026) — show selection, hosts, producers.
--   * Apple Podcasts via iTunes lookup (country US):
--     ids 1135546231, 1363813766, 1741623465, 1460268436,
--     1590420012, 1445754848 — feedUrl, artworkUrl600
--     (all six returned HTTP 200), trackCount.
--   * RSS feeds fetched and parsed 7 Dec 2026 (item
--     counts match Apple trackCount exactly for all six):
--       Murder on the Space Coast: 89 items, avg 25m 17s
--         (range 1m-98m; includes short updates/trailers),
--         latest 5 May 2025, earliest 18 Jul 2016.
--       Paradise After Dark: 213 items, avg 47m 45s
--         (range up to 160m; includes re-releases),
--         latest 5 Dec 2026, earliest 31 Mar 2018.
--       Cold Case Florida: 13 items, avg 22m 51s
--         (range 14m-27m), latest 7 Oct 2026,
--         earliest 16 Apr 2024.
--       Full Rigor: 334 items, avg 17m 41s
--         (range 4m-45m), latest 15 Oct 2025,
--         earliest 17 Apr 2019.
--       Seeking Closure: 26 items, avg 33m 23s
--         (range 1m-100m; includes a trailer),
--         latest 25 Aug 2026, earliest 14 Oct 2021.
--       Florida Men on Florida Man: 482 items,
--         avg 48m 41s (range up to 107m), latest
--         2 Dec 2026, earliest 30 Nov 2018.
--     Episode counts in this migration are the Apple/RSS
--     item counts as of 7 Dec 2026, so they include
--     trailers, updates and bonus items where present.
--   * LTC slugs checked 7 Dec 2026 — all six return 404
--     on listentruecrime.com, so all six slugs are free:
--     murder-on-the-space-coast,
--     paradise-after-dark-missing-unsolved,
--     cold-case-florida, full-rigor-florida-true-crimes,
--     seeking-closure-lee-countys-cold-cases,
--     florida-men-on-florida-man.
--     (paradise-after-dark on its own also 404s.)
--   * Spotify show URLs verified (HTTP 200):
--       Murder on the Space Coast:
--         https://open.spotify.com/show/3Sjab7HJQQMTwEikmcelyS
--         (via bit.ly/321Murder, printed on Florida
--         Today's own "how to listen" page).
--       Paradise After Dark:
--         https://open.spotify.com/show/1Q26xuiZ75Y8ngLBUm2z3y
--         (confirmed in Crawlspace/Missing show notes).
--       Seeking Closure:
--         https://open.spotify.com/show/68wXR66md0E93CvPbYOnHz
--         (from the show's own Buzzsprout about page).
--       Florida Men on Florida Man:
--         https://open.spotify.com/show/2ZF3g4MCAFiDgvCkl8nWYf
--         (confirmed in multiple listings and the show's
--         own YouTube descriptions).
--     Cold Case Florida and Full Rigor: Spotify NOT
--     verified — both are listed as being on Spotify
--     (Feedspot; the Florida Sheriffs Association site
--     lists Spotify for Cold Case Florida) but no
--     open.spotify.com/show URL could be confirmed, so
--     spotify_url is NULL for both. Add it in Admin
--     once confirmed.
--   * Website URLs verified (HTTP 200):
--       Paradise After Dark https://paradiseafterdark.com
--       Cold Case Florida
--         https://flsheriffs.org/category/podcasts/cold-case/
--       Florida Men on Florida Man https://www.fmofm.com
--     Murder on the Space Coast: website_url NULL —
--     murderonthespacecoast.com now returns 402 and
--     redirects to witness.usatoday.com; no live show
--     site. Full Rigor: website_url NULL — no own
--     website verified (art19 page is the feed host).
--     Seeking Closure: website_url NULL — Buzzsprout
--     page is the feed host; no Lee County Sheriff
--     show page verified.
--   * Hosts verified:
--       Murder on the Space Coast: John A. Torres
--         (Florida Today; confirmed by Florida Today,
--         Central Florida Public Media, Feedspot).
--       Paradise After Dark: Lauren and Ken
--         (RSS description; Feedspot). Lauren's surname
--         is Samples (author, Through the Shadows) —
--         not used in host_name, as the show presents
--         first names only.
--       Full Rigor: Karen Curtis and Jennifer Ross
--         (Hubbard station pages: "with Karen Curtis
--         and Jennifer Ross"; episode descriptions
--         "Karen and Jen").
--       Seeking Closure: hosted by the Lee County
--         Sheriff's Office Public Information Officers
--         (RSS description) — no individual names
--         verified; host_name is the office.
--       Florida Men on Florida Man: Wayne McCarty and
--         Josh Mills (episode descriptions "On Mic:
--         Josh Mills, Wayne McCarty"; Feedspot hosts;
--         based in Lakeland, Florida). Other regulars
--         (Emily Grabill, Jesse Nieman, Luke West)
--         also appear — noted in the admin sheet.
--       Cold Case Florida: no named host verified;
--         host_name and host_style NULL, producer is
--         the Florida Sheriffs Association.
--
-- Ratings: Daveo has NOT rated these — rating NULL,
-- rating_is_provisional false, quick_verdict NULL for
-- all six. is_published true, is_featured false.
--
-- Best episode: only set where the Florida guide draft
-- names one — Cold Case Florida (the October 2026
-- Jenkins sisters special) and Murder on the Space
-- Coast (Season 1, Episode 1, in order). All others
-- NULL; the guide says "any case title" or "newest
-- episode" for those.
--
-- Left NULL on purpose:
--   * host_bio: NULL for all six — no host bios
--     supplied or verified.
--   * case_types and format_type are editorial
--     suggestions using ONLY values seen in the 033
--     file (Murder, Missing Person, Cold Case,
--     Investigative; Episodic / Serialized).
--     Daveo to confirm or change in Admin after insert.
--     Florida Men on Florida Man carries only
--     ['Murder'] — it is a comedy show about Florida
--     Man stories, not a serious investigation, and
--     the case-type list is a poor fit for it.
--   * Cold Case Florida: host_name / host_style NULL
--     (no named host verified).
--   * Seeking Closure: host_style NULL (hosts are
--     "Public Information Officers", plural — number
--     not verified).
--
-- Notes:
--   * Country 'US' / 'United States' for all six.
--   * Cold Case Florida / Jenkins sisters: the draft
--     flags a Key West vs Key Largo discrepancy. This
--     migration does NOT state a location for the case
--     in the description — it says "the Florida Keys",
--     which both sources agree on. The best-episode
--     title is quoted as the show's own episode title
--     ("...Murdered in Key West"); that is the show's
--     wording, not a verified fact.
--   * Murder on the Space Coast: RSS description says
--     "four seasons" but the feed contains Season 6
--     episodes (S6 E1/E2/E6, Nov 2023), so the
--     description here says six seasons. Jeffrey
--     Abramowski (Season 4) was released in April 2025
--     after his conviction was overturned — per USA
--     Today Network's 2025 impact report.
--   * Full Rigor: Feedspot average length 17 min
--     matches the RSS average (17m 41s). The show is
--     news-led and short-form; episode_length
--     'About 20 min'.
--   * Florida Men on Florida Man: description is
--     honest that this is comedy first, crime second.
--
-- Apply: PR -> merge -> Claude Code in terminal applies
-- only 035 in one transaction, verifies the six slugs,
-- checks the six live pages return 200. Do NOT
-- re-apply 026-034.
-- ============================================================

with new_rows (title, slug, short_description, description, country, country_name,
               case_types, format_type, host_style, host_name, host_bio, producer,
               episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, spotify_url, rss_url, website_url, image_url) as (
  values
  ('Murder on the Space Coast', 'murder-on-the-space-coast',
   'Florida Today''s show about Brevard County, on Florida''s Atlantic coast, hosted by journalist John A. Torres — one county, one paper, cases that shaped the community.',
   'Murder on the Space Coast is the Florida Today newspaper''s show about Brevard County, on Florida''s Atlantic coast, hosted by journalist John A. Torres. Across six seasons it has covered the cases that shaped the community: the Gary Bennett case, the disappearance of Brandy Hall, and Jeffrey Abramowski, whose conviction was overturned and who was released in April 2025. Some of its cases have been picked up nationally, including by CBS''s 48 Hours. It is the most local show in the Florida guide: one county, one paper, told by a reporter who knows the area.',
   'US', 'United States',
   array['Murder','Missing Person','Cold Case','Investigative'], 'Serialized', 'Solo Host',
   'John A. Torres', null, 'Gannett',
   '89 episodes', 'About 25 min', 'Season 1, Episode 1',
   'https://podcasts.apple.com/us/podcast/murder-on-the-space-coast/id1135546231', 1135546231,
   'https://open.spotify.com/show/3Sjab7HJQQMTwEikmcelyS',
   'https://www.omnycontent.com/d/playlist/a858b0a5-e5e6-4a14-9717-a70b010facc1/6c32fe2a-7527-4559-b897-ab370147e602/61cbce74-5204-4af7-bf01-ab370147e615/podcast.rss',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts115/v4/93/9a/7e/939a7e13-966f-fde7-bc90-2486840069e9/mza_16304166224271122991.jpg/600x600bb.jpg'),
  ('Paradise After Dark: Missing & Unsolved', 'paradise-after-dark-missing-unsolved',
   'An independent Florida show from hosts Lauren and Ken, built around missing people, unsolved cases and cold cases, mostly in Florida.',
   'Paradise After Dark is an independent Florida show from hosts Lauren and Ken, built around missing people, unsolved cases and cold cases, mostly in Florida. The show works with the Florida Themis Project, a non-profit that funds investigative tools such as DNA testing for unsolved crimes, and several episodes are produced in conjunction with it. It is a campaigning show as much as a storytelling one: the episodes end with the sheriff''s office to contact and the number to call.',
   'US', 'United States',
   array['Missing Person','Cold Case','Murder','Investigative'], 'Episodic', 'Dual Host',
   'Lauren and Ken', null, 'Palmahawk Media',
   '213 episodes', 'About 45 min', null,
   'https://podcasts.apple.com/us/podcast/paradise-after-dark-missing-unsolved/id1363813766', 1363813766,
   'https://open.spotify.com/show/1Q26xuiZ75Y8ngLBUm2z3y',
   'https://www.spreaker.com/show/4216653/episodes/feed',
   'https://paradiseafterdark.com',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts126/v4/eb/05/cd/eb05cd79-6ac6-b601-afee-121c513495f0/mza_5634865290956892115.jpg/600x600bb.jpg'),
  ('Cold Case Florida', 'cold-case-florida',
   'The Florida Sheriffs Association''s own show: each episode walks through one unsolved Florida case with the detectives who still carry it.',
   'Cold Case Florida is the Florida Sheriffs Association''s own show, and the most official one in the Florida guide. Each episode walks through one unsolved case with the detectives who still carry it. The association says there are more than 19,000 unsolved homicides in Florida dating back to 1965, and the show exists to give the public a chance to help close them. The episode to start with is the October 2026 special on the 1973 murders of sisters Maggie and Mary Jenkins in the Florida Keys, a case the show first covered in July 2025 and which investigators said in September 2026 was solved through DNA testing and genetic genealogy, naming David Allen Snyder, who died in 2008.',
   'US', 'United States',
   array['Cold Case','Murder','Investigative'], 'Episodic', null,
   null, null, 'Florida Sheriffs Association',
   '13 episodes', 'About 25 min', 'Cold Case Solved 53 Years After Sisters Murdered in Key West',
   'https://podcasts.apple.com/us/podcast/cold-case-florida/id1741623465', 1741623465,
   null,
   'https://rss.libsyn.com/shows/488549/destinations/4167218.xml',
   'https://flsheriffs.org/category/podcasts/cold-case/',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/8a/18/c3/8a18c356-5252-d96c-7927-8f87d3516d20/mza_5841853228756015947.jpg/600x600bb.jpg'),
  ('Full Rigor: Florida True Crimes', 'full-rigor-florida-true-crimes',
   'Hubbard Radio''s Florida show, hosted by Karen Curtis and Jennifer Ross — short, news-led episodes on the week''s Florida crime stories.',
   'Full Rigor is Hubbard Radio''s Florida show, hosted by veteran investigative journalist Karen Curtis and Jennifer Ross. It is a news-led show: short episodes on the week''s Florida crime stories, from the Dan Markel murder and the Donna Adelson trial to the Versace murder, the Xbox murders and the Rosewood massacre, alongside "The Docket" round-ups of the week''s cases. It is the fastest way into Florida crime as it happens, rather than as history, and the back catalogue is the largest of any Florida-only show in the guide.',
   'US', 'United States',
   array['Murder','Missing Person','Cold Case','Investigative'], 'Episodic', 'Dual Host',
   'Karen Curtis and Jennifer Ross', null, 'Hubbard Podcasts',
   '334 episodes', 'About 20 min', null,
   'https://podcasts.apple.com/us/podcast/full-rigor-florida-true-crimes/id1460268436', 1460268436,
   null,
   'https://rss.art19.com/full-rigor-florida-true-crimes',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/86/17/f7/8617f7e1-80e1-7da5-1acc-6114e7426537/mza_2480196969312963089.jpeg/600x600bb.jpg'),
  ('Seeking Closure: Lee County''s Cold Cases', 'seeking-closure-lee-countys-cold-cases',
   'The Lee County Sheriff''s Office show: each episode explores an unsolved cold case from Lee County, in south-west Florida, some dating back decades.',
   'Seeking Closure is the Lee County Sheriff''s Office show, hosted by the office''s public information officers. Each episode explores an unsolved cold case from Lee County, in south-west Florida, some dating back decades — including the 1984 murder of James Weston Chambers, shot in his car on I-75 and revisited in November 2025 after a fingerprint hit — and some more recent, such as the 2015 murder of Teran Leaphart in Lehigh Acres. Like Cold Case Florida, it is made by the people carrying the cases, and it ends with the number to call: the Lee County Sheriff''s Office at 239-477-1000, or Southwest Florida Crime Stoppers.',
   'US', 'United States',
   array['Cold Case','Murder','Missing Person'], 'Episodic', null,
   'Lee County Sheriff''s Office', null, 'Lee County Sheriff''s Office',
   '26 episodes', 'About 30 min', null,
   'https://podcasts.apple.com/us/podcast/seeking-closure-lee-countys-cold-cases/id1590420012', 1590420012,
   'https://open.spotify.com/show/68wXR66md0E93CvPbYOnHz',
   'https://rss.buzzsprout.com/1870304.rss',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/75/23/3f/75233f54-6c86-eb79-c039-3e36f6e8d662/mza_16144263159132113496.jpg/600x600bb.jpg'),
  ('Florida Men on Florida Man', 'florida-men-on-florida-man',
   'A comedy show about Florida Man stories, not a serious investigation: two hosts read out the week''s most absurd Florida crime stories and talk through them.',
   'Florida Men on Florida Man is the outlier in the Florida guide: a comedy show about Florida Man stories, not a serious investigation show. Hosts Wayne McCarty and Josh Mills read out the week''s most absurd Florida crime stories and talk through them, alongside Florida history — from the state''s wealthiest mobster to legendary heroes of the frontier. New episodes air every Wednesday. Include it because it is genuinely Florida, and the best-known Florida podcast of its kind — but do not go in expecting Bone Valley: comedy first, crime second, and the jokes are about real people and real crimes.',
   'US', 'United States',
   array['Murder'], 'Episodic', 'Dual Host',
   'Wayne McCarty and Josh Mills', null, 'Florida Men on Florida Man',
   '482 episodes', 'About 50 min', null,
   'https://podcasts.apple.com/us/podcast/florida-men-on-florida-man/id1445754848', 1445754848,
   'https://open.spotify.com/show/2ZF3g4MCAFiDgvCkl8nWYf',
   'https://rss.libsyn.com/shows/143186/destinations/904169.xml',
   'https://www.fmofm.com',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts126/v4/80/33/10/80331057-a322-3902-cf74-16929e4cf623/mza_2512001650381034446.jpg/600x600bb.jpg')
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

-- Show what this migration added (or that it had already run).
select slug, title, country, episode_count, episode_length, rating, quick_verdict, is_published
from public.podcasts
where slug in ('murder-on-the-space-coast',
               'paradise-after-dark-missing-unsolved',
               'cold-case-florida',
               'full-rigor-florida-true-crimes',
               'seeking-closure-lee-countys-cold-cases',
               'florida-men-on-florida-man')
order by slug;
