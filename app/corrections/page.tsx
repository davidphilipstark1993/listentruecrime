import type { Metadata } from 'next'
import { B, L, List, PolicyPage, PolicySection } from '@/components/layout/policy-page'
import { BASE } from '@/lib/seo/config'
import { BUSINESS_ADDRESS, BUSINESS_NAME, CONTACT_EMAIL, OWNER_NAME, POLICY_DATE } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Corrections Policy',
  description: 'How to report a mistake on ListenTrueCrime, what happens next, and recent significant corrections.',
  alternates: { canonical: `${BASE}/corrections` },
  robots: { index: true, follow: true },
}

export default function CorrectionsPage() {
  return (
    <PolicyPage title="Corrections Policy" updated={POLICY_DATE} intro="Found something wrong? Here is how to tell us, and what we do about it.">

      <PolicySection title="Report a mistake">
        <p>Email <L href={`mailto:${CONTACT_EMAIL}?subject=Correction`}>{CONTACT_EMAIL}</L> with the page address, what is wrong and, if you can, a source. You don&apos;t need to be connected to the podcast or the case. If you are a relative of someone named on a page, say so and we will look at it first.</p>
      </PolicySection>
      <PolicySection title="What we do">
        <List>
          <li>We check the point against the best source we can find, and correct the page if it is wrong.</li>
          <li>Small fixes, such as spelling or a broken link, are made without a note.</li>
          <li>If the mistake changed the meaning of a page, or concerned a person&apos;s guilt, death or identity, we record it below.</li>
          <li>If we disagree, we will tell you why.</li>
        </List>
      </PolicySection>
      <PolicySection title="Recent significant corrections">
        <List>
          <li><B>14 December 2026, podcast listings.</B> We compared listings with the shows&apos; own feeds and rewrote 27 that described the wrong subject, host, maker or format. Among them were <L href="/podcasts/in-the-red-clay">In the Red Clay</L>, <L href="/podcasts/white-devil">White Devil</L>, <L href="/podcasts/culpable">Culpable</L>, <L href="/podcasts/dear-rachelle">Dear Rachelle</L>, <L href="/podcasts/the-knife-a-true-crime-podcast">The Knife</L> and <L href="/podcasts/blood-ties">Blood Ties</L>, which is a drama and not a documentary. We also replaced the press release that stood in for the description of <L href="/podcasts/miami-mystery-the-disappearance-of-olavi-hendrickson">Miami Mystery</L>. We also removed cover images that belonged to other shows.</li>
          <li><B>14 December 2026, <L href="/cases/curtis-flowers">Curtis Flowers</L>.</B> We had the outcomes of his six trials wrong: there were four convictions and two hung juries. The page now also records his death in October 2026. A separate article wrongly said all four victims were women.</li>
          <li><B>15 December 2026, <L href="/cases/asha-degree">Asha Degree</L>.</B> We said In the Red Clay, credited to Pamela Colloff, was a podcast about her disappearance. It is not: it covers a different case. The case page, <L href="/blog/best-cold-case-podcasts">best cold case podcasts</L> and <L href="/blog/best-missing-persons-podcasts">best missing persons podcasts</L> now list episodes about her that we checked against each show&apos;s feed, and the case page records the 2024 warrants.</li>
          <li><B>14 December 2026, community ratings.</B> Ratings entered in bulk by a site administrator were being counted as community ratings. They no longer are.</li>
        </List>
      </PolicySection>
    </PolicyPage>
  )
}
