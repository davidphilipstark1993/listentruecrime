// One-off: add Dog Days of Murder (host replied to Instagram outreach, 24 Nov 2026).
// Facts come from the RSS feed and the Apple lookup API. Starting episode, origin story and
// tagline ("True crime. Real animals. Unexpected heroes.") come from host Paula Quintana's reply.
// Artwork (Apple 600x600) was fetched and checked: correct cover, 200 image/jpeg.
// The Spotify URL is still pending. Binge Factor is an editorial call from the feed, not from reviews.
// Dry run unless --apply. Skips if the slug exists.
//   node scripts/one-off/ltc-add-dog-days-of-murder-2026-11-24.js [--apply]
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

const row = {
  title: 'Dog Days of Murder',
  slug: 'dog-days-of-murder',
  description:
    'True crime. Real animals. Unexpected heroes. Each episode of Dog Days of Murder covers a real case in which an animal helped uncover the truth. In one, a cat’s white hairs in a bloodstained jacket became landmark forensic evidence on Prince Edward Island. In another, a cockatoo’s DNA convicted a killer in Dallas. Elsewhere a duck led renters to a missing 90-year-old woman hidden under a trailer, vultures helped searchers in Louisiana’s Kisatchie National Forest, and cattle helped expose the fraud behind the Diemel brothers’ disappearance. Host Paula Quintana had the idea while walking dogs with a friend after a Dateline episode in which a dog found a body; her corgi, Ein, is her co-host. Episodes are sourced, and there are occasional guest interviews.',
  short_description:
    'Animal lovers and true crime fans who want lesser-known cases with a hook: the evidence that broke each case came from an animal.',
  image_url:
    'https://is1-ssl.mzstatic.com/image/thumb/Podcasts221/v4/9e/f7/b1/9ef7b1c1-4637-41db-05e0-beed5706a38a/mza_4966900866343817667.jpg/600x600bb.jpg',
  country: 'US',
  country_name: 'United States',
  case_types: ['Murder', 'Missing Person', 'Forensic Science'],
  format_type: 'Episodic',
  host_style: 'Solo host',
  factual_style: 'Sourced; conversational',
  episode_length: 'Season 1 about 15–40 min; later seasons mostly 30–60 min',
  episode_count:
    'Three seasons since April 2026 (31 episodes including bonus interviews); new episodes weekly on Mondays',
  best_episode_to_start:
    'Season 1, Episode 4 — A Snowball’s Chance (the host’s pick: a cat’s hairs crack a Prince Edward Island murder)',
  platforms: ['Apple Podcasts', 'Spotify'],
  platform_urls: { 'Apple Podcasts': 'https://podcasts.apple.com/us/podcast/dog-days-of-murder/id1894760517' },
  if_you_liked_this: ['forensic-files', 'cold-case-files', 'forensic-talk'],
  host_name: 'Paula Quintana',
  host_bio: 'Paula Quintana runs a business alongside the podcast and co-hosts with her corgi, Ein.',
  website_url: 'https://www.buzzsprout.com/2611937',
  rss_url: 'https://rss.buzzsprout.com/2611937.rss',
  apple_collection_id: 1894760517,
  binge_factor: 6,
  quick_verdict: 'Good if you love animals and forensic twists',
  newsletter_worthy_summary:
    'Dog Days of Murder covers real cases cracked with help from an animal — a cat’s hair, a cockatoo’s DNA, a duck that wouldn’t stop going under a trailer. Start with “A Snowball’s Chance”.',
  artwork_status: 'verified',
  artwork_source: 'existing',
  artwork_verified_at: new Date().toISOString(),
  is_published: true,
  is_featured: false,
};

async function main() {
  const { data: ex, error } = await supabase.from('podcasts').select('id').eq('slug', row.slug);
  if (error) throw new Error(error.message);
  if (ex.length) { console.log('exists; skipping'); return; }
  const { data: refs } = await supabase.from('podcasts').select('slug').in('slug', row.if_you_liked_this);
  const found = (refs || []).map(r => r.slug);
  const missing = row.if_you_liked_this.filter(s => !found.includes(s));
  if (missing.length) throw new Error('related slugs missing: ' + missing.join(', '));
  console.log('will insert', row.slug, '; related ok:', found.join(', '));
  if (!APPLY) { console.log('dry run — pass --apply to write'); return; }
  const { data, error: e } = await supabase.from('podcasts').insert(row).select('id, slug').single();
  if (e) throw new Error('insert: ' + e.message);
  console.log('inserted', data);
}
main().catch(e => { console.error(e); process.exitCode = 1; });
