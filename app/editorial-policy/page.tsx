import type { Metadata } from 'next'
import { B, L, List, PolicyPage, PolicySection } from '@/components/layout/policy-page'
import { BASE } from '@/lib/seo/config'
import { BUSINESS_ADDRESS, BUSINESS_NAME, CONTACT_EMAIL, OWNER_NAME, POLICY_DATE } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Editorial Policy',
  description: 'Who runs ListenTrueCrime, how pages are researched, how AI tools are used, and how we write about victims and unresolved cases.',
  alternates: { canonical: `${BASE}/editorial-policy` },
  robots: { index: true, follow: true },
}

export default function EditorialPolicyPage() {
  return (
    <PolicyPage title="Editorial Policy" updated={POLICY_DATE} intro="Who is behind this site, how pages are made, and the standards we hold them to.">

      <PolicySection title="Who runs the site">
        <p>{BUSINESS_NAME} is an independent website owned and edited by <L href="/authors/david-stark">{OWNER_NAME}</L>. It isn&apos;t part of a podcast network. We may list, and separately be paid to promote, the same show; the <L href="/affiliate-disclosure">disclosure page</L> explains how those are kept apart.</p>
      </PolicySection>
      <PolicySection title="How pages are made">
        <List>
          <li><B>Most assessments are research-based.</B> We work from a show&apos;s own feed and episode notes, published reporting, court records where available, and what listeners and critics say in public. We have not listened to every show we list, and a page only says we listened if we did.</li>
          <li><B>Facts come from the source.</B> Episode counts, dates and running times marked as read from the feed are taken from the show&apos;s public feed, with the date we read it. Listings that haven&apos;t been checked this way say so.</li>
          <li><B>The makers&apos; words are marked as theirs.</B> If we quote a show&apos;s own description, we put it in quotation marks and attribute it.</li>
          <li><B>Opinions are opinions.</B> Verdicts and the Binge Factor are our estimates. <L href="/how-we-review">How we review</L> explains them.</li>
        </List>
      </PolicySection>
      <PolicySection title="Use of AI tools">
        <p>We use AI tools to help with research, checking feeds, drafting and building the site. They don&apos;t count as a source, and we never present their output as a listener&apos;s experience or a real person&apos;s review. Responsibility for what we publish is ours. If you find a mistake, <L href="/corrections">tell us</L>.</p>
      </PolicySection>
      <PolicySection title="Writing about real crimes">
        <List>
          <li>People who have not been convicted are described as suspected, accused or charged, with the date if it matters.</li>
          <li>A podcast&apos;s theory is reported as its theory.</li>
          <li>We leave out graphic detail that doesn&apos;t help a reader choose a show or understand a case.</li>
          <li>Victims are named as people first. Relatives can ask us to review how someone is described.</li>
        </List>
      </PolicySection>
      <PolicySection title="Independence">
        <p>No one can pay for a better verdict, a higher score or a place in a ranked list. Community ratings are kept separate from ours, and ratings left by site administrators don&apos;t count towards them.</p>
      </PolicySection>
      <PolicySection title="Artwork">
        <p>Podcast covers, names and trademarks belong to their owners. We show covers to identify the show being discussed. If you own one and want it changed or removed, email <L href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</L>.</p>
      </PolicySection>
    </PolicyPage>
  )
}
