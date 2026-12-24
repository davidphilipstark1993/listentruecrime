# AdSense compliance

How ListenTrueCrime decides where Google ads may appear, how consent works, and the
rules for content. Written December 2026, when AdSense said the site did not yet
meet its programme policies.

## The two separate controls

| Control | Decides | Where it is set |
| --- | --- | --- |
| Search indexing | Whether Google Search lists a page | `noindex`, `lib/seo/indexability.ts` |
| Ad eligibility | Whether AdSense code is on a page | `ad_eligibility` table, `lib/adsense/` |

They are independent. A page can be indexed with no ads (most pages are). Never
noindex, unpublish or delete a page just because it is unsuitable for ads.

Google's crawler and every visitor get the same page. Ad code is decided on the
server from the page's path and content, never from the user agent.

## Ad eligibility

Each public page has one of four statuses (`lib/adsense/types.ts`):

- **eligible**: ad code is emitted.
- **restricted**: valuable, but the subject is one Google restricts, such as sexual
  offences, harm to children, graphic violence, suicide or terrorism. No ads.
- **ineligible**: thin, copied, mainly commercial, or a navigation page. No ads.
- **pending**: not assessed, or changed since it was. No ads.

How the status is worked out (`lib/adsense/eligibility.ts`):

1. A route rule wins. `lib/adsense/routes.ts` lists paths that never carry ads:
   admin, api, sign-in, shop, bookshop, basket, contact, legal pages, search, rate,
   the badge, newsletter confirmation and tag or category indexes.
2. An admin override, which must have a reason, comes next.
3. No row means pending.
4. If the page's content hash no longer matches the one assessed, it is pending.
5. Otherwise the assessed status applies.

Only `eligible` loads AdSense, and any database error counts as no ads
(`lib/adsense/queries.ts`). `components/adsense/ad-code.tsx` is the only place the
ad script is written. Auto ads cannot reach other pages: once the script is on a page,
`components/adsense/ad-page-guard.tsx` makes internal links do a full page load, so
the script does not carry over to the next page.

The automatic assessment (`lib/adsense/classify.ts`) checks:

- original words, with copied makers' text left out (podcast 250, blog 600, case
  300, info 200);
- press-release wording;
- commercial density (more than one product link per 150 words), and reading or
  gift lists;
- sensitive subjects, by keyword density and by named cases.

Hubs are decided by hand in `HUB_PAGES` (`lib/adsense/content.ts`). Raise a hub's
`version` when its content changes a lot, so that it is re-assessed.

Operation:

- `npm run adsense:assess` is a dry run with totals. Add `-- --list` for every page
  or `-- --apply` to write.
- `.github/workflows/podcast-facts.yml` refreshes feed facts and re-assesses every
  Tuesday.
- `/admin/ad-eligibility` lists every page with its status and reasons, and lets
  you override with a reason, clear an override or re-assess a page.

## Consent

`components/consent/consent-manager.tsx`, with the rules in `lib/consent/config.ts`.

- In the UK, the EEA and Switzerland (and when the country is unknown), nothing
  non-essential runs until the visitor chooses. The Accept all and Reject all buttons
  carry equal weight.
- Google Consent Mode v2 defaults are set to denied before any Google tag
  (`consent-defaults.tsx`), and ad requests are paused until a choice exists.
- Google Analytics only loads with analytics consent.
- Withdrawing consent, from the footer's "Cookie settings" or the policy pages,
  deletes Google cookies on our domain and reloads the page.
- Elsewhere, Global Privacy Control and Do Not Track count as a no to analytics,
  and ads are requested as non-personalised.
- The exit-intent newsletter pop-up never shows before the consent choice is made.

### Google's certified CMP (live since 16 Dec 2026)

`NEXT_PUBLIC_GOOGLE_CMP=on` is set in Vercel production, and the European regulations
message "ListenTrueCrime EU/UK/CH consent" is published in AdSense (Privacy &
messaging) for listentruecrime.com. Our own banner steps aside; Google's message
handles consent.

Message settings:

- Consent, Do not consent and Manage options; Do not consent is on for every region,
  the same size as Consent.
- Optimisation off, so every visitor gets the standard message.
- Site name ListenTrueCrime, privacy policy https://www.listentruecrime.com/privacy,
  5:1 logo.
- AdSense's own Consent Mode setting is left off: the site passes the answer to
  Google tags itself (below). Other European regulations settings are Google's defaults.

How the site reads the answer (PRs #200, #201):

- The answer comes from the IAB TCF API (`__tcfapi`), mapped by `consentFromTcf()` in
  `lib/consent/config.ts`. Nothing counts until the visitor has answered.
- Ads need purpose 1 and Google as a vendor (755); personalised ads also need
  purposes 3 and 4; analytics needs purposes 1, 8 and 9.
- Ad requests start paused in every mode: pages are cached, so the same HTML goes to
  every country. In the UK, EEA and Switzerland they are released only on that answer; if
  the message fails to load, no ads.
- Outside those places (`/api/consent-region`, from Vercel's country header) ads are
  released at once, without waiting for Google's script (owner's request, 23 Dec 2026).
  An unknown country counts as needing consent, opt-out signals still mean
  non-personalised ads and no analytics, and if Google says the GDPR applies after all,
  requests are paused again until the visitor answers.
- A visitor who declines gets no ads at all, not Google's limited ads. This is a
  deliberate cautious choice; do not relax it to raise revenue without the owner's
  decision.
- Google's "not configured" Consent Mode status is never treated as consent (that bug
  was fixed in PR #200).
- The footer's "Cookie settings" reopens Google's message to change or withdraw consent.

Tested 16 Dec 2026 from the UK with cleared cookies: message shown; no ad or analytics
requests before an answer; Do not consent, Consent, a partial choice (storage only)
and withdrawal each gave the expected result.

## In-content units

Eligible articles and podcast pages have room for two labelled units in the text flow:
below the opening section and about halfway (`lib/adsense/units.ts`,
`components/adsense/ad-unit.tsx`). They follow the same eligibility check as the ad code
and draw nothing until ads are allowed for the visitor. Each needs a Display ad unit
created in AdSense, with its numeric ID in `NEXT_PUBLIC_ADSENSE_SLOT_TOP` or
`NEXT_PUBLIC_ADSENSE_SLOT_MID`; without an ID that unit is not rendered. No overlays,
anchors or interstitials.

## Account settings

- Publisher ID: `pub-3492700280933184` (`lib/adsense/config.ts`), confirmed by the
  owner in PR #113.
- `public/ads.txt` lists this ID. Before December 2026 it listed an older ID, which
  would have blocked ads.
- Site ownership: the `google-adsense-account` meta tag in `app/layout.tsx`, ads.txt,
  and the ad code on eligible pages.

## Content rules

These apply to people, scripts and AI tools alike.

- Never invent listening experience, sources, reviews, qualifications or ratings.
- Assessments are `basis: 'research'` unless the editor really listened
  (`content/podcasts/assessments.ts`). Every factual claim needs a source in the
  entry.
- The makers' own copy is quoted with attribution, never presented as ours.
- Facts from a feed carry the date they were read (`podcast_feed_facts`). Listings
  that have not been checked say so.
- Ratings by admin accounts are not community ratings
  (`ratings.counts_publicly`, migration 046).
- New listings from the CSV import, newsletter submissions and newsletter approval
  are created as drafts. The admin form will not publish a listing for the first time
  until `listingIssues()` (`lib/podcast-facts/quality.ts`) finds nothing: at least
  40 words, no press-release wording, nothing copied, no claim to have listened, no
  stock filler, and a short description that doesn't repeat the long one.
- Feed matches are added by hand after checking (`scripts/podcast-facts/sync.ts
  --seed`). A title match alone is not enough: several shows share names, and some
  feeds carry more than one series.

## Review status

| Date | Step | Status |
|---|---|---|
| 14 Dec 2026 | AdSense review requested for listentruecrime.com (`pub-3492700280933184`) | Pending ("Getting ready"; Google says a few days to four weeks) |
| 16 Dec 2026 | European regulations message published (Do not consent on for every region, optimisation off); `NEXT_PUBLIC_GOOGLE_CMP=on` in Vercel production | Done, tested |
| 16 Dec 2026 | Auto ads formats: anchor and vignette off, side rail on (desktop only) | Done |
| 16 Dec 2026 | Policy centre | No current issues |
| Open | Payments identity verification (owner only) | Needed before payments; ads stop by 30 Jan 2027 without it |

While the review is pending, avoid site changes beyond fixes.

## Owner actions outside the code

1. Done 16 Dec 2026: European regulations message published and
   `NEXT_PUBLIC_GOOGLE_CMP=on` set in Vercel.
2. AdSense > Sites: check listentruecrime.com is added and ads.txt shows as
   authorised. It can take a few days to update.
3. Done 16 Dec 2026: Auto ads vignette and anchor formats are off.
   Ads only load on eligible pages either way.
4. Check the legal facts on the policy pages (trading name, address, contact email)
   and each provider's data-transfer arrangements. The pages say "email us" rather
   than naming safeguards we have not confirmed.
5. Done 14 Dec 2026: review requested. Next: complete identity verification in
   AdSense > Payments > Verification check.
