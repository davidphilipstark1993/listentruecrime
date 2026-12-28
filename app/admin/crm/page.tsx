import Link from 'next/link'
import { requireAdminPage } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { ActionForm } from '@/components/admin/action-form'
import { prospectFields } from '@/lib/crm/fields'
import { BASIS_LABEL, STAGES, STAGE_LABEL, type Prospect, type Stage } from '@/lib/crm/prospects'
import { formatDay, formatPence, ukToday } from '@/lib/promotion/campaigns'

export const metadata = { title: 'CRM' }
export const dynamic = 'force-dynamic'

export default async function CrmPage({ searchParams }: { searchParams: { stage?: string } }) {
  await requireAdminPage()
  const { data, error } = await createAdminClient().from('sales_prospects').select('*').order('next_follow_up_on', { ascending: true, nullsFirst: false }).limit(1000)
  const all = (data ?? []) as Prospect[]
  const today = ukToday()
  const stage = STAGES.find(s => s === searchParams.stage) ?? null
  const shown = stage ? all.filter(p => p.stage === stage) : all.filter(p => p.stage !== 'won' && p.stage !== 'lost')
  const tab = (active: boolean) => `px-3 py-1.5 rounded-lg text-sm ${active ? 'bg-white/10 text-stone' : 'text-stone-muted hover:text-stone'}`

  return (
    <div className="p-6 lg:p-8 max-w-6xl space-y-8">
      <header>
        <h1 className="heading-display text-2xl mb-1">CRM</h1>
        <p className="text-sm text-stone-muted">Everyone who might buy promotion. Website enquiries and bookings are added automatically.</p>
      </header>
      {error && <p role="alert" className="text-sm text-amber-300">Prospects could not be read: {error.message}</p>}
      <nav aria-label="Stage" className="flex flex-wrap gap-1">
        <Link href="/admin/crm" className={tab(!stage)}>All open</Link>
        {STAGES.map(s => <Link key={s} href={`?stage=${s}`} className={tab(stage === s)}>{STAGE_LABEL[s as Stage]} {all.filter(p => p.stage === s).length}</Link>)}
      </nav>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead><tr className="text-left text-xs text-stone-subtle"><th scope="col" className="py-2 pr-4 font-medium">Prospect</th><th scope="col" className="py-2 pr-4 font-medium">Stage</th><th scope="col" className="py-2 pr-4 font-medium text-right">Value</th><th scope="col" className="py-2 pr-4 font-medium">Follow up</th><th scope="col" className="py-2 font-medium">May we email?</th></tr></thead>
          <tbody>
            {shown.map(p => (
              <tr key={p.id} className="border-t border-white/[0.06] align-top">
                <td className="py-3 pr-4"><Link href={`/admin/crm/${p.id}`} className="text-stone hover:underline">{p.name}</Link><span className="block text-xs text-stone-subtle">{p.contact_name ?? 'No contact name'} · {p.contact_source}</span></td>
                <td className="py-3 pr-4 text-stone-muted">{STAGE_LABEL[p.stage]}</td>
                <td className="py-3 pr-4 text-right tabular-nums text-stone-muted">{formatPence(p.estimated_value_pence)}</td>
                <td className={`py-3 pr-4 ${p.next_follow_up_on && p.next_follow_up_on <= today ? 'text-amber-300' : 'text-stone-muted'}`}>{p.next_follow_up_on ? formatDay(p.next_follow_up_on) : 'None set'}</td>
                <td className="py-3 text-stone-muted">{BASIS_LABEL[p.contact_basis]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && !error && <p className="text-sm text-stone-muted py-4">Nobody at this stage.</p>}
      </div>
      <details className="card p-5">
        <summary className="cursor-pointer text-sm text-stone">Add a prospect</summary>
        <div className="mt-5"><ActionForm endpoint="/api/admin/crm" fields={prospectFields()} submit="Add prospect" done="Prospect added" goTo="/admin/crm/:id" /></div>
      </details>
    </div>
  )
}
