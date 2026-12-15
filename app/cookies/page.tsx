import type { Metadata } from 'next'
import { B, L, List, PolicyPage, PolicySection } from '@/components/layout/policy-page'
import { BASE } from '@/lib/seo/config'
import { BUSINESS_ADDRESS, BUSINESS_NAME, CONTACT_EMAIL, OWNER_NAME, POLICY_DATE } from '@/lib/legal'
import { shopEnabled } from '@/lib/shop/config'
import { ConsentSettingsButton } from '@/components/consent/consent-settings-button'

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'Every cookie and browser storage item ListenTrueCrime uses, what each is for, and how to change your choice.',
  alternates: { canonical: `${BASE}/cookies` },
  robots: { index: true, follow: true },
}

export default function CookiesPage() {
  return (
    <PolicyPage title="Cookie Policy" updated={POLICY_DATE} intro="The cookies and similar storage used on this site, what each one does, and how to change your mind.">

      <PolicySection title="Change your choice">
        <p>Open <ConsentSettingsButton className="text-crimson hover:underline" /> to accept, refuse or withdraw consent. If you withdraw it, we delete the Google cookies set on our domain and reload the page. We ask again after six months, or sooner if we change what we use cookies for.</p>
      </PolicySection>

      <PolicySection title="Always on">
        <p>The site needs these to do something you asked for. They are not used for advertising.</p>
        <List>
          <li><B>Sign-in cookies (names starting sb-),</B> from Supabase. They keep you signed in, and are only set if you sign in.</li>
          <li><B>ltc_consent</B> (local storage). Your cookie choice, kept for up to six months.</li>
          <li><B>Ratings and votes</B> (local storage). A random visitor code and a copy of your rating or &quot;was this helpful&quot; answer, set only when you rate or vote.</li>
          <li><B>Newsletter pop-up</B> (local storage). Remembers that you closed it.</li>
          {shopEnabled() && <li><B>Basket</B> (local storage), and Stripe&apos;s cookies on its own payment page.</li>}
        </List>
      </PolicySection>

      <PolicySection title="Analytics: only if allowed">
        <List>
          <li><B>_ga and _ga_*,</B> from Google Analytics. They tell visits apart so we can see which pages are useful. They last for up to two years.</li>
          <li><B>ltc-ad-sid and seen markers</B> (session storage). These stop our own promotions being counted twice, and go when you close the tab.</li>
        </List>
      </PolicySection>

      <PolicySection title="Advertising: only if allowed">
        <p>Where Google AdSense is active, Google and its partners may set or read cookies such as <B>__gads</B>, <B>__gpi</B> and <B>IDE</B>, and use other identifiers, to choose, limit and measure adverts and to prevent fraud. Google keeps its own list of <L href="https://policies.google.com/technologies/cookies">the cookies it uses</L>. In the UK, EEA and Switzerland we request no adverts until we use a consent tool certified by Google, and after that only if you agree. See <L href="/privacy#advertising">Google advertising</L> in our Privacy Policy for how to opt out of personalised adverts.</p>
      </PolicySection>

      <PolicySection title="Other websites">
        <p>If you follow a link to a retailer or podcast app, that site may set its own cookies. Retailers use them to credit a purchase to us; see our <L href="/affiliate-disclosure">Affiliate Disclosure</L>.</p>
        <p>You can also block or delete cookies in your browser&apos;s settings. The site still works without them, although you won&apos;t stay signed in. Questions? Email <L href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</L>.</p>
      </PolicySection>
    </PolicyPage>
  )
}
