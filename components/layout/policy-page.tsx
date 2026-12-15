import Link from 'next/link'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'

/** Shared frame for policy and standards pages: breadcrumb, title, date, sections. */
export function PolicyPage({ title, updated, intro, children }: { title: string; updated: string; intro?: string; children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main-content" className="pt-24 pb-16">
        <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-stone-subtle mb-6">
            <Link href="/" className="hover:text-stone transition-colors">Home</Link>
            <span>/</span>
            <span className="text-stone-muted">{title}</span>
          </nav>
          <h1 className="heading-display text-3xl sm:text-4xl mb-3">{title}</h1>
          <p className="text-stone-subtle text-sm mb-6">Last updated: {updated}</p>
          {intro && <p className="text-stone-muted leading-relaxed mb-10">{intro}</p>}
          <div className="space-y-10 text-stone-muted text-sm leading-relaxed">{children}</div>
        </article>
      </main>
      <Footer />
    </>
  )
}

export function PolicySection({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className={id ? 'scroll-mt-24 space-y-3' : 'space-y-3'}>
      <h2 className="heading-section text-xl text-stone">{title}</h2>
      {children}
    </section>
  )
}

export const B = ({ children }: { children: React.ReactNode }) => <strong className="text-stone">{children}</strong>

export function L({ href, children }: { href: string; children: React.ReactNode }) {
  const cls = 'text-crimson hover:underline'
  return href.startsWith('/')
    ? <Link href={href} className={cls}>{children}</Link>
    : <a href={href} className={cls} {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}>{children}</a>
}

export const List = ({ children }: { children: React.ReactNode }) => <ul className="space-y-2.5 list-disc pl-5">{children}</ul>
