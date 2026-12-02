-- 030: DB work, 2 Dec 2026
--   Step 3  Uncover duplicate: canonical = uncover-cbc; unpublish uncover (301 in next.config.js).
--   Step 4  Unpublish the two AU duplicates already 301'd in PR #112.
--   Step 5  Update surviving AU rows (Crime Interrupted Series 4; Australian True Crime host).
--   Step 6  New CA profiles: The Next Call, Kuper Island.
-- Never deletes rows. Ratings/reviews stay attached to the unpublished rows.
-- RSS URLs below were fetched and parsed on 2 Dec 2026 (HTTP 200, channel titles match).

-- Step 3 ---------------------------------------------------------------------
update public.podcasts set is_published = false, updated_at = now()
where slug = 'uncover' and is_published = true;

-- Step 4 ---------------------------------------------------------------------
update public.podcasts set is_published = false, updated_at = now()
where slug in ('crime-interrupted', 'australian-true-crime-meshel-laurie') and is_published = true;

-- Step 5 ---------------------------------------------------------------------
update public.podcasts set
  description = 'Crime Interrupted goes inside real Australian Federal Police and ACT Policing operations against organised crime, terrorist threats, child exploitation and human trafficking. A Casefile Presents series, narrated by Casey. Series 4 dropped in full on 30 November 2026: five episodes of about 50 to 70 minutes covering Operations Skarde, Tamar, Cupola, Avalon and Bourscheid.',
  episode_count = '23 episodes across four series (Series 4 released in full 30 Nov 2026)',
  episode_length = 'About 50-70 min',
  apple_collection_id = 1607500115,
  rss_url = 'https://feeds.acast.com/public/shows/675a42853a157fb6cbedab7a',
  updated_at = now()
where slug = 'casefile-presents-crime-interrupted';

update public.podcasts set
  host_name = 'Meshel Laurie',
  description = 'A long-running Australian podcast hosted by Meshel Laurie, covering the full breadth of Australian criminal cases: murder, disappearances, cold cases, high-profile trials, and institutional failures that international shows routinely overlook. Author and journalist Emily Webb co-hosted the show with Laurie from its launch; Laurie now hosts it solo.',
  updated_at = now()
where slug = 'australian-true-crime';

-- Step 6 ---------------------------------------------------------------------
insert into public.podcasts
  (title, slug, description, country, country_name, case_types, format_type, host_style,
   host_name, producer, episode_count, episode_length, best_episode_to_start,
   platforms, platform_urls, apple_collection_id, rss_url, website_url,
   image_url, rating, quick_verdict, is_published)
select
  'The Next Call', 'the-next-call',
  'From David Ridgen, the creator of Someone Knows Something, The Next Call investigates unsolved cases by phone, calling victims'' families, police, witnesses and potential suspects. The first case is Melanie Ethier, 15, who disappeared in September 1996 in New Liskeard, Ontario, told in five episodes released June to July 2021. Later cases cover Terrie Dauphinais, killed in her Calgary home in 2002, and Nadia Atwi, missing since December 2017.',
  'CA', 'Canada', array['Missing Person', 'Cold Case', 'Murder'], 'Serialized', 'Solo Host',
  'David Ridgen', 'CBC Podcasts',
  '15 episodes plus a trailer across three cases (2021-2024)', 'About 30-55 min',
  '"The case of Melanie Ethier: Episode 1" (8 Jun 2021); listen in order.',
  array['Apple Podcasts', 'CBC Listen', 'RSS'],
  jsonb_build_object('Apple Podcasts', 'https://podcasts.apple.com/ca/podcast/id1568572041',
                     'RSS', 'https://www.cbc.ca/podcasting/includes/thenextcall.xml'),
  1568572041, 'https://www.cbc.ca/podcasting/includes/thenextcall.xml', null,
  '', null, null, true
where not exists (select 1 from public.podcasts where slug = 'the-next-call');

insert into public.podcasts
  (title, slug, description, country, country_name, case_types, format_type, host_style,
   host_name, producer, episode_count, episode_length, best_episode_to_start,
   platforms, platform_urls, apple_collection_id, rss_url, website_url,
   image_url, rating, quick_verdict, is_published)
select
  'Kuper Island', 'kuper-island',
  'Duncan McCue investigates the Kuper Island Indian Residential School on Penelakut Island, British Columbia, through the stories of four students: three who survived and one who did not. National Centre for Truth and Reconciliation records show 121 students died at the school. Eight episodes, released weekly from May 2022.',
  'CA', 'Canada', array['Systemic Injustice', 'Historical Crime', 'Investigative'], 'Serialized', 'Solo Host',
  'Duncan McCue', 'CBC Podcasts',
  '8 episodes plus a trailer (16 May - 4 Jul 2022) and a 2026 bonus episode', 'About 32-52 min',
  '"E1: A School They Called Alcatraz" (16 May 2022); listen in order.',
  array['Apple Podcasts', 'CBC Listen', 'RSS'],
  jsonb_build_object('Apple Podcasts', 'https://podcasts.apple.com/ca/podcast/id1623248767',
                     'RSS', 'https://www.cbc.ca/podcasting/includes/kuperisland.xml'),
  1623248767, 'https://www.cbc.ca/podcasting/includes/kuperisland.xml', null,
  '', null, null, true
where not exists (select 1 from public.podcasts where slug = 'kuper-island');
