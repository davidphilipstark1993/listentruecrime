-- ============================================================
-- 032: add seven South Africa podcast profiles for the
--      South Africa guide (best-south-african-true-crime-podcasts)
--
-- File name: 032_sa_podcasts_2026_12_05.sql
-- Place in: supabase/migrations/
--
-- Pattern: follows 031_wet_media_podcasts_2026_12_03.sql exactly
-- — one WITH new_rows (...) VALUES block, insert-select into
-- public.podcasts, idempotency guard: skip a row if its slug, or a
-- podcast with the same title (ignoring case and punctuation),
-- already exists. Insert-only; nothing existing is updated or
-- deleted.
--
-- Sources, all verified 5 Dec 2026:
--   * Apple Podcasts via iTunes lookup (country=ZA): all seven
--     IDs resolve, country ZAF. Artwork is Apple artworkUrl600,
--     HTTP 200, 600x600.
--   * RSS feeds fetched and parsed for every show: episode
--     counts, durations and descriptions come from the feeds.
--   * Spotify: only Devilsdorp has a verified
--     open.spotify.com/show/ URL
--     (https://open.spotify.com/show/4U3sk7JXDstwXUMfVAsUeB).
--     The other six have spotify_url NULL — do not invent one.
--   * Websites are the RSS <link> for each feed, except
--     My Only Story (myonlystory.org 404, left NULL) and
--     MISSING MATTHEW (RSS link is media24.com, left NULL).
--
-- Left NULL on purpose:
--   * rating + quick_verdict: NULL. Daveo has not set a rating
--     for any of these. He sets these in Admin after listening.
--   * host_bio: NULL for all seven — no verified bio supplied.
--
-- Apply: PR -> merge -> Claude Code in terminal applies only
-- 032 in one transaction, verifies the seven slugs, checks the
-- seven live pages return 200. Do NOT re-apply 026-031.
-- ============================================================

with new_rows (title, slug, short_description, description, country, country_name,
               case_types, format_type, host_style, host_name, host_bio, producer,
               episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, spotify_url, rss_url, website_url, image_url) as (
  values
  ('My Only Story', 'my-only-story',
   'Deon Wiggett''s live investigation into child sexual abuse and predators in South Africa''s top schools, across two seasons.',
   'Deon Wiggett''s series, made with News24, is a live investigation, not a retelling. Season 1, four episodes from November 2019, is Wiggett''s own investigation into child sexual abuse. Season 2, Back to School, six episodes from September to October 2021, starts with a boy who died in the clinic of an elite South African school in 2018 and follows Wiggett as he looks for predators hiding in plain sight in the country''s top schools. The feed runs to 14 episodes in total, and Season 2 won gold in the Serialised Podcast category at the 2022 New York Festivals Radio Awards.',
   'ZA', 'South Africa',
   array['Investigative','Systemic Injustice'], 'Serialized', 'Single Host',
   'Deon Wiggett', null, 'News24',
   '14 episodes', 'About 39 min', 'Season 1, Episode 1 — Something I Saw',
   'https://podcasts.apple.com/za/podcast/my-only-story/id1485543075', 1485543075,
   null,
   'https://rss.buzzsprout.com/685028.rss',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/a2/50/11/a2501162-a660-e2d5-cdfb-695f1465bc18/mza_6352716726717597118.jpg/600x600bb.jpg'),

  ('Devilsdorp - The Official Companion Podcast', 'devilsdorp-the-official-companion-podcast',
   'Nicole Engelbrecht''s companion to the Showmax documentary on the Krugersdorp cult killings — extended interviews on how religion was weaponised and the psychology of the offenders.',
   'In a South African first, Showmax brings you Devilsdorp – The Official Companion Podcast to the Showmax Original series Devilsdorp. Join true-crime podcaster Nicole Engelbrecht in a deep dive of the Krugersdorp Cult Killings case in which the themes presented in Devilsdorp are explored in greater detail and from different perspectives. The companion podcast is four episodes plus a trailer, released in August 2021, with extended interviews with the journalists, the psychologist Louis Awerbuck, and Captain Ben Booysen, the senior investigating officer.',
   'ZA', 'South Africa',
   array['Murder','Serial Killer','Organised Crime'], 'Serialized', 'Single Host',
   'Nicole Engelbrecht', null, 'Killer Audio Creations',
   '5 episodes', 'About 50 min', 'Episode 1 — Halos in Hell',
   'https://podcasts.apple.com/za/podcast/devilsdorp-the-official-companion-podcast/id1579626063', 1579626063,
   'https://open.spotify.com/show/4U3sk7JXDstwXUMfVAsUeB',
   'https://rss.iono.fm/rss/chan/6598',
   'https://truecrimesouthafrica.com/',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/49/2e/7f/492e7fc4-1ff1-ae2b-a4ed-9680bee4ea81/mza_17134184506288857022.jpeg/600x600bb.jpg'),

  ('Murder and Mayhem: South African True Crime', 'murder-and-mayhem-south-african-true-crime',
   'Bella Monsoon looks at South African crimes from a psychological viewpoint, a new case most weeks, with the motives behind it to the fore.',
   'The Murder & Mayhem: South African True Crime podcast explores real life crimes occurring within South Africa from a psychological viewpoint. Every week a new case is examined and we delve head-first into the motives that drive people to do what they do. Host Bella Monsoon is a registered mental health professional who describes herself as South Africa''s first trauma-informed true crime creator. The feed runs to 55 episodes, most around half an hour, from the murder of Deveney Nel and the serial crimes of Johan Jacobus Williams to the Kruger Park murders of Ernst and Dina Marais in May 2026.',
   'ZA', 'South Africa',
   array['Murder','Serial Killer','Investigative'], 'Episodic', 'Single Host',
   'Bella Monsoon', null, 'Bella Monsoon',
   '55 episodes', 'About 41 min', null,
   'https://podcasts.apple.com/za/podcast/murder-and-mayhem-south-african-true-crime/id1592533041', 1592533041,
   null,
   'https://feed.podbean.com/murderandmayhemsouthafricantruecrime/feed.xml',
   'https://murderandmayhemsouthafricantruecrime.podbean.com',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts116/v4/05/f0/93/05f09357-9e9c-4787-54f7-21c924f53092/mza_6698764039900797729.jpg/600x600bb.jpg'),

  ('Murder & Mystery Mzansi | South African True Crime', 'murder-mystery-mzansi',
   'Savannah covers South Africa''s most chilling crimes, unsolved mysteries and township legends in short episodes of about 20 minutes.',
   'Welcome to Murder & Mystery Mzansi, the true crime podcast where we dig into South Africa''s most chilling crimes, unsolved mysteries, unimaginable tales and stories that will have you triple checking your burglar bars every night. Host Savannah covers South Africa''s most chilling crimes, unsolved mysteries and township legends in short episodes of about 20 minutes. Apple lists eight episodes, and the show is a one-person, independent production.',
   'ZA', 'South Africa',
   array['Murder','Cold Case','Missing Person','Investigative'], 'Episodic', 'Single Host',
   'Savannah', null, 'Savannah',
   '8 episodes', 'About 19 min', 'Episode 1',
   'https://podcasts.apple.com/za/podcast/murder-mystery-mzansi-south-africa/id1836716968', 1836716968,
   null,
   'https://anchor.fm/s/108135e80/podcast/rss',
   'https://podcasters.spotify.com/pod/show/murder-mystery-mzansi',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/e5/48/f0/e548f07a-fe63-23d7-2df9-652a339a9754/mza_8031340780673782763.jpg/600x600bb.jpg'),

  ('Stella Murders: The Official Companion Podcast', 'stella-murders-the-official-companion-podcast',
   'Nicole Engelbrecht''s companion to the Showmax documentary on the murders of Stella schoolgirls Sharnelle Hough and Marna Engelbrecht — two episodes answering the questions the documentary leaves open.',
   'In the official companion podcast to the Showmax Original documentary Stella Murders, true crime podcaster and author Nicole Engelbrecht delves down into the themes presented in the documentary and attempts to answer the unanswered questions about the murders of Stella schoolgirls, Sharnelle Hough and Marna Engelbrecht. Two episodes plus a trailer, from March 2023. The first episode meets the town of Stella, a small cattle-farming town in North West province; the second looks at abusive and coercive relationships and the role personality disorders may play in deception and manipulation.',
   'ZA', 'South Africa',
   array['Murder','Investigative'], 'Serialized', 'Single Host',
   'Nicole Engelbrecht', null, 'Killer Audio Creations',
   '3 episodes', 'About 58 min', 'Episode 1 — Meet Stella',
   'https://podcasts.apple.com/za/podcast/stella-murders-the-official-companion-podcast/id1678032376', 1678032376,
   null,
   'https://rss.iono.fm/rss/chan/7906',
   'https://truecrimesouthafrica.com/',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/eb/28/1a/eb281a63-3260-8da3-4a7e-f2f795caff3d/mza_7945148423082103188.jpeg/600x600bb.jpg'),

  ('Rosemary''s Hitlist: The Official Companion Podcast', 'rosemarys-hitlist-the-official-companion-podcast',
   'Nicole Engelbrecht and Mfundo Ndala''s companion to the Showmax documentary on Nomia Rosemary Ndlovu — four episodes on the funeral-policy fraud, the fact the offender was a police officer, and the cultural background of the case.',
   'Join hosts Nicole Engelbrecht and Mfundo Ndala for a 4-part companion podcast that deep-dives into the Showmax Original documentary Rosemary''s Hitlist. The documentary is about Nomia Rosemary Ndlovu, a police officer whose story the documentary presents as a serial-killer case. The companion podcast, four episodes plus a trailer from 2023, takes one theme per episode: the funeral policies used to commit fraud around the murders, the fact that the offender was a police officer, and the cultural and traditional beliefs in the background of the case.',
   'ZA', 'South Africa',
   array['Murder','Serial Killer','Fraud','Investigative'], 'Serialized', 'Dual Host',
   'Nicole Engelbrecht and Mfundo Ndala', null, 'Killer Audio Creations',
   '5 episodes', 'About 54 min', 'Episode 1 — Insured for Death',
   'https://podcasts.apple.com/za/podcast/rosemarys-hitlist-the-official-companion-podcast/id1696556550', 1696556550,
   null,
   'https://rss.iono.fm/rss/chan/8186',
   'https://truecrimesouthafrica.com/',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/59/3f/05/593f05e1-9bb1-2ed0-033a-9f39d69e1e2f/mza_1780415099101845433.jpeg/600x600bb.jpg'),

  ('News24 | MISSING MATTHEW', 'missing-matthew',
   'News24''s three short episodes on the disappearance of nine-year-old Matthew Ohlsson from Mitchells Plain in 1997 — a cold case that has never been solved.',
   'In this new podcast series by News24 we delve into the disappearance of 9-year-old Matthew Ohlsson who vanished without a trace 23 years ago. It is a cold case that has baffled police officers and private investigators. Presented by Catherine Rice, three short episodes from December 2020 to January 2021, about 14 to 20 minutes each. The first episode tells what happened; the second follows the false hopes and dead ends of the investigation; the third is about the family''s despair, and the work they have since done helping other families of missing children.',
   'ZA', 'South Africa',
   array['Missing Person','Cold Case','Investigative'], 'Serialized', 'Single Host',
   'Catherine Rice', null, 'News24',
   '3 episodes', 'About 16 min', 'Episode 1',
   'https://podcasts.apple.com/za/podcast/news24-missing-matthew/id1544925734', 1544925734,
   null,
   'https://rss.iono.fm/rss/chan/5980',
   null,
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/35/9a/3b/359a3ba8-2dfe-1633-6da0-7a73a8d74f07/mza_16476954660000909310.jpeg/600x600bb.jpg')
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
where slug in ('my-only-story','devilsdorp-the-official-companion-podcast','murder-and-mayhem-south-african-true-crime','murder-mystery-mzansi','stella-murders-the-official-companion-podcast','rosemarys-hitlist-the-official-companion-podcast','missing-matthew')
order by slug;
