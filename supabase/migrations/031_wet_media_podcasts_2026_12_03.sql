-- ============================================================
-- 031: add two WET Media podcasts
--      'Wait, Explain That?' and 'The Fifth Veil'
--      Submitted 3 Dec 2026; Heather Cook's answers received 4 Dec 2026
--
-- File name: 031_wet_media_podcasts_2026_12_03.sql
-- Place in: supabase/migrations/
--
-- Pattern: follows 026_nz_podcasts_2026_12_01.sql exactly — one
-- WITH new_rows (...) VALUES block, insert-select into
-- public.podcasts, idempotency guard: skip a row if its slug, or a
-- podcast with the same title (ignoring case and punctuation),
-- already exists. Insert-only; nothing existing is updated or
-- deleted. Extended with the extra columns 030 used
-- (website_url, image_url, rating, quick_verdict).
--
-- Sources, all verified 3 Dec 2026 (not from Heather alone):
--   * Promotion enquiries + Heather Cook's 3:13pm RSS correction
--     (info@listentruecrime.com). USE the individual Anchor RSS
--     feeds below, NOT the general waitexplainthat.com/feed/
--     given on the forms.
--   * RSS feeds fetched and parsed: WET 12 episodes, avg 34m41s
--     (range 14m32s–53m50s); Fifth Veil 5 items incl. 2-min teaser,
--     full episodes avg 63m42s.
--   * Apple Podcasts via iTunes lookup: WET id 6817349294,
--     Fifth Veil id 6835192956; feedUrl matches corrected RSS.
--   * Spotify: WET show 1iDf33kA9l3gOjV0t1swMD confirmed in
--     episode show notes. Fifth Veil: https://open.spotify.com/show/3Q0OCpkd0EysoJ2aV1MqmE
--     given by Heather 4 Dec 00:15.
--   * Cover art: Apple artworkUrl600, HTTP 200, image/jpeg,
--     600x600 (same source as migration 029). image_url is set
--     directly, per 029 — artwork_* flags are left for the
--     recovery/backfill logic, as 029 did.
--   * YouTube is NOT in PLATFORMS (lib/types/database.ts), so no
--     YouTube entry is made here. Heather confirmed both channels
--     4 Dec and wants them included — that needs a code change
--     to PLATFORMS, not this migration. Channels, for the record:
--     @waitexplainthatmedia (WET) and @the_fifth_veil
--     (Fifth Veil).
--
-- Decided by Daveo 4 Dec 2026:
--   * rating 7 provisional for both (same as NZ batch 028).
--     quick_verdict: NULL — left for Daveo to set later in Admin.
--   * best_episode_to_start and host_bio: set from Heather's
--     4 Dec reply — WET Ep 11 Christina Parcell;
--     Fifth Veil Ep 3 Skelton Brothers.
--   * binge_factor, factual_style, newsletter_worthy_summary,
--     if_you_liked_this, SEO fields: NULL — not supplied.
--
-- Notes:
--   * country 'US' / 'United States' — confirmed by Heather 4 Dec: Texas, United States.
--   * case_types and format_type below are editorial suggestions
--     from the episode subjects, using ONLY values from the
--     Admin form's CASE_TYPES_LIST (components/admin/podcast-form.tsx)
--     and format options Serialized/Episodic/Both. Daveo to
--     confirm or change in Admin after insert.
--   * Fifth Veil episode_count '5 episodes' — RSS has 5 items
--     including the teaser, so 4 full episodes + teaser.
--
-- Apply: GitHub -> Actions -> "Apply Supabase migration" -> Run workflow
--        -> file: 031_wet_media_podcasts_2026_12_03.sql
--        (Note: as of 2 Dec the SUPABASE_DB_URL repo secret was missing
--        and the workflow could not run — check that first. Or apply
--        via Claude Code in terminal, per the usual split.)
-- ============================================================

with new_rows (title, slug, short_description, description, country, country_name,
               case_types, format_type, host_style, host_name, host_bio, producer,
               episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, spotify_url, rss_url, website_url, image_url) as (
  values
  ('Wait, Explain That?', 'wait-explain-that',
   'Best friends Heather and Natalie dig into true crime, unsolved mysteries, bizarre history, cults, scams, psychology and espionage, working from court records, police reports and original documents.',
   'A conversational, evidence-driven true crime podcast hosted by best friends Heather Cook and Natalie. Each episode digs through records, tests popular explanations and explores the human stakes, covering true crime, unsolved mysteries, bizarre history, cults, scams, psychology and espionage, using court records, police reports and original documents.',
   'US', 'United States',
   array['Murder','Cold Case','Missing Person','Investigative'], 'Episodic', 'Dual Host',
   'Heather Cook and Natalie Ishimoto', 'Heather Cook is a Texas-based entrepreneur, independent investigative researcher and founder of WET Media, whose relentless curiosity and willingness to challenge accepted narratives drive her work in true crime. Natalie Ishimoto brings a sharp wit, natural skepticism and an empathetic perspective, making her the perfect counterpart to Heather''s investigative approach. Together, they share a genuine fascination with human behavior, a healthy distrust of easy answers and a belief that the most important questions are often the ones nobody is asking.', 'WET Media',
   '12 episodes', 'About 35 min', 'Episode 11 — The Christina Parcell Murder',
   'https://podcasts.apple.com/us/podcast/wait-explain-that/id6817349294', 6817349294,
   'https://open.spotify.com/show/1iDf33kA9l3gOjV0t1swMD',
   'https://anchor.fm/s/11708911c/podcast/rss',
   'https://waitexplainthat.com',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/2a/ef/7b/2aef7b00-0dfe-ae3b-cbb9-20c38f284ba0/mza_4053686286195563872.jpg/600x600bb.jpg'),

  ('The Fifth Veil', 'the-fifth-veil',
   'Heather Cook''s solo documentary series, taking listeners beyond the headlines with real police interviews, original recordings, court documents and firsthand accounts.',
   'An immersive true-crime documentary series hosted by Heather Cook, taking listeners beyond the headlines into in-depth true crime investigations. The series uses original investigative audio and public records, including real police interviews, original recordings, court documents and firsthand accounts.',
   'US', 'United States',
   array['Murder','Missing Person','Investigative','Courtroom'], 'Episodic', 'Single Host',
   'Heather Cook', 'Heather Cook is an independent investigative researcher, documentary storyteller, entrepreneur and founder of WET Media. Known for her direct approach and attention to detail, she immerses herself in original investigative records, court proceedings and forensic evidence to examine not only what happened, but what may have been overlooked and why. Her work is driven by the belief that victims deserve more than a retelling of their tragedies — they deserve thorough, responsible examination of the circumstances surrounding them.', 'WET Media',
   '5 episodes', 'About 64 min', 'Episode 3 — The Boys Who Never Came Home: The Skelton Brothers',
   'https://podcasts.apple.com/us/podcast/the-fifth-veil/id6835192956', 6835192956,
   'https://open.spotify.com/show/3Q0OCpkd0EysoJ2aV1MqmE',
   'https://anchor.fm/s/117061338/podcast/rss',
   'https://waitexplainthat.com/the-fifth-veil/',
   'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/c9/40/c8/c940c86e-89db-f2cc-2b90-93b66ea2b1bf/mza_16677611845185727987.jpg/600x600bb.jpg')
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
where slug in ('wait-explain-that','the-fifth-veil')
order by slug;

