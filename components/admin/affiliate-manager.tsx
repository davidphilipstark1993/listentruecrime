'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Plus, X } from 'lucide-react'
import {
  AFFILIATE_CATEGORIES,
  AFFILIATE_MARKETPLACES,
  AFFILIATE_MARKETPLACE_LABELS,
  AFFILIATE_PAGE_TYPES,
  AFFILIATE_PROVIDER_IDS,
  AFFILIATE_PROVIDERS,
  AFFILIATE_URL_PLACEHOLDER,
  AUDIOBOOK_SLUG_SUFFIX,
  affiliateUrlWarning,
  getAffiliateProvider,
  validateAffiliateUrl,
  validateMarketplaceUrl,
  type AffiliateMarketplace,
  type AffiliatePageType,
} from '@/lib/affiliates/providers'
import type { AffiliatePlacement, AffiliateProduct, AffiliateProductClickStats, AffiliateProductLink } from '@/lib/types/database'

type AvailabilityStatus = 'unverified' | 'available' | 'unavailable' | 'discontinued'

const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  unverified: 'Unverified',
  available: 'Available',
  unavailable: 'Unavailable',
  discontinued: 'Discontinued',
}

type FormState = {
  slug: string
  provider: string
  title: string
  creator: string
  description: string
  destination_url: string
  affiliate_url: string
  link_text: string
  image_url: string
  category: string
  active: boolean
  disclosure_required: boolean
  admin_notes: string
  is_featured: boolean
  availability_status: AvailabilityStatus
}

const EMPTY: FormState = {
  slug: '', provider: 'amazon', title: '', creator: '', description: '', destination_url: '',
  affiliate_url: '', link_text: '', image_url: '', category: 'book', active: false,
  disclosure_required: true, admin_notes: '', is_featured: false, availability_status: 'unverified',
}

function toForm(p: AffiliateProduct): FormState {
  return {
    slug: p.slug, provider: p.provider, title: p.title, creator: p.creator ?? '',
    description: p.description ?? '', destination_url: p.destination_url ?? '',
    affiliate_url: p.affiliate_url ?? '', link_text: p.link_text ?? '', image_url: p.image_url ?? '',
    category: p.category ?? '', active: p.active, disclosure_required: p.disclosure_required,
    admin_notes: p.admin_notes ?? '',
    // Coerced: the columns arrive with migration 039; until then the
    // API returns no value and the form falls back to the defaults.
    is_featured: p.is_featured ?? false,
    availability_status: p.availability_status ?? 'unverified',
  }
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function pageHref(type: string, key: string) {
  return `${AFFILIATE_PAGE_TYPES.find(t => t.value === type)?.pathPrefix ?? '/'}${key}`
}

interface Props {
  products: AffiliateProduct[]
  placements: AffiliatePlacement[]
  stats: AffiliateProductClickStats[]
  /** Product slug → article slugs that reference it inline in their MDX. */
  inlineUsage: Record<string, string[]>
  /** Per-marketplace links (migration 039); empty until the migration is applied. */
  links: AffiliateProductLink[]
}

export function AffiliateManager({ products, placements, stats, inlineUsage, links }: Props) {
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const statsById = new Map(stats.map(s => [s.product_id, s]))
  const linksByProduct = new Map<string, AffiliateProductLink[]>()
  for (const link of links) {
    const list = linksByProduct.get(link.product_id) ?? []
    list.push(link)
    linksByProduct.set(link.product_id, list)
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        {editing !== 'new' && (
          <button type="button" onClick={() => setEditing('new')} className="btn-primary">
            <Plus size={15} /> Add product
          </button>
        )}
      </div>

      {editing === 'new' && (
        <div className="card p-6 mb-6">
          <h2 className="font-serif text-lg text-stone mb-4">New affiliate product</h2>
          <ProductForm onDone={() => setEditing(null)} />
        </div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.06]">
              {['Product', 'Provider', 'Status', 'Pages', 'Clicks (30d / all)', ''].map((h, i) => (
                <th key={i} className="text-left px-4 py-3 text-stone-subtle text-xs font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {products.map(p => {
              const s = statsById.get(p.id)
              const productPlacements = placements.filter(pl => pl.product_id === p.id)
              const live = p.active && Boolean(p.affiliate_url)
              // Audiobooks aren't placed on pages themselves — they show under
              // their book wherever the book appears (see AUDIOBOOK_SLUG_SUFFIX).
              const isAudiobook = p.slug.endsWith(AUDIOBOOK_SLUG_SUFFIX)
              const book = isAudiobook ? products.find(b => b.slug === p.slug.slice(0, -AUDIOBOOK_SLUG_SUFFIX.length)) : undefined
              return (
                <ProductRow
                  key={p.id}
                  product={p}
                  placements={productPlacements}
                  links={linksByProduct.get(p.id) ?? []}
                  inlineArticles={inlineUsage[p.slug] ?? []}
                  audiobookOf={isAudiobook ? {
                    book: book ?? null,
                    placements: book ? placements.filter(pl => pl.product_id === book.id) : [],
                    inlineArticles: book ? inlineUsage[book.slug] ?? [] : [],
                  } : null}
                  live={live}
                  clicks30={s?.clicks_30d ?? 0}
                  clicksAll={s?.total_clicks ?? 0}
                  open={editing === p.id}
                  onToggle={() => setEditing(editing === p.id ? null : p.id)}
                />
              )
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-stone-subtle text-sm">
                  No affiliate products yet. Use “Add product” and paste the link from your Associates account.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

interface AudiobookOf {
  /** The book this audiobook belongs to, or null if no product has the matching slug. */
  book: AffiliateProduct | null
  placements: AffiliatePlacement[]
  inlineArticles: string[]
}

function ProductRow({ product, placements, links, inlineArticles, audiobookOf, live, clicks30, clicksAll, open, onToggle }: {
  product: AffiliateProduct
  placements: AffiliatePlacement[]
  links: AffiliateProductLink[]
  inlineArticles: string[]
  audiobookOf: AudiobookOf | null
  live: boolean
  clicks30: number
  clicksAll: number
  open: boolean
  onToggle: () => void
}) {
  const status = live ? 'Live' : !product.affiliate_url ? 'Awaiting URL' : 'Off'
  const statusClass = live ? 'bg-emerald-900/40 text-emerald-400' : !product.affiliate_url ? 'bg-amber-900/40 text-amber-400' : 'bg-white/5 text-stone-subtle'
  const availability = product.availability_status ?? 'unverified'
  const availabilityClass =
    availability === 'available'
      ? 'bg-emerald-900/40 text-emerald-400'
      : availability === 'unavailable'
        ? 'bg-amber-900/40 text-amber-400'
        : availability === 'discontinued'
          ? 'bg-white/5 text-stone-subtle line-through'
          : 'bg-white/5 text-stone-subtle'
  const nothingPlaced = placements.length === 0 && inlineArticles.length === 0 && !audiobookOf

  return (
    <>
      <tr className="hover:bg-white/[0.02] transition-colors align-top">
        <td className="px-4 py-3">
          <p className="text-stone text-sm">
            {product.title}{product.creator && <span className="text-stone-subtle"> — {product.creator}</span>}
            {(product.is_featured ?? false) && <span className="ml-2 text-2xs font-semibold uppercase tracking-widest text-crimson">★ Featured</span>}
          </p>
          <p className="text-stone-subtle text-xs font-mono">{product.slug}</p>
          {product.last_verified_at && (
            <p className="text-stone-subtle text-2xs mt-0.5">
              Checked {new Date(product.last_verified_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          )}
        </td>
        <td className="px-4 py-3 text-stone-muted text-xs">{getAffiliateProvider(product.provider)?.name ?? product.provider}</td>
        <td className="px-4 py-3">
          <span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap ${statusClass}`}>{status}</span>{' '}
          <span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap ${availabilityClass}`}>{AVAILABILITY_LABELS[availability]}</span>
        </td>
        <td className="px-4 py-3 text-xs text-stone-muted">
          {nothingPlaced && <span className="text-stone-subtle">None</span>}
          {audiobookOf && <AudiobookPages audiobook={product} live={live} of={audiobookOf} />}
          {placements.map(pl => (
            <a key={pl.id} href={pageHref(pl.page_type, pl.page_key)} target="_blank" rel="noopener noreferrer" className="block hover:text-stone">
              {pageHref(pl.page_type, pl.page_key)}
            </a>
          ))}
          {inlineArticles.map(a => (
            <a key={a} href={`/blog/${a}`} target="_blank" rel="noopener noreferrer" className="block hover:text-stone">
              /blog/{a} <span className="text-stone-subtle">(in text)</span>
            </a>
          ))}
        </td>
        <td className="px-4 py-3 text-stone text-xs tabular-nums">{clicks30} / {clicksAll}</td>
        <td className="px-4 py-3 text-right">
          <button type="button" onClick={onToggle} className="text-xs text-crimson hover:underline">{open ? 'Close' : 'Edit'}</button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={6} className="px-4 pb-6 pt-2 bg-white/[0.01]">
            <ProductForm product={product} onDone={onToggle} />
            <MarketplaceLinksEditor productId={product.id} links={links} />
            <VerifyLink productId={product.id} />
            {audiobookOf ? (
              <p className="mt-8 pt-6 border-t border-white/[0.06] text-2xs text-stone-subtle max-w-2xl">
                This is an audiobook edition, so it isn&apos;t placed on pages itself: it appears as “Prefer to listen?
                Check the audiobook” under {audiobookOf.book ? <>“{audiobookOf.book.title}”</> : 'its book'} wherever that
                book appears. To change where it shows, change the book&apos;s pages.
              </p>
            ) : (
              <PlacementsEditor productId={product.id} placements={placements} inlineArticles={inlineArticles} />
            )}
          </td>
        </tr>
      )}
    </>
  )
}

/** Pages column for an audiobook: the book it sits under, and that book's pages. */
function AudiobookPages({ audiobook, live, of }: { audiobook: AffiliateProduct; live: boolean; of: AudiobookOf }) {
  const { book } = of
  if (!book) {
    return <span className="text-amber-400">No book with slug “{audiobook.slug.slice(0, -AUDIOBOOK_SLUG_SUFFIX.length)}” — won&apos;t appear</span>
  }
  const bookLive = book.active && Boolean(book.affiliate_url)
  const bookPages = [
    ...of.placements.map(pl => ({ href: pageHref(pl.page_type, pl.page_key), label: pageHref(pl.page_type, pl.page_key) })),
    ...of.inlineArticles.map(a => ({ href: `/blog/${a}`, label: `/blog/${a}` })),
  ]
  return (
    <>
      <span className="block text-stone-subtle">
        Shown under <span className="text-stone-muted">{book.title}</span>
        {!live && ' — not shown until this audiobook is live'}
        {live && !bookLive && <span className="text-amber-400"> — book isn&apos;t live, so not shown</span>}
      </span>
      {live && bookLive && bookPages.map(p => (
        <a key={p.href} href={p.href} target="_blank" rel="noopener noreferrer" className="block hover:text-stone">{p.label}</a>
      ))}
    </>
  )
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-stone-muted mb-1">{label}</span>
      {children}
      {hint && !error && <span className="block text-2xs text-stone-subtle mt-1">{hint}</span>}
      {error && <span className="block text-2xs text-crimson mt-1">{error}</span>}
    </label>
  )
}

function ProductForm({ product, onDone }: { product?: AffiliateProduct; onDone: () => void }) {
  const router = useRouter()
  const [form, setForm] = useState<FormState>(product ? toForm(product) : EMPTY)
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm(f => ({ ...f, [key]: value }))
  const provider = getAffiliateProvider(form.provider)
  const urlError = form.affiliate_url ? validateAffiliateUrl(form.provider, form.affiliate_url.trim()) : null
  const urlWarning = form.affiliate_url && !urlError ? affiliateUrlWarning(form.provider, form.affiliate_url.trim()) : null

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    try {
      const res = await fetch(product ? `/api/admin/affiliates/${product.id}` : '/api/admin/affiliates', {
        method: product ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, category: form.category || null }),
      })
      const data = await res.json()
      if (!res.ok) {
        const fieldErrors: Record<string, string> = {}
        for (const [k, v] of Object.entries(data.fieldErrors ?? {})) fieldErrors[k] = (v as string[])[0]
        setErrors(fieldErrors)
        throw new Error(data.error ?? 'Save failed')
      }
      toast.success(product ? 'Saved' : 'Product added')
      router.refresh()
      if (!product) onDone()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!product) return
    if (!window.confirm(`Delete “${product.title}”? It will be removed from every page. Click history is kept.`)) return
    const res = await fetch(`/api/admin/affiliates/${product.id}`, { method: 'DELETE' })
    if (!res.ok) return toast.error((await res.json()).error ?? 'Delete failed')
    toast.success('Deleted')
    router.refresh()
    onDone()
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Title" error={errors.title}>
          <input className="input-base" value={form.title} required onChange={e => {
            set('title', e.target.value)
            if (!slugTouched) set('slug', slugify(e.target.value))
          }} />
        </Field>
        <Field label="Author / creator (optional)" error={errors.creator}>
          <input className="input-base" value={form.creator} onChange={e => set('creator', e.target.value)} placeholder="e.g. Vincent Bugliosi" />
        </Field>
        <Field label="Provider" error={errors.provider}>
          <select className="input-base" value={form.provider} onChange={e => set('provider', e.target.value)}>
            {AFFILIATE_PROVIDER_IDS.map(id => <option key={id} value={id}>{AFFILIATE_PROVIDERS[id].name}</option>)}
          </select>
        </Field>
        <Field label="Category" error={errors.category}>
          <select className="input-base" value={form.category} onChange={e => set('category', e.target.value)}>
            <option value="">—</option>
            {AFFILIATE_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </Field>
      </div>

      <Field
        label="Affiliate URL"
        hint="Paste the link from your Associates account exactly as given. It is used unchanged."
        error={errors.affiliate_url ?? urlError ?? undefined}
      >
        <input className="input-base font-mono text-xs" value={form.affiliate_url} onChange={e => set('affiliate_url', e.target.value)} placeholder={AFFILIATE_URL_PLACEHOLDER} spellCheck={false} />
      </Field>
      {urlWarning && <p className="text-2xs text-amber-400 -mt-2">{urlWarning}</p>}

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Link text (optional)" hint={`Defaults to “${provider?.defaultLinkText ?? ''}”`} error={errors.link_text}>
          <input className="input-base" value={form.link_text} onChange={e => set('link_text', e.target.value)} />
        </Field>
        <Field label="Slug" hint={`Used in articles: <AffiliateProduct slug="…" />. An audiobook edition uses the book's slug + "${AUDIOBOOK_SLUG_SUFFIX}" and then appears under the book as "Prefer to listen?".`} error={errors.slug}>
          <input className="input-base font-mono text-xs" value={form.slug} onChange={e => { setSlugTouched(true); set('slug', e.target.value) }} />
        </Field>
      </div>

      <Field label="Description (optional)" hint="One or two factual sentences. Don't imply we've reviewed it unless we have." error={errors.description}>
        <textarea className="input-base" rows={2} value={form.description} onChange={e => set('description', e.target.value)} />
      </Field>

      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Plain product URL (optional, reference only)" hint="Never shown or linked on the site." error={errors.destination_url}>
          <input className="input-base font-mono text-xs" value={form.destination_url} onChange={e => set('destination_url', e.target.value)} placeholder="https://" />
        </Field>
        <Field label="Image URL (optional)" hint="Amazon: only use an image link from SiteStripe or the Product Advertising API." error={errors.image_url}>
          <input className="input-base font-mono text-xs" value={form.image_url} onChange={e => set('image_url', e.target.value)} placeholder="https://" />
        </Field>
      </div>

      <Field label="Private notes (optional)" error={errors.admin_notes}>
        <textarea className="input-base" rows={2} value={form.admin_notes} onChange={e => set('admin_notes', e.target.value)} />
      </Field>

      <div className="flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm text-stone-muted">
          <input type="checkbox" checked={form.active} onChange={e => set('active', e.target.checked)} />
          Live on the site
        </label>
        <label className="flex items-center gap-2 text-sm text-stone-muted">
          <input type="checkbox" checked={form.disclosure_required} onChange={e => set('disclosure_required', e.target.checked)} />
          Show affiliate disclosure
        </label>
        <label className="flex items-center gap-2 text-sm text-stone-muted">
          <input type="checkbox" checked={form.is_featured} onChange={e => set('is_featured', e.target.checked)} />
          Featured product (shown in the bookshop and featured lists)
        </label>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Availability (confirm by hand after checking the link)" hint="Set this yourself after the link check — a 200 response doesn't prove the right product is on the other end.">
          <select className="input-base" value={form.availability_status} onChange={e => set('availability_status', e.target.value as AvailabilityStatus)}>
            {(Object.keys(AVAILABILITY_LABELS) as AvailabilityStatus[]).map(s => (
              <option key={s} value={s}>{AVAILABILITY_LABELS[s]}</option>
            ))}
          </select>
        </Field>
      </div>
      {errors.active && <p className="text-2xs text-crimson">{errors.active}</p>}

      <div className="flex items-center gap-3 pt-2">
        <button type="submit" disabled={saving || Boolean(urlError)} className="btn-primary">{saving ? 'Saving…' : product ? 'Save changes' : 'Add product'}</button>
        <button type="button" onClick={onDone} className="btn-ghost">Cancel</button>
        {product && <button type="button" onClick={remove} className="ml-auto text-xs text-stone-subtle hover:text-crimson">Delete product</button>}
      </div>
    </form>
  )
}

/** Per-marketplace Associates links (migration 039). The default affiliate URL stays the UK link; these add US/CA/AU/IE. */
function MarketplaceLinksEditor({ productId, links }: { productId: string; links: AffiliateProductLink[] }) {
  const router = useRouter()
  const [marketplace, setMarketplace] = useState<AffiliateMarketplace>('us')
  const [url, setUrl] = useState('')
  const [trackingId, setTrackingId] = useState('')
  const [isDefault, setIsDefault] = useState(false)
  const [busy, setBusy] = useState(false)

  const used = new Set(links.map(l => l.marketplace))
  const urlError = url ? validateMarketplaceUrl(marketplace, url.trim()) : null
  const urlWarning = url && !urlError ? affiliateUrlWarning('amazon', url.trim()) : null
  const derivedTag = (() => {
    try {
      return new URL(url).searchParams.get('tag')
    } catch {
      return null
    }
  })()

  async function add(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await fetch(`/api/admin/affiliates/${productId}/links`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ marketplace, affiliate_url: url.trim(), tracking_id: trackingId.trim() || null, is_default: isDefault }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Could not add link')
      setUrl('')
      setTrackingId('')
      setIsDefault(false)
      toast.success('Marketplace link added')
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add link')
    } finally {
      setBusy(false)
    }
  }

  async function removeLink(linkId: string) {
    const res = await fetch(`/api/admin/affiliates/${productId}/links?link=${linkId}`, { method: 'DELETE' })
    if (!res.ok) return toast.error('Could not remove link')
    toast.success('Link removed')
    router.refresh()
  }

  return (
    <div className="mt-8 pt-6 border-t border-white/[0.06]">
      <h3 className="text-sm font-medium text-stone mb-1">Marketplace links</h3>
      <p className="text-2xs text-stone-subtle mb-3">
        One Associates link per marketplace. Visitors are served their marketplace&apos;s link when one exists, otherwise
        the UK link above. Tracking IDs come from Associates Central — paste the link as given and the tag is picked up
        automatically. Only the UK has a tracking ID today (<code className="text-crimson">stark03a-21</code>); the US and
        AU accounts still need creating — see AFFILIATES.md.
      </p>
      <ul className="space-y-1.5 mb-4">
        {links.map(l => (
          <li key={l.id} className="flex flex-wrap items-center gap-2 text-xs text-stone-muted">
            <span className="text-stone">{AFFILIATE_MARKETPLACE_LABELS[l.marketplace] ?? l.marketplace}</span>
            <span className="font-mono text-stone-subtle truncate max-w-[46ch]" title={l.affiliate_url}>{l.affiliate_url}</span>
            <span className="font-mono text-stone-subtle">{l.tracking_id}</span>
            {l.is_default && <span className="text-2xs px-2 py-0.5 rounded-full bg-white/5 text-stone-subtle">Default</span>}
            {affiliateUrlWarning('amazon', l.affiliate_url) && <span className="text-amber-400">No tracking tag — earns nothing</span>}
            <button type="button" onClick={() => removeLink(l.id)} aria-label={`Remove ${l.marketplace} link`} className="text-stone-subtle hover:text-crimson">
              <X size={13} />
            </button>
          </li>
        ))}
        {links.length === 0 && <li className="text-xs text-stone-subtle">No marketplace links yet — the UK link above is used for every visitor.</li>}
      </ul>
      <form onSubmit={add} className="flex flex-wrap gap-2 items-end">
        <label className="block">
          <span className="sr-only">Marketplace</span>
          <select className="input-base !w-auto" value={marketplace} onChange={e => setMarketplace(e.target.value as AffiliateMarketplace)}>
            {AFFILIATE_MARKETPLACES.map(m => (
              <option key={m.value} value={m.value} disabled={used.has(m.value)}>
                {m.label}{used.has(m.value) ? ' (already added)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="block flex-1 min-w-[220px]">
          <span className="sr-only">Affiliate URL</span>
          <input className="input-base font-mono text-xs" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.amazon.com/dp/…?tag=…" spellCheck={false} required />
        </label>
        <label className="block">
          <span className="sr-only">Tracking ID</span>
          <input
            className="input-base font-mono text-xs"
            value={trackingId}
            onChange={e => setTrackingId(e.target.value)}
            placeholder={derivedTag ? `tag: ${derivedTag}` : 'Tracking ID (from tag=)'}
            spellCheck={false}
          />
        </label>
        <label className="flex items-center gap-2 text-xs text-stone-muted">
          <input type="checkbox" checked={isDefault} onChange={e => setIsDefault(e.target.checked)} />
          Default
        </label>
        <button type="submit" disabled={busy || Boolean(urlError)} className="btn-outline">Add link</button>
      </form>
      {urlError && <p className="text-2xs text-crimson mt-2">{urlError}</p>}
      {urlWarning && <p className="text-2xs text-amber-400 mt-2">{urlWarning}</p>}
    </div>
  )
}

/** Manual availability check: one HEAD request per link, no body read (no scraping). Availability itself is confirmed by hand in the form above. */
function VerifyLink({ productId }: { productId: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [results, setResults] = useState<{ marketplace: string; http_status: number | null; available: boolean; note: string | null }[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function verify() {
    setBusy(true)
    setError(null)
    setResults(null)
    try {
      const res = await fetch(`/api/admin/affiliates/${productId}/verify`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Check failed')
      setResults(data.results)
      toast.success('Link check recorded')
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-8 pt-6 border-t border-white/[0.06]">
      <h3 className="text-sm font-medium text-stone mb-1">Verify links</h3>
      <p className="text-2xs text-stone-subtle mb-3">
        Sends one HEAD request to each link and records the status. It only proves the link answers — check the product
        is the right one yourself, then set Availability in the form above. Nothing is scraped.
      </p>
      <button type="button" onClick={verify} disabled={busy} className="btn-outline">{busy ? 'Checking…' : 'Check links now'}</button>
      {error && <p className="text-2xs text-crimson mt-2">{error}</p>}
      {results && (
        <ul className="space-y-1 mt-3 text-xs">
          {results.map(r => (
            <li key={r.marketplace} className="text-stone-muted">
              {AFFILIATE_MARKETPLACE_LABELS[r.marketplace] ?? r.marketplace}:{' '}
              {r.http_status === null ? (
                <span className="text-amber-400">no response{r.note ? ` — ${r.note}` : ''}</span>
              ) : r.available ? (
                <span className="text-emerald-400">HTTP {r.http_status}</span>
              ) : (
                <span className="text-amber-400">HTTP {r.http_status}</span>
              )}
              {r.note && r.http_status !== null && <span className="text-stone-subtle"> — {r.note}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function PlacementsEditor({ productId, placements, inlineArticles }: { productId: string; placements: AffiliatePlacement[]; inlineArticles: string[] }) {
  const router = useRouter()
  const [pageType, setPageType] = useState<AffiliatePageType>('blog')
  const [pageKey, setPageKey] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  async function add(e: React.FormEvent) {
    e.preventDefault()
    // Accept a pasted full URL or path as well as a bare slug
    const key = pageKey.trim().replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop() ?? ''
    setBusy(true)
    try {
      const res = await fetch(`/api/admin/affiliates/${productId}/placements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page_type: pageType, page_key: key, position: placements.length, note: note || null }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.fieldErrors?.page_key?.[0] ?? data.error ?? 'Could not add page')
      setPageKey('')
      setNote('')
      toast.success('Added to page')
      router.refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add page')
    } finally {
      setBusy(false)
    }
  }

  async function removePlacement(id: string) {
    const res = await fetch(`/api/admin/affiliates/${productId}/placements?placement=${id}`, { method: 'DELETE' })
    if (!res.ok) return toast.error('Could not remove')
    toast.success('Removed from page')
    router.refresh()
  }

  return (
    <div className="mt-8 pt-6 border-t border-white/[0.06]">
      <h3 className="text-sm font-medium text-stone mb-1">Pages showing this product</h3>
      <p className="text-2xs text-stone-subtle mb-3">
        Articles show it in a “Further reading” section after the article; podcast and case pages show it in the
        sidebar; “Other page” is for fixed pages such as <code>best-true-crime-podcasts</code>. To place it within an
        article&apos;s text instead, add <code className="text-crimson">&lt;FurtherReading slugs=&quot;…&quot; /&gt;</code> or{' '}
        <code className="text-crimson">&lt;AffiliateProduct slug=&quot;…&quot; /&gt;</code> to the MDX.
      </p>
      <ul className="space-y-1.5 mb-4">
        {placements.map(pl => (
          <li key={pl.id} className="flex items-center gap-2 text-xs text-stone-muted">
            <a href={pageHref(pl.page_type, pl.page_key)} target="_blank" rel="noopener noreferrer" className="hover:text-stone">
              {pageHref(pl.page_type, pl.page_key)}
            </a>
            {pl.note && <span className="text-stone-subtle italic truncate max-w-[40ch]" title={pl.note}>“{pl.note}”</span>}
            <button type="button" onClick={() => removePlacement(pl.id)} aria-label={`Remove from ${pl.page_key}`} className="text-stone-subtle hover:text-crimson">
              <X size={13} />
            </button>
          </li>
        ))}
        {inlineArticles.map(a => (
          <li key={a} className="text-xs text-stone-muted">
            /blog/{a} <span className="text-stone-subtle">— placed in the article text (edit the MDX to move or remove)</span>
          </li>
        ))}
        {placements.length === 0 && inlineArticles.length === 0 && <li className="text-xs text-stone-subtle">Not on any pages yet.</li>}
      </ul>
      <form onSubmit={add} className="flex flex-wrap gap-2 items-end">
        <label className="block">
          <span className="sr-only">Page type</span>
          <select className="input-base !w-auto" value={pageType} onChange={e => setPageType(e.target.value as AffiliatePageType)}>
            {AFFILIATE_PAGE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
        <label className="block flex-1 min-w-[220px]">
          <span className="sr-only">Page slug</span>
          <input className="input-base font-mono text-xs" value={pageKey} onChange={e => setPageKey(e.target.value)} placeholder="slug or URL, e.g. madeleine-mccann-timeline" required />
        </label>
        <label className="block basis-full">
          <span className="sr-only">Note (optional)</span>
          <input className="input-base text-xs" value={note} onChange={e => setNote(e.target.value)} maxLength={300} placeholder="Optional note shown with it, e.g. “These books cover other cases.”" />
        </label>
        <button type="submit" disabled={busy} className="btn-outline">Add to page</button>
      </form>
    </div>
  )
}
