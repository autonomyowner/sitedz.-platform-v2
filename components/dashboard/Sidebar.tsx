'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Doc } from '@/convex/_generated/dataModel'
import { useLanguage } from '@/lib/LanguageContext'
import { localText } from '@/lib/translations'
import { authClient } from '@/lib/auth-client'
import LanguageToggle from '@/components/ui/LanguageToggle'

interface SidebarProps {
  seller: Doc<'sellers'> | null | undefined
}

export default function Sidebar({ seller }: SidebarProps) {
  const pathname = usePathname()
  const { t, language } = useLanguage()
  const unconfirmedCount = useQuery(api.confirmations.getUnconfirmedCount) ?? 0

  const navItems: { label: string; href: string; badge?: number }[] = [
    { label: t.dashboard.dashboardNav, href: '/dashboard' },
    { label: t.dashboard.ordersNav, href: '/dashboard/orders' },
    { label: t.confirmations.nav, href: '/dashboard/confirmations', badge: unconfirmedCount },
    { label: t.dashboard.productsNav, href: '/dashboard/products' },
    { label: localText(language, { ar: 'التقييمات', en: 'Reviews', fr: 'Avis' }), href: '/dashboard/reviews' },
    { label: t.landingPages?.nav || 'Landing Pages', href: '/dashboard/landing-pages' },
    { label: t.dashboard.storefrontNav, href: '/dashboard/storefront' },
    { label: t.aiBuilder?.aiDesignerNav || 'AI Designer', href: '/dashboard/storefront/ai' },
    { label: t.dashboard.inventoryNav, href: '/dashboard/inventory' },
    { label: t.dashboard.analyticsNav, href: '/dashboard/analytics' },
    { label: t.dashboard.settingsNav, href: '/dashboard/settings' },
  ]

  const planLabels: Record<string, string> = {
    basic: t.dashboard.basicPlan,
    plus: t.dashboard.plusPlan,
    gros: t.dashboard.grosPlan,
  }

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-white border-r border-slate-200 z-40">
      {/* Logo */}
      <div className="h-20 flex items-center px-6 border-b border-slate-100">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/logo.png"
            alt="SiteDZ"
            width={40}
            height={40}
            className="h-10 w-auto"
          />
          <span
            className="text-2xl font-bold text-[#0054A6]"
            style={{ fontFamily: 'var(--font-outfit), sans-serif' }}
          >
            SiteDZ
          </span>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="p-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center px-4 py-3 rounded-xl font-medium transition-all ${
                    isActive
                      ? 'bg-[#0054A6] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0054A6]'
                  }`}
                >
                  {item.label}
                  {item.badge != null && item.badge > 0 && (
                    <span className="ms-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#F7941D] text-white text-xs font-bold">
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Bottom Section */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-100">
        <div className="flex items-center justify-between mb-3 px-4">
          <LanguageToggle />
        </div>
        <div className="px-4 py-3">
          <p className="font-medium text-slate-900" style={{ fontFamily: 'var(--font-outfit), sans-serif' }}>
            {seller?.name || t.dashboard.loading}
          </p>
          <p className="text-sm text-slate-500">
            {seller ? planLabels[seller.plan] : '...'}
          </p>
        </div>
        <button
          onClick={async () => {
            await authClient.signOut()
            window.location.href = '/'
          }}
          className="w-full text-left px-4 py-3 text-slate-600 hover:text-red-600 font-medium transition-colors"
        >
          {t.dashboard.signOut}
        </button>
      </div>
    </aside>
  )
}
