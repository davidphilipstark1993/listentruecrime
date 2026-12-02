-- 029: cover artwork for the 10 NZ/AU podcast profiles added by migrations 026 and 027.
--
-- Source: Apple Podcasts artwork via the iTunes lookup API (artworkUrl600), checked 2 December 2026.
-- Every URL below was fetched and confirmed: HTTP 200, Content-Type image/jpeg, decoded size 600x600.
-- Each cover was checked visually against the show title and publisher (Stuff Audio for The Trial
-- and The Lost Boy; RNZ for The Lost; NZ Herald for Chasing Ghosts; The Australian for Bowraville
-- and Who the Hell is Hamish?). The Apple collection id matches each row's apple_collection_id.
--
-- Only image_url is set, and only while it is still empty, so re-running this file is safe and it
-- never overwrites artwork set by other means (e.g. artwork recovery). No other columns or rows change.
-- All 10 shows had verified artwork, so none is left without an image_url.

-- GUILT (Brevity Studios), Apple id 1590713932
update public.podcasts
   set image_url = 'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/cc/39/0e/cc390e68-2077-6234-cff6-c6b83311d51b/mza_2480589277144589252.jpeg/600x600bb.jpg'
 where slug = 'guilt'
   and (image_url is null or image_url = '');

-- Crimes NZ (RNZ), Apple id 1520139798
update public.podcasts
   set image_url = 'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/1b/83/e6/1b83e6b9-1da7-a364-21ad-e212cfb853b2/mza_6905187518410594167.jpg/600x600bb.jpg'
 where slug = 'crimes-nz'
   and (image_url is null or image_url = '');

-- The Commune (Stuff Audio), Apple id 1624791997
update public.podcasts
   set image_url = 'https://is1-ssl.mzstatic.com/image/thumb/Podcasts122/v4/e1/a3/14/e1a31412-eacc-b8f9-ca12-38f1ffd60a1c/mza_11189157367776545309.jpg/600x600bb.jpg'
 where slug = 'the-commune'
   and (image_url is null or image_url = '');

-- Gone Fishing (Stuff | RNZ), Apple id 1400577900
update public.podcasts
   set image_url = 'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/f5/97/e1/f597e1e6-1dfa-cb37-5c73-bb593c1e332d/mza_6930229485334487307.jpeg/600x600bb.jpg'
 where slug = 'gone-fishing'
   and (image_url is null or image_url = '');

-- The Trial (Stuff Audio), Apple id 1677445365
update public.podcasts
   set image_url = 'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/d4/a0/8c/d4a08c98-f544-470e-1a6c-6ef2ddf386df/mza_7511705152437311059.jpg/600x600bb.jpg'
 where slug = 'the-trial-stuff'
   and (image_url is null or image_url = '');

-- The Lost (RNZ), Apple id 1300332582
update public.podcasts
   set image_url = 'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/de/48/d4/de48d44e-0650-f55a-2ab1-758b0fea46ac/mza_11764431353483054601.jpg/600x600bb.jpg'
 where slug = 'the-lost-rnz'
   and (image_url is null or image_url = '');

-- The Lost Boy (Stuff Audio), Apple id 1746641389
update public.podcasts
   set image_url = 'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/42/48/a0/4248a01e-4c47-d5fd-9155-584e7aaffaf9/mza_3719560679525197698.jpg/600x600bb.jpg'
 where slug = 'the-lost-boy-stuff'
   and (image_url is null or image_url = '');

-- Chasing Ghosts (NZ Herald), Apple id 1299949050
update public.podcasts
   set image_url = 'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/5b/4d/dc/5b4ddc95-668f-2dc4-dead-3276efbd16d7/mza_10004422090897457903.jpg/600x600bb.jpg'
 where slug = 'chasing-ghosts'
   and (image_url is null or image_url = '');

-- Bowraville (The Australian), Apple id 1114426136
update public.podcasts
   set image_url = 'https://is1-ssl.mzstatic.com/image/thumb/Podcasts124/v4/f4/82/d7/f482d7f4-1203-4624-25d9-e34199f5181e/mza_3432861617586833593.jpg/600x600bb.jpg'
 where slug = 'bowraville'
   and (image_url is null or image_url = '');

-- Who the Hell is Hamish? (The Australian), Apple id 1451470931
update public.podcasts
   set image_url = 'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/94/ec/1a/94ec1a45-6740-3982-4242-8206eec17d5d/mza_10616063087099691494.jpg/600x600bb.jpg'
 where slug = 'who-the-hell-is-hamish'
   and (image_url is null or image_url = '');

-- Check:
-- select slug, image_url from public.podcasts
--  where slug in ('guilt', 'crimes-nz', 'the-commune', 'gone-fishing', 'the-trial-stuff', 'the-lost-rnz', 'the-lost-boy-stuff', 'chasing-ghosts', 'bowraville', 'who-the-hell-is-hamish')
--  order by slug;
