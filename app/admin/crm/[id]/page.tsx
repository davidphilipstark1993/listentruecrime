import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAdminPage } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { ActionForm } from '@/components/admin/action-form'
import { getProspect } from '@/lib/crm/actions'
import { prospectFields } from '@/lib/crm/fields'
import { DAILY_EMAIL_LIMIT, emailProblem, STAGE_LABEL } from '@/lib/crm/prospects'
import { formatDay, ukToday } from '@/lib/promotion/campaigns'

export const metadata = { title: 'Prospect' }
export const dynamic = 'force-dynamic'

const TYPE: Record<string, string> = { note: 'Note', email_sent: 'Email sent', email_received: 'Reply received', call: 'Call', message: 'Message', stage_change: 'Stage changed' }

export default async function ProspectPage({ params }: { params: { id: string } }) {
  await requireAdminPage()
  const db = createAdminClient()
  const p = await getProspect(db, params.id)
  if (!p) notFound()
  const [{ data: history }, problem] = await Promise.all([
    db.from('sales_activities').select('id, created_at, type, summary, actor').eq('prospect_id', p.id).order('created_at', { ascending: false }).limit(200),
    emailProblem(db, p),
  ])
  return (
    <div className="p-6 lg:p-8 max-w-4xl space-y-10">
      <header>
        <Link href="/admin/crm" className="text-xs text-stone-muted hover:text-stone">← CRM</Link>
        <h1 className="heading-display text-2xl mt-2">{p.name}</h1>
        <p className="text-sm text-stone-muted">
          {STAGE_LABEL[p.stage]}
          {p.enquiry_id && <> · <Link href={p.campaign_id ? `/admin/campaigns/${p.campaign_id}` : `/admin/campaigns/new?enquiry=${p.enquiry_id}`} className="underline hover:text-stone">{p.campaign_id ? 'Open their campaign' : 'Make an offer'}</Link></>}
        </p>
      </header>
      <section>
        <h2 className="font-serif text-lg text-stone mb-3">Send an email</h2>
        {problem ? <p className="text-sm text-amber-300">Can’t email yet: {problem}.</p> : (
          <>
            <p className="text-sm text-stone-muted mb-4">Goes to {p.contact_email}. Our name, address and an opt-out link are added for you. Limit: {DAILY_EMAIL_LIMIT} sales emails a day in total.</p>
            <ActionForm endpoint={`/api/admin/crm/${p.id}/email`} submit="Send email" done="Email sent" resets fields={[{ name: 'subject', label: 'Subject', required: true, wide: true }, { name: 'body', label: 'Message', type: 'textarea', rows: 9, required: true }]} />
          </>
        )}
      </section>
      <section>
        <h2 className="font-serif text-lg text-stone mb-3">History</h2>
        <ActionForm endpoint={`/api/admin/crm/${p.id}`} submit="Add to history" done="Added" resets fields={[
          { name: 'type', label: 'What happened', type: 'select', value: 'note', options: ['note', 'email_received', 'call', 'message'].map(value => ({ value, label: TYPE[value] })) },
          { name: 'summary', label: 'Summary', type: 'textarea', rows: 3, required: true }]} />
        <ol className="mt-6">
          {(history ?? []).map(h => (
            <li key={h.id} className="border-t border-white/[0.06] py-3 text-sm">
              <p className="text-stone">{TYPE[h.type] ?? h.type} <span className="text-xs text-stone-subtle">{formatDay(ukToday(new Date(h.created_at)))}, {h.actor}</span></p>
              <p className="text-stone-muted whitespace-pre-line mt-1">{h.summary}</p>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2 className="font-serif text-lg text-stone mb-3">Details</h2>
        <ActionForm key={p.updated_at} endpoint={`/api/admin/crm/${p.id}`} method="PATCH" fields={prospectFields(p)} submit="Save details" done="Saved" />
      </section>
    </div>
  )
}
