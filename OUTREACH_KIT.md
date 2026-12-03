# Backlink & Outreach Kit

Drafts only — nothing here has been sent anywhere. Review, tweak the voice, and send from your own accounts.

Context: your primary commercial keyword ("best true crime podcasts") is owned by Marie Claire, Tom's Guide, SiriusXM, etc. — high-domain-authority publishers, not other independent review sites. That means backlinks from *anywhere* reputable move the needle more than further on-page work right now. You already have one real asset built for this and not yet promoted: the **Podcaster Badge Programme** (`/badge`) — a free embeddable "Reviewed on ListenTrueCrime" badge that links back to the podcast's page. Every podcaster who embeds it is a backlink. That's the fastest lever here, so it leads.

---

## 1. Badge outreach email — send to podcast hosts you've rated "Must Listen" or "Recommended"

Subject line options:
- `Your podcast just got a "Must Listen" rating`
- `A badge for {Podcast Name}'s show notes`

```
Hi {Host Name},

I run ListenTrueCrime, an independent review site for true crime podcasts —
we score shows across storytelling, research, production and a few other
dimensions rather than just star ratings.

{Podcast Name} came out as a "{quick_verdict}" in our review:
{BASE}/podcasts/{slug}

If it's useful, we made a free embeddable badge for shows we've reviewed —
drop it in your show notes, website, or press kit and it updates
automatically if your rating changes:
{BASE}/badge

No obligation either way — just wanted you to see the review.

{Your name}
ListenTrueCrime
```

Send this to shows you've already rated, starting with "Must Listen" verdicts first — they have the most incentive to display it. `lib/seo/content.ts` / the `podcasts` table is your list; the `quick_verdict` field tells you who to prioritize.

---

## 2. Journalist / roundup-writer pitch — for people who write "best true crime podcasts" style articles

The publishers currently ranking (Marie Claire, Tom's Guide, SiriusXM, Urban List) all periodically refresh these roundups. A specific, citable data point is what gets you quoted — not "please link to us."

```
Subject: A data point for true crime podcast roundups — "Binge Factor" scoring

Hi {Name},

I noticed your piece on the best true crime podcasts ({URL}) — saw you've
covered {specific show they mentioned}, which we've also reviewed.

We run ListenTrueCrime, where we score true crime podcasts across six
dimensions (storytelling, research quality, production, host quality,
factual accuracy, and something we call "Binge Factor" — basically how
compulsively listenable a show is, which turns out to correlate more with
retention than any other metric we track).

If you're ever updating that list, our current top-scored shows by Binge
Factor are {show 1}, {show 2}, {show 3} — full methodology here if useful:
{BASE}/how-we-review

Happy to send over any specific data if it helps.

{Your name}
```

Target list: search `"best true crime podcasts" -site:listentruecrime.com` and pull the byline/contact from each result. Prioritize outlets that credit a named writer (easier to reach than an institutional account).

---

## 3. Community post — r/TrueCrimePodcasts (and similar subs)

Reddit communities are quick to downvote anything that reads as a drive-by plug. This only works if it's genuinely useful on its own before the link matters.

```
Title: Made a spreadsheet-style breakdown of ~150 true crime podcasts
scored the same way (storytelling / research / production / binge factor)

Body:
I got tired of "best true crime podcasts" lists that are just a ranked
paragraph with no real criteria behind it, so a while back I started
scoring shows the same way across categories — storytelling, research
quality, host quality, production, factual accuracy, and "binge factor"
(how hard it is to stop listening).

It's grown into a full site now: {BASE}. Not trying to replace
recommendations threads here, just figured the scoring breakdown might be
useful if you're trying to decide between two shows that both get
recommended a lot (e.g. Casefile vs Your Own Backyard — pretty different
once you break down research depth vs pacing).

Happy to take suggestions for shows we haven't covered yet.
```

Post this once, from a real (ideally aged) account, and answer replies personally rather than linking to more pages. One good thread beats ten spammy ones — most true-crime subs have "no self-promotion" rules; read them first, and consider posting as a genuine recommendation-thread reply rather than a new post if a fresh thread would get removed.

---

## 4. Comparison content as link bait

`CONTENT_PLAN.md` already has ~150 planned articles, including a whole cluster of head-to-head comparisons (Serial vs Casefile, Crime Junkie vs My Favorite Murder, etc.). These are the pieces most likely to get linked *by the podcast networks themselves* when their show comes out favorably — podcast networks monitor mentions of their shows. Once a comparison article is live, a short "we compared your show to X, thought you might want to see it" note to the network (similar tone to the badge email above) is a natural second touchpoint — don't send the badge email and the comparison-article email to the same host in the same week.

---

## Priority order

1. Badge emails to your highest-verdict shows (lowest effort, most direct control).
2. Publish + promote 2–3 comparison articles from the content plan, then follow up with the featured shows.
3. One well-chosen Reddit thread, read the subreddit rules first.
4. Journalist pitches — slowest to land, highest ceiling if a big outlet bites.
