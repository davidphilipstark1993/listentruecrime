'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { SCOPES } from '@/lib/ops/scopes'

export function TokenForm() {
  const router = useRouter()
  const [name, setName] = useState('Grok')
  const [days, setDays] = useState('90')
  const [scopes, setScopes] = useState<string[]>(['reports:read', 'sales:write', 'content:draft'])
  const [token, setToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <form className="space-y-4" onSubmit={async e => {
      e.preventDefault()
      setBusy(true)
      const res = await fetch('/api/admin/ops-tokens', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, scopes, days: Number(days) }) }).catch(() => null)
      const json = await res?.json().catch(() => ({}))
      setBusy(false)
      if (!res?.ok) return void toast.error(json?.error ?? 'Could not create the token')
      setToken(json.token)
      router.refresh()
    }}>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label htmlFor="t-name" className="block text-xs font-medium text-stone-muted mb-1.5">Name</label><input id="t-name" className="input-base" value={name} onChange={e => setName(e.target.value)} maxLength={80} required /></div>
        <div><label htmlFor="t-days" className="block text-xs font-medium text-stone-muted mb-1.5">Stops working after (days, 180 at most)</label><input id="t-days" type="number" min={1} max={180} className="input-base" value={days} onChange={e => setDays(e.target.value)} required /></div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-xs font-medium text-stone-muted mb-1">What it may do</legend>
        {Object.entries(SCOPES).map(([key, about]) => (
          <label key={key} className="flex items-start gap-3 text-sm text-stone-muted">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-crimson" checked={scopes.includes(key)} onChange={e => setScopes(s => (e.target.checked ? [...s, key] : s.filter(x => x !== key)))} />
            <span>{about}</span>
          </label>
        ))}
      </fieldset>
      <button type="submit" disabled={busy} className="btn-primary text-sm disabled:opacity-60">Create token</button>
      {token && (
        <div role="status" className="rounded-lg border border-amber-300/40 p-4 text-sm">
          <p className="text-amber-300 mb-2">Copy this now. It won’t be shown again.</p>
          <code className="block break-all text-stone select-all">{token}</code>
        </div>
      )}
    </form>
  )
}
