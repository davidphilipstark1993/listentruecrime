'use client'
import { useEffect, useId, useState, type FormEvent } from 'react'
import { Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { trackPromotion } from '@/components/promotion/analytics'
import type { PromotionPackage } from '@/lib/promotion/packages'

// "Book & Pay Now" on each package card. Collects the booking details, then
// hands over to Stripe Checkout (card details are only ever entered there).

type Field = 'podcast_name' | 'podcast_ref' | 'contact_name' | 'email' | 'start_date'
type Errors = Partial<Record<Field, string[]>>

const ukToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date())

/** Reads ?podcast=<slug> once, on the client, so the page itself stays static. */
function usePodcastParam(): string {
  const [slug, setSlug] = useState('')
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('podcast') ?? ''
    if (/^[a-z0-9-]{1,120}$/i.test(v)) setSlug(v.toLowerCase())
  }, [])
  return slug
}

export function BookAndPay({ pkg }: { pkg: Pick<PromotionPackage, 'id' | 'name' | 'price' | 'billing' | 'highlighted'> }) {
  const uid = useId()
  const prefill = usePodcastParam()
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [podcastRef, setPodcastRef] = useState('')

  useEffect(() => {
    if (prefill) setPodcastRef(r => r || prefill)
  }, [prefill])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting) return
    const form = new FormData(e.currentTarget)
    const body = Object.fromEntries(['podcast_name', 'podcast_ref', 'contact_name', 'email', 'start_date', 'website_url'].map(k => [k, String(form.get(k) ?? '')]))
    setSubmitting(true)
    setError(null)
    setErrors({})
    trackPromotion('promote_checkout_started', { package: pkg.id })
    try {
      const res = await fetch('/api/promote/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, package: pkg.id }),
      })
      const json = await res.json().catch(() => ({}))
      if (res.ok && typeof json.url === 'string') {
        window.location.assign(json.url)
        return
      }
      setErrors(json.fieldErrors ?? {})
      setError(json.error ?? 'Something went wrong. Please try again.')
    } catch {
      setError('Something went wrong. Please check your connection and try again.')
    }
    setSubmitting(false)
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => { setOpen(true); trackPromotion('promotion_package_selected', { package: pkg.id, location: 'book_and_pay' }) }}
        className={cn(pkg.highlighted ? 'btn-primary' : 'btn-outline', 'w-full justify-center py-3')}
        aria-expanded={false}
      >
        Book &amp; Pay Now
      </button>
    )
  }

  const input = (name: Field, label: string, props: Record<string, unknown> = {}) => {
    const id = `${uid}-${name}`
    const err = errors[name]?.[0]
    return (
      <div>
        <label htmlFor={id} className="block text-xs text-stone-muted mb-1">{label}</label>
        <input
          id={id}
          name={name}
          required
          className={cn('input-base w-full py-2 text-sm', err && 'border-red-400/60')}
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `${id}-err` : undefined}
          {...props}
        />
        {err && <p id={`${id}-err`} className="text-red-400 text-xs mt-1">{err}</p>}
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-3" aria-label={`Book ${pkg.name}`}>
      {input('podcast_name', 'Podcast or brand name', { maxLength: 200, autoComplete: 'off' })}
      {input('podcast_ref', 'Website or ListenTrueCrime page', {
        maxLength: 500, value: podcastRef, onChange: (e: { target: { value: string } }) => setPodcastRef(e.target.value),
        placeholder: 'yourpodcast.com or your LTC page', autoComplete: 'url',
      })}
      {input('contact_name', 'Your name', { maxLength: 120, autoComplete: 'name' })}
      {input('email', 'Email', { type: 'email', maxLength: 254, autoComplete: 'email' })}
      {input('start_date', 'Preferred start date', { type: 'date', min: ukToday() })}
      {/* Honeypot: hidden from people, tempting to bots */}
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label>Leave this empty<input name="website_url" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {error && <p role="alert" className="text-red-400 text-xs">{error}</p>}
      <button type="submit" disabled={submitting} className={cn(pkg.highlighted ? 'btn-primary' : 'btn-outline', 'w-full justify-center py-3 disabled:opacity-60')}>
        {submitting ? 'Opening secure checkout…' : `Pay ${pkg.price}${pkg.billing === 'monthly' ? '' : ' now'}`}
      </button>
      <p className="flex items-start gap-1.5 text-stone-subtle text-2xs leading-relaxed">
        <Lock size={11} className="mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          Secure payment by Stripe.{pkg.billing === 'monthly' ? ' Renews monthly; cancel any time by email.' : ''} We confirm dates with you before anything goes live, and refund in full if we can’t run it.
        </span>
      </p>
    </form>
  )
}

/** Shown when Stripe sends the buyer back with ?cancelled=1. */
export function CheckoutCancelledNotice() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    setShow(new URLSearchParams(window.location.search).get('cancelled') === '1')
  }, [])
  if (!show) return null
  return (
    <div role="status" className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
      <p className="card px-4 py-3 text-sm text-stone-muted">
        Checkout was cancelled and you haven’t been charged. You can book again below, or ask us a question first.
      </p>
    </div>
  )
}
