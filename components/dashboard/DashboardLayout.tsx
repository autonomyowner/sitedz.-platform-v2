'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Doc } from '@/convex/_generated/dataModel'
import { useLanguage } from '@/lib/LanguageContext'
import { localText } from '@/lib/translations'
import { authClient } from '@/lib/auth-client'
import LanguageToggle from '@/components/ui/LanguageToggle'
import { useActivationConversion } from '@/hooks/useActivationConversion'
import {
  HomeIcon,
  ReceiptIcon,
  CheckmarkDoneCircleIcon,
  CubeIcon,
  DocumentTextIcon,
  StorefrontIcon,
  CarIcon,
  FileTrayStackedIcon,
  StatsChartIcon,
  SettingsIcon,
  ConstructIcon,
  ChatbubblesIcon,
  MicIcon,
  ImageIcon,
  PaperPlaneIcon,
  LogOutIcon,
} from '@/components/dashboard/NavIcons'

interface DashboardLayoutProps {
  seller: Doc<'sellers'> | null | undefined
  children: React.ReactNode
  title: string
  subtitle?: string
  headerActions?: React.ReactNode
}

export default function DashboardLayout({
  seller,
  children,
  title,
  subtitle,
  headerActions,
}: DashboardLayoutProps) {
  const pathname = usePathname()
  const { t, language } = useLanguage()
  // Fire the GA4 `plan_activated` conversion once when a seller becomes activated (paid upgrade).
  useActivationConversion(seller)
  const unconfirmedCount = useQuery(api.confirmations.getUnconfirmedCount) ?? 0
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const toolsRoutes = ['/dashboard/chatbot', '/dashboard/voice-studio', '/dashboard/image-studio', '/dashboard/telegram']
  const isOnToolsRoute = toolsRoutes.some((r) => pathname?.startsWith(r))
  const [toolsOpen, setToolsOpen] = useState(isOnToolsRoute)

  useEffect(() => {
    if (isOnToolsRoute) setToolsOpen(true)
  }, [isOnToolsRoute])

  // Close sidebar when route changes on mobile
  useEffect(() => {
    setSidebarOpen(false)
  }, [pathname])

  // Close sidebar when clicking outside on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const navItems: { label: string; href: string; icon: typeof HomeIcon; badge?: number }[] = [
    { label: t.dashboard.dashboardNav, href: '/dashboard', icon: HomeIcon },
    { label: t.dashboard.ordersNav, href: '/dashboard/orders', icon: ReceiptIcon },
    { label: t.confirmations.nav, href: '/dashboard/confirmations', icon: CheckmarkDoneCircleIcon, badge: unconfirmedCount },
    { label: t.dashboard.productsNav, href: '/dashboard/products', icon: CubeIcon },
    { label: t.landingPages?.nav || 'Landing Pages', href: '/dashboard/landing-pages', icon: DocumentTextIcon },
    { label: t.dashboard.storefrontNav, href: '/dashboard/storefront', icon: StorefrontIcon },
    { label: localText(language, { ar: 'أسعار التوصيل', en: 'Delivery Pricing', fr: 'Tarifs livraison' }), href: '/dashboard/delivery', icon: CarIcon },
    { label: t.dashboard.inventoryNav, href: '/dashboard/inventory', icon: FileTrayStackedIcon },
    { label: t.dashboard.analyticsNav, href: '/dashboard/analytics', icon: StatsChartIcon },
    { label: t.dashboard.settingsNav, href: '/dashboard/settings', icon: SettingsIcon },
  ]

  const toolItems = [
    { label: t.chatbot.aiAssistant, href: '/dashboard/chatbot', icon: ChatbubblesIcon },
    { label: t.voiceStudio?.nav || 'Voice Studio', href: '/dashboard/voice-studio', icon: MicIcon },
    { label: (t as unknown as Record<string, Record<string, string>>).imageStudio?.nav || 'Image Studio', href: '/dashboard/image-studio', icon: ImageIcon },
    { label: t.telegram.telegramNav, href: '/dashboard/telegram', icon: PaperPlaneIcon },
  ]
  const toolsLabel = localText(language, { ar: 'الأدوات', en: 'Tools', fr: 'Outils' })

  const planLabels: Record<string, string> = {
    basic: t.dashboard.basicPlan,
    plus: t.dashboard.plusPlan,
    gros: t.dashboard.grosPlan,
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-screen w-64 bg-white border-r border-slate-200 z-50 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="h-16 lg:h-20 flex items-center justify-between px-4 lg:px-6 border-b border-slate-100">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="SiteDZ"
              width={40}
              height={40}
              className="h-8 lg:h-10 w-8 lg:w-10 rounded-full object-cover"
            />
            <span
              className="text-xl lg:text-2xl font-bold text-[#0054A6]"
              style={{ fontFamily: 'var(--font-outfit), sans-serif' }}
            >
              SiteDZ
            </span>
          </Link>
          {/* Close button on mobile */}
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 text-slate-500 hover:text-slate-700"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-3 lg:p-4 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
          <ul className="space-y-1">
            {navItems.slice(0, 6).map((item) => {
              const isActive = pathname === item.href
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 px-3 lg:px-4 py-2.5 lg:py-3 rounded-xl font-medium transition-all text-sm lg:text-base ${
                      isActive
                        ? 'bg-[#0054A6] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#0054A6]'
                    }`}
                  >
                    <item.icon size={20} />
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

            {/* Tools dropdown */}
            <li>
              <button
                onClick={() => setToolsOpen((v) => !v)}
                className={`w-full flex items-center justify-between px-3 lg:px-4 py-2.5 lg:py-3 rounded-xl font-medium transition-all text-sm lg:text-base ${
                  isOnToolsRoute
                    ? 'bg-blue-50 text-[#0054A6]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0054A6]'
                }`}
                aria-expanded={toolsOpen}
              >
                <span className="flex items-center gap-3">
                  <ConstructIcon size={20} />
                  {toolsLabel}
                </span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ transform: toolsOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s' }}>
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              {toolsOpen && (
                <ul className="mt-1 ms-3 ps-3 border-s-2 border-slate-100 space-y-1">
                  {toolItems.map((item) => {
                    const isActive = pathname?.startsWith(item.href)
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all ${
                            isActive
                              ? 'bg-[#0054A6] text-white font-medium'
                              : 'text-slate-600 hover:bg-slate-100 hover:text-[#0054A6]'
                          }`}
                        >
                          <item.icon size={16} />
                          {item.label}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>

            {navItems.slice(6).map((item) => {
              const isActive = pathname === item.href
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 px-3 lg:px-4 py-2.5 lg:py-3 rounded-xl font-medium transition-all text-sm lg:text-base ${
                      isActive
                        ? 'bg-[#0054A6] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#0054A6]'
                    }`}
                  >
                    <item.icon size={20} />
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
        <div className="absolute bottom-0 left-0 right-0 p-3 lg:p-4 border-t border-slate-100 bg-white">
          <div className="flex items-center justify-between mb-2 lg:mb-3 px-3 lg:px-4">
            <LanguageToggle />
          </div>
          <div className="px-3 lg:px-4 py-2 lg:py-3">
            <p className="font-medium text-slate-900 text-sm lg:text-base truncate" style={{ fontFamily: 'var(--font-outfit), sans-serif' }}>
              {seller?.name || t.dashboard.loading}
            </p>
            <p className="text-xs lg:text-sm text-slate-500">
              {seller ? planLabels[seller.plan] : '...'}
            </p>
          </div>
          <button
            onClick={async () => {
              await authClient.signOut()
              window.location.href = '/'
            }}
            className="w-full flex items-center gap-3 px-3 lg:px-4 py-2 lg:py-3 text-slate-600 hover:text-red-600 font-medium transition-colors text-sm lg:text-base"
          >
            <LogOutIcon size={20} />
            {t.dashboard.signOut}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-64 min-h-screen">
        {/* Header */}
        <header className="h-14 lg:h-20 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            {/* Mobile menu button */}
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-[#0054A6] hover:bg-slate-100 rounded-lg"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <h1
                className="text-lg lg:text-2xl font-bold text-[#0054A6]"
                style={{ fontFamily: 'var(--font-outfit), sans-serif' }}
              >
                {title}
              </h1>
              {subtitle && (
                <p className="text-slate-500 text-xs lg:text-sm hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-4">
            {headerActions}
            <LanguageToggle />
          </div>
        </header>

        {/* Page Content */}
        <div className="p-4 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  )
}
