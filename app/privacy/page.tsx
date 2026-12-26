import type { Metadata } from 'next'
import { B, L, List, PolicyPage, PolicySection } from '@/components/layout/policy-page'
import { BASE } from '@/lib/seo/config'
import { BUSINESS_ADDRESS, BUSINESS_NAME, CONTACT_EMAIL, OWNER_NAME, POLICY_DATE } from '@/lib/legal'
import { shopEnabled } from '@/lib/shop/config'
import { PrivacyShopSection } from '@/components/shop/privacy-shop-section'
import { ConsentSettingsButton } from '@/components/consent/consent-settings-button'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What personal data ListenTrueCrime collects, why, who receives it, how advertising and cookies work, and your choices and rights.',
  alternates: { canonical: `${BASE}/privacy` },
  robots: { index: true, follow: true },
}

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy Policy" updated={POLICY_DATE} intro="What we collect when you use listentruecrime.com, why we collect it, who else receives it and what you can do about it.">

      <PolicySection title="Who we are">
        <p>{BUSINESS_NAME} is a trading name of <B>{OWNER_NAME}</B>, a sole trader, of {BUSINESS_ADDRESS}. {OWNER_NAME} is the data controller. For anything to do with your data, email <L href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</L>.</p>
      </PolicySection>

      <PolicySection title="What we collect">
        <List>
          <li><B>Newsletter.</B> Your email address, your first name if you give it, which form you used, the campaign tags on the link that brought you here (if there were any), and a record of your consent: the time, the wording shown and a hashed (scrambled) copy of your IP address. You have to confirm by email before we add you. Our email provider may tell us whether a newsletter was opened and which links were followed.</li>
          <li><B>Referrals.</B> Each subscriber has a referral code. If you join with someone&apos;s code, we record the link between the two subscriptions. We don&apos;t tell the referrer who joined.</li>
          <li><B>Accounts.</B> Your email address if you sign in by emailed link, or the name, email address and profile picture Google shares if you choose to sign in with Google.</li>
          <li><B>Ratings, reviews and favourites.</B> These are linked to your account if you are signed in. If you rate without signing in, we receive the rating with a random code kept in your browser and a hashed copy of your IP address, so we can limit repeat and abusive ratings. Your browser also keeps a copy of the rating.</li>
          <li><B>Analytics.</B> If analytics is allowed (see &quot;Your choices&quot;), Google Analytics records pages viewed, approximate location, and device and browser type.</li>
          <li><B>Page counts.</B> Whatever your analytics choice, we add one to a daily total for each page you open. Only the page address and the date are used. No cookie is set, and nothing that could identify you or your device is stored with it.</li>
          <li><B>Promotion bookings.</B> If you book promotion for a podcast, your name, email address, the podcast&apos;s details and the date you asked for. Stripe takes the payment; we never see your card details.</li>
          <li><B>Affiliate clicks.</B> Which link was clicked, on which page, when, and the country it came from. We don&apos;t store your IP address, device details or account with it.</li>
          <li><B>Our own promotions.</B> Which promoted podcast or house advert was seen or clicked, on which page and when. If analytics is allowed, a random code for that browser tab stops us counting the same view twice, and we keep only a scrambled version of it. Podcasts we promote may be given totals, never information about individual visitors.</li>
          <li><B>Messages.</B> Whatever you send when you email us or submit a podcast or promotion enquiry.</li>
          {shopEnabled() && <li><B>Shop orders.</B> See <L href="#shop">Shop orders</L> below.</li>}
        </List>
      </PolicySection>

      <PolicySection id="advertising" title="Google advertising">
        <p>We use, or are preparing to use, Google AdSense to show adverts on some pages. Where it is active:</p>
        <List>
          <li>Third-party vendors, including Google, use cookies to serve adverts based on your earlier visits to this website or other websites.</li>
          <li>Google&apos;s use of advertising cookies allows it and its partners to serve adverts to you based on your visits to this site and other sites on the internet.</li>
          <li>Google and those partners may place and read cookies in your browser, or use web beacons, IP addresses or other identifiers, to show adverts, limit how often you see them, measure them and detect fraud.</li>
        </List>
        <p>You can turn off personalised advertising in <L href="https://myadcenter.google.com/">Google&apos;s Ads Settings</L>, and opt out of many other vendors at <L href="https://www.aboutads.info/choices/">aboutads.info</L> or <L href="https://www.youronlinechoices.eu/">youronlinechoices.eu</L>. Google explains more in <L href="https://policies.google.com/technologies/partner-sites">How Google uses information from sites or apps that use our services</L>.</p>
        <p>In the UK, the European Economic Area and Switzerland we do not request adverts at all until we use a consent tool certified by Google, and after that only if you agree to advertising cookies. Not every page is suitable for adverts: many, including those covering the most distressing subjects, carry none.</p>
      </PolicySection>

      <PolicySection title="Why we use it, and our lawful basis">
        <List>
          <li><B>Newsletter:</B> your consent, which you can withdraw at any time.</li>
          <li><B>Accounts, ratings, reviews and favourites:</B> to provide the service you asked for (contract).</li>
          <li><B>Analytics and advertising cookies:</B> your consent, in the UK, EEA and Switzerland.</li>
          <li><B>Counting affiliate clicks and promotions, limiting abuse, and answering messages:</B> our legitimate interest in running, funding and protecting the site.</li>
        </List>
      </PolicySection>

      <PolicySection title="Your choices">
        <p>In the UK, the EEA and Switzerland, analytics and advertising stay off until you choose. You can accept, refuse, or change your mind whenever you like: <ConsentSettingsButton className="text-crimson hover:underline" />. The same button is at the bottom of every page. Elsewhere, analytics is on unless your browser sends a Global Privacy Control or Do Not Track signal, and the same button turns it off. Our <L href="/cookies">Cookie Policy</L> lists what is stored.</p>
      </PolicySection>

      <PolicySection title="Who receives it">
        <p>We don&apos;t sell your personal data. These companies process it for us or receive it when you use their part of the site:</p>
        <List>
          <li><B>Supabase:</B> database and sign-in.</li>
          <li><B>Vercel:</B> hosting. Its servers see your IP address when you load a page, and we use the country it indicates to decide whether to ask for cookie consent.</li>
          <li><B>SendGrid (Twilio) and Resend:</B> sending email.</li>
          <li><B>Google:</B> Analytics, advertising, and Google sign-in if you use it.</li>
          <li><B>Retailers we link to,</B> such as Amazon and Bookshop.org. Once you follow a link, their own privacy policies apply, and they may use cookies to credit a purchase to us.</li>
          {shopEnabled() && <li><B>Stripe and Printify:</B> payment and fulfilment for shop orders.</li>}
        </List>
        <p>Some of these companies operate outside the UK, so your data may be processed in other countries, including the United States. Email us if you would like to know about the arrangements for a particular provider.</p>
      </PolicySection>

      <PolicySection title="How long we keep it">
        <p>We keep newsletter records while you are subscribed, and account data while your account is open. If you unsubscribe, we keep a minimal record so that we don&apos;t email you again. If you ask us to delete your data we will, unless the law requires us to keep something.</p>
      </PolicySection>

      {shopEnabled() && <PrivacyShopSection />}

      <PolicySection title="Your rights">
        <p>You can ask for a copy of your data, have it corrected, deleted or moved elsewhere, and restrict or object to how we use it. You can withdraw consent at any time; every newsletter has an unsubscribe link. Email <L href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</L> and we will reply within one month.</p>
        <p>If you are unhappy with how we handle your data, you can complain to the <L href="https://ico.org.uk/make-a-complaint/">Information Commissioner&apos;s Office</L>, or to the regulator where you live.</p>
      </PolicySection>

      <PolicySection title="Children">
        <p>This site covers violent crime and is meant for adults. We don&apos;t knowingly collect data from anyone under 13.</p>
      </PolicySection>

      <PolicySection title="Changes">
        <p>We will change the date at the top when this policy changes, and ask for your cookie choice again if we start using cookies for a new purpose.</p>
      </PolicySection>
    </PolicyPage>
  )
}
