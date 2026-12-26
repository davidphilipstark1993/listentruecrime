import { requireAdminPage } from '@/lib/supabase/admin-auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { ActionButton } from '@/components/admin/action-form'
import { TokenForm } from '@/components/admin/token-form'

export const metadata = { title: 'Operations access' }
export const dynamic = 'force-dynamic'

const when = (t: string | null) => (t ? new Date(t).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/London' }) : 'Never')

export default async function OperationsPage() {
  await requireAdminPage()
  const db = createAdminClient()
  const [tokens, log, reports] = await Promise.all([
    db.from('ops_tokens').select('id, name, scopes, expires_at, last_used_at, revoked_at').order('created_at', { ascending: false }),
    db.from('ops_audit_log').select('id, created_at, actor, action, target').order('created_at', { ascending: false }).limit(100),
    db.from('report_deliveries').select('report_key, sent_at').like('report_key', 'weekly:%').order('created_at', { ascending: false }).limit(8),
  ])
  const error = tokens.error ?? log.error ?? reports.error
  return (
    <div className="p-6 lg:p-8 max-w-4xl space-y-10">
      <header>
        <h1 className="heading-display text-2xl mb-1">Operations access</h1>
        <p className="text-sm text-stone-muted">Tokens that let Grok run day-to-day work. None of them can refund, delete, publish, send the newsletter, see subscribers or change settings.</p>
      </header>
      {error && <p role="alert" className="text-sm text-amber-300">Could not be read: {error.message}</p>}
      <section><h2 className="font-serif text-lg text-stone mb-3">New token</h2><TokenForm /></section>
      <section>
        <h2 className="font-serif text-lg text-stone mb-2">Tokens</h2>
        <ul>
          {(tokens.data ?? []).map(t => {
            const live = !t.revoked_at && new Date(t.expires_at) > new Date()
            return (
              <li key={t.id} className="border-t border-white/[0.06] py-3 flex flex-wrap justify-between gap-3 text-sm">
                <div><p className="text-stone">{t.name} {!live && <span className="text-stone-subtle">({t.revoked_at ? 'revoked' : 'expired'})</span>}</p><p className="text-xs text-stone-subtle">{(t.scopes as string[]).join(', ')}. Expires {when(t.expires_at)}. Last used: {when(t.last_used_at)}</p></div>
                {live && <ActionButton endpoint={`/api/admin/ops-tokens?id=${t.id}`} method="DELETE" done="Token revoked" confirm={`Revoke "${t.name}"? Anything using it stops working at once.`}>Revoke</ActionButton>}
              </li>
            )
          })}
          {!tokens.data?.length && <li className="text-sm text-stone-muted">None yet.</li>}
        </ul>
      </section>
      <section>
        <h2 className="font-serif text-lg text-stone mb-2">Weekly reports sent</h2>
        <ul className="text-sm text-stone-muted">{(reports.data ?? []).map(r => <li key={r.report_key} className="border-t border-white/[0.06] py-2">Week starting {r.report_key.slice(7)}: sent {when(r.sent_at)}</li>)}{!reports.data?.length && <li>The first goes out on Monday morning.</li>}</ul>
      </section>
      <section className="overflow-x-auto">
        <h2 className="font-serif text-lg text-stone mb-2">Activity log</h2>
        <table className="w-full min-w-[520px] text-sm text-stone-muted"><tbody>{(log.data ?? []).map(l => <tr key={l.id} className="border-t border-white/[0.06]"><td className="py-2 pr-4 whitespace-nowrap">{when(l.created_at)}</td><td className="py-2 pr-4">{l.actor}</td><td className="py-2 pr-4">{l.action}</td><td className="py-2 break-all">{l.target}</td></tr>)}</tbody></table>
        {!log.data?.length && <p className="text-sm text-stone-muted">Nothing yet.</p>}
      </section>
    </div>
  )
}
