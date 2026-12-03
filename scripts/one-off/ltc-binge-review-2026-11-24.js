// One-off: Binge Factor / verdict check from listener reviews, 24 Nov 2026.
// Reddit could not be read: it blocks both the research tool and the browser extension.
// Sources: Apple Podcasts ratings and written reviews, plus a Spotify rating found via search.
//   enmeshed: Apple 5.0 (18), Spotify about 4.6 (29). Reviews praise tight storytelling and
//     no chit-chat. Raised from 5 to 6; held back by the show being dormant since Feb 2024.
//   old-blood: Apple 5.0 (21). Reviews say "well researched". Small audience, so 7 is unchanged.
//   dog-days-of-murder: Apple 5.0 (16), all from launch weeks, so likely friends and early fans.
//     6 is unchanged.
//   once-upon-a-crime: Apple 4.6 (4.7K). Praised for straight storytelling with no banter.
//     2025-26 reviews complain about short split episodes (15-24 min) and long gaps.
//     6 is unchanged; verdict and episode length corrected.
// Dry run unless --apply.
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
const patches = {
  enmeshed: { binge_factor: 6 },
  'once-upon-a-crime': {
    quick_verdict: 'Good if you want straight storytelling without the banter',
    episode_length: 'Mostly 20–45 min; recent themed series are split into shorter parts, plus occasional long guest episodes',
  },
};
(async () => {
  for (const [slug, patch] of Object.entries(patches)) {
    const { data, error } = await supabase.from('podcasts').select(Object.keys(patch).join(',')).eq('slug', slug).single();
    if (error) throw new Error(slug + ': ' + error.message);
    console.log(slug, 'before', data, 'after', patch);
    if (!APPLY) continue;
    const { error: ue } = await supabase.from('podcasts').update(patch).eq('slug', slug);
    if (ue) throw new Error(slug + ': ' + ue.message);
  }
  console.log(APPLY ? 'applied' : 'dry run — pass --apply to write');
})().catch(e => { console.error(e); process.exitCode = 1; });
