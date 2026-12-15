import type { Metadata } from 'next'
import { B, L, List, PolicyPage, PolicySection } from '@/components/layout/policy-page'
import { BASE } from '@/lib/seo/config'
import { BUSINESS_ADDRESS, BUSINESS_NAME, CONTACT_EMAIL, OWNER_NAME, POLICY_DATE } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Affiliate and Advertising Disclosure',
  description: 'How ListenTrueCrime makes money: affiliate links, paid podcast promotions, adverts and our own shop, and what that does not buy.',
  alternates: { canonical: `${BASE}/affiliate-disclosure` },
  robots: { index: true, follow: true },
}

export default function AffiliateDisclosurePage() {
  return (
    <PolicyPage title="Affiliate and Advertising Disclosure" updated={POLICY_DATE} intro="How this site makes money, how you can tell, and what money does not buy.">

      <PolicySection title="Affiliate links">
        <p>Some links to books, audiobooks and other products are affiliate links. If you buy after following one, we may earn a commission and you pay the same price. Pages with these links say so, and the links are marked where they appear.</p>
        <p><B>As an Amazon Associate, Listen True Crime earns from qualifying purchases.</B> We also use affiliate links to Bookshop.org. The retailer sets prices and availability, so we don&apos;t quote them.</p>
        <p>We describe products from published information. We don&apos;t say we have read, heard or tested something unless we have.</p>
      </PolicySection>
      <PolicySection title="Paid podcast promotions">
        <p>Podcast makers can pay for a promoted spot on the site or in the newsletter. It is always labelled as promoted or sponsored. Payment doesn&apos;t change a show&apos;s verdict, Binge Factor, community rating or place in our ranked lists. Details are on <L href="/promote-your-podcast">Promote your podcast</L>.</p>
      </PolicySection>
      <PolicySection title="Display adverts">
        <p>Some pages may carry adverts supplied by Google. Google chooses them, and their appearance isn&apos;t a recommendation from us. We keep them off pages dealing with the most distressing subjects, and off pages that exist mainly to sell or sign up. The <L href="/privacy#advertising">Privacy Policy</L> covers how they use data and how to opt out.</p>
      </PolicySection>
      <PolicySection title="Our own shop and projects">
        <p>We sell our own merchandise in the <L href="/shop">shop</L>, and occasionally show a notice for another website we own. These are labelled too.</p>
      </PolicySection>
      <PolicySection title="Questions">
        <p>{BUSINESS_NAME} is run by {OWNER_NAME}, of {BUSINESS_ADDRESS}. If something looks like an advert and isn&apos;t labelled, please tell us at <L href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</L>.</p>
      </PolicySection>
    </PolicyPage>
  )
}
