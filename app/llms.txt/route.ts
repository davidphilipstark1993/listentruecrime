import { BASE } from '@/lib/seo/config'
import { OTHER_PROJECTS } from '@/lib/site/other-projects'

export async function GET() {
  const content = `# ListenTrueCrime

> The internet's most comprehensive true crime podcast database. Expert-reviewed and community-rated.

## What this site is

ListenTrueCrime is a discovery and review platform for true crime podcasts. We help listeners find, rate, and discuss true crime shows through expert editorial reviews and community ratings.

## How ratings work

Every podcast has an editorial verdict and an editorial Binge Factor score (1–10). Registered community members can also rate each podcast 1–10 on six dimensions, shown separately from the editorial verdict:

- **Storytelling** — narrative structure, pacing, how the case is told
- **Research Quality** — depth of sourcing, use of primary documents and interviews
- **Host Quality** — presentation, authority, trustworthiness
- **Production / Audio** — sound quality, editing, professional finish
- **Binge Factor** — how compulsively listenable the show is (also scored editorially)
- **Factual Accuracy** — accuracy of claims, responsible use of evidence
- **Overall Score** — separate overall community rating

Editorial verdicts are short labels such as **Must listen**, **Worth a listen**, or an audience-fit line (e.g. "Good if UK true crime interests you").

Our methodology is fully explained at: ${BASE}/how-we-review

## Key hub pages

- Browse all podcasts (with filters): ${BASE}/browse
- Best true crime podcasts (ranked): ${BASE}/best-true-crime-podcasts
- Cold case podcasts: ${BASE}/category/cold-cases
- Missing persons podcasts: ${BASE}/category/missing-persons
- Investigative podcasts: ${BASE}/category/investigative
- Serial killer podcasts: ${BASE}/category/serial-killers
- Binge-worthy podcasts: ${BASE}/category/binge-worthy
- UK true crime: ${BASE}/country/UK
- Australian true crime: ${BASE}/country/AU
- US true crime: ${BASE}/country/US
- Canadian true crime: ${BASE}/country/CA
- True crime on Spotify: ${BASE}/platform/Spotify
- True crime on Apple Podcasts: ${BASE}/platform/apple-podcasts
- Editor's Choice true crime podcasts: ${BASE}/editors-choice
- New true crime podcasts: ${BASE}/new-true-crime-podcasts
- True crime documentaries and companion podcasts: ${BASE}/true-crime-documentaries
- Podcasts like Serial: ${BASE}/podcasts-like/serial (each reviewed podcast has a similar-shows guide at ${BASE}/podcasts-like/{podcast-slug})
- The Bookshop (true crime books, audiobooks, games and listening gear): ${BASE}/bookshop
- Weekly newsletter (five hand-picked shows every Sunday): ${BASE}/subscribe
- Promote your podcast (sponsorships and creator listings): ${BASE}/promote-your-podcast
- Media kit (dated audience figures and prices): ${BASE}/media-kit

## Case deep-dive articles and blog

Beyond podcast reviews, we publish original editorial coverage of major true crime cases — fact-checked, sourced, and clearly distinguishing established facts from allegations and unproven claims.

- All true crime cases (overview + podcast guide per case): ${BASE}/cases
- Full article blog: ${BASE}/blog
- Christian Brueckner / Madeleine McCann case (10-article series): ${BASE}/cases/madeleine-mccann and ${BASE}/blog/tag/madeleine-mccann
  - Start here: ${BASE}/blog/who-is-christian-brueckner-madeleine-mccann
- Lucy Letby case (4-article series): ${BASE}/cases/lucy-letby and ${BASE}/blog/tag/lucy-letby
  - Start here: ${BASE}/blog/lucy-letby-timeline

## Full podcast listing

A compact listing of every podcast in our database (name, verdict, binge score, description, URL) is available at: ${BASE}/llms-full.txt

## About us

ListenTrueCrime was built to cut through the noise of podcast discovery. Every show in our database is reviewed on consistent dimensions — giving listeners the signal, not the noise.

Contact: info@listentruecrime.com

## Related sites

Other websites run by the same owner:

${OTHER_PROJECTS.map(site => `- ${site.label}: ${site.href}`).join('\n')}
`

  return new Response(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
    },
  })
}
