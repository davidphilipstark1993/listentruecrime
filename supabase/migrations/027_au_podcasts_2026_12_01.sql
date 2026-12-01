-- ============================================================
-- 027: add two Australian podcasts covered by the guide
--      /blog/best-australian-true-crime-podcasts (1 Dec 2026)
--
-- Every field was checked against the show's own Apple Podcasts
-- listing and the draft profiles on 1 Dec 2026. Editorial fields
-- are set only where David decided them: Bowraville rating 7.0
-- (provisional, no verdict label yet — David to set in Admin);
-- Who the Hell is Hamish? rating 9.0, verdict "Must listen"
-- (David has listened to it and rates it highly).
--
-- RSS URLs could NOT be verified for either show (both are hosted
-- on Omny Studio; no verifiable RSS URL was found in search), so
-- rss_url is left NULL on purpose — do not invent one. image_url
-- is left empty so artwork recovery fills it.
--
-- Insert-only and safe to re-run: a row is skipped if its slug, or a
-- podcast with the same title (ignoring case and punctuation), already
-- exists. Nothing existing is updated or deleted.
--
-- Apply: GitHub -> Actions -> "Apply Supabase migration" -> Run workflow
--        -> file: 027_au_podcasts_2026_12_01.sql
-- ============================================================

with new_rows (title, slug, short_description, description, case_types, format_type, host_style,
               host_name, producer, episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, rss_url, rating, rating_is_provisional, quick_verdict) as (
  values
  ('Bowraville', 'bowraville',
   'Dan Box investigates the murders of three Aboriginal children in Bowraville, NSW, over five months in 1990-91. No one has ever been convicted.',
   'Dan Box''s investigation, for The Australian, into the deaths of three Aboriginal children in Bowraville, a small timber town on the New South Wales mid-north coast, over five months between September 1990 and February 1991. Colleen Walker, 16, was last seen on 13 September 1990 and her body has never been found; Evelyn Greenup, four, disappeared on 4 October 1990 and her remains were found in April 1991; Clinton Speedy-Duroux, 16, was last seen on 1 February 1991 and his remains were found on 18 February 1991. No one has ever been convicted. A local man was charged over Clinton and Evelyn and acquitted at separate trials in 1994 and 2006; no charge has ever been laid over Colleen. A retrial bid was dismissed in September 2018 and the High Court refused leave to appeal in March 2019. The series won two Walkley Awards in 2016.',
   array['Murder','Cold Case','Investigative'], 'Serialized', 'Single Host',
   'Dan Box', 'The Australian', '5 episodes plus a bonus episode', 'About 20 to 31 min',
   'Episode 1, "The Murders" (3 May 2016), in order',
   'https://podcasts.apple.com/us/podcast/bowraville/id1114426136', 1114426136,
   null, 7.0, true, null),

  ('Who the Hell is Hamish?', 'who-the-hell-is-hamish',
   'Greg Bearup investigates serial conman Hamish McLaren, who stole millions through Ponzi schemes and romance fraud.',
   'Greg Bearup''s investigation, for The Australian, into Hamish McLaren — born Hamish Watson — a Sydney conman who spent three decades reinventing himself under a string of aliases and defrauding people through romance and fake investment schemes. McLaren pleaded guilty in June 2019 to 17 counts of dishonestly obtaining financial advantage by deception and one count of knowingly dealing with the proceeds of crime; the Australian offending alone, between May 2011 and July 2017, took more than $7.6 million from 15 known victims. He was sentenced in June 2019 to 16 years (non-parole 12); on appeal in February 2021 that was reduced to 12 years (non-parole 9).',
   array['Fraud','Investigative'], 'Serialized', 'Single Host',
   'Greg Bearup', 'The Australian', '8 main episodes plus bonus episodes', 'About 35 to 50 min',
   'Episode 1, "The Day Max Died" (7 February 2019), in order',
   'https://podcasts.apple.com/us/podcast/who-the-hell-is-hamish/id1451470931', 1451470931,
   null, 9.0, false, 'Must listen')
)
insert into public.podcasts
  (title, slug, short_description, description, country, country_name, case_types, format_type,
   host_style, host_name, producer, episode_count, episode_length, best_episode_to_start,
   platforms, platform_urls, apple_collection_id, rss_url, rating, rating_is_provisional, quick_verdict, is_published, is_featured)
select
  r.title, r.slug, r.short_description, r.description, 'AU', 'Australia', r.case_types, r.format_type,
  r.host_style, r.host_name, r.producer, r.episode_count, r.episode_length, r.best_episode_to_start,
  array['Apple Podcasts'], jsonb_build_object('Apple Podcasts', r.apple_url), r.apple_collection_id, r.rss_url,
  r.rating, r.rating_is_provisional, r.quick_verdict,
  true, false
from new_rows r
where not exists (
  select 1 from public.podcasts p
  where p.slug = r.slug
     or regexp_replace(lower(p.title), '[^a-z0-9]', '', 'g') = regexp_replace(lower(r.title), '[^a-z0-9]', '', 'g')
);

-- Show what this migration added (or that it had already run).
select slug, title, country, episode_count, rating, rating_is_provisional, quick_verdict
from public.podcasts
where slug in ('bowraville','who-the-hell-is-hamish')
order by slug;
