-- ============================================================
-- 034: add 5 missing Texas true crime podcasts
--      (the 5 shows in the Texas guide draft that were not
--      yet in the directory)
--
-- File name: 034_texas_podcasts_2026_12_07.sql
-- Place in: supabase/migrations/
--
-- Pattern: follows 033_ash_and_june_after_dark_2026_12_06.sql
-- exactly — one WITH new_rows (...) VALUES block,
-- insert-select into public.podcasts, idempotency guard:
-- skip a row if its slug, or a podcast with the same title
-- (ignoring case and punctuation), already exists.
-- Insert-only; nothing existing is updated or deleted.
-- Guard also skips a row whose Apple collection id already
-- exists. Added 7 Dec 2026: Gone Cold - Texas True Crime
-- (id 1214679007) is already published as slug 'gone-cold'
-- ("Gone Cold"), so that row is skipped and the Texas guide
-- links to /podcasts/gone-cold. Net effect: 4 new rows.
-- Rating differs from 033: these shows are NOT rated by
-- Daveo — rating NULL, rating_is_provisional false,
-- quick_verdict NULL. is_published true, is_featured false.
--
-- Sources, all verified 7 Dec 2026 (not from the guide
-- draft alone):
--   * Texas guide draft:
--     workspace/proactivity/ltc-texas-guide-draft.md
--     (7 Dec 2026) — host names, locations, best episodes.
--   * Apple Podcasts via iTunes lookup (country US):
--     ids 1214679007, 1692345999, 1526682330, 1507003806,
--     1537715382 — feedUrl, artworkUrl600 (HTTP 200,
--     image/jpeg, 600x600bb) and trackCount all confirmed.
--   * RSS feeds fetched and parsed 7 Dec 2026:
--     - Gone Cold: 396 items, avg 32.7 min, latest
--       30 Nov 2026 (still running). Owner: Vincent Strange.
--     - Tom Brown's Body: 11 items, avg 31.6 min, latest
--       12 Jun 2023. Episode 1 "A Pretty Little Place".
--     - Paper Ghosts: 58 items in the live feed, avg
--       34.0 min, latest 24 Dec 2025. Texas-season items
--       in the feed: "Introducing: Paper Ghosts: The Texas
--       Teen Murders" and 'Episode 1: "Forever Pain"'.
--       Apple trackCount is 74 — the feed returns fewer
--       items than Apple lists; episode_count below uses
--       the Apple figure (74 episodes, whole feed).
--     - True Crime Reporter: 135 items, avg 33.5 min,
--       latest 24 Nov 2026 (still running).
--     - Texas Wine and True Crime: 178 items, avg 46.0 min
--       (so 'About 45 min' — the guide draft's ~42 min came
--       from a secondary listing, superseded by the feed),
--       latest 11 Apr 2026 — feed quiet since April 2026.
--   * LTC slugs checked 7 Dec 2026 — all 404:
--     gone-cold-texas-true-crime, tom-browns-body,
--     paper-ghosts-the-texas-teen-murders,
--     true-crime-reporter, texas-wine-and-true-crime.
--   * Websites: truecrimereporter.com and
--     texaswineandtruecrime.com both HTTP 200 on 7 Dec 2026.
--     Tom Brown's Body website is the Texas Monthly
--     interactive page from the RSS <link>
--     (texasmonthly.com/interactive/tom-browns-body/) —
--     direct fetch returned 403 (bot protection), but the
--     URL comes from Texas Monthly's own feed.
--     iHeart Paper Ghosts page from the RSS <link> HTTP 200.
--     Gone Cold has no verified standalone website
--     (gonecoldpodcast.com did not respond) — website NULL.
--   * Hosts: Vincent Strange (RSS owner + Feedspot host),
--     Skip Hollandsworth (Apple page "Host" + Texas Monthly
--     credits), M. William Phelps (Feedspot / Listen Notes
--     host; iHeartPodcasts is the feed author), Robert Riggs
--     (Apple artistName + RSS itunes:author), Brandy and
--     Chris Diamond (Apple artistName + RSS author/owner).
--
-- Left NULL on purpose:
--   * spotify_url for ALL 5: the shows are listed as being
--     on Spotify in several directories, but no exact
--     open.spotify.com/show/... URL could be verified for
--     any of them. Do NOT guess Spotify URLs — add them in
--     Admin once verified. Platforms are therefore
--     Apple Podcasts + RSS only (the 033 CASE handles this).
--   * host_bio: NULL for all 5 — no host bios verified.
--   * producer: NULL except Tom Brown's Body (Texas Monthly)
--     and Paper Ghosts (iHeartPodcasts), which are the feed
--     owners. Gone Cold's feed author is "TTC Productions"
--     and Feedspot lists "Gone Cold Productions" — not
--     settled, so NULL. True Crime Reporter and Texas Wine
--     are self-produced; no producer verified.
--   * best_episode_to_start: NULL for True Crime Reporter
--     and Texas Wine and True Crime — no single best episode
--     verified; the guide says browse by case title.
--   * quick_verdict: NULL for all 5 — Daveo has not rated
--     or set verdicts for these shows.
--   * website_url: NULL for Gone Cold (see above).
--   * case_types and format_type are editorial suggestions
--     from the episode subjects, using ONLY values seen in
--     the 033 file (Murder, Missing Person, Cold Case,
--     Investigative). Daveo to confirm or change in Admin.
--
-- Notes:
--   * Paper Ghosts: ONLY Season 5, The Texas Teen Murders
--     (nine episodes, Weatherford 1983), is a Texas story.
--     The description below says this explicitly; do not
--     present the whole feed as Texas.
--   * True Crime Reporter: not every episode is a Texas
--     case — the description says so.
--   * Texas Wine and True Crime: cases are a mix of Texas
--     and national stories — the description says so.
--   * country 'US' / 'United States' for all 5. Locations
--     are in the descriptions (Fort Worth; Canadian, Texas;
--     Weatherford; Dallas; Farmers Branch).
--
-- Apply: PR -> merge -> Claude Code in terminal applies only
-- 034 in one transaction, verifies the 5 slugs, checks the
-- live pages return 200. Do NOT re-apply 026-033.
-- ============================================================

with new_rows (title, slug, short_description, description, country, country_name,
               case_types, format_type, host_style, host_name, host_bio, producer,
               episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, spotify_url, rss_url, website_url, image_url) as (
  values
  ('Gone Cold - Texas True Crime', 'gone-cold-texas-true-crime',
   'Unsolved homicides, missing persons and other mysteries from across Texas, told case by case from Fort Worth.',
   'Gone Cold - Texas True Crime features unsolved homicides, missing persons and other mysteries from throughout the Lone Star State. Host Vincent Strange, a Fort Worth aerospace technician, started the show in 2017 with his partner Erica after coming across the 1974 abduction and murder of Carla Walker in Fort Worth. They told her story to get people talking again — the case was reopened in 2019, and in 2021 Glen Samuel McCurley pleaded guilty to her murder, 47 years after she was killed. Since then the show has covered unsolved cases from across Texas, often in multi-part series, working directly with families. New episodes come out about once a week.',
   'US', 'United States',
   array['Murder','Missing Person','Cold Case','Investigative'], 'Episodic', 'Solo Host',
   'Vincent Strange', null, null,
   '396 episodes', 'About 30 min', 'The Carla Walker series',
   'https://podcasts.apple.com/us/podcast/gone-cold-texas-true-crime/id1214679007', 1214679007,
   null,
   'https://www.spreaker.com/show/3203003/episodes/feed',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/bb/ff/d0/bbffd071-575e-f3fa-3d0f-1dc0f85e125b/mza_4490738998032166235.jpg/600x600bb.jpg'),
  ('Tom Brown''s Body', 'tom-browns-body',
   'Texas Monthly writer Skip Hollandsworth investigates the 2016 disappearance and death of high school senior Tom Brown in Canadian, Texas — a case that remains unsolved.',
   'In 2016, a popular high school senior, Tom Brown, disappeared on the night before Thanksgiving in Canadian, a small town in the Texas Panhandle. His remains were found two years later. What happened to him that night is still not known. Acclaimed writer Skip Hollandsworth, of Texas Monthly, digs into the mystery in an eight-part series, plus updates — Apple lists 11 episodes in total. It is as much a portrait of a small town as it is a crime story: everyone in Canadian seems to have become a suspect, including Tom''s family and friends, the local sheriff, and a private investigator hired by his mother. The case has no ending, and the podcast does not pretend otherwise.',
   'US', 'United States',
   array['Murder','Missing Person','Cold Case','Investigative'], 'Serialized', 'Solo Host',
   'Skip Hollandsworth', null, 'Texas Monthly',
   '11 episodes', 'About 30 min', 'Episode 1 — A Pretty Little Place',
   'https://podcasts.apple.com/us/podcast/tom-browns-body/id1692345999', 1692345999,
   null,
   'https://www.spreaker.com/show/5887444/episodes/feed',
   'https://www.texasmonthly.com/interactive/tom-browns-body/',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts126/v4/e7/15/38/e7153810-19ac-0ef9-9c1c-a8d64316aea3/mza_3682176042978060156.jpg/600x600bb.jpg'),
  ('Paper Ghosts: The Texas Teen Murders', 'paper-ghosts-the-texas-teen-murders',
   'Investigative journalist M. William Phelps reopens the 1983 murders of two teenagers near Weatherford, Texas — Season 5 of Paper Ghosts, and the only Texas season.',
   'Paper Ghosts is an iHeartPodcasts series from investigative journalist and true crime author M. William Phelps, and each season takes one case. Only Season 5, The Texas Teen Murders, is a Texas story: it takes you back to 1983, when two teenagers were found murdered, execution-style, on a quiet Texas hill near Weatherford. What followed was decades of rumours, false leads, and a case law enforcement could never seem to close. Phelps works the case with new interviews and previously unheard recordings, and the season follows the investigation as it develops. The earlier Paper Ghosts seasons take place in New England, Ohio, the Midwest and the Ozarks — start with the Texas season, not Episode 1 of the feed. Apple lists 74 episodes across the whole feed; the Texas season is nine episodes.',
   'US', 'United States',
   array['Murder','Cold Case','Investigative'], 'Serialized', 'Solo Host',
   'M. William Phelps', null, 'iHeartPodcasts',
   '74 episodes', 'About 35 min', 'The Texas season, Episode 1 — "Forever Pain"',
   'https://podcasts.apple.com/us/podcast/paper-ghosts-the-texas-teen-murders/id1526682330', 1526682330,
   null,
   'https://www.omnycontent.com/d/playlist/e73c998e-6e60-432f-8610-ae210140c5b1/fb8d36cf-b165-4399-b277-ae2701747cf3/664846e2-642c-49b7-82d8-ae2701747d14/podcast.rss',
   'https://www.iheart.com/podcast/1119-paper-ghosts-70977237/',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/4c/15/f6/4c15f60c-bf59-c4f2-fbce-39133d9cb811/mza_13396667933309988260.jpg/600x600bb.jpg'),
  ('True Crime Reporter', 'true-crime-reporter',
   'Peabody Award-winning Dallas investigative reporter Robert Riggs takes listeners inside the yellow crime scene tape: Texas narcotics cases, serial killers and cold cases solved by forensic genetic genealogy.',
   'True Crime Reporter is the show of Robert Riggs, a Peabody Award-winning investigative reporter who spent his career at Dallas television stations WFAA and KTVT. Riggs takes listeners inside the yellow crime scene tape: Texas narcotics cases, serial killers, cold cases solved by forensic genetic genealogy, and the organised crime that runs through North and East Texas. One recent series follows "Mr Z", a meth kingpin from Athens, Texas, in the early 1980s. Riggs reports like a beat reporter, not a narrator. The show is episodic and wide-ranging, so check the episode description first — not every episode is a Texas case.',
   'US', 'United States',
   array['Murder','Cold Case','Investigative'], 'Episodic', 'Solo Host',
   'Robert Riggs', null, null,
   '135 episodes', 'About 30 min', null,
   'https://podcasts.apple.com/us/podcast/true-crime-reporter/id1507003806', 1507003806,
   null,
   'https://feeds.podcastmirror.com/true-crime-reporter',
   'https://www.truecrimereporter.com/',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/15/d6/2e/15d62e1b-3c4a-d521-4114-cea41b2ef801/mza_9856367179832484958.jpeg/600x600bb.jpg'),
  ('Texas Wine and True Crime', 'texas-wine-and-true-crime',
   'Brandy and Chris Diamond, a couple from Farmers Branch, review a Texas wine and discuss a Texas true crime case in each episode.',
   'Brandy and Chris Diamond, a couple from Farmers Branch, review a Texas wine and discuss a Texas true crime case in each episode. The show started during Covid, and has since done live shows at wineries from Abilene to Lubbock, and at the Dallas Public Library''s true crime weekend. Apple lists 178 episodes, most running about 45 minutes. The cases are a mix of Texas stories and national ones, so check the episode title first. The case closest to the hosts'' own community is one Brandy returns to most often — the 1988 disappearances of Susan Smalley and Stacie Madison, two high school seniors from Carrollton who have never been found.',
   'US', 'United States',
   array['Murder','Missing Person','Cold Case'], 'Episodic', 'Dual Host',
   'Brandy and Chris Diamond', null, null,
   '178 episodes', 'About 45 min', null,
   'https://podcasts.apple.com/us/podcast/texas-wine-and-true-crime/id1537715382', 1537715382,
   null,
   'https://rss.buzzsprout.com/1439896.rss',
   'https://www.texaswineandtruecrime.com/',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/33/50/5e/33505ed6-46df-cb86-7465-2a9febc1b193/mza_2737944220887648772.jpg/600x600bb.jpg')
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
     or (r.apple_collection_id is not null
         and p.apple_collection_id::text = r.apple_collection_id::text)
);

-- Show what this migration added (or that it had already run).
select slug, title, country, episode_count, episode_length, rating, quick_verdict, is_published
from public.podcasts
where slug in ('gone-cold-texas-true-crime', 'tom-browns-body', 'paper-ghosts-the-texas-teen-murders', 'true-crime-reporter', 'texas-wine-and-true-crime')
order by slug;
