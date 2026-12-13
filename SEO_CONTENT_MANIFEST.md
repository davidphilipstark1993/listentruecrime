# SEO content manifest — documentary guides programme

Persistent record of the documentary-guide programme, so work can resume
without repeating research. Update this file at the end of each batch.

Last updated: 13 December 2026 (weekly documentary report).

## How a guide is made

1. Check `content/blog` and the hub for an existing page on the case. If one
   satisfies the search intent, improve it in place and keep its URL.
2. Verify the title, release date, platform, episode count, director and legal
   status against at least one primary or reputable source, and record the
   sources in the article's `## Sources` section.
3. Check every podcast slug against `public.podcasts` (published only) before
   using it in `relatedPodcasts` or a `/podcasts/<slug>` link. Missing shows are
   added by a numbered migration in `supabase/migrations`, never by hand.
4. Tag with `Netflix` (or `TV documentary` / `TV drama`) so the guide appears on
   `/true-crime-documentaries`, plus theme tags that feed the hub collections in
   `lib/documentary-collections.ts` (`Courtroom`, `Missing persons`, `Cults`,
   `Fraud`, `UK cases`, `Hulu`, `Prime Video`, ...).
5. Add at least two incoming links from existing related articles.
6. Never invent quotes, sources, episodes, search volumes or viewing experience.

## Batch 1 — Priority 1 guides (published 10 Dec 2026)

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/the-perfect-neighbor-netflix-ajike-owens-case | the perfect neighbor netflix true story | Courtroom |
| /blog/unknown-number-high-school-catfish-kendra-licari-true-story | unknown number the high school catfish true story | Cons and coercive control |
| /blog/evil-influencer-ruby-franke-jodi-hildebrandt-netflix | evil influencer netflix ruby franke | Cults and coercive control |
| /blog/gabby-petito-american-murder-netflix-documentary | american murder gabby petito netflix | Missing persons |
| /blog/chris-watts-american-murder-family-next-door-netflix | american murder the family next door true story | Family murders |
| /blog/menendez-brothers-netflix-documentary-monsters-parole | menendez brothers netflix documentary / parole | Courtroom |
| /blog/alex-murdaugh-netflix-documentary-murdaugh-murders | murdaugh murders netflix / murdaugh retrial | Courtroom |
| /blog/american-nightmare-netflix-denise-huskins-true-story | american nightmare netflix true story | Wrongly accused |
| /blog/should-i-marry-a-murderer-netflix-true-story-tony-parsons | should i marry a murderer true story | UK cases |
| /blog/idaho-murders-netflix-documentary-college-nightmare-kohberger | idaho murders netflix documentary | Courtroom |
| /blog/trust-me-the-false-prophet-netflix-samuel-bateman | trust me the false prophet true story | Cults |
| /blog/michael-jackson-the-verdict-netflix-2005-trial-explained | michael jackson the verdict netflix | Courtroom |
| /blog/jeffrey-epstein-filthy-rich-netflix-documentary-guide | jeffrey epstein filthy rich netflix | Sex trafficking / fraud |

The "primary query" column is the search intent each page is written for. No
search-volume or difficulty figures are recorded here because none were
measured; add real Search Console data once the pages have impressions.

Already covered before batch 1 (not duplicated): JonBenét Ramsey
(`murder-of-jonbenet-ramsey-netflix-series-true-story`), Rachel Nickell
(`rachel-nickell-murder-netflix-documentary-podcasts`).

## Batch 2 — Priority 2 guides (published 10 Dec 2026)

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/making-a-murderer-steven-avery-where-is-he-now | making a murderer where is steven avery now | Wrongful conviction |
| /blog/dahmer-netflix-monster-dahmer-tapes-true-story | dahmer netflix true story | Serial killers |
| /blog/ted-bundy-tapes-netflix-conversations-with-a-killer | conversations with a killer ted bundy tapes | Serial killers |
| /blog/john-wayne-gacy-tapes-netflix-true-story | john wayne gacy tapes netflix | Serial killers |
| /blog/the-staircase-michael-peterson-true-story-owl-theory | the staircase true story / owl theory | Courtroom |
| /blog/the-keepers-sister-cathy-cesnik-case-update | the keepers netflix update | Unsolved murders |
| /blog/tinder-swindler-simon-leviev-where-is-he-now | tinder swindler where is he now | Fraud |
| /blog/dont-f-with-cats-luka-magnotta-true-story | don't f with cats true story | Cyberstalking |
| /blog/cecil-hotel-elisa-lam-netflix-what-really-happened | elisa lam cecil hotel what happened | Unsolved |
| /blog/the-jinx-robert-durst-true-story-part-two | the jinx robert durst true story | Courtroom (HBO) |
| /blog/hatchet-wielding-hitchhiker-caleb-mcgillvary-kai-netflix | hatchet wielding hitchhiker true story | Courtroom |
| /blog/girl-in-the-picture-netflix-sharon-marshall-true-story | girl in the picture true story | Missing persons |
| /blog/trials-of-gabriel-fernandez-netflix-case-update | trials of gabriel fernandez update | Courtroom |
| /blog/abducted-in-plain-sight-jan-broberg-true-story | abducted in plain sight true story | Missing persons |
| /blog/gone-girls-long-island-serial-killer-netflix-gilgo-beach | gone girls netflix / gilgo beach update | Cold cases |
| /blog/sins-of-our-mother-netflix-lori-vallow-daybell-case | sins of our mother netflix / lori vallow | Cults / Courtroom |
| /blog/natalia-grace-true-story-curious-case-good-american-family | natalia grace true story | Courtroom (beyond Netflix) |
| /blog/the-program-cons-cults-kidnapping-netflix-ivy-ridge | the program netflix ivy ridge | Cults |
| /blog/bad-surgeon-love-under-the-knife-netflix-paolo-macchiarini | bad surgeon netflix true story | Fraud / medical |
| /blog/the-puppet-master-netflix-robert-hendy-freegard-true-story | puppet master netflix hendy-freegard | Fraud / UK cases |
| /blog/the-pharmacist-netflix-dan-schneider-true-story | the pharmacist netflix true story | Medical / opioid crisis |

Notes:

- "Dan Schneider – The Pharmacist" in the brief is one subject: the Louisiana
  pharmacist in Netflix's *The Pharmacist*, not the former Nickelodeon
  producer. The guide says so explicitly to avoid confusion.
- Natalia Grace is not a Netflix title (ID/Max docuseries and Hulu drama); it
  sits in the hub's "Beyond Netflix" collection.
- Incoming links added from: best serial killer, cult, fraud, medical crime,
  British, missing persons, courtroom and cold case podcast guides, plus
  North Carolina and New York case roundups.
- Fixed while linking: `best-missing-persons-podcasts` listed "Over My Dead
  Body: Miracle Man", but *Miracle Man* is season 3 of *Dr. Death* (about
  Paolo Macchiarini) and not a missing-persons case — section removed.
  `best-fraud-scam-podcasts` referenced a `bad-blood` podcast slug that does
  not exist in the database — removed from `relatedPodcasts`.

## Batch 3 — Priority 3 audit and new guides (10 Dec 2026)

Audit before writing: Worst Ex Ever, The Predator of Seville and A Friend, a
Murderer had no existing page anywhere in the repository, so each got a new
guide. The other ten titles already had substantial guides (1,000–6,500
words, most dated November 2026), so they were refreshed in place and their
URLs kept.

New guides:

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/worst-ex-ever-netflix-true-stories-where-are-they-now | worst ex ever netflix true stories | Domestic abuse / courtroom |
| /blog/the-predator-of-seville-netflix-manuel-blanco-vela | predator of seville netflix true story | Spain |
| /blog/a-friend-a-murderer-netflix-philip-westh-denmark | a friend a murderer netflix true story | Cold cases / missing persons |

Refreshed in place:

| Page | What changed |
|---|---|
| lucy-letby-latest-news-2026 | Dec 2026 update: CCRC-directed Met Police inquiries; Thirlwall report published 15 Sep 2026; experts' withdrawal; "what next" rewritten; Sources added |
| lucy-letby-timeline | Thirlwall publication and Dec 2026 status |
| the-investigation-of-lucy-letby-netflix-documentary | Timeline and status table updated; Sources added |
| madeleine-mccann-latest-news-2026 | Dec 2026 status, with the Nov 2026 cellmate claim labelled as an unverified allegation; Sources added |
| natalee-holloway-case-netflix-documentary-podcasts | Removed unverified director credits; Sources added |
| elizabeth-smart-kidnapped-netflix-documentary-podcasts | Sources added; links to Abducted in Plain Sight |
| moriah-wilson-case-netflix-documentary-podcasts | Sources added; links to Worst Ex Ever |
| the-crash-…, taylor-parker-… (Maternal Instinct), pamela-smart-…, karen-read-… | Sources sections consolidating existing inline citations; statuses checked against latest reporting (all already current) |

Other fixes in batch 3:

- Migration 037 (applied to production) imported the two podcasts the Gilgo
  Beach and Chris Watts case pages recommended but which were missing from the
  database (every other case-page slug was checked and present).
- The Gilgo Beach guide now recommends *Monster: Hunting the Long Island
  Serial Killer*.

## Batch 5 — Twelve more documentary guides (10 Dec 2026)

Audit before writing: none of these titles had a guide (checked against all
149 posts). Each guide has quick facts, a dated "where are they now" status
where one applies, FAQs, podcast recommendations limited to shows in the
database, a cover from `GUIDE_COVERS`, and a Sources section.

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/amanda-knox-netflix-documentary-true-story-where-is-she-now | amanda knox netflix documentary / where is she now | Wrongly accused |
| /blog/night-stalker-netflix-richard-ramirez-true-story | night stalker netflix true story | Serial killers |
| /blog/american-murder-laci-peterson-netflix-scott-peterson-appeal | american murder laci peterson / scott peterson appeal | Courtroom |
| /blog/keep-sweet-pray-and-obey-netflix-warren-jeffs-flds | keep sweet pray and obey / where is warren jeffs now | Cults |
| /blog/wild-wild-country-netflix-rajneeshpuram-true-story | wild wild country true story | Cults |
| /blog/murder-among-the-mormons-netflix-mark-hofmann | murder among the mormons true story | Fraud |
| /blog/bad-vegan-netflix-sarma-melngailis-where-is-she-now | bad vegan netflix / where is sarma now | Fraud |
| /blog/lover-stalker-killer-netflix-cari-farver-liz-golyar | lover stalker killer true story | Cyberstalking |
| /blog/who-killed-jill-dando-netflix-unsolved-murder | who killed jill dando netflix | UK, unsolved |
| /blog/the-ripper-netflix-yorkshire-ripper-peter-sutcliffe | the ripper netflix true story | UK, serial killers |
| /blog/our-father-netflix-donald-cline-fertility-fraud | our father netflix donald cline | Medical crime |
| /blog/i-just-killed-my-dad-netflix-anthony-templet | i just killed my dad true story / where is anthony templet now | Courtroom |

Incoming links were added from the serial killer, cult, fraud, British,
medical, missing persons, courtroom and wrongful conviction podcast guides and
from the Trust Me guide.

Dated facts to revisit: Scott Peterson's appeal of the 27 April 2026 ruling;
the Met's September 2026 CCTV review in the Dando case; the outcome of
Anthony Templet's July 2025 charges (none published as of 10 Dec 2026).

Database rows found during this batch that need editorial review (not linked
from any guide): `night-stalker-the-hunt-for-a-serial-killer` and
`missing-the-laci-peterson-story` are TV documentaries listed as podcasts;
`the-clearing` has a description that does not match the Gimlet series of that
name; `the-laci-peterson-podcast` could not be matched to a verifiable show.

Resolved the same day (migration 041): the three non-podcast or unverifiable
rows were unpublished and their URLs 301 to the Night Stalker and Laci
Peterson guides; `the-clearing` is the real Gimlet / Pineapple Street series,
so it stays published with its description corrected. The California and
serial killer books guides no longer link to the removed rows.

## Batch 6 — Twelve more documentary guides (11 Dec 2026)

Audit before writing: none of these titles had a guide (checked against all
161 posts). Same structure as batch 5. The Sean Combs, Twin Flames and Tiger
King guides separate jury findings from allegations; the Smollett guide
explains that the 2024 reversal rested on due process, not on the evidence.

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/tiger-king-netflix-joe-exotic-where-is-he-now | tiger king true story / where is joe exotic now | Courtroom, unsolved |
| /blog/monster-ed-gein-story-netflix-true-story | monster ed gein story true story | Serial killers |
| /blog/amy-bradley-is-missing-netflix-cruise-disappearance | amy bradley is missing netflix | Missing persons |
| /blog/sean-combs-the-reckoning-netflix-diddy-case | sean combs the reckoning / diddy sentence appeal | Celebrity trials |
| /blog/gypsy-rose-blanchard-true-story-where-is-she-now | gypsy rose blanchard true story / where is she now | Courtroom, medical |
| /blog/lucie-blackman-netflix-joji-obara | lucie blackman netflix / where is joji obara now | Missing persons, UK |
| /blog/jussie-smollett-netflix-documentary-hoax-case | the truth about jussie smollett netflix | Celebrity trials |
| /blog/american-manhunt-oj-simpson-netflix-true-story | american manhunt oj simpson | Celebrity trials |
| /blog/fyre-netflix-billy-mcfarland-where-is-he-now | fyre netflix / where is billy mcfarland now | Fraud |
| /blog/escaping-twin-flames-netflix-twin-flames-universe | escaping twin flames true story | Cults |
| /blog/times-square-killer-netflix-richard-cottingham | times square killer netflix / richard cottingham | Serial killers, cold cases |
| /blog/the-vow-hbo-nxivm-keith-raniere | the vow hbo / keith raniere now | Cults, beyond Netflix |

Incoming links were added from the cult, serial killer, missing persons,
courtroom, fraud, British, medical and California podcast guides and from the
Dahmer and Menendez guides. Covers use `GUIDE_COVERS` seeds 150–161.

Also fixed in this batch: 18 internal links that pointed at redirected or
missing slugs (`best-true-crime-books-2026`, `/podcasts/casefile`,
`australian-true-crime-meshel-laurie`) or listed `relatedPodcasts` slugs
that do not exist.

Dated facts to revisit: the Second Circuit's ruling on Sean Combs's appeal
(argued April 2026, no decision by 11 Dec 2026); any charges from the Michigan
Attorney General's Twin Flames Universe investigation; the official cause of
Ken Urker's death; Joe Exotic's custody status.

Database rows to review (not linked from any guide): `escaping-twin-flames`
and `oj-simpson-the-greatest-crime-story-of-our-time` could not be matched to a
podcast on Apple Podcasts, and `stolen-youth-inside-the-cult-at-sarah-lawrence`
shares its title with a Hulu documentary series. All three have no Apple ID and
an episode count of "Limited series"; 80 published rows share that pattern and
are worth a single audit pass.

## Batch 7 — Twelve more documentary guides (11 Dec 2026)

Audit before writing: none of these titles had a guide (checked against all
175 posts). Brian Wells and the Central Park Five already had short sections
in the Pennsylvania and New York case round-ups; those sections now link to
the new guides rather than being duplicated. Four guides centre on wrongful
convictions or false confessions and keep court findings separate from the
series' theories. The Zodiac, Savile and Texas Killing Fields guides explain
which findings come from courts, which from inquiries and which are only
allegations.

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/evil-genius-netflix-brian-wells-pizza-bomber | evil genius netflix true story / pizza bomber | Fraud, Pennsylvania |
| /blog/the-confession-killer-netflix-henry-lee-lucas | the confession killer netflix / henry lee lucas | Serial killers, wrongful conviction |
| /blog/killer-inside-aaron-hernandez-netflix-true-story | killer inside aaron hernandez | Celebrity trials |
| /blog/this-is-the-zodiac-speaking-netflix-zodiac-killer | this is the zodiac speaking / arthur leigh allen | Unsolved, cold cases |
| /blog/waco-american-apocalypse-netflix-branch-davidians | waco american apocalypse true story | Cults |
| /blog/who-killed-malcolm-x-netflix-exonerations | who killed malcolm x netflix | Wrongful conviction |
| /blog/the-innocent-man-netflix-ada-oklahoma | the innocent man netflix true story | Wrongful conviction |
| /blog/when-they-see-us-netflix-exonerated-five-true-story | when they see us true story / exonerated five now | Wrongful conviction (drama) |
| /blog/madoff-monster-of-wall-street-netflix | madoff monster of wall street | Fraud |
| /blog/inventing-anna-netflix-anna-sorokin-true-story | inventing anna true story / where is anna delvey now | Fraud (drama) |
| /blog/jimmy-savile-british-horror-story-netflix | jimmy savile a british horror story | UK crime |
| /blog/texas-killing-fields-netflix-crime-scene | texas killing fields netflix / laura miller | Cold cases, Texas |

Incoming links were added from the Pennsylvania, New York, Texas, California,
cult, courtroom, British, fraud, serial killer, cold case and wrongful
conviction guides. Covers use `GUIDE_COVERS` seeds 162–173.

Also fixed: one link to the redirected `best-true-crime-books-2026` in
`best-fraud-and-scandal-books-and-audiobooks`.

No podcast in the directory covers the Ada, Oklahoma cases, so The Innocent Man
guide links to the wrongful conviction list instead of naming a show.

Dated facts to revisit: Anna Sorokin's deportation (reported as imminent in
2026, not confirmed by 11 Dec 2026); Tommy Ward's appeals (conviction reinstated
August 2022); the Exonerated Five's defamation suit against Donald Trump
(motion to dismiss refused April 2025); the Malcolm X family's 2024 federal
lawsuit; Madoff trustee recovery totals.

## Batch 8 — Twelve more documentary and drama guides (11 Dec 2026)

Audit before writing: none of these titles had a guide (checked against all
194 posts). Son of Sam already had a section in the New York case round-up,
Jennifer Pan was mentioned only in the Taylor Parker guide, and Sophie Toscan
du Plantier appeared in the Irish podcast list; those pages now link to the
new guides rather than repeating them. Seven guides cover dramas rather than
documentaries (Unbelievable, The Serpent, Under the Banner of Heaven, Black
Bird, The Thing About Pam, Candy/Love & Death, Four Lives) and say what the
drama invented. Non-Netflix guides carry the "TV documentary" or "TV drama"
tag so they appear on the documentaries hub.

Allegations are kept apart from court findings throughout: Pam Hupp is
charged but untried over Betsy Faria (trial set for January 2028); Ian Bailey
was never charged in Ireland; the Son of Sam cult theory is unproven; Larry
Hall is convicted only of kidnapping; the West Memphis Three's convictions
stand after Alford pleas, and no one else has been charged.

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/what-jennifer-did-netflix-jennifer-pan-true-story | what jennifer did netflix / jennifer pan now | Canada, family murder |
| /blog/unbelievable-netflix-marie-adler-true-story | unbelievable netflix true story | Police failures (drama) |
| /blog/sons-of-sam-netflix-david-berkowitz-maury-terry | sons of sam netflix / david berkowitz | Serial killers, New York |
| /blog/sophie-murder-in-west-cork-netflix-ian-bailey | sophie a murder in west cork / ian bailey | Ireland, unsolved |
| /blog/the-serpent-netflix-charles-sobhraj-true-story | the serpent true story / charles sobhraj now | Serial killers (drama) |
| /blog/nilsen-tapes-netflix-dennis-nilsen-des | the nilsen tapes / des true story | UK serial killers |
| /blog/under-the-banner-of-heaven-true-story-lafferty | under the banner of heaven true story | Cults, religion (drama) |
| /blog/black-bird-apple-tv-larry-hall-jimmy-keene-true-story | black bird true story / larry hall | Serial killers, Illinois (drama) |
| /blog/the-thing-about-pam-true-story-pam-hupp | the thing about pam true story / pam hupp trial | Wrongful conviction (drama) |
| /blog/candy-love-and-death-candy-montgomery-true-story | candy montgomery true story / love and death | Texas (drama) |
| /blog/paradise-lost-west-memphis-three-true-story | paradise lost / west memphis three | Wrongful conviction |
| /blog/four-lives-bbc-stephen-port-true-story | four lives true story / stephen port | UK, police failures (drama) |

Incoming links were added from the New York, Irish, British, Canadian, cult,
wrongful conviction, Texas, serial killer, Illinois, cold case and
investigative journalism guides. Covers use `GUIDE_COVERS` seeds 174–185.

No podcast in the directory has an episode on the Unbelievable case, so that
guide links to the investigative journalism list instead of naming a show.

Dated facts to revisit: Pam Hupp's trial (set for 24 January 2028) and the
Michael Merkel perjury charge; David Mylvaganam's retrial and any parole
decisions in the Jennifer Pan case; Berkowitz's May 2026 parole hearing
outcome; any Garda charge in the du Plantier case; results of Damien Echols's
DNA testing (reported as scheduled for 2026); Jules Thomas's suit against
Netflix; IOPC gross misconduct investigation into the Stephen Port case.

## Batch 9 — Twelve more documentary and drama guides (12 Dec 2026)

Audit before writing: none of these titles had a guide (checked against all
206 posts). Fred and Rose West, Elizabeth Holmes and Dr Death were mentioned
only in list posts, and `podcasts-like-dirty-john` serves the "podcasts like"
intent rather than the true story, so the new guides do not duplicate them.
Nine guides cover dramas (White House Farm, The Pembrokeshire Murders,
Manhunt, The Lost Honour of Christopher Jefferies, Dr. Death, The Girl from
Plainville, Under the Bridge, The Dropout, Dirty John) and say where the
drama departs from the record; all carry the "TV drama", "TV documentary" or
"Netflix" tag so they appear on the documentaries hub.

**Topic dropped for legal reasons:** a planned guide to The Sixth Commandment
(BBC, Peter Farquhar/Ben Field) was not written. Field's murder conviction
was quashed by the Court of Appeal on 16 April 2026 with a retrial ordered,
and a 2 December 2026 ITV report says the Supreme Court has found the
conviction unsafe and a retrial will follow. With criminal proceedings
active in England, a "true story" guide risks contempt of court. No existing
page on the site mentions the case. Revisit only after the retrial ends. The
Lost Honour of Christopher Jefferies guide replaced it.

Allegations are kept apart from court findings: Jeremy Bamber denies the
White House Farm murders and his CCRC application was still partly under
review in 2025; Bellfield's claimed confessions to other crimes (Russell,
Gold) are reported as claims; Sally McNeil's self-defence account is set
against the jury's verdict; Holmes's testimony about Balwani is attributed,
with his denial.

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/fred-and-rose-west-british-horror-story-netflix | fred and rose west netflix / british horror story | UK serial killers |
| /blog/lost-honour-of-christopher-jefferies-itv-joanna-yeates-true-story | lost honour of christopher jefferies / joanna yeates | UK, press ethics (drama) |
| /blog/white-house-farm-itv-jeremy-bamber-true-story | white house farm true story / jeremy bamber | UK, disputed conviction (drama) |
| /blog/pembrokeshire-murders-itv-john-cooper-true-story | pembrokeshire murders true story / john cooper | UK, cold cases (drama) |
| /blog/manhunt-itv-levi-bellfield-milly-dowler-true-story | manhunt itv true story / levi bellfield | UK serial killers (drama) |
| /blog/dr-death-peacock-christopher-duntsch-true-story | dr death true story / christopher duntsch | Medical crime, Texas (drama) |
| /blog/girl-from-plainville-hulu-michelle-carter-true-story | girl from plainville true story / michelle carter | Courtroom, New England (drama) |
| /blog/under-the-bridge-hulu-reena-virk-true-story | under the bridge true story / reena virk | Canada (drama) |
| /blog/the-dropout-hulu-elizabeth-holmes-true-story | the dropout true story / elizabeth holmes now | Fraud, California (drama) |
| /blog/dirty-john-true-story-john-meehan | dirty john true story / john meehan | Romance fraud, California (drama) |
| /blog/murder-in-boston-hbo-charles-stuart-true-story | murder in boston hbo / charles stuart | Wrongful suspicion, Massachusetts |
| /blog/killer-sally-netflix-sally-mcneil-true-story | killer sally netflix / sally mcneil now | California, courtroom |

Incoming links were added from the British, serial killer, wrongful
conviction, Canadian, Texas, medical crime, fraud, California, courtroom and
cold case guides and from podcasts-like-dirty-john. Covers use `GUIDE_COVERS`
seeds 186–197. No dedicated New England hub exists, so the Carter and Stuart
guides link to each other.

Dated facts to revisit: the Ben Field retrial (see above); Bamber's remaining
CCRC grounds; Cooper's April 2023 CCRC application; Holmes's custody status
(reported 2026 sentence reduction and planned 2027 halfway-house move, check
the BOP locator); Kelly Ellard's parole status after the July 2024
revocation.

## Batch 10 — Twelve more documentary and drama guides (12 Dec 2026)

Audit before writing: none of these titles had a guide (checked against all
218 posts); Kim Wall, Anna Stubblefield, Love Has Won, Centra Tech, Rhys
Jones, Lord Lucan and Rillington Place were not mentioned anywhere on the
site. Nine guides cover British dramas (Mr Bates vs The Post Office, Maxine,
Litvinenko, The Moorside, Stephen, Lucan, Rillington Place, Little Boy Blue)
or a Scandinavian one (The Investigation); three cover documentaries (Tell
Them You Love Me, Love Has Won, Bitconned). All carry the "TV drama", "TV
documentary" or "Netflix" tag so they appear on the documentaries hub.

Legal care (UK contempt and defamation):
- Post Office: Operation Olympos is described only as an investigation into
  possible offences; no uncharged person is named as an offender.
- Stephen Lawrence: only Gary Dobson and David Norris, the two men convicted,
  are named, plus Matthew White, whom the Met named as a suspect in 2023 and
  who died in 2021. Living unconvicted suspects are not named.
- Litvinenko: the responsibility of Lugovoy, Kovtun and the Russian state is
  attributed to the 2016 Owen inquiry and the 2021 ECHR ruling, alongside
  their denials.
- Lucan: guilt is attributed to the 1975 inquest verdict, and the guide says
  he was never tried.
- Love Has Won: no member is named as an offender, because the charges were
  dropped.
- Shannon Matthews: Craig Meehan's separate conviction is stated to have
  had nothing to do with the kidnapping.

Sources: Wikipedia articles for all guides except Bitconned, which uses the
SEC litigation release, Decrypt and Netflix Tudum (Wikipedia has no Centra
Tech article), and Tell Them You Love Me, which uses Netflix Tudum for film
details. Two official links (sec.gov and police.uk) return 403 to automated
clients; both were confirmed to exist through search and are kept as the
primary sources.

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/mr-bates-vs-the-post-office-itv-horizon-scandal-true-story | mr bates vs the post office true story / horizon scandal | UK, wrongful conviction, fraud (drama) |
| /blog/maxine-channel-5-soham-murders-true-story | maxine channel 5 true story / soham murders | UK (drama) |
| /blog/litvinenko-itv-alexander-litvinenko-poisoning-true-story | litvinenko itvx true story / alexander litvinenko | UK, political crime (drama) |
| /blog/the-moorside-bbc-shannon-matthews-true-story | the moorside true story / shannon matthews | UK, missing persons (drama) |
| /blog/stephen-itv-stephen-lawrence-true-story | stephen itv true story / stephen lawrence | UK, police failures (drama) |
| /blog/lucan-itv-lord-lucan-sandra-rivett-true-story | lucan itv true story / lord lucan | UK, missing persons (drama) |
| /blog/rillington-place-bbc-john-christie-timothy-evans-true-story | rillington place true story / timothy evans | UK serial killers, wrongful conviction (drama) |
| /blog/little-boy-blue-itv-rhys-jones-true-story | little boy blue true story / rhys jones | UK, gang violence (drama) |
| /blog/the-investigation-hbo-kim-wall-true-story | the investigation true story / kim wall | International (drama) |
| /blog/tell-them-you-love-me-netflix-anna-stubblefield-true-story | tell them you love me true story / anna stubblefield | Courtroom |
| /blog/love-has-won-hbo-amy-carlson-true-story | love has won true story / amy carlson | Cults |
| /blog/bitconned-netflix-centra-tech-true-story | bitconned true story / centra tech | Fraud, white-collar |

Incoming links were added from the British, serial killer, wrongful
conviction, cult, fraud, white-collar, courtroom, missing persons and BBC
guides. Covers use `GUIDE_COVERS` seeds 198–209. Little Boy Blue has only one
podcast episode in the database (Spanish-language, Casos Criminales); it is
labelled as such.

Dated facts to revisit:
- Operation Olympos charging decisions, reported as not expected before 2027.
- David Norris's parole, refused December 2025.
- Anthony Russell's sentence for Ian Huntley's murder (convicted 24 November
  2026).
- Any Lucan developments, such as claimed sightings or new theories.

## Batch 11 — Eleven more documentary and drama guides (12 Dec 2026)

Audit before writing: none of these titles had a guide (checked against all
230 posts). The Yorkshire Ripper already had a Netflix guide (The Ripper), so
The Long Shadow covers the ITV drama and links to it rather than repeating
the case. Eight guides cover British dramas (The Long Shadow, Three Girls,
Quiz, The Salisbury Poisonings, Anne, The Widower, The Hunt for Raoul Moat,
Code of a Killer); three cover American ones (Dopesick, Boston Strangler,
The Assassination of Gianni Versace). All carry the "TV drama" tag so they
appear on the documentaries hub. A twelfth candidate, Netflix's Worst
Roommate Ever, was dropped: it is an anthology of several cases and could
not be sourced to the same standard in this batch. Every other candidate
considered (Des, White House Farm, Four Lives, The Pembrokeshire Murders,
The Lost Honour of Christopher Jefferies) is already covered.

Legal care (UK contempt and defamation):
- Hillsborough: David Duckenfield and the three men tried over altered
  statements are named only alongside their acquittals; the unlawful-killing
  finding is attributed to the 2016 inquest jury.
- Salisbury: Russian responsibility is attributed to the UK government, the
  CPS charging decisions and the 2025 inquiry, alongside Russia's denials.
  The three GRU officers are described as charged in their absence, not as
  convicted.
- Quiz: Charles Ingram's continuing denial is stated, and Jon Ronson's doubts
  are attributed to him.
- Three Girls: only convicted men are named.
- Dopesick: the guide separates Purdue's guilty pleas (2007, 2020) from the
  Sackler family, who have never been charged and deny wrongdoing.
- Boston Strangler: Albert DeSalvo is described as having confessed but never
  been tried, and the DNA result is limited to Mary Sullivan's murder. The
  film's multiple-killer theory is presented as the film's, and the
  uncharged men it names are not named.
- Malcolm Webster: the unproven Abu Dhabi allegations on his Wikipedia page
  are left out.

Sources: Wikipedia articles for all guides. The Long Shadow also cites the
ITV press centre casting page, which times out or returns 503 to automated
clients; it was confirmed to exist through search, and a Stylist article
(200) is cited alongside it for the cast. Salisbury cites Al Jazeera for the
2025 inquiry finding.

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/the-long-shadow-itv-yorkshire-ripper-true-story | the long shadow true story / yorkshire ripper itv | UK serial killers, police failures (drama) |
| /blog/three-girls-bbc-rochdale-true-story | three girls true story / rochdale grooming | UK, police failures (drama) |
| /blog/quiz-itv-charles-ingram-millionaire-true-story | quiz itv true story / charles ingram | UK, courtroom, fraud (drama) |
| /blog/the-salisbury-poisonings-bbc-novichok-true-story | the salisbury poisonings true story / skripal | UK, political crime (drama) |
| /blog/anne-itv-hillsborough-anne-williams-true-story | anne itv true story / anne williams hillsborough | UK, miscarriages of justice (drama) |
| /blog/the-widower-itv-malcolm-webster-true-story | the widower true story / malcolm webster | UK, insurance fraud, murder (drama) |
| /blog/the-hunt-for-raoul-moat-itv-true-story | the hunt for raoul moat true story / raoul moat | UK, manhunts (drama) |
| /blog/code-of-a-killer-itv-colin-pitchfork-dna-true-story | code of a killer true story / colin pitchfork | UK, forensics (drama) |
| /blog/dopesick-hulu-purdue-pharma-oxycontin-true-story | dopesick true story / purdue pharma | White-collar, medical crime (drama) |
| /blog/boston-strangler-hulu-film-true-story | boston strangler true story / albert desalvo | US serial killers (drama) |
| /blog/american-crime-story-versace-andrew-cunanan-true-story | assassination of gianni versace true story / andrew cunanan | US serial killers, Florida (drama) |

Incoming links were added from the British, BBC, serial killer, wrongful
conviction, fraud, white-collar, courtroom, medical crime, Florida and
forensic guides. Covers use `GUIDE_COVERS` seeds 210–220. Three Girls has no
matching podcast episode in the database, so it lists none. Dopesick links
one (RedHanded).

Dated facts to revisit:
- Shabir Ahmed's deportation (released July 2026; Pakistan refusing return).
- The three Salisbury suspects (charged in absence; arrest unlikely).
- Colin Pitchfork's parole (refused October 2025).
- Purdue Pharma's dissolution and successor company (sentenced April 2026).

## Batch 12 — Twelve more documentary and drama guides (12 Dec 2026)

Audit before writing: none of these titles had a guide. Three cover British
dramas (The Thief, His Wife and the Canoe; A Very English Scandal; and
Heavenly Creatures, a New Zealand film with a British link), and nine cover
American films and series (Killers of the Flower Moon, The Good Nurse,
Monster, Black Mass, Escape at Dannemora, I, Tonya, Capote / In Cold Blood,
Bernie, Catch Me If You Can). All carry the "TV drama" or "Netflix" tag so
they appear on /true-crime-documentaries.

Held back (do not publish without a fresh legal check):
- The Sixth Commandment (BBC, murder of Peter Farquhar): Ben Field's murder
  conviction was quashed on 16 April 2026 and the Supreme Court rejected the
  CPS appeal on 2 December 2026. A retrial is pending, so a guide now risks
  contempt.
- Lockerbie (Sky drama): the drama has no Wikipedia page to source it from,
  and Abu Agila Mas'ud's US trial is listed for January 2027.
- The Wolf of Wall Street and The Good Mothers: no matching podcast episodes
  in the database.

Legal care and disputed facts:
- A Very English Scandal: Jeremy Thorpe and his three co-defendants are
  described as acquitted. Norman Scott's account of a relationship is framed
  as his allegation, alongside Thorpe's denial. The "sick dog" remark is
  attributed to Peter Bessell's evidence. The gunman is not named.
- I, Tonya: Tonya Harding is described as pleading guilty only to conspiracy
  to hinder prosecution. Her denial of advance knowledge is stated, and she is
  not described as involved in planning the attack.
- Catch Me If You Can: documented convictions are listed separately from
  claims that have been challenged. Every challenge is attributed (Louisiana
  bar and attorney general's office, Georgia hospital administrators, BYU,
  FBI spokesperson, Alan C. Logan, Javier Leiva), and Abagnale's own 2002
  concession and his response to Logan are included.
- Escape at Dannemora: Joyce Mitchell's denial of the series' sexual
  relationships is quoted.
- Black Mass: the FBI's informant claim is set against Bulger's denial.
- Bernie: Wikipedia gives conflicting figures for the original 1999
  sentence, so the guide says only "convicted of murder".

Dated facts to revisit: Bernie Tiede becomes eligible for parole on
3 August 2029. Pauline Parker's death (October 2026) is taken from Wikipedia.
Recheck the Ben Field retrial and the Mas'ud trial before reconsidering the
two held-back titles.

Sources: Wikipedia articles for all guides, checked claim by claim against
the page text. Statements that appeared only in a fetch tool's summary and
could not be confirmed in the page text were removed (for example, Depp
being refused a meeting with Bulger, and the name of the Clutters' farm).

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/the-thief-his-wife-and-the-canoe-itv-john-darwin-true-story | the thief his wife and the canoe true story / john darwin | UK, fraud (drama) |
| /blog/killers-of-the-flower-moon-osage-murders-true-story | killers of the flower moon true story / osage murders | US historical crime (film) |
| /blog/the-good-nurse-netflix-charles-cullen-true-story | the good nurse true story / charles cullen | US serial killers, medical crime (Netflix) |
| /blog/a-very-english-scandal-bbc-jeremy-thorpe-true-story | a very english scandal true story / jeremy thorpe | UK, political scandal, courtroom (drama) |
| /blog/monster-charlize-theron-aileen-wuornos-true-story | monster true story / aileen wuornos | US serial killers, Florida (film) |
| /blog/black-mass-whitey-bulger-true-story | black mass true story / whitey bulger | US organised crime (film) |
| /blog/escape-at-dannemora-showtime-true-story | escape at dannemora true story / richard matt david sweat | US, manhunts (drama) |
| /blog/i-tonya-tonya-harding-nancy-kerrigan-true-story | i tonya true story / tonya harding nancy kerrigan | US, sport (film) |
| /blog/heavenly-creatures-parker-hulme-murder-true-story | heavenly creatures true story / parker hulme murder | New Zealand historical crime (film) |
| /blog/capote-in-cold-blood-clutter-family-true-story | capote true story / in cold blood clutter family | US historical crime, books (film) |
| /blog/bernie-tiede-marjorie-nugent-true-story | bernie true story / bernie tiede | Texas (film) |
| /blog/catch-me-if-you-can-frank-abagnale-true-story | catch me if you can true story / frank abagnale | Fraud, white-collar (film) |

Incoming links were added from the British, courtroom, fraud, medical crime,
serial killer, white-collar, Florida, New Zealand, Texas, classic books and
American books guides, and between the new guides. Covers use `GUIDE_COVERS`
seeds 221–232.

## Batch 13 — Twelve classic film and drama guides (13 Dec 2026)

Audit before writing: none of these titles had a guide. The batch moves into
classic and older screen adaptations, where search demand is steady. Every
case has matching podcast episodes in the database. Six are British
(Legend, Let Him Have It, In the Name of the Father, See No Evil: The Moors
Murders, A Cruel Love / Dance with a Stranger, The Great Train Robbery), two
are Australian (A Cry in the Dark, Snowtown), and four are American
(Goodfellas, Dog Day Afternoon, The Iceman, Pain & Gain). All carry the
"TV drama" tag so they appear on /true-crime-documentaries.

Next candidates with DB episodes: Bonnie and Clyde, Public Enemies
(Dillinger) and The Bling Ring. The Bling Ring involves defendants who
were young at the time, so it needs a careful legal read first.

Legal care and disputed facts:
- Goodfellas: James Burke is described as reputed mastermind, never charged
  over the Lufthansa heist; the murders linked to it are framed as
  allegations. Vincent Asaro's 2015 acquittal is stated.
- The Iceman: Kuklinski's convictions are kept separate from his claims of
  100 to 200 murders, which are attributed to him and set against named
  investigators who dispute them.
- Let Him Have It: the 1998 Court of Appeal ruling is described as quashing
  the conviction for misdirection, not as a finding of innocence.
- In the Name of the Father: the three police officers are described as
  acquitted (1993).
- Pain & Gain: Marc Schiller's defamation suit against the producers and its
  2016 settlement are noted, and the film's composite and invented elements
  are identified.
- Snowtown: victims are described only as the killers' targets. Bunting's
  stated reasons for choosing them are attributed to him and not presented
  as fact.

Dated facts to revisit: James Vlassakis's parole (confirmed September 2026);
Ruth Ellis's conditional pardon (8 July 2026); Lugo and Doorbal resentenced
to life (December 2024).

Sources: Wikipedia articles for every guide, checked claim by claim against
the page text. Where Wikipedia contradicts itself (James Burke's sentence for
the Eaton murder, the Moors trial start date, Kuklinski's number of counts),
the guide either avoids the disputed figure or says the sources differ.

| URL | Primary query targeted | Cluster |
|---|---|---|
| /blog/goodfellas-henry-hill-lufthansa-heist-true-story | goodfellas true story / lufthansa heist | US organised crime, New York (film) |
| /blog/dog-day-afternoon-john-wojtowicz-true-story | dog day afternoon true story / john wojtowicz | New York, heists (film) |
| /blog/legend-kray-twins-true-story | legend true story / kray twins | UK organised crime (film) |
| /blog/let-him-have-it-derek-bentley-true-story | let him have it true story / derek bentley | UK, miscarriages of justice (film) |
| /blog/in-the-name-of-the-father-guildford-four-true-story | in the name of the father true story / guildford four | UK and Ireland, miscarriages of justice (film) |
| /blog/see-no-evil-moors-murders-itv-true-story | see no evil moors murders / brady hindley | UK serial killers (drama) |
| /blog/a-cry-in-the-dark-lindy-chamberlain-true-story | a cry in the dark true story / lindy chamberlain | Australia, miscarriages of justice (film) |
| /blog/snowtown-film-bodies-in-barrels-murders-true-story | snowtown true story / snowtown murders | Australia, serial killers (film) |
| /blog/the-iceman-richard-kuklinski-true-story | the iceman true story / richard kuklinski | US organised crime (film) |
| /blog/pain-and-gain-sun-gym-gang-true-story | pain and gain true story / sun gym gang | Florida (film) |
| /blog/a-cruel-love-ruth-ellis-true-story | a cruel love true story / ruth ellis | UK, death penalty, courtroom (drama and film) |
| /blog/the-great-train-robbery-bbc-1963-true-story | great train robbery true story / bbc drama | UK heists (drama) |

Incoming links were added from the New York, Irish, Australian, wrongful
conviction, British, BBC, serial killer, Florida and courtroom guides, and
between the new guides. Covers use `GUIDE_COVERS` seeds 233–244.

## Batch 14 — Twelve more film and drama guides (13 Dec 2026)

Audit before writing: none of these titles had a guide (Bonnie and Clyde
and Richard Jewell had only passing mentions). Every case has matching
episodes from published shows in the database. Guides: Bonnie and Clyde
(1967), Public Enemies (Dillinger), Mindhunter (Ed Kemper), Badlands
(Starkweather and Fugate), Boys Don't Cry (Brandon Teena), Changeling
(Wineville), Foxcatcher (du Pont), All the Money in the World (Getty
kidnapping), Donnie Brasco (Pistone), Richard Jewell, Honour (ITV, Banaz
Mahmod) and The Bling Ring. Covers use seeds 245 to 256. Eleven hubs were
linked (Texas, American, Illinois, FBI profiling books, serial killer,
California, Pennsylvania, Georgia, New York, British, wrongful conviction).

Legal care and disputed facts:
- Badlands: Caril Ann Fugate is alive and maintains her innocence. The guide
  states her conviction, sets Starkweather's changing accounts against it,
  and records the 2020 pardon refusal, which victims' relatives supported.
- Boys Don't Cry: Brandon's name and pronouns are used throughout. Nissen's
  2007 recantation and the courts' rejection of Lotter's appeals are stated.
  No deadname.
- Honour: only convicted men are named as offenders. The officer criticised
  by the IPCC is not named. The guide notes that critics said the drama
  sidelined Banaz.
- The Bling Ring: only Lee, Prugo and Neiers are named, as people who pleaded
  no contest and have since given public accounts. Other members are not
  named as offenders. Prugo's account of events is attributed to him.
- Getty: the 'Ndrangheta figures who were acquitted are described as
  acquitted, not as kidnappers.
- Foxcatcher: no motive is asserted (police established none). Allegations
  in an earlier settled lawsuit and third-party blame of a staff member are
  left out.
- Richard Jewell: the dispute over Kathy Scruggs's portrayal is attributed
  (the AJC, Kent Alexander and Warner Bros.). Disciplined FBI agents are not
  named.
- Dillinger: he was charged with only one homicide and never convicted of
  it; the guide says so.

Dated facts to revisit: Ed Kemper's next parole eligibility (2031); a
possible Mindhunter revival (reported 2025, not confirmed).

Held back: The Irishman (one DB episode; Sheeran's claims are disputed).

## Batch 15 — Twelve more film and drama guides (13 Dec 2026)

Audit before writing: none of these titles had a guide. Zodiac, Dahmer,
Fred and Rose West and Rachel Nickell had documentary guides only, and
those are now linked both ways. Every case has matching episodes from
published shows in the database. Guides: Zodiac (2007), My Friend Dahmer,
The Gold (BBC, Brink's-Mat), King of Thieves (Hatton Garden), Harold
Shipman: Doctor Death (ITV), Deceit (Channel 4, Colin Stagg), Bronson, The
Stranger (Netflix, Daniel Morcombe), Appropriate Adult (ITV, Janet Leach),
Manhunt: Unabomber, Escape from Alcatraz and All the President's Men.
Covers use seeds 257 to 268. Eight hubs were linked (serial killer,
British, California, Australian, wrongful conviction, FBI profiling books,
American, Ohio), plus back-links from seven related guides.

Legal care and disputed facts:
- Zodiac: Arthur Leigh Allen is described as the only suspect police named.
  He was never charged and denied it. The 2002 DNA non-match and Toschi's
  2010 remark are included. The guide notes that the film follows
  Graysmith's case against Allen.
- Deceit: Colin Stagg is described throughout as acquitted, and the judge's
  ruling is quoted. Robert Napper is named as the man who admitted
  manslaughter on the grounds of diminished responsibility. The undercover
  officer is referred to only by her codename.
- The Gold: acquittals (Noye and Reader for Fordham's murder, John Palmer,
  one case thrown out) are stated as such. The 'curse' deaths are
  attributed to underworld belief, not court findings. Noye's 2000 murder
  conviction is sourced to his Wikipedia article.
- King of Thieves: only convicted men are named. The acquitted defendant is
  not named.
- Appropriate Adult: John Bennett's criticism and ITV's reply are both
  attributed. Leach's evidence is described as her testimony.
- The Stranger: the Morcombe family's objection and the producers' position
  are both reported.
- Bronson: parole status is as of November 2026 (ninth refusal).
- Manhunt: Fitzgerald's 'composite' remark and Stejskal's criticism are
  attributed. Kaczynski's exact number of life terms is disputed, so the
  guide says 'several consecutive life terms'.

Dated facts to revisit: Charles Salvador (Bronson) parole; the US Marshals'
Alcatraz warrants (due to expire between September 2026 and May 2031).

Held back: American Gangster, Blow, Narcos, Spotlight and Dead Man Walking.
Database search found no episodes about these cases, only unrelated
matches.

Sources: Wikipedia case articles fetched as plain text and checked against
the drafts claim by claim; film articles via verbatim-only research notes.
Claims that existed only in summaries (for example Public Enemies'
historical-accuracy list and the Boys Don't Cry lawsuit detail) were either
re-sourced from the case article or left out.

## Batch 16 — Twelve more film and drama guides (13 Dec 2026)

Audit before writing: none of these titles or cases had a guide. Every case
has matching episodes from published shows in the database. Guides:
Griselda (Netflix), Steeltown Murders (BBC, Joseph Kappen), In Plain Sight
(ITV, Peter Manuel), Reversal of Fortune (von Bülow), Once Upon a Time in
Hollywood (Tate–LaBianca murders), Mississippi Burning, The Trial of
Christine Keeler (BBC, Profumo affair; also covers the 1989 film Scandal),
American Animals (Transylvania University book heist), Lizzie (2018,
Lizzie Borden), The Hillside Strangler (2004; also covers the 1989 TV film),
The Black Dahlia (2006) and The Untouchables (1987). Covers use seeds 272
to 283. Seven hubs were linked (British, serial killer, California,
American, wrongful conviction, cold case, genetic genealogy), plus
back-links from twelve related guides.

Legal care and disputed facts:
- Reversal of Fortune: Claus von Bülow is described as acquitted at the
  1985 retrial after both 1982 convictions were reversed. The film's
  ambiguity is reported without suggesting guilt.
- Steeltown Murders: Kappen died in 1990 and was never charged. The guide
  says police declared the case closed on a DNA match from his exhumed
  remains. His family's denials are reported. Maureen Mulcahy's 1976 murder
  is described as unsolved, with Kappen a suspect only.
- In Plain Sight: William Watt is described as wrongly suspected and never
  convicted. Victims' relatives' objection to the drama is reported.
- The Black Dahlia: unsolved. George Hodel is described as accused by his
  son and never charged. Other named suspects are listed as authors'
  theories only. The film's solution is labelled fiction.
- Lizzie: Lizzie Borden is described as acquitted. The Lizzie–Bridget
  romance is attributed to Ed McBain's 1984 novel and labelled speculation.
- The Trial of Christine Keeler: Stephen Ward's conviction is reported, along
  with the later criticism and the CCRC's 2014 decision not to refer. Lucky
  Gordon is named only as convicted at the 1963 trial.
- Once Upon a Time in Hollywood: only the five convicted people are named as
  perpetrators. The film's fictional ending is stated plainly.
- The Untouchables: Wikipedia's Capone and Ness articles disagree on how
  many counts Capone was convicted on (five against three). The guide says
  so instead of picking one.
- Griselda: the family lawsuit's outcome is attributed to Wikipedia's article
  on the series ("dismissed with prejudice"). A conflicting headline about a
  settlement was found only in summary text, so it was left out.

Dated facts to revisit: Kenneth Bianchi's parole (last denied in 2025);
parole status of the Manson Family members still in prison.

Held back: the Hulu Amanda Knox drama (a Netflix documentary guide exists),
Underbelly, Gotti, Mrs Biggs and Bloody Sunday (needs particular legal care:
Soldier F was acquitted). Lockerbie is held back because of active US
proceedings.

Sources: Wikipedia film and case articles, read through verbatim-quote
research notes. Claims that existed only in model summaries were cut or
confirmed against Wikipedia's page summaries. Left out: the details of
Once Upon a Time in Hollywood's alternative ending, Capone's transfer to
Alcatraz, and Malone being fictional. Frank Nitti's 1943 suicide was
confirmed from his own Wikipedia article.

## Weekly documentary report — assessed 13 Dec 2026

The report was used as a shortlist. 17 of its 19 leads already had a guide, so
no duplicate was written. Two new guides, three refreshes.

New guides (each had no page; Etan Patz had only a paragraph in the New York
round-up, which now links to the guide):

| URL | Primary query targeted (hypothesis, no volume measured) | Cluster |
|---|---|---|
| /blog/etan-patz-boy-on-the-milk-carton-pedro-hernandez | etan patz pedro hernandez conviction / boy on the milk carton documentary | Missing persons, courtroom |
| /blog/my-brothers-killer-billy-newton-hbo-max-true-story | my brother's killer billy newton / who killed billy newton | Cold cases, California |

Refreshed after release: `murder-of-jonbenet-ramsey-…`, `who-the-hell-is-hamish-…`,
`what-happened-to-todd-stermer-…` (all still described their titles as upcoming).

Left alone on purpose, already current and edited 5–11 December: Adnan Syed,
Karen Read, Banker's Widow, Pamela Smart. GSC, 14 Nov – 11 Dec 2026: Adnan
14 clicks / 2,236 impressions / position 6.1; Karen Read 15 / 1,830 / 7.9;
Banker's Widow 39 / 2,360 / 5.1; Pamela Smart 0 / 47 / 9.8.

Held back (do not publish without a fresh check):
- **Hunting Gary Glitter**: Netflix pulled the series in September 2026 citing
  "new legal information" and gave no new date. Contempt risk if UK
  proceedings are active.
- **Criminopatía**: the Netflix series has no release date.
- **Phoenix Jones** (Netflix US, 12 December): a profile of a vigilante, not a
  case with matching podcasts.

Legal care: the Patz guide says the conviction stands, and attributes the
wrongful-conviction view to the director and defence. The man whose basement
was searched in 2012 was never charged and is not named. The Newton guide says
Madden confessed but was never charged or tried over his death.

Dated facts to revisit: UK, Canadian and Australian release of both films; any
further Hernandez appeal; Pamela Smart after 16 December; the Franke and
Hildebrandt parole decisions; the Sukesh Chandrashekhar release (18 December).

## Technical changes in batch 1

- `best-north-carolina-true-crime-cases` was saved as `.md`, which
  `lib/blog.ts` ignores, so it was never published. Renamed to `.mdx`.
- `app/robots.ts`: named AI-crawler groups now repeat the private-path
  disallows (a crawler obeys only its own group, so the `*` disallows did not
  apply to them). Added ChatGPT-User, Claude-User and Perplexity-User.
- `/true-crime-documentaries`: theme collections (courtroom, missing persons,
  cults and cons, unsolved and wrongly accused, UK and international, beyond
  Netflix). A collection only renders with 3+ guides, so no thin sections.
- Case pages: when a case has exactly one guide, the sidebar links straight to
  the article instead of to a noindexed one-post tag page.
- Migration `036_documentary_case_podcasts_2026_12_10.sql`: adds five verified
  shows (three Idaho shows already referenced by the Idaho case page, The Rise
  and Fall of Ruby Franke, The Re-Trial Of Alex Murdaugh). Apply with the
  "Apply Supabase migration" workflow. Until applied, the pages simply omit
  those cards.
- Pre-existing failures fixed: a 60-character meta title failing its test, and
  an implicit-`any` type error in `components/admin/podcast-form.tsx`.

## Remaining backlog

Priority 2 and Priority 3: complete (see batches 2 and 3).

Resolved 10 Dec 2026 (batch 4):

- `murdaugh-murders` (thin duplicate row) unpublished by migration 038;
  `/podcasts/murdaugh-murders` 301s to `/podcasts/murdaugh-murders-podcast`
  (next.config.js).
- Cover art: all 37 documentary guides now have an original cover
  (`GUIDE_COVERS` in `scripts/blog-art/generate.mjs`, one setting motif per
  guide, no likenesses), plus `image`/`imageAlt` frontmatter.
- `npm run lint` is clean: the 64 `react/no-unescaped-entities` errors were
  fixed with HTML entities (no visible change).

Still open:

- *Worst Ex Ever* season 2, "Ride or Die" (Scott Freeman / Karen Kummerer):
  re-searched 10 Dec 2026, still no verifiable court outcome; the guide says
  so. Revisit at the next quarterly refresh.
- *The Predator of Seville*: Manuel Blanco Vela's Supreme Court appeal is
  pending; reports give his total sentence as 8.5 or 9 years. Update when the
  ruling is published.

## Measurement framework

Measure each batch against its own baseline; do not compare to invented targets.

- **Indexing:** Search Console → Pages: each new URL indexed within 14 days;
  sitemap shows the URLs.
- **Visibility:** Search Console → Performance, filtered by page: impressions,
  clicks, CTR and average position at 28 and 90 days. Record the queries each
  page actually ranks for in the table above.
- **Hub health:** clicks from `/true-crime-documentaries` to guides (analytics
  internal-link events or landing-page paths).
- **Directory exploration:** sessions that move from a guide to a `/podcasts/`
  or `/cases/` page.
- **Newsletter:** signups with source `blog-post` on guide URLs.
- **AI search:** referrals from chatgpt.com, perplexity.ai, claude.ai and
  similar in analytics referrer reports. No citation is promised.
