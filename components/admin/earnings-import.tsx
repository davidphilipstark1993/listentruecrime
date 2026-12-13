'use client'
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { AFFILIATE_MARKETPLACES } from '@/lib/affiliates/providers'

interface ImportResult {
  imported: number
  skippedRows: number
  unmappedColumns: string[]
  warnings: string[]
}

// Uploads an official Amazon Associates earnings report (CSV from
// Associates Central → Reports → Download report). Re-importing the
// same file is safe: rows update in place rather than double-count.
export function EarningsImport() {
  const router = useRouter()
  const fileRef = useRef<HTMLInputElement>(null)
  const [marketplace, setMarketplace] = useState('uk')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const file = fileRef.current?.files?.[0]
    if (!file) return toast.error('Choose the earnings report CSV first')
    setBusy(true)
    setResult(null)
    try {
      const form = new FormData()
      form.set('file', file)
      form.set('marketplace', marketplace)
      const res = await fetch('/api/admin/affiliates/earnings', { method: 'POST', body: form })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return toast.error(data.error ?? 'Import failed')
      setResult(data as ImportResult)
      toast.success(`Imported ${data.imported} earnings rows`)
      if (fileRef.current) fileRef.current.value = ''
      router.refresh()
    } catch {
      toast.error('Import failed — check your connection and try again')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-stone-subtle">
          Marketplace
          <select className="input-base mt-1 block" value={marketplace} onChange={e => setMarketplace(e.target.value)}>
            {AFFILIATE_MARKETPLACES.map(m => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </label>
        <label className="text-xs text-stone-subtle">
          Earnings report CSV
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="input-base mt-1 block" />
        </label>
        <button type="submit" disabled={busy} className="btn-outline">{busy ? 'Importing…' : 'Import report'}</button>
      </form>
      {result && (
        <div className="mt-3 text-xs text-stone-muted space-y-1">
          <p>
            {result.imported} rows imported
            {result.skippedRows > 0 && `, ${result.skippedRows} skipped (totals or unreadable rows)`}.
            Re-importing the same file updates these rows instead of double-counting.
          </p>
          {result.unmappedColumns.length > 0 && (
            <p className="text-amber-400">
              Columns not recognised and ignored: {result.unmappedColumns.join(', ')}. If one of these
              holds earnings figures, tell Muse the exact header so it can be mapped.
            </p>
          )}
          {result.warnings.map(w => (
            <p key={w} className="text-amber-400">{w}</p>
          ))}
        </div>
      )}
    </div>
  )
}
