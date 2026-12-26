import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { LayoutDashboard, Mic2, MessageSquare, Upload, ArrowLeft, Users, Star, Compass, Mail, CalendarCheck, ImageIcon, Megaphone, Link2, PanelTop, Store, CornerUpRight, Send, Handshake, TrendingUp, ShieldCheck, PoundSterling, Contact, KeyRound } from 'lucide-react'

// Admin pages read live data (subscribers, reviews, ratings…). Without this,
// pages with no dynamic APIs are prerendered at build time and only show data
// as of the last deploy.
export const dynamic = 'force-dynamic'

// Middleware already turns visitors away; this keeps admin pages out of search
// results even if one is ever served to a crawler.
export const metadata: Metadata = { robots: { index: false, follow: false } }

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/growth', label: 'Growth', icon: TrendingUp },
  { href: '/admin/revenue', label: 'Revenue', icon: PoundSterling },
  { href: '/admin/crm', label: 'CRM', icon: Contact },
  { href: '/admin/podcasts', label: 'Podcasts', icon: Mic2 },
  { href: '/admin/artwork', label: 'Artwork', icon: ImageIcon },
  { href: '/admin/weekly-newsletter', label: "This Week's Newsletter", icon: CalendarCheck },
  { href: '/admin/broadcast', label: 'Send an Email', icon: Send },
  { href: '/admin/discoveries', label: 'Discoveries (auto)', icon: Compass },
  { href: '/admin/newsletter-issues', label: 'Newsletter Issues (auto)', icon: Mail },
  { href: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { href: '/admin/newsletter', label: 'Subscribers', icon: Users },
  { href: '/admin/promotion-enquiries', label: 'Promotion Enquiries', icon: Megaphone },
  { href: '/admin/campaigns', label: 'Promotion Campaigns', icon: Handshake },
  { href: '/admin/ads', label: 'Advertisements', icon: PanelTop },
  { href: '/admin/ad-eligibility', label: 'Ad Eligibility (Google)', icon: ShieldCheck },
  { href: '/admin/affiliates', label: 'Affiliate Products', icon: Link2 },
  { href: '/admin/shop', label: 'Shop Management', icon: Store },
  { href: '/admin/redirects', label: 'Redirects', icon: CornerUpRight },
  { href: '/admin/ratings', label: 'Ratings', icon: Star },
  { href: '/admin/import', label: 'Import CSV', icon: Upload },
  { href: '/admin/operations', label: 'Operations Access', icon: KeyRound },
]

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 bg-ink-900 border-r border-white/[0.06] flex flex-col">
        <div className="p-5 border-b border-white/[0.06]">
          <Link href="/" className="flex items-center gap-2 text-stone-muted hover:text-stone transition-colors text-xs mb-3">
            <ArrowLeft size={12} /> Back to site
          </Link>
          <p className="font-serif text-stone font-semibold">Admin</p>
          <p className="text-stone-subtle text-2xs">ListenTrueCrime</p>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {navItems.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-stone-muted hover:text-stone hover:bg-white/[0.05] transition-colors text-sm"
            >
              <item.icon size={15} />
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main */}
      <div className="flex-1 overflow-auto">
        {children}
      </div>
    </div>
  )
}
