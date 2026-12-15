'use client'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { AD_STATUSES, AD_STATUS_HELP, AD_STATUS_LABEL, type AdStatus } from '@/lib/adsense/types'

export interface EligibilityItem {
  path: string
  title: string
  pageType: string
  words: number
  status: AdStatus
  reason: string
  source: string
  suggested: AdStatus
  suggestedReason: string
  assessedAt: string | null
  overrideBy: string | null
}

const COLOUR: Record<AdStatus, string> = {
  eligible: 'text-emerald-400', restricted: 'text-amber-400', ineligible: 'text-stone-muted', pending: 'text-blue-400',
}
const SHOWN = 100

export function EligibilityManager({ items }: { items: EligibilityItem[] }) {
  const router = useRouter()
  const [status, setStatus] = useState<AdStatus | 'all' | 'overridden'>('pending')
  const [type, setType] = useState('all')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [choice, setChoice] = useState<AdStatus>('ineligible')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const types = useMemo(() => Array.from(new Set(items.map(i => i.pageType))), [items])
  const count = (s: AdStatus) => items.filter(i => i.status === s).length
  const shown = items.filter(i =>
    (status === 'all' || (status === 'overridden' ? i.source === 'override' : i.status === status)) &&
    (type === 'all' || i.pageType === type) &&
    (!q || `${i.title} ${i.path} ${i.reason}`.toLowerCase().includes(q.toLowerCase())))

  const send = async (body: object) => {
    setBusy(true)
    const res = await fetch('/api/admin/ad-eligibility', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).catch(() => null)
    const data = await res?.json().catch(() => null)
    setBusy(false)
    if (!res?.ok) { toast.error(data?.error ?? 'Could not save'); return }
    toast.success('Saved')
    setEditing(null)
    setReason('')
    router.refresh()
  }

  const button = 'min-h-[36px] px-3 rounded-lg border border-white/10 text-xs text-stone hover:border-white/30 disabled:opacity-50'

  return (
    <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {AD_STATUSES.map(s => (
          <button key={s} type="button" onClick={() => setStatus(s)} aria-pressed={status === s}
            className={`card p-4 text-left ${status === s ? 'border-white/30' : ''}`}>
            <span className={`block text-2xl font-semibold tabular-nums ${COLOUR[s]}`}>{count(s)}</span>
            <span className="block text-stone text-sm">{AD_STATUS_LABEL[s]}</span>
            <span className="block text-stone-subtle text-xs mt-1">{AD_STATUS_HELP[s]}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <label className="sr-only" htmlFor="ae-q">Search pages</label>
        <input id="ae-q" value={q} onChange={e => setQ(e.target.value)} placeholder="Search title, URL or reason" className="input-base text-sm w-72" />
        <label className="sr-only" htmlFor="ae-s">Status</label>
        <select id="ae-s" value={status} onChange={e => setStatus(e.target.value as typeof status)} className="input-base text-sm w-auto">
          <option value="all">All statuses</option>
          {AD_STATUSES.map(s => <option key={s} value={s}>{AD_STATUS_LABEL[s]}</option>)}
          <option value="overridden">Overridden by an admin</option>
        </select>
        <label className="sr-only" htmlFor="ae-t">Page type</label>
        <select id="ae-t" value={type} onChange={e => setType(e.target.value)} className="input-base text-sm w-auto">
          <option value="all">All page types</option>
          {types.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <p className="text-stone-subtle text-xs mb-3">
        {shown.length} page{shown.length === 1 ? '' : 's'}{shown.length > SHOWN ? `, first ${SHOWN} shown: search to narrow` : ''}
      </p>

      <ul className="space-y-2">
        {shown.slice(0, SHOWN).map(i => (
          <li key={i.path} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <a href={i.path} target="_blank" rel="noopener" className="text-stone text-sm font-medium hover:underline">{i.title}</a>
                <p className="text-stone-subtle text-xs break-all">{i.path}{i.words ? ` · ${i.words} words` : ''}</p>
                <p className="text-xs mt-1.5">
                  <span className={`font-semibold ${COLOUR[i.status]}`}>{AD_STATUS_LABEL[i.status]}</span>
                  <span className="text-stone-muted"> ({i.source}{i.overrideBy ? `, ${i.overrideBy}` : ''}){i.reason ? `: ${i.reason}` : ''}</span>
                </p>
                {i.suggested !== i.status && (
                  <p className="text-stone-subtle text-xs mt-1">
                    Automatic assessment now: {AD_STATUS_LABEL[i.suggested]}{i.suggestedReason ? ` (${i.suggestedReason})` : ''}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <button type="button" disabled={busy} className={button} onClick={() => send({ path: i.path, action: 'assess' })}>Accept assessment</button>
                {i.source === 'override'
                  ? <button type="button" disabled={busy} className={button} onClick={() => send({ path: i.path, action: 'clear' })}>Clear override</button>
                  : <button type="button" disabled={busy} className={button} onClick={() => { setEditing(editing === i.path ? null : i.path); setReason('') }}>Override</button>}
              </div>
            </div>
            {editing === i.path && (
              <form className="flex flex-wrap gap-2 mt-3" onSubmit={e => { e.preventDefault(); send({ path: i.path, action: 'override', status: choice, reason }) }}>
                <select aria-label="New status" value={choice} onChange={e => setChoice(e.target.value as AdStatus)} className="input-base text-sm w-auto">
                  {AD_STATUSES.map(s => <option key={s} value={s}>{AD_STATUS_LABEL[s]}</option>)}
                </select>
                <input aria-label="Reason" required value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason (required)" className="input-base text-sm flex-1 min-w-[14rem]" />
                <button type="submit" disabled={busy} className={button}>Save</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
