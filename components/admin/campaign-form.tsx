'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { promotionPackages, siteSponsorTier } from '@/lib/promotion/packages'
import {
  CAMPAIGN_STATUSES, CAMPAIGN_STATUS_LABEL, PAYMENT_LABEL, PAYMENT_STATUSES, RENEWAL_CONSENTS, RENEWAL_LABEL,
  type PromotionCampaign,
} from '@/lib/promotion/campaigns'

type Initial = Partial<PromotionCampaign> & { name: string; podcast_slug: string }

export function CampaignForm({ id, enquiryId, initial }: { id?: string; enquiryId: string; initial: Initial }) {
  const router = useRouter()
  const [v, setV] = useState({
    name: initial.name,
    podcast: initial.podcast_slug,
    package: initial.package ?? 'featured',
    status: initial.status ?? 'draft',
    starts_on: initial.starts_on ?? '',
    ends_on: initial.ends_on ?? '',
    accepted_on: initial.accepted_on ?? '',
    is_trial: initial.is_trial ?? false,
    price: initial.agreed_price_pence != null ? (initial.agreed_price_pence / 100).toFixed(2) : '',
    renewal_consent: initial.renewal_consent ?? 'not_asked',
    renewal_consent_on: initial.renewal_consent_on ?? '',
    payment_status: initial.payment_status ?? 'none',
    payment_reference: initial.payment_reference ?? '',
    admin_notes: initial.admin_notes ?? '',
    newsletter_issue_on: initial.newsletter_issue_on ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({})
  const [saving, setSaving] = useState(false)
  const set = (patch: Partial<typeof v>) => setV(x => ({ ...x, ...patch }))

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    const { price, ...fields } = v
    try {
      const res = await fetch(id ? `/api/admin/campaigns/${id}` : '/api/admin/campaigns', {
        method: id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...fields,
          agreed_price_pence: price.trim() ? Math.round(Number(price) * 100) : null,
          ...(id ? {} : { enquiry_id: enquiryId }),
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        setErrors(json.fieldErrors ?? {})
        toast.error(json.error ?? 'Could not save')
        return
      }
      toast.success('Campaign saved')
      if (!id) router.push(`/admin/campaigns/${json.id}`)
      router.refresh()
    } catch {
      toast.error('Could not save. Check your connection and try again.')
    } finally {
      setSaving(false)
    }
  }

  // Shared props for a labelled control
  const field = (key: string) => ({ id: `c-${key}`, className: 'input-base', 'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? `c-${key}-error` : undefined })
  const label = (key: string, text: string) => <label htmlFor={`c-${key}`} className="block text-xs font-medium text-stone-muted mb-1.5">{text}</label>
  const err = (key: string) => errors[key]?.[0] && <p id={`c-${key}-error`} className="text-xs text-crimson mt-1">{errors[key]![0]}</p>

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="card p-5 grid sm:grid-cols-2 gap-4">
        <div>
          {label('name', 'Campaign name')}
          <input {...field('name')} value={v.name} onChange={e => set({ name: e.target.value })} maxLength={200} />
          {err('name')}
        </div>
        <div>
          {label('podcast', 'Podcast listing (slug or page address)')}
          <input {...field('podcast')} value={v.podcast} onChange={e => set({ podcast: e.target.value })} placeholder="my-podcast" />
          <p className="text-2xs text-stone-subtle mt-1">Can be left blank until the podcast is listed. Needed before the campaign can run.</p>
          {err('podcast')}
        </div>
        <div>
          {label('package', 'Package')}
          <select {...field('package')} value={v.package} onChange={e => set({ package: e.target.value as typeof v.package })}>
            {[...promotionPackages, siteSponsorTier].map(p => <option key={p.id} value={p.id}>{p.name} ({p.price})</option>)}
          </select>
        </div>
        <div>
          {label('status', 'Status')}
          <select {...field('status')} value={v.status} onChange={e => set({ status: e.target.value as typeof v.status })}>
            {CAMPAIGN_STATUSES.map(s => <option key={s} value={s}>{CAMPAIGN_STATUS_LABEL[s]}</option>)}
          </select>
          <p className="text-2xs text-stone-subtle mt-1">Adverts only show while this is Active and today is within the agreed dates.</p>
        </div>
      </section>

      <section className="card p-5 grid sm:grid-cols-3 gap-4">
        <h2 className="text-sm font-medium text-stone sm:col-span-3">Agreement</h2>
        <div>
          {label('accepted_on', 'Accepted by the owner on')}
          <input type="date" {...field('accepted_on')} value={v.accepted_on} onChange={e => set({ accepted_on: e.target.value })} />
          {err('accepted_on')}
        </div>
        <div>
          {label('starts_on', 'Agreed start')}
          <input type="date" {...field('starts_on')} value={v.starts_on} onChange={e => set({ starts_on: e.target.value })} />
          {err('starts_on')}
        </div>
        <div>
          {label('ends_on', 'Agreed end (last day shown)')}
          <input type="date" {...field('ends_on')} value={v.ends_on} onChange={e => set({ ends_on: e.target.value })} />
          {err('ends_on')}
        </div>
        <label className="flex items-center gap-3 cursor-pointer sm:col-span-3">
          <input type="checkbox" className="accent-[#be123c] w-4 h-4" checked={v.is_trial} onChange={e => set({ is_trial: e.target.checked })} />
          <span className="text-sm text-stone">This is a trial</span>
        </label>
        <div>
          {label('renewal_consent', 'Consent to renew')}
          <select {...field('renewal_consent')} value={v.renewal_consent} onChange={e => set({ renewal_consent: e.target.value as typeof v.renewal_consent })}>
            {RENEWAL_CONSENTS.map(s => <option key={s} value={s}>{RENEWAL_LABEL[s]}</option>)}
          </select>
        </div>
        <div>
          {label('renewal_consent_on', 'Consent given on')}
          <input type="date" {...field('renewal_consent_on')} value={v.renewal_consent_on} onChange={e => set({ renewal_consent_on: e.target.value })} />
          {err('renewal_consent_on')}
        </div>
        <div>
          {label('newsletter_issue_on', 'Newsletter issue (a Sunday)')}
          <input type="date" {...field('newsletter_issue_on')} value={v.newsletter_issue_on} onChange={e => set({ newsletter_issue_on: e.target.value })} />
          {err('newsletter_issue_on')}
        </div>
        <p className="text-2xs text-stone-subtle sm:col-span-3">Card subscriptions renew in Stripe and move the end date by themselves. Everything else ends on the agreed date.</p>
      </section>

      <section className="card p-5 grid sm:grid-cols-3 gap-4">
        <h2 className="text-sm font-medium text-stone sm:col-span-3">Payment record <span className="text-stone-subtle font-normal">(nothing is charged or invoiced from here)</span></h2>
        <div>
          {label('agreed_price_pence', 'Agreed price (£)')}
          <input type="number" min={0} step="0.01" inputMode="decimal" {...field('agreed_price_pence')} value={v.price} onChange={e => set({ price: e.target.value })} />
          {err('agreed_price_pence')}
        </div>
        <div>
          {label('payment_status', 'Payment')}
          <select {...field('payment_status')} value={v.payment_status} onChange={e => set({ payment_status: e.target.value as typeof v.payment_status })}>
            {PAYMENT_STATUSES.map(s => <option key={s} value={s}>{PAYMENT_LABEL[s]}</option>)}
          </select>
        </div>
        <div>
          {label('payment_reference', 'Invoice or payment reference')}
          <input {...field('payment_reference')} value={v.payment_reference} onChange={e => set({ payment_reference: e.target.value })} maxLength={200} />
          {err('payment_reference')}
        </div>
      </section>

      <section className="card p-5">
        {label('admin_notes', 'Private notes')}
        <textarea {...field('admin_notes')} rows={4} value={v.admin_notes} onChange={e => set({ admin_notes: e.target.value })} maxLength={5000} />
        {err('admin_notes')}
      </section>

      <button type="submit" disabled={saving} className="btn-primary px-6">
        {saving && <Loader2 size={15} className="animate-spin" />} {id ? 'Save campaign' : 'Create campaign'}
      </button>
    </form>
  )
}
