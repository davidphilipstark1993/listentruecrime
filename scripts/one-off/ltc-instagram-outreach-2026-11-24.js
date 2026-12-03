// One-off: podcasts contacted on Instagram, 24 Nov 2026.
//   - ENMESHED (@enmeshed_truecrimepodcast): new listing.
//   - Old Blood (@oldbloodpodcast): new listing.
//   - Once Upon a Crime (@onceuponacrimepod): already listed (slug once-upon-a-crime);
//     fill missing factual fields and replace claims the feed doesn't support.
// Facts come from each show's RSS feed and the Apple lookup API (24 Nov 2026).
// Artwork (Apple 600x600) fetched and checked by eye: correct covers, 200 image/jpeg.
// Spotify show URLs were not findable from the feeds; add them once the hosts reply.
// Binge Factor for the two new shows is an editorial call from the feeds and catalogue,
// not from reviews; revisit after listening.
// Dry run unless --apply. Inserts skip if the slug already exists.
//   node scripts/one-off/ltc-instagram-outreach-2026-11-24.js [--apply]
const fs = require('fs');
const path = require('path');
const lines = fs.readFileSync(path.join(__dirname, '../../.env.local'), 'utf8').split('\n');
function get(name) {
  const line = lines.find(l => l.startsWith(name + '='));
  let v = line.slice(name.length + 1).trim();
  if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
  return v.replace(/\\n$/, '');
}
const { createClient } = require('../../node_modules/@supabase/supabase-js');
const supabase = createClient(get('NEXT_PUBLIC_SUPABASE_URL'), get('SUPABASE_SERVICE_ROLE_KEY'));
const APPLY = process.argv.includes('--apply');
const now = new Date().toISOString();

const inserts = [
  {
    title: 'ENMESHED',
    slug: 'enmeshed',
    description:
      'A mother-and-daughter true crime podcast about the darker side of family dynamics. Amanda Scott and her mum, Pamela Scott, cover cases where relatives are entangled in each other’s crimes — siblings who kill together, parents and children, twins and family gangs — from the Menendez brothers and the Scissor Sisters to lesser-known cases like the Dougherty Gang and the Whitehead twins. Alongside the main cases there are short takes on ideas such as Stockholm syndrome and Münchausen by proxy, and interviews with authors and retired detectives. Three seasons ran weekly from April 2022 to February 2024.',
    short_description:
      'Listeners who like conversational two-host true crime and are drawn to family cases: siblings, parents and relatives caught up in each other’s crimes.',
    image_url:
      'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/b7/4d/39/b74d3960-8260-b5d4-277c-b214381d364f/mza_4704465069572521069.jpg/600x600bb.jpg',
    country: 'US',
    country_name: 'United States',
    case_types: ['Murder', 'Family homicide'],
    format_type: 'Episodic',
    host_style: 'Dual host',
    factual_style: 'Conversational; casual',
    episode_length: 'Main episodes about 30–45 min; short takes 10–15 min',
    episode_count:
      '83 episodes over three seasons (April 2022 – February 2024); no new episodes since 19 Feb 2024',
    best_episode_to_start: 'Textbook Enmeshment: The Menendez Brothers (Season 1, two parts) — the case that defines the show’s theme',
    platforms: ['Apple Podcasts', 'Spotify'],
    platform_urls: { 'Apple Podcasts': 'https://podcasts.apple.com/us/podcast/enmeshed/id1616694794' },
    if_you_liked_this: ['murder-in-the-family', 'mother-knows-murder'],
    host_name: 'Amanda Scott and Pamela Scott',
    producer: 'OH NO! Productions',
    website_url: 'https://www.enmeshedtruecrimepodcast.com/',
    rss_url: 'https://rss.buzzsprout.com/1889239.rss',
    apple_collection_id: 1616694794,
    binge_factor: 5,
    quick_verdict: 'Good if family cases interest you',
    newsletter_worthy_summary:
      'ENMESHED is a mother-and-daughter podcast about families who commit crimes together — a niche angle with a three-season back catalogue to work through.',
    artwork_status: 'verified',
    artwork_source: 'existing',
    artwork_verified_at: now,
    is_published: true,
    is_featured: false,
  },
  {
    title: 'Old Blood',
    slug: 'old-blood',
    description:
      'A historical true crime podcast in which a historian investigates murders and mysteries from the 1700s to the 1930s. Each case is researched from period sources and told in hour-long episodes, with bigger cases split into two parts. Cases range from America’s first kidnapping and the Ratcliffe Highway murders to the Molineux poisonings, the massacre at Frank Lloyd Wright’s Taliesin, the Lizzie Borden case and the 1895 trial of Maria Barbella in New York’s Little Italy. Most stories are American, with others from London, Paris, Peking and Agra. The show has run in seasons since 2021 and is in its sixth.',
    short_description:
      'Listeners who want older cases told by a historian, with the social history behind each crime rather than modern case summaries.',
    image_url:
      'https://is1-ssl.mzstatic.com/image/thumb/Podcasts211/v4/a7/e3/3f/a7e33f38-faf6-904c-6c13-b1507474b961/mza_10189274158609297194.jpg/600x600bb.jpg',
    country: 'US',
    country_name: 'United States',
    case_types: ['Historical Crime', 'Murder'],
    format_type: 'Episodic',
    host_style: 'Solo host',
    factual_style: 'Historian-led; well researched',
    episode_length: 'About 45–75 min per episode',
    episode_count:
      '90 episodes over six seasons (since 2021); new episodes about every two weeks during a season, season 6 running since July 2026',
    best_episode_to_start:
      'Killer at the Knickerbocker (Season 4, two parts) — a good example of the show’s two-part poison mysteries; otherwise any standalone episode',
    platforms: ['Apple Podcasts', 'Spotify'],
    platform_urls: { 'Apple Podcasts': 'https://podcasts.apple.com/us/podcast/old-blood/id1581859007' },
    if_you_liked_this: ['dark-histories', 'true-crime-historian', 'foul-play-a-historical-true-crime-podcast'],
    host_name: null,
    producer: 'Old Blood',
    website_url: 'https://oldblood.buzzsprout.com',
    rss_url: 'https://rss.buzzsprout.com/1786079.rss',
    apple_collection_id: 1581859007,
    binge_factor: 7,
    quick_verdict: 'Good if historical true crime interests you',
    newsletter_worthy_summary:
      'Old Blood is a historian’s take on murders from the 1700s to the 1930s — long, researched episodes for listeners who want the history behind the crime.',
    artwork_status: 'verified',
    artwork_source: 'existing',
    artwork_verified_at: now,
    is_published: true,
    is_featured: false,
  },
];

// Once Upon a Crime: existing row. Old copy said "LA-based" and "particular interest in
// lesser-covered international cases"; the feed supports neither (recent cases are mostly
// well-known US ones), and episode length was overstated.
const ouacPatch = {
  description:
    'Esther Ludlow tells true crime stories in a narrative, storytelling style, focusing on the lives of victims and perpetrators as well as the investigations. Running since 2016, the show mixes standalone episodes with themed series — such as a revisit of the Scott Peterson case and “After the Gavel”, about what happened to Shasta Groene after the trial — plus guest discussions with authors and other podcasters.',
  episode_length: 'Most episodes 30–45 min; occasional longer guest episodes and short previews',
  episode_count: '439 episodes since June 2016; new episodes weekly',
  platform_urls: { 'Apple Podcasts': 'https://podcasts.apple.com/us/podcast/once-upon-a-crime/id1122650415' },
  apple_collection_id: 1122650415,
  rss_url: 'https://rss.art19.com/once-upon-a-crime',
};

async function main() {
  for (const row of inserts) {
    const { data: ex, error } = await supabase.from('podcasts').select('id').eq('slug', row.slug);
    if (error) throw new Error(error.message);
    if (ex.length) { console.log(row.slug, 'exists; skipping'); continue; }
    const { data: refs } = await supabase.from('podcasts').select('slug').in('slug', row.if_you_liked_this);
    const found = (refs || []).map(r => r.slug);
    const missing = row.if_you_liked_this.filter(s => !found.includes(s));
    if (missing.length) throw new Error(row.slug + ': related slugs missing: ' + missing.join(', '));
    console.log(row.slug, 'will insert; related ok:', found.join(', '));
    if (!APPLY) continue;
    const { data, error: e } = await supabase.from('podcasts').insert(row).select('id, slug').single();
    if (e) throw new Error('insert ' + row.slug + ': ' + e.message);
    console.log('inserted', data);
  }
  console.log('once-upon-a-crime will update', Object.keys(ouacPatch).join(', '));
  if (!APPLY) { console.log('dry run — pass --apply to write'); return; }
  const { error: ue } = await supabase.from('podcasts').update(ouacPatch).eq('slug', 'once-upon-a-crime');
  if (ue) throw new Error('update once-upon-a-crime: ' + ue.message);
  console.log('updated once-upon-a-crime');
}
main().catch(e => { console.error(e); process.exitCode = 1; });
