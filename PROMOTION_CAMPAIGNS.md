# Promotion campaigns

Fulfilment for `/promote-your-podcast`. Admin only, at `/admin/campaigns`. Needs migration `044_promotion_campaigns.sql`.

**It never** bills, invoices, emails, renews, publishes a listing, sends a newsletter or changes a score or ranking. Free listings are separate and need no campaign.

## Running one

1. **Promotion Enquiries → New campaign.** Every campaign belongs to an enquiry.
2. Set **Offer sent** once you have emailed the owner yourself.
3. When they accept, enter the **accepted** date, the agreed dates, the price and the listing. Set **Agreed**: this reserves the slots.
4. **Add advert**: square cover art, wording, link and slots. Check the mobile and desktop preview.
5. Set **Active**. Adverts show from the start date to the end date (both inclusive, UK time), then stop by themselves.
6. **Export CSV** each month. It leaves out contact details, price, payment reference and notes.

Record the invoice or payment reference and any renewal consent by hand. To renew, agree new dates with the owner.

## Slots

Each holds one advert at a time: homepage, `/browse`, matching category pages, the podcast's own profile, and one per newsletter issue. All are labelled "Ad". They are defined in `lib/ads/placements.ts` (`promoted: true`). House adverts can't use them, and campaign adverts can't use house slots.

## Newsletter

Choose the sponsor in **This Week's Newsletter**. Changing the sponsor, its advert or its campaign takes the issue out of "approved". If the campaign has stopped by the time the issue is sent, the issue goes out without the advert and you are told. Sponsors appear in the email only, not on the web archive or RSS.

## How it fits together

| Part | Where |
|---|---|
| Lead | `podcast_promotion_enquiries` (012) |
| Agreement | `promotion_campaigns` (044) |
| Placements | `ads.campaign_id` (025 + 044) |
| Counts | `ad_events` (025), no visitor data |
| Newsletter slot | `newsletters.sponsor_ad_id` (044) |

Newsletter clicks need SendGrid's event webhook. Without it the report says they were not recorded.
