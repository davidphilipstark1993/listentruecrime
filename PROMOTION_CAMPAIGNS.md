# Promotion campaigns

Fulfilment for `/promote-your-podcast`. Admin only, at `/admin/campaigns`. Needs migration `044_promotion_campaigns.sql`.

Payments, launching, renewals, revenue and advertiser reports are covered in [REVENUE_OPERATIONS.md](REVENUE_OPERATIONS.md). This page covers setting up a campaign by hand.

**It never** publishes a listing, sends a newsletter or changes a score or ranking. Free listings are separate and need no campaign.

## Running one

1. **Promotion Enquiries → New campaign.** Every campaign belongs to an enquiry.
2. Set **Offer sent** once you have emailed the owner yourself.
3. When they accept, enter the **accepted** date, the agreed dates, the price and the listing. Set **Agreed**: this reserves the slots.
4. **Add advert**: square cover art, wording, link and slots. Check the mobile and desktop preview.
5. Set **Active**. Adverts show from the start date to the end date (both inclusive, UK time), then stop by themselves.
6. **Export CSV** each month. It leaves out contact details, price, payment reference and notes.

A campaign can't be made Active without a verified payment on record (or **Waived**). Card payments record themselves; use **Record a bank transfer** for the rest.

## Slots

Up to 18 campaigns share each promoted slot and take turns with an equal chance. The site sponsor's slots and the newsletter slot hold one. All are labelled "Ad". They are defined in `lib/ads/placements.ts`. Paid promotion never appears on case articles ("Deep Dives", "True Crime Cases").

## Newsletter

A campaign booked for a Sunday, and the current site sponsor, are added to that issue automatically. You can also choose the sponsor in **This Week's Newsletter**. Changing the sponsor, its advert or its campaign takes the issue out of "approved". If the campaign has stopped by the time the issue is sent, the issue goes out without the advert and you are told. Sponsors appear in the email only, not on the web archive or RSS.

## How it fits together

| Part | Where |
|---|---|
| Lead | `podcast_promotion_enquiries` (012) |
| Agreement | `promotion_campaigns` (044) |
| Placements | `ads.campaign_id` (025 + 044) |
| Counts | `ad_events` (025), no visitor data |
| Newsletter slot | `newsletters.sponsor_ad_id` (044) |

Newsletter clicks need SendGrid's event webhook. Without it the report says they were not recorded.
