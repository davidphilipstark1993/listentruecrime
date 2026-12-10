-- Podcast directory cleanup, 10 Dec 2026.
--
-- 1. Unpublish three rows that are not verifiable podcasts. Their URLs now
--    redirect (next.config.js) to the matching documentary guides.
--    * night-stalker-the-hunt-for-a-serial-killer: a Netflix documentary series.
--    * missing-the-laci-peterson-story: an Oxygen TV documentary series.
--    * the-laci-peterson-podcast: no host, episode count or feed could be
--      matched to a verifiable show.
UPDATE podcasts
SET is_published = false
WHERE slug IN (
  'night-stalker-the-hunt-for-a-serial-killer',
  'missing-the-laci-peterson-story',
  'the-laci-peterson-podcast'
);

-- 2. The Clearing is a real show (Pineapple Street Media / Gimlet, 2019, hosted
--    by Josh Dean with April Balascio; Apple Podcasts id 1471432747), but its
--    row described a different, non-existent cult podcast. Correct the copy
--    rather than unpublish: the serial killer guide features it.
UPDATE podcasts
SET description = 'In 2009 April Balascio called police with a tip about an unsolved 1980 double murder: she believed the killer was her father, Edward Wayne Edwards. Journalist Josh Dean and Balascio go back through her childhood and the tapes her father recorded about himself, and test the online legend that grew around him against the evidence.',
    short_description = 'April Balascio and journalist Josh Dean revisit her father, the convicted killer Edward Wayne Edwards.',
    newsletter_worthy_summary = 'The Clearing is a family story told from the inside: April Balascio, who reported her own father to police, revisits her childhood with Edward Wayne Edwards, and the series is careful about which claims about him hold up.',
    case_types = ARRAY['Serial Killer', 'Cold Case', 'Murder'],
    host_name = 'Josh Dean',
    producer = 'Pineapple Street Media / Gimlet',
    episode_count = '11 episodes',
    apple_collection_id = 1471432747,
    updated_at = now()
WHERE slug = 'the-clearing';
