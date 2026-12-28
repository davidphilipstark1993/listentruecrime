'use client'
import { useState } from 'react'

export function OptOutButton({ token }: { token: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [error, setError] = useState<string | null>(null)
  if (state === 'done') return <p role="status" className="text-emerald-400">Done. We won’t email you about this again.</p>
  return (
    <div>
      <button type="button" disabled={state === 'busy'} className="btn-primary min-h-[44px] px-5 py-3 disabled:opacity-60" onClick={async () => {
        setState('busy'); setError(null)
        const res = await fetch(`/api/email-opt-out/${encodeURIComponent(token)}`, { method: 'POST' }).catch(() => null)
        if (res?.ok) return setState('done')
        setError((await res?.json().catch(() => null))?.error ?? 'That didn’t work. Please try again.')
        setState('idle')
      }}>Stop these emails</button>
      {error && <p role="alert" className="text-sm text-amber-300 mt-3">{error}</p>}
    </div>
  )
}
