# Growth reporting — Listen True Crime

`/admin/growth` is filled by one daily job. Nobody uploads or types anything.

```
GitHub Action "Growth Report Sync" (05:20 UTC)
  → scripts/growth/sync.ts → lib/growth/sources/*   one collector per source
  → Supabase growth_* tables (migration 043)        aggregates only
  → growth_weekly                                   one row per UK week
  → private Google Sheet                            weekly aggregates
/admin/growth reads the growth_* tables as the signed-in admin
```

## Rules the code keeps

- **Never a fake zero.** A 0 was measured. If any day in a period is missing, the
  total is blank and the page says how many days are held.
- **One failure stays in its lane.** Each source runs alone. A failure keeps the
  last good figures and dates, and shows the error beside them.
- **Re-running is safe.** Everything upserts on a natural key, then prunes rows the
  new result no longer contains. Recent weeks are recomputed in the same row.
- **The repository is public, so its logs are too.** Log through `lib/growth/log.ts`:
  statuses and timings only. Error text is redacted and goes to `growth_sources`.
- **Read-only where it reads.** Search Console and Analytics use `.readonly` scopes.
  The `growth_*` tables allow admins SELECT and nothing else; only the service role writes.

## Sources

| Source | What it counts | Days |
|---|---|---|
| Search Console | Final data only. Position is weighted by impressions. 16 months on first sync | Pacific |
| URL Inspection | 100 sitemap pages a day (limit 2,000), priority pages first. A sample, not Coverage totals | — |
| GA4 | Views of pages with a live affiliate link. Last two days held back while GA4 settles | GA4 property |
| Affiliate click log | `affiliate_clicks`, by page and store | UK |
| Commission | `affiliate_earnings`, only if an official report has been delivered | Report |
| Enquiries | `podcast_promotion_enquiries`. Qualified = paid interest, and contacted / quoted / won / completed | UK |
| Shop | Orders confirmed by the signed Stripe webhook. Live GBP payments only (`cs_live_`) | UK |
| Newsletter | SendGrid category statistics for our own issue IDs. The account is shared with other sites, so never use account-wide figures | SendGrid |
| Site checks | Sitemap, robots.txt, 404s and 60 pages a day | — |
| Work completed | Pull requests merged to main, latest result of each job | UK |

Not available: paid-out commission (no feed exists), and Amazon earnings (Associates
has no open reporting API; nothing may be scraped). Trials and subscriptions do not
apply, because the site sells neither.

## One-time access

Until these exist the Google sections read "Access needed" and the rest still syncs.

1. **Service account.** In Google Cloud, create a project and enable the *Google Search
   Console API*, *Google Analytics Data API* and *Google Sheets API*. Create a service
   account with **no project roles**, and a JSON key for it. No billing account is needed.
2. **Search Console** → Settings → Users and permissions → add the service account's email
   as **Restricted**. If only the URL Inspection section then reports a permission
   error, change it to **Full**.
3. **Analytics** → Admin → Property access management → add the same email as **Viewer**.
4. **Google Sheet.** Create a blank sheet, keep general access **Restricted**, and share it
   with the service account as **Editor**. Use (or share it as Viewer with) the Google
   account connected to ChatGPT. The job refuses to write to a sheet that opens without signing in.
5. **GitHub** → Settings → Secrets and variables → Actions:
   - secret `GOOGLE_SERVICE_ACCOUNT_KEY`: the whole JSON key
   - secret `GROWTH_SHEET_ID`: the long ID in the sheet's address
   - variable `GA4_PROPERTY_ID`: the numeric property ID (not `G-…`)

Then run the workflow once by hand, or wait for the next morning. History fills itself.

## Alerts

One email to `ADMIN_EMAILS` when a source starts failing or needs access, then weekly
while it keeps failing. Nothing is sent when all is well.

## Commands

```bash
npx vitest run lib/growth                       # tests
npx tsx --env-file=.env.local scripts/growth/sync.ts   # run locally (writes to the live database)
gh workflow run growth-sync.yml -f backfill=true       # re-read all history
```
