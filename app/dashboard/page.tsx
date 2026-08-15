'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useLanguage } from '@/lib/LanguageContext'
import { useCurrentSeller } from '@/hooks/useCurrentSeller'
import { authClient } from '@/lib/auth-client'
import { sellerHasAccess, isTrialActive, getTrialDaysLeft, isActivationExpiringSoon, isActivationRecent, getActivationDaysLeft } from '@/lib/sellerAccess'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import StatsCards from '@/components/dashboard/StatsCards'
import PhoneNudgeBanner from '@/components/dashboard/PhoneNudgeBanner'
import OrdersTable from '@/components/dashboard/OrdersTable'
import ProductsList from '@/components/dashboard/ProductsList'

export default function DashboardPage() {
  const router = useRouter()
  const { t } = useLanguage()
  const { seller, session, isLoading, isAuthenticated } = useCurrentSeller()

  // Only query when we have a seller to avoid errors
  const stats = useQuery(api.stats.getDashboardStats, seller ? undefined : "skip")
  const orders = useQuery(api.orders.getRecentOrders, seller ? {} : "skip")
  const products = useQuery(api.products.getProducts, seller ? undefined : "skip")

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      window.location.href = '/login'
    }
  }, [isLoading, isAuthenticated])

  useEffect(() => {
    if (!isLoading && isAuthenticated && seller === null) {
      router.push('/onboarding')
    }
  }, [isLoading, isAuthenticated, seller, router])

  if (isLoading || seller === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">{t.dashboard.loading}</div>
      </div>
    )
  }

  if (seller === null) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Redirecting to onboarding...</div>
      </div>
    )
  }

  const handleSignOut = async () => {
    await authClient.signOut()
    window.location.href = '/'
  }

  const displayStats = stats || {
    ordersToday: 0,
    pendingOrders: 0,
    monthlyRevenue: 0,
    totalProducts: 0,
  }

  const planLabels: Record<string, string> = {
    basic: t.dashboard.basicPlan,
    plus: t.dashboard.plusPlan,
    gros: t.dashboard.grosPlan,
  }

  return (
    <DashboardLayout
      seller={seller}
      title={t.dashboard.title}
      subtitle={`${t.dashboard.welcomeBack}, ${seller?.name || session?.user?.name || 'Seller'}`}
      headerActions={
        <>
          {seller && (
            <span className="hidden sm:inline-flex px-3 lg:px-4 py-1.5 lg:py-2 bg-[#22B14C]/10 text-[#22B14C] rounded-lg text-xs lg:text-sm font-medium">
              {planLabels[seller.plan] || 'Active'}
            </span>
          )}
          <button
            onClick={handleSignOut}
            className="px-3 lg:px-4 py-1.5 lg:py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs lg:text-sm font-medium transition-colors"
          >
            Sign out
          </button>
        </>
      }
    >
      <div className="space-y-4 lg:space-y-8">
        {seller && isTrialActive(seller) && (
          <div className="p-3 lg:p-4 bg-[#00AEEF]/10 border border-[#00AEEF]/30 rounded-xl">
            <p className="text-sm lg:text-base font-bold text-[#00AEEF]">
              {t.trial.trialBanner.replace('{days}', String(getTrialDaysLeft(seller)))}
            </p>
          </div>
        )}
        {seller && isActivationExpiringSoon(seller) && (
          <div className="p-3 lg:p-4 bg-[#F7941D]/10 border border-[#F7941D]/30 rounded-xl">
            <p className="text-sm lg:text-base font-bold text-[#F7941D]">
              {t.trial.activatedExpiring.replace('{days}', String(getActivationDaysLeft(seller)))}
            </p>
          </div>
        )}
        {seller && !isActivationExpiringSoon(seller) && isActivationRecent(seller) && (
          <div className="p-3 lg:p-4 bg-[#22B14C]/10 border border-[#22B14C]/30 rounded-xl">
            <p className="text-sm lg:text-base font-bold text-[#22B14C]">
              {t.trial.activatedBanner.replace('{days}', String(getActivationDaysLeft(seller)))}
            </p>
          </div>
        )}
        {seller && !sellerHasAccess(seller) && (
          <a
            href="/dashboard/storefront"
            className="block p-3 lg:p-4 bg-[#F7941D]/10 border border-[#F7941D]/30 rounded-xl hover:bg-[#F7941D]/15 transition-colors"
          >
            <p className="text-sm lg:text-base font-bold text-[#F7941D]">
              {t.founderOffer.unlockBanner}
            </p>
          </a>
        )}
        {seller && <PhoneNudgeBanner hasPhone={!!seller.phone} />}
        <StatsCards stats={displayStats} />

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
          <button
            onClick={() => router.push('/dashboard/products')}
            className="p-3 lg:p-4 bg-white rounded-xl border-2 border-dashed border-slate-200 hover:border-[#0054A6] hover:bg-[#0054A6]/5 transition-all text-left"
          >
            <span
              className="text-base lg:text-lg font-bold text-[#0054A6] block"
              style={{ fontFamily: 'var(--font-outfit), sans-serif' }}
            >
              {t.dashboard.addProduct}
            </span>
            <span className="text-xs lg:text-sm text-slate-500">{t.dashboard.uploadInventory}</span>
          </button>
          <button
            onClick={() => router.push('/dashboard/orders')}
            className="p-3 lg:p-4 bg-white rounded-xl border-2 border-dashed border-slate-200 hover:border-[#F7941D] hover:bg-[#F7941D]/5 transition-all text-left"
          >
            <span
              className="text-base lg:text-lg font-bold text-[#F7941D] block"
              style={{ fontFamily: 'var(--font-outfit), sans-serif' }}
            >
              {t.dashboard.createOrder}
            </span>
            <span className="text-xs lg:text-sm text-slate-500">{t.dashboard.manualEntry}</span>
          </button>
          <button
            onClick={() => router.push('/dashboard/analytics')}
            className="p-3 lg:p-4 bg-white rounded-xl border-2 border-dashed border-slate-200 hover:border-[#00AEEF] hover:bg-[#00AEEF]/5 transition-all text-left sm:col-span-2 lg:col-span-1"
          >
            <span
              className="text-base lg:text-lg font-bold text-[#00AEEF] block"
              style={{ fontFamily: 'var(--font-outfit), sans-serif' }}
            >
              {t.dashboard.viewAnalytics}
            </span>
            <span className="text-xs lg:text-sm text-slate-500">{t.dashboard.salesPerformance}</span>
          </button>
        </div>

        <OrdersTable orders={orders || []} />
        <ProductsList products={products || []} />
      </div>
    </DashboardLayout>
  )
}
