-- ============================================================
-- 026: add eight New Zealand podcasts covered by the guide
--      /blog/best-new-zealand-true-crime-podcasts (1 Dec 2026)
--
-- Every field was checked against the show's own RSS feed and Apple
-- Podcasts listing on 1 Dec 2026. Editorial fields (quick_verdict,
-- binge_factor, newsletter summary...) are left empty on purpose, and
-- image_url is left empty so artwork recovery fills it.
--
-- Insert-only and safe to re-run: a row is skipped if its slug, or a
-- podcast with the same title (ignoring case and punctuation), already
-- exists. Nothing existing is updated or deleted.
--
-- Apply: GitHub -> Actions -> "Apply Supabase migration" -> Run workflow
--        -> file: 026_nz_podcasts_2026_12_01.sql
-- ============================================================

with new_rows (title, slug, short_description, description, case_types, format_type, host_style,
               host_name, producer, episode_count, episode_length, best_episode_to_start,
               apple_url, apple_collection_id, rss_url) as (
  values
  ('GUILT', 'guilt',
   'Ryan Wolf investigates Australasia''s most enduring unsolved cases, one season at a time.',
   'An independent investigative podcast from Brevity Studios in Auckland. Ryan Wolf takes one unsolved Australasian case per season. Season 7, Searching for Sara (from November 2026), looks for Sara Niethe, who disappeared on the Hauraki Plains in March 2003; Mark Pakenham admitted her manslaughter in 2013, but her body and car have never been found. Free episodes are released on Mondays during a season; Brevity+ subscribers get early, ad-free episodes and bonus content.',
   array['Cold Case','Missing Person','Investigative'], 'Serialized', 'Single Host',
   'Ryan Wolf', 'Brevity Studios', 'Ongoing (7 seasons)', 'About 50 min',
   'Season 7, Episode One, "I Love You, Mum" (10 November 2026)',
   'https://podcasts.apple.com/us/podcast/guilt/id1590713932', 1590713932,
   'https://feeds.acast.com/public/shows/61936078152f7c0012154d4c'),

  ('Crimes NZ', 'crimes-nz',
   'RNZ takes one of New Zealand''s biggest crimes per episode, with the investigators and journalists who know it best.',
   'Hosted by Jesse Mulligan, RNZ''s Crimes NZ digs into the biggest crimes in New Zealand history with the investigators and journalists who know each case best. It has covered 59 cases since June 2020, from Olivia Hope and Ben Smart (Case #001) to Grace Millane (Case #056) and Yanfei Bao (Case #059, September 2026). It runs in seasons, so there can be long gaps between episodes.',
   array['Murder','Cold Case'], 'Episodic', 'Single Host',
   'Jesse Mulligan', 'RNZ', '59 cases plus a bonus episode', 'About 30 min',
   'Any case you already know, or Case #001 - Olivia Hope and Ben Smart',
   'https://podcasts.apple.com/us/podcast/crimes-nz/id1520139798', 1520139798,
   'https://www.rnz.co.nz/podcasts/acast/crimes-nz.rss'),

  ('The Commune', 'the-commune',
   'A 12-part Stuff documentary about Centrepoint, the notorious free-love commune near Auckland. Not a whodunnit: a whydunnit.',
   'Adam Dudding and Eugene Bingham''s 12-part Stuff documentary, released in June 2022, about Centrepoint, the free-love commune outside Auckland that ran from 1977 to 2000, and how educated, professional adults came to take part in what went on there under its leader, Bert Potter. Content note: the series deals with the sexual abuse of children.',
   array['Cult','Investigative'], 'Serialized', 'Dual Host',
   'Adam Dudding and Eugene Bingham', 'Stuff Audio', '12 episodes', null,
   'Episode 1, "Open Day"',
   'https://podcasts.apple.com/us/podcast/the-commune/id1624791997', 1624791997,
   'https://feeds.megaphone.fm/thecommune'),

  ('Gone Fishing', 'gone-fishing',
   'The award-winning RNZ and Stuff series that re-examined Gail Maney''s murder conviction, which was overturned in 2024.',
   'Amy Maas and Adam Dudding''s eight-part RNZ and Stuff series (June 2018) re-examined the conviction of Gail Maney for the 1989 murder of Deane Fuller-Sandys, a West Auckland tyre-fitter first thought to have drowned while fishing at Whatipu. Maney always said she never met him. In July 2024 the Crown accepted there had been a miscarriage of justice, and in October 2024 the Court of Appeal acquitted her. The feed includes a 2019 update and a 2024 bonus episode on the appeal.',
   array['Wrongful Conviction','Murder','Investigative'], 'Serialized', 'Dual Host',
   'Amy Maas and Adam Dudding', 'RNZ and Stuff', '8 episodes plus 2 updates', null,
   'Part one, "The Fire", in order, then the 2019 and 2024 updates',
   'https://podcasts.apple.com/us/podcast/gone-fishing/id1400577900', 1400577900,
   'https://feeds.megaphone.fm/OUAOS6057364298'),

  ('The Trial (Stuff)', 'the-trial-stuff',
   'Stuff follows a New Zealand High Court murder trial from start to finish, in episodes released as it unfolds.',
   'Stuff''s The Trial follows a High Court case from start to finish. Season 1 (2023, presented by Michael Wright) covered the murder trial of David Benbow over the disappearance of his childhood friend Michael McGrath; the first jury could not agree, and Benbow was found guilty at a retrial in October 2023. Season 2 (2024, presented by Philippa Tolley) followed the trial of Philip Polkinghorne, who was found not guilty of murdering his wife, Pauline Hanna.',
   array['Courtroom','Murder'], 'Serialized', 'Single Host',
   'Michael Wright (S1), Philippa Tolley (S2)', 'Stuff Audio', '2 seasons', null,
   'Season 2, Episode 1, then follow the trial in order',
   'https://podcasts.apple.com/us/podcast/the-trial/id1677445365', 1677445365,
   'https://feeds.megaphone.fm/thetrial'),

  ('The Lost (RNZ)', 'the-lost-rnz',
   'Paloma Migone tells the stories of five New Zealanders who never came home, and talks to the families still waiting.',
   'RNZ''s five-part series from November 2017, presented by Paloma Migone, on New Zealand''s missing people: Kirsa Jensen, Judith Yorke, Jim Donnelly, Jefferie Hill and Francesca Martin. Each episode takes one cold case and talks to the family still waiting for answers.',
   array['Missing Person','Cold Case'], 'Episodic', 'Single Host',
   'Paloma Migone', 'RNZ', '5 episodes', null,
   'Episode 1, Kirsa Jensen',
   'https://podcasts.apple.com/us/podcast/the-lost/id1300332582', 1300332582,
   'https://www.rnz.co.nz/podcasts/acast/the-lost.rss'),

  ('The Lost Boy (Stuff)', 'the-lost-boy-stuff',
   'In 2015 John Beckenridge took his stepson Mike from school and vanished. Stuff weighs whether they are alive or dead.',
   'Michael Wright and Shannon Redstall''s six-part Stuff series (2024) follows the disappearance of John Beckenridge and his stepson Mike in Southland in 2015: cryptic phone messages, a car that went off an 80-metre cliff, and claims of secret bank accounts and border crossings. In March 2026 the coroner found the pair most likely died at Curio Bay and called the staged-escape theory implausible; Mike''s mother does not accept the finding. Bonus episodes cover the coroner''s hearing and decision. Contains strong language and references to self-harm and suicide.',
   array['Missing Person','Child Abduction'], 'Serialized', 'Dual Host',
   'Michael Wright and Shannon Redstall', 'Stuff Audio', '6 episodes plus bonus updates', null,
   'Episode one, "He''s my son too", then the bonus episode "The End of the Road"',
   'https://podcasts.apple.com/us/podcast/the-lost-boy/id1746641389', 1746641389,
   'https://feeds.megaphone.fm/thelostboy'),

  ('Chasing Ghosts', 'chasing-ghosts',
   'The NZ Herald revisits notable New Zealand cases in short seasons, from Amber-Lee Cruickshank to the Marlborough Sounds murders.',
   'A NZ Herald series of short seasons, each on one notable case from New Zealand''s past. The original 2017 season is Anna Leask''s investigation into the disappearance of two-year-old Amber-Lee Cruickshank at Kingston, Lake Wakatipu, in October 1992. Later seasons include Murder in the Sounds (Ben Smart, Olivia Hope and Scott Watson), Murder at the Racecourse Hotel and David Fisher''s The Puppeteer (2024). A new season, Shadow of the Guru, was announced in November 2026.',
   array['Missing Person','Cold Case','Murder'], 'Serialized', 'Single Host',
   'Anna Leask, David Fisher and others', 'NZ Herald', '5 seasons', null,
   'The original season, Episode One, "17/10/92"',
   'https://podcasts.apple.com/us/podcast/chasing-ghosts/id1299949050', 1299949050,
   'https://www.omnycontent.com/d/playlist/7784f840-c291-422a-924b-ad9000bbad71/fdf421b2-7fc2-4160-8b41-adf601890dab/4b178c16-787d-44d7-9aee-adf601890dd1/podcast.rss')
)
insert into public.podcasts
  (title, slug, short_description, description, country, country_name, case_types, format_type,
   host_style, host_name, producer, episode_count, episode_length, best_episode_to_start,
   platforms, platform_urls, apple_collection_id, rss_url, is_published, is_featured)
select
  r.title, r.slug, r.short_description, r.description, 'NZ', 'New Zealand', r.case_types, r.format_type,
  r.host_style, r.host_name, r.producer, r.episode_count, r.episode_length, r.best_episode_to_start,
  array['Apple Podcasts'], jsonb_build_object('Apple Podcasts', r.apple_url), r.apple_collection_id, r.rss_url,
  true, false
from new_rows r
where not exists (
  select 1 from public.podcasts p
  where p.slug = r.slug
     or regexp_replace(lower(p.title), '[^a-z0-9]', '', 'g') = regexp_replace(lower(r.title), '[^a-z0-9]', '', 'g')
);

-- Show what this migration added (or that it had already run).
select slug, title, country, episode_count
from public.podcasts
where slug in ('guilt','crimes-nz','the-commune','gone-fishing','the-trial-stuff','the-lost-rnz','the-lost-boy-stuff','chasing-ghosts')
order by slug;
