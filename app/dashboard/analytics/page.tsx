'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useLanguage } from '@/lib/LanguageContext'
import { useCurrentSeller } from '@/hooks/useCurrentSeller'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import Card from '@/components/ui/Card'

type Period = 'month' | '30d' | 'year'

const computeRange = (period: Period) => {
  const end = Date.now() + 1 // exclusive upper bound; orders are never in the future
  const now = new Date()
  if (period === '30d') {
    return { rangeStart: end - 30 * 24 * 60 * 60 * 1000, rangeEnd: end }
  }
  if (period === 'year') {
    return { rangeStart: new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0).getTime(), rangeEnd: end }
  }
  return { rangeStart: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0).getTime(), rangeEnd: end }
}

export default function AnalyticsPage() {
  const router = useRouter()
  const { t, language } = useLanguage()
  const { seller, isLoading, isAuthenticated } = useCurrentSeller()

  const [period, setPeriod] = useState<Period>('month')
  // Stabilise the window so the query doesn't re-run on every render — it only
  // recomputes when the seller picks a different period.
  const range = useMemo(() => computeRange(period), [period])

  const stats = useQuery(api.stats.getDashboardStats, seller ? undefined : 'skip')
  const analytics = useQuery(
    api.stats.getAnalytics,
    seller ? { rangeStart: range.rangeStart, rangeEnd: range.rangeEnd } : 'skip'
  )
  const products = useQuery(api.products.getProducts, seller ? undefined : 'skip')

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      window.location.href = '/login'
    }
  }, [isLoading, isAuthenticated])

  if (isLoading || seller === undefined) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">{t.dashboard.loading}</div>
      </div>
    )
  }

  if (seller === null && isAuthenticated) {
    router.push('/onboarding')
    return null
  }

  const totalOrders = analytics?.totalOrders ?? 0
  const deliveredOrders = analytics?.deliveredOrders ?? 0
  const cancelledOrders = analytics?.cancelledOrders ?? 0
  const deliveryRate = totalOrders > 0 ? ((deliveredOrders / totalOrders) * 100).toFixed(1) : '0'
  const cancelRate = totalOrders > 0 ? ((cancelledOrders / totalOrders) * 100).toFixed(1) : '0'

  const totalRevenue = analytics?.totalRevenue ?? 0
  const avgOrderValue = analytics?.avgOrderValue ?? 0

  const topWilayas = analytics?.topWilayas ?? []
  const topProducts = analytics?.topProducts ?? []

  const ordersByStatus = analytics?.ordersByStatus ?? {
    pending: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  }

  const statusLabels: Record<string, string> = {
    pending: t.dashboard.pending,
    processing: t.dashboard.processing,
    shipped: t.dashboard.shipped,
    delivered: t.dashboard.delivered,
    cancelled: t.dashboard.cancelled,
  }

  const periodLabels: Record<Period, string> = {
    month: language === 'ar' ? 'هذا الشهر' : language === 'fr' ? 'Ce mois' : 'This month',
    '30d': language === 'ar' ? 'آخر 30 يوم' : language === 'fr' ? '30 derniers jours' : 'Last 30 days',
    year: language === 'ar' ? 'هذا العام' : language === 'fr' ? 'Cette année' : 'This year',
  }

  const truncatedNotice =
    language === 'ar'
      ? 'الفترة كبيرة — عرض أحدث الطلبات فقط في هذه الإحصائيات.'
      : language === 'fr'
      ? 'Période volumineuse — seules les commandes les plus récentes sont prises en compte.'
      : 'Large period — analytics reflect the most recent orders only.'

  const periods: Period[] = ['month', '30d', 'year']

  return (
    <DashboardLayout
      seller={seller}
      title={t.dashboard.analytics}
      subtitle={t.dashboard.trackPerformance}
    >
      <div className="space-y-4 lg:space-y-8">
        {/* Period selector */}
        <div className="flex items-center gap-2 flex-wrap">
          {periods.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 lg:px-4 py-1.5 lg:py-2 rounded-lg text-xs lg:text-sm font-medium transition-colors ${
                period === p
                  ? 'bg-[#0054A6] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {periodLabels[p]}
            </button>
          ))}
        </div>

        {analytics?.truncated && (
          <div className="p-3 lg:p-4 bg-[#F7941D]/10 border border-[#F7941D]/30 rounded-xl">
            <p className="text-xs lg:text-sm font-medium text-[#F7941D]">{truncatedNotice}</p>
          </div>
        )}

        {/* Key Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-6">
          <Card className="p-4 lg:p-6">
            <p className="text-xs lg:text-sm text-slate-500 mb-1">{t.dashboard.totalRevenue}</p>
            <p className="text-xl lg:text-3xl font-bold text-[#22B14C]" style={{ fontFamily: 'var(--font-outfit)' }}>
              {totalRevenue.toLocaleString()}
            </p>
            <p className="text-xs lg:text-sm text-slate-500">{t.dashboard.dzd}</p>
          </Card>
          <Card className="p-4 lg:p-6">
            <p className="text-xs lg:text-sm text-slate-500 mb-1">{t.dashboard.avgOrderValue}</p>
            <p className="text-xl lg:text-3xl font-bold text-[#0054A6]" style={{ fontFamily: 'var(--font-outfit)' }}>
              {avgOrderValue.toLocaleString()}
            </p>
            <p className="text-xs lg:text-sm text-slate-500">{t.dashboard.dzd}</p>
          </Card>
          <Card className="p-4 lg:p-6">
            <p className="text-xs lg:text-sm text-slate-500 mb-1">{t.dashboard.deliveryRate}</p>
            <p className="text-xl lg:text-3xl font-bold text-[#22B14C]" style={{ fontFamily: 'var(--font-outfit)' }}>
              {deliveryRate}%
            </p>
            <p className="text-xs lg:text-sm text-slate-500">{deliveredOrders} {t.dashboard.of} {totalOrders}</p>
          </Card>
          <Card className="p-4 lg:p-6">
            <p className="text-xs lg:text-sm text-slate-500 mb-1">{t.dashboard.cancelRate}</p>
            <p className="text-xl lg:text-3xl font-bold text-red-500" style={{ fontFamily: 'var(--font-outfit)' }}>
              {cancelRate}%
            </p>
            <p className="text-xs lg:text-sm text-slate-500">{cancelledOrders} {t.dashboard.cancelled}</p>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-8">
          {/* Order Status Breakdown */}
          <Card className="p-4 lg:p-6">
            <h3 className="text-base lg:text-lg font-bold text-[#0054A6] mb-4" style={{ fontFamily: 'var(--font-outfit)' }}>
              {t.dashboard.ordersByStatus}
            </h3>
            {totalOrders === 0 ? (
              <p className="text-slate-500 text-center py-8">{t.dashboard.noOrderData}</p>
            ) : (
              <div className="space-y-3 lg:space-y-4">
                {Object.entries(ordersByStatus).map(([status, count]) => {
                  const percentage = ((count / totalOrders) * 100).toFixed(0)
                  const colors: Record<string, string> = {
                    pending: 'bg-slate-400',
                    processing: 'bg-[#F7941D]',
                    shipped: 'bg-[#00AEEF]',
                    delivered: 'bg-[#22B14C]',
                    cancelled: 'bg-red-500',
                  }
                  return (
                    <div key={status}>
                      <div className="flex justify-between text-xs lg:text-sm mb-1">
                        <span className="text-slate-600">{statusLabels[status]}</span>
                        <span className="font-medium">{count} ({percentage}%)</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${colors[status]} transition-all`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          {/* Top Products */}
          <Card className="p-4 lg:p-6">
            <h3 className="text-base lg:text-lg font-bold text-[#0054A6] mb-4" style={{ fontFamily: 'var(--font-outfit)' }}>
              {t.dashboard.topProducts}
            </h3>
            {topProducts.length === 0 ? (
              <p className="text-slate-500 text-center py-8">{t.dashboard.noSalesData}</p>
            ) : (
              <div className="space-y-2 lg:space-y-3">
                {topProducts.map(([name, quantity], index) => (
                  <div key={name} className="flex items-center justify-between p-2 lg:p-3 bg-slate-50 rounded-xl">
                    <div className="flex items-center gap-2 lg:gap-3">
                      <span className="w-5 h-5 lg:w-6 lg:h-6 rounded-full bg-[#0054A6] text-white text-[10px] lg:text-xs flex items-center justify-center font-bold">
                        {index + 1}
                      </span>
                      <span className="font-medium text-slate-900 text-sm lg:text-base truncate max-w-[120px] lg:max-w-none">{name}</span>
                    </div>
                    <span className="text-[#0054A6] font-bold text-sm lg:text-base">{quantity} {t.dashboard.sold}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Top Wilayas */}
          <Card className="p-4 lg:p-6">
            <h3 className="text-base lg:text-lg font-bold text-[#0054A6] mb-4" style={{ fontFamily: 'var(--font-outfit)' }}>
              {t.dashboard.topWilayas}
            </h3>
            {topWilayas.length === 0 ? (
              <p className="text-slate-500 text-center py-8">{t.dashboard.noOrderData}</p>
            ) : (
              <div className="space-y-2 lg:space-y-3">
                {topWilayas.map(([wilaya, count], index) => (
                  <div key={wilaya} className="flex items-center justify-between p-2 lg:p-3 bg-slate-50 rounded-xl">
                    <div className="flex items-center gap-2 lg:gap-3">
                      <span className="w-5 h-5 lg:w-6 lg:h-6 rounded-full bg-[#F7941D] text-white text-[10px] lg:text-xs flex items-center justify-center font-bold">
                        {index + 1}
                      </span>
                      <span className="font-medium text-slate-900 text-sm lg:text-base">{wilaya}</span>
                    </div>
                    <span className="text-[#0054A6] font-bold text-sm lg:text-base">{count} {t.dashboard.ordersCount}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Quick Stats */}
          <Card className="p-4 lg:p-6">
            <h3 className="text-base lg:text-lg font-bold text-[#0054A6] mb-4" style={{ fontFamily: 'var(--font-outfit)' }}>
              {t.dashboard.quickStats}
            </h3>
            <div className="space-y-3 lg:space-y-4">
              <div className="flex justify-between items-center p-2 lg:p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-600 text-sm lg:text-base">{t.dashboard.ordersToday}</span>
                <span className="text-lg lg:text-xl font-bold text-[#0054A6]">{stats?.ordersToday || 0}</span>
              </div>
              <div className="flex justify-between items-center p-2 lg:p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-600 text-sm lg:text-base">{t.dashboard.pendingOrders}</span>
                <span className="text-lg lg:text-xl font-bold text-[#F7941D]">{stats?.pendingOrders || 0}</span>
              </div>
              <div className="flex justify-between items-center p-2 lg:p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-600 text-sm lg:text-base">{t.dashboard.monthlyRevenue}</span>
                <span className="text-lg lg:text-xl font-bold text-[#22B14C]">{(stats?.monthlyRevenue || 0).toLocaleString()} {t.dashboard.dzd}</span>
              </div>
              <div className="flex justify-between items-center p-2 lg:p-3 bg-slate-50 rounded-xl">
                <span className="text-slate-600 text-sm lg:text-base">{t.dashboard.totalProducts}</span>
                <span className="text-lg lg:text-xl font-bold text-slate-900">{products?.length || 0}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}
