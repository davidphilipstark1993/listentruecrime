# Revenue operations

How LTC takes money, runs campaigns and reports on both. Needs migration `053_revenue_operations.sql`. Grok's access is in [GROK_OPERATIONS.md](GROK_OPERATIONS.md).

## Where things are

| Screen | For |
|---|---|
| `/admin/revenue` | MRR, milestones, collected money, outstanding payments, pipeline, free advertising space |
| `/admin/crm` | Prospects, conversations, follow-ups, one-at-a-time email |
| `/admin/campaigns` | Bookings, adverts, launching, bank transfers, results |
| `/admin/operations` | Grok's tokens, activity log, weekly reports sent |
| `/media-kit` | Public audience figures, read from live data and dated |

## From booking to renewal

1. Someone pays on `/promote-your-podcast`, or opens the private link for an offer you made in Campaigns and pays there.
2. Stripe tells us, with a signed message. The payment is recorded, the campaign becomes **Booked** and they get a confirmation email with their private link.
3. You (or Grok) check the podcast suits the site and press **Launch**. Adverts are created, dates set, the next free Sunday reserved if the package includes the newsletter, and the advertiser emailed.
4. Each monthly payment moves the end date on. If a payment fails, the advert stops when the paid period ends.
5. They can see results, change card, download invoices and cancel from the private link. Results are also emailed from the 2nd of each month.

The database itself refuses to make a campaign Active without a verified, live payment, or while a payment is refunded or disputed. Only a **Waived** campaign can run unpaid.

## How the figures are worked out

- **MRR**: the last monthly amount actually collected from each live, paid subscription. No one-offs, failed payments, proposals, bank transfers, ad estimates or affiliate income.
- **MRR after intro prices**: next month's figure, once £29 months become £49 and booked cancellations take effect.
- **Churn**: cancellations this month divided by subscriptions active when it began.
- **Pipeline**: estimates typed into the CRM. Never revenue.
- **Not available** means there's no source for the number. Nothing is estimated.

## What runs by itself

`daily-operations.yml`, asked for at 00:10, 03:10 and 06:10 UTC because GitHub starts scheduled jobs hours late. Safe to run again at any time.

1. Compares pending bookings and subscriptions with Stripe, so a missed message is put right within a day.
2. Completes campaigns a week after their last paid day (adverts stop on the day itself).
3. Emails last month's results to advertisers.
4. On Mondays, emails the weekly report to `ADMIN_EMAILS`. If Monday fails, Tuesday or Wednesday sends it.

## Newsletter safety

An issue can only be sent once. Sending first locks the issue. If the provider refuses it outright, the lock is released. If the result is unclear, it stays locked and you're emailed: check the provider's activity, then approve it again only if nobody received it.

"Send now" in Admin works only where SendGrid is configured, because only SendGrid fills in the unsubscribe link. Vercel doesn't have it, so use the Sunday job or run "Weekly Manual Newsletter Send" in GitHub.

## Stripe events

Register these on the endpoint in the live LTC account (`lib/promotion/webhook.ts`): `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`, `invoice.paid`, `invoice.payment_failed`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`.

The shop's existing endpoint handles them too. Refunds are made in Stripe, never here.

## Sales email rules

Enforced in `lib/crm/prospects.ts`: a recorded lawful reason, 15 a day in total, 4 days between emails, 3 unanswered at most, an opt-out link in every one, and never to anyone who opted out. There is no bulk send.

## If something looks wrong

| You see | Do this |
|---|---|
| "Payment does not match the booking" email | Compare the amount in Stripe with the campaign. Mismatches are never booked automatically |
| Paid, but still pending | Run "Daily operations" in GitHub Actions |
| Refund or dispute | The campaign pauses by itself. Answer disputes in Stripe |
| No weekly report on Monday | Look at "Daily operations" in GitHub Actions, then `/admin/operations` |
