# Affiliate programme — Listen True Crime

How LTC's Amazon Associates recommendations work, and the rules they follow.
Read this before adding a product, a link, or an affiliate page.

## The system in one paragraph

Products live in Supabase (`affiliate_products`), where they appear is
controlled by `affiliate_placements` (blog / podcast / case / fixed page)
or inline in an article's MDX (`<AffiliateProduct slug="…" />`,
`<FurtherReading slugs="…" />`). A product only renders when it is
`active` **and** has an affiliate URL. Outbound clicks are logged to
`affiliate_clicks` (provider, product, page, placement, marketplace —
no IP, user agent or user ID) and in GA4 as `affiliate_click`.
Admin: `/admin/affiliates`. Code: `lib/affiliates/`, `components/affiliates/`.

## The tracking tag

- **UK (amazon.co.uk): `stark0e5-21`** — the only Associates tag in use.
  It is the tag on the UK affiliate URL of every live product.
- Other Amazon accounts exist (see Marketplaces) but their tags are not used
  on the site. **Never invent a tracking ID or an
  ASIN.** A marketplace link is only added once its Associates account
  has issued a real tag, copied from Associates Central.
- Tracking IDs are recorded in Associates Central and in the database
  (`affiliate_product_links.tracking_id`). They are not committed to
  this repo and must not be pasted into chat.

## Marketplaces

Checked in Associates Central on 13 Dec 2026. Every link on the site is an
amazon.co.uk link tagged `stark0e5-21`. **Amazon does the country routing**:
OneLink sends an overseas visitor to their local store, matches the product
(or searches for its title) and credits us. The site must not do its own
routing on top.

| Visitors from | How we earn | Status |
|---|---|---|
| UK | Directly, on `stark0e5-21` | Live |
| US, Canada, France, Germany, Italy, Netherlands, Poland, Spain, Sweden | Global Earning on the UK store | On for `stark0e5-21` |
| Australia | Separate AU account, linked to the UK store through OneLink | Linked 13 Dec 2026; default tracking ID set |
| Ireland | Not confirmed. Amazon's OneLink FAQ says Irish visitors go to their nearest store; the Global Earning page says Ireland earns through a linked store | No Irish store linked |
| New Zealand, South Africa | No programme | UK link |

A separate US account also exists. It isn't needed for links on this site
while Global Earning covers the US; don't mix its tag into UK links.

To link another store (as done for Australia), in UK Associates Central with store `stark0e5-21`
selected: Account Settings → Link store IDs → link the store, then set its
default tracking ID at `/p/stores/oneLinkPreference`. Redirect preference
stays on "Close match". Payment and tax details must be complete in each
portal, and new accounts can be withdrawn without 3 qualifying sales in
180 days.

`affiliate_product_links` (migration 039) holds per-store links. US visitors
on a US time zone are sent to Amazon.com: a stored US ASIN when one exists,
otherwise a tagged Amazon.com search for the title and author. UK ASINs are
never copied onto amazon.com, because UK edition codes often 404 there.

## Caching: why a shelf can look empty after a script

Pages are cached for an hour. Saving in `/admin/affiliates` clears that
cache; a script writing straight to the database does not. After running
a loader, save any product in `/admin/affiliates` (or POST to
`/api/admin/revalidate` while signed in as admin) to show the change at
once. Affiliate reads are also keyed to the deployment, so a deploy
always starts from the current database, and a bookshop page whose
refresh fails keeps its last good version.

## What the site may and may not show

These are Amazon's programme rules (Operating Agreement, last updated
15 Oct 2025; Program Policies, updated 14 Apr 2026) plus Google's and
the ASA/CAP rules. They change — re-check Associates Central before
launching anything new.

- **Text links only.** No typed prices, no Amazon product images, no
  star ratings, no customer-review quotes. PA-API 5 was retired
  15 May 2026; the replacement Creators API needs 10 qualifying sales
  in 30 days per marketplace, and access can be lost — do not build
  templates that depend on it. LTC's own photos/illustrations, or no
  image, are the only options at launch.
- **No scraping.** Availability is confirmed by opening the product page in a
  browser. The admin button only makes a single HTTP HEAD
  request from `/admin/affiliates` (the "Check links now" button),
  and the availability status is then confirmed by a human in the
  product form. No response body is ever read.
- **No cloaking, masking or redirect slugs.** Links are plain `<a>`
  tags to the affiliate URL exactly as supplied, `target="_blank"`,
  `rel="sponsored nofollow noopener"`. No `/go/…` or `/recommends/…`
  redirects — purchases through a redirecting link do not earn.
  Amazon's own `amzn.to` short links are fine; third-party
  shorteners are not.
- **No fabricated testing or testimonials.** Never claim LTC tested,
  read or listened to something it has not. Never invent a review.
  LTC's own podcast/book ratings are editorial judgement — label
  them as such, and never present Amazon customer ratings as LTC's.
- **No misleading claims.** No "best price" / "lowest price" unless
  verifiable; no fake scarcity or urgency; remove mentions of
  limited-time promotions as soon as they end.
- **No own purchases through the links**, no asking friends or staff
  to buy through them, no incentives for clicking or buying, no
  affiliate links on Amazon's own pages, and no bidding on Amazon
  trademarks in paid search. Since 14 Apr 2026, purchases from
  customers sent through any paid or boosted ad linking to Amazon do
  not qualify.

## Disclosure and "Ad" labelling

Three regimes apply at once (Amazon, ASA/CAP, CMA/DMCC Act 2024 —
hidden advertising can now draw a CMA penalty without a court case),
so LTC does all three:

1. **Amazon's sentence**, exactly: *"As an Amazon Associate,
   ListenTrueCrime earns from qualifying purchases."* It appears at
   the top of every page carrying an affiliate link, before the first
   link — the `<AffiliateDisclosure>` component, rendered in the blog
   header and at the foot of every Further Reading section. A footer
   note alone is not enough.
2. **"Ad" label on wholly/mostly affiliate pages** (e.g. a buying
   guide): set `affiliatePage: true` in the post's frontmatter and
   an "Ad" badge renders next to the title. The Amazon sentence
   still appears at the top.
3. **"(paid link)" on affiliate links in mixed editorial pages:**
   every affiliate CTA carries the marker (the `AffiliateTag`
   component next to the link). The Amazon sentence still appears
   at the top of the page.

The full disclosure lives in Terms §6 ("Affiliate links and
advertising") and the footer links to `/terms#affiliate-links`.

## Adding a product

1. In `/admin/affiliates`, add the product: title, author/creator,
   one or two factual sentences of description, provider, category.
   Do not imply LTC reviewed it unless it has.
2. Paste the affiliate URL exactly as Associates Central gave it
   (SiteStripe or the link builder). The admin warns if the URL has
   no `tag=` parameter; a live product with no tag earns nothing and
   appears in the "Missing tracking tags" alert list.
3. Add marketplace links (US/CA/AU/IE) once their accounts exist —
   same rule: paste the link as given, the tag is picked up
   automatically.
4. Place it on pages (placements) or inline in an article. Featured
   products (`is_featured`) are the ones shown in the bookshop and
   featured lists.
5. Open the link in a browser and confirm the product and availability by
   hand. The HEAD check proves nothing: Amazon answers 200 even for ASINs
   that don't exist.
   "Unverified" is the default — a product can be live while
   unverified, but check it before promoting it.
6. Clicks by article/page, product, category, marketplace and provider
   are on the same admin page (see "Analytics and earnings" below).
   **Never present estimated commissions as earnings** — earnings
   figures come only from imported official Associates reports.

## Editorial sensitivity

Books and documentaries about a case are appropriate recommendations
alongside that case's story. Novelty gifts alongside a murder
victim's story are not. Keep recommendations relevant — one to three
genuinely related products per page, never unrelated products added
to inflate link counts.

## The newsletter ("From the bookshop")

The Sunday newsletter carries a recurring **"From the bookshop"**
section (`lib/newsletter/bookshop.ts`, rendered by
`lib/newsletter/render.ts` in both the HTML and plain-text email,
after the conclusion and before the footer).

- **Never link to Amazon from an email.** Amazon Associates forbids
  affiliate links in email. Picks link only to ListenTrueCrime pages
  — `/bookshop`, a category shelf, or a buying guide — and the
  affiliate links live on that page. The renderer enforces this:
  only site-relative paths render, so an `amazon.*` URL pasted into
  the picks config is dropped, not sent.
- **"Ad" labelling up front.** The section heading is
  "Ad · From the bookshop" and the disclosure line under the picks
  includes Amazon's sentence ("As an Amazon Associate,
  ListenTrueCrime earns from qualifying purchases.").
- **Changing the picks:** edit `BOOKSHOP_PICKS` in
  `lib/newsletter/bookshop.ts` (2–3 picks: title, one line, LTC
  path). There is deliberately no admin field for this — the
  newsletter text boxes (editor's note / body / conclusion) stay
  editorial-only so an affiliate block can't be pasted in without
  its "Ad" label.
- **Leaving it out of an issue:** set `BOOKSHOP_SECTION_ENABLED` to
  `false` in the same file (or empty the picks list), then change it
  back after that issue. The approval/sending flow is unchanged —
  the section is part of the rendered issue Daveo previews and
  approves.
- **Tracking ID:** email-driven clicks currently land on LTC pages
  carrying the site tag `stark0e5-21`. When a separate email-channel
  tracking ID exists (see "At signup" under Marketplaces), use it
  for the bookshop pages the newsletter links to so email earnings
  can be told apart from site earnings. Never invent one.

## Future articles

Every new article or guide should include relevant affiliate
recommendations where appropriate, planned in from the first draft
rather than bolted on afterwards:

- **Genuine relevance only.** Recommend a book, audiobook, game or
  piece of listening/recording kit because it genuinely fits the
  article's subject. If nothing fits, include nothing — an article
  with no affiliate links is always acceptable.
- **Sensitive cases stay clean.** Child-victim cases and other
  sensitive stories carry no affiliate recommendations at all.
  Parallels on case pages must be labelled as a different case.
- **Ad labelling.** Wholly-affiliate pages set `affiliatePage: true`
  in frontmatter for the "Ad" badge; mixed editorial carries the
  "(paid link)" marker, and the Amazon disclosure sentence sits at
  the top of every page with a link, before the first link.
- **Tag and verification.** Every Amazon URL carries tag
  `stark0e5-21` and nothing else. Verify the ASIN before adding a
  product — a direct `amazon.co.uk/dp/<ASIN>` page seen live means
  it can go in active (Tier A); anything sourced second-hand goes in
  inactive (Tier B) until it has been checked live and activated in
  `/admin/affiliates`. Never invent an ASIN or a tracking ID.
- **No prices, images, ratings or review quotes**, and no claimed
  testing — text links with honest, factual copy only.

## Analytics and earnings

`/admin/affiliates` carries the dashboard below the product manager:

- **Click analytics** with a 30 / 90 / 365-day range: best commercial
  articles (blog pages by clicks), clicks by article/page, product,
  category, marketplace and provider. Capped at the 10,000 most
  recent clicks in the period.
- **Monetisation opportunities**: pages carrying live affiliate links
  with no clicks in the period, plus live products placed nowhere.
  There is no per-page traffic data in the database — check Search
  Console / GA4 before changing products on a quiet page.
- **Missing or invalid tracking**: live products with no `tag=`
  (the `affiliate_products_missing_tag` view), per-marketplace links
  with no tag, switched-off products whose link has no tag, and URLs
  that are invalid for their provider.
- **Earnings (actuals only)**: import the official earnings report
  CSV from Associates Central (Reports → download report) using the
  form in the earnings section, choosing the marketplace the report
  came from. Column names vary by marketplace, so headers are mapped
  flexibly and anything unrecognised is reported back, never silently
  dropped. Rows upsert on a natural key (date, marketplace, tracking
  ID, ASIN, title, currency), so re-importing the same file updates
  in place instead of double-counting, and a restated report replaces
  the earlier figures. Totals are shown by currency, marketplace,
  tracking ID and month; amounts in different currencies are never
  added together.
- **Actuals vs estimates**: the only earnings figures shown anywhere
  are imported actuals, labelled as such. LTC never estimates
  commissions (no click × assumed-rate maths) and no estimate may be
  presented as earnings in admin, reports or chat.

## Migrations

- `013_affiliate_products.sql` / `014_affiliate_placement_notes.sql` — the original system.
- `039_affiliate_marketplace_links.sql` — `affiliate_product_links`,
  `is_featured`, `last_verified_at`, `availability_status`.
- `040_affiliate_click_marketplace.sql` — `affiliate_clicks.marketplace`,
  `affiliate_product_checks`, `affiliate_products_missing_tag` view.
- `042_affiliate_earnings.sql` — `affiliate_earnings`, imported
  Associates report actuals with a unique dedupe key.

Migrations are **not** applied by the site or by CI. Daveo applies
them in the Supabase SQL editor (or `supabase db push`) from his
laptop. The code is written to fail soft if 039/040/042 are not
applied yet: marketplace links are skipped, clicks are recorded
without a marketplace, the earnings section shows a banner instead
of breaking, and the earnings import is refused with a clear message.

## Key files

- `lib/affiliates/providers.ts` — programmes, marketplaces, URL validation, disclosure wording (single source of truth)
- `lib/affiliates/schema.ts` — admin API validation (Zod)
- `lib/affiliates/queries.ts` — public reads + marketplace link resolution
- `lib/affiliates/mdx.ts` — inline slug extraction from MDX
- `components/affiliates/` — `affiliate-link.tsx` (tracking + `rel="sponsored nofollow noopener"`), `affiliate-product-card.tsx`, `further-reading.tsx`, `affiliate-disclosure.tsx`
- `components/admin/affiliate-manager.tsx` — product form, placements, marketplace links, link verification
- `lib/affiliates/analytics.ts` — placement→path mapping, monetised/zero-click pages, category tally
- `lib/affiliates/earnings.ts` — Associates report CSV parser, dedupe keys, currency-safe totals
- `components/admin/earnings-import.tsx` — earnings report upload form
- `app/admin/affiliates/page.tsx` — admin list, missing-tag alerts, no-placement report, click analytics, earnings actuals
- `app/api/affiliate-clicks/route.ts` — click logging (always 204)
- `app/api/admin/affiliates/` — product CRUD, placements, marketplace links, link verification, earnings import
- `supabase/migrations/039_*.sql`, `040_*.sql`, `042_*.sql`
