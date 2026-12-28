'use client'
import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

type Field = {
  name: string; label: string; type?: 'text' | 'email' | 'url' | 'date' | 'pounds' | 'textarea' | 'select'; value?: string | number | null
  options?: { value: string; label: string }[]; help?: string; required?: boolean; wide?: boolean; rows?: number
}

/** A plain admin form: posts its fields as JSON, shows field errors, then refreshes the page. */
export function ActionForm({ endpoint, method = 'POST', fields, submit, done, goTo, extra, resets = false }: {
  endpoint: string; method?: 'POST' | 'PATCH'; fields: Field[]; submit: string; done: string
  /** Go here afterwards; ":id" is replaced with the new record's id. */
  goTo?: string; extra?: Record<string, unknown>; resets?: boolean
}) {
  const router = useRouter()
  const initial = () => Object.fromEntries(fields.map(f => [f.name, f.type === 'pounds' ? (f.value ? (Number(f.value) / 100).toFixed(2) : '') : String(f.value ?? '')]))
  const [v, setV] = useState<Record<string, string>>(initial)
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({})
  const [busy, setBusy] = useState(false)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    const body = Object.fromEntries(fields.map(f => [f.name, f.type === 'pounds' ? Math.round(Number(v[f.name] || 0) * 100) : v[f.name]]))
    try {
      const res = await fetch(endpoint, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, ...extra }) })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrors(json.fieldErrors ?? {})
        toast.error(json.error ?? 'Could not save')
        return
      }
      toast.success(done)
      if (resets) setV(initial())
      if (goTo) router.push(goTo.replace(':id', json.id))
      router.refresh()
    } catch {
      toast.error('Could not save. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="grid sm:grid-cols-2 gap-4">
      {fields.map(f => {
        const id = `${endpoint}-${f.name}`
        const props = {
          id, value: v[f.name], required: f.required, className: 'input-base', 'aria-invalid': Boolean(errors[f.name]),
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV(x => ({ ...x, [f.name]: e.target.value })),
        }
        return (
          <div key={f.name} className={f.wide || f.type === 'textarea' ? 'sm:col-span-2' : undefined}>
            <label htmlFor={id} className="block text-xs font-medium text-stone-muted mb-1.5">{f.label}</label>
            {f.type === 'textarea' ? <textarea {...props} rows={f.rows ?? 4} />
              : f.type === 'select' ? <select {...props}>{f.options!.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
              : <input {...props} type={f.type === 'pounds' ? 'number' : f.type ?? 'text'} {...(f.type === 'pounds' ? { min: 0, step: '0.01', inputMode: 'decimal' as const } : {})} />}
            {f.help && <p className="text-2xs text-stone-subtle mt-1">{f.help}</p>}
            {errors[f.name]?.[0] && <p role="alert" className="text-xs text-crimson mt-1">{errors[f.name]![0]}</p>}
          </div>
        )
      })}
      <div className="sm:col-span-2"><button type="submit" disabled={busy} className="btn-primary text-sm disabled:opacity-60">{submit}</button></div>
    </form>
  )
}

/** One button that does one thing, after an optional confirmation. */
export function ActionButton({ endpoint, method = 'POST', children, done, confirm, className = 'btn-outline text-xs' }: { endpoint: string; method?: 'POST' | 'DELETE'; children: ReactNode; done: string; confirm?: string; className?: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  return (
    <button type="button" disabled={busy} className={`${className} disabled:opacity-60`} onClick={async () => {
      if (confirm && !window.confirm(confirm)) return
      setBusy(true)
      try {
        const res = await fetch(endpoint, { method })
        const json = await res.json().catch(() => ({}))
        if (!res.ok) return void toast.error(json.error ?? 'That didn’t work', { duration: 8000 })
        toast.success(done)
        router.refresh()
      } catch {
        toast.error('No connection. Please try again.')
      } finally {
        setBusy(false)
      }
    }}>{children}</button>
  )
}

export function CopyButton({ text, children }: { text: string; children: string }) {
  return <button type="button" className="btn-outline text-xs" onClick={() => navigator.clipboard.writeText(text).then(() => toast.success('Copied'), () => toast.error('Could not copy'))}>{children}</button>
}
