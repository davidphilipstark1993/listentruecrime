// One-off: add Detective Trapp (listing pack 2026-11-10-detective-trapp.md).
// Fields come from the pack, plus an editorial Binge Factor (7) and verdict set
// after reading public reviews (Rolling Stone; Apple/Podchaser listener reviews):
// praised for a short, bingeable single story and the human portrait of Trapp;
// criticised for pacing, a narrow focus on the detective and thin victim coverage.
// Reddit could not be searched from the research tool, so no Reddit input.
// Artwork (Apple 600x600) was fetched and checked: correct cover, 200 image/jpeg.
// Re-running updates the editorial/artwork fields only. Dry run unless --apply.
//   node scripts/one-off/ltc-add-detective-trapp-2026-11-10.js [--apply]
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
  title: 'Detective Trapp',
  slug: 'detective-trapp',
  description:
    "Anaheim homicide detective Julissa Trapp was the only woman on her squad when a young woman's body turned up at a recycling plant in 2014. Her investigation linked the death to the disappearances of other women in nearby Santa Ana and led her to two registered sex offenders whose GPS ankle monitors put them at the crime scenes. From Dirty John creator Christopher Goffard, this five-part series from the Los Angeles Times and Wondery follows Trapp's case work, including a nearly 13-hour interrogation of a suspected serial killer. It won a 2020 National Edward R. Murrow Award.",
  short_description:
    'True crime fans who like police procedurals, interrogation and a finished serial-murder case told from the lead detective’s side.',
  image_url:
    'https://is1-ssl.mzstatic.com/image/thumb/Podcasts113/v4/ce/f8/80/cef88068-60a8-71ae-15d7-b5528357e070/mza_5574220378963752804.jpeg/600x600bb.jpg',
  country: 'US',
  country_name: 'United States',
  case_types: ['Murder', 'Serial Killer'],
  format_type: 'Serialized',
  episode_length: '6 episodes of about 35–45 min each; finished, about four hours in total',
  best_episode_to_start: 'Episode 1 — it is a single story, so start from the beginning',
  platforms: ['Apple Podcasts', 'Spotify'],
  platform_urls: {
    'Apple Podcasts': 'https://podcasts.apple.com/us/podcast/detective-trapp/id1485636621',
    Spotify: 'https://open.spotify.com/show/6YR22Q5yuFqFV06MT0wX7v',
  },
  if_you_liked_this: ['dirty-john', 'over-my-dead-body'],
  host_name: 'Christopher Goffard',
  producer: 'Los Angeles Times and Wondery',
  website_url: 'https://wondery.com/shows/Detective-Trapp/',
  rss_url: 'https://feeds.simplecast.com/W_uw47_M',
  apple_collection_id: 1485636621,
  binge_factor: 7,
  quick_verdict: 'Good if police procedurals interest you',
  newsletter_worthy_summary:
    'Detective Trapp is a short, finished six-episode series that follows one detective’s hunt for a serial killer — best for listeners who want the investigator’s side of the story.',
  artwork_status: 'verified',
  artwork_source: 'existing',
  artwork_verified_at: new Date().toISOString(),
  is_published: true,
  is_featured: false,
};
const EDITORIAL = ['binge_factor', 'quick_verdict', 'newsletter_worthy_summary', 'image_url', 'artwork_status', 'artwork_source', 'artwork_verified_at'];

async function main() {
  const { data: ex, error } = await supabase.from('podcasts').select('id').eq('slug', row.slug);
  if (error) throw new Error(error.message);
  if (ex.length) {
    const patch = Object.fromEntries(EDITORIAL.map(k => [k, row[k]]));
    console.log('exists; will update', Object.keys(patch).join(', '));
    if (!APPLY) { console.log('dry run — pass --apply to write'); return; }
    const { error: ue } = await supabase.from('podcasts').update(patch).eq('slug', row.slug);
    if (ue) throw new Error('update: ' + ue.message);
    console.log('updated');
    return;
  }
  const { data: refs } = await supabase.from('podcasts').select('slug').in('slug', row.if_you_liked_this);
  console.log('related slugs found:', (refs || []).map(r => r.slug).join(', '));
  if (!APPLY) { console.log('dry run — pass --apply to write'); console.log(row.slug); return; }
  const { data, error: e } = await supabase.from('podcasts').insert(row).select('id, slug').single();
  if (e) throw new Error('insert: ' + e.message);
  console.log('inserted', data);
}
main().catch(e => { console.error(e); process.exitCode = 1; });
