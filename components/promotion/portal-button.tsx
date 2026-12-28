'use client'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'

/** Asks our server for a Stripe address and goes there. */
export function PortalButton({ endpoint, children, primary = false }: { endpoint: string; children: string; primary?: boolean }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function go() {
    setBusy(true)
    setError(null)
    try {
      const res = await fetch(endpoint, { method: 'POST' })
      const json = await res.json().catch(() => ({}))
      if (res.ok && json.url) return window.location.assign(json.url)
      setError(json.error ?? 'Something went wrong. Please try again.')
    } catch {
      setError('No connection. Please try again.')
    }
    setBusy(false)
  }
  return (
    <div>
      <button type="button" onClick={go} disabled={busy} className={`${primary ? 'btn-primary' : 'btn-outline'} min-h-[44px] px-5 py-3 justify-center w-full sm:w-auto disabled:opacity-60`}>
        {busy && <Loader2 size={14} className="animate-spin" aria-hidden="true" />} {children}
      </button>
      {error && <p role="alert" className="text-sm text-amber-300 mt-2">{error}</p>}
    </div>
  )
}
