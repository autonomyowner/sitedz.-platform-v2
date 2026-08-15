'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { usePaginatedQuery, useQuery, useMutation, useConvex } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { useLanguage } from '@/lib/LanguageContext'
import { useCurrentSeller } from '@/hooks/useCurrentSeller'
import DashboardLayout from '@/components/dashboard/DashboardLayout'
import DeliveryOrderActions from '@/components/dashboard/DeliveryOrderActions'
import OrderImportModal from '@/components/dashboard/OrderImportModal'
import Badge from '@/components/ui/Badge'
import { buildOrdersCsv } from '@/lib/orders-csv'

type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'

const PAGE_SIZE = 25

const monthKeyOf = (timestamp: number) => {
  const d = new Date(timestamp)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

// Local-time [start, end) millisecond bounds for a "YYYY-MM" month key.
const monthBoundsOf = (key: string) => {
  const [year, month] = key.split('-').map(Number)
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0).getTime()
  const end = new Date(year, month, 1, 0, 0, 0, 0).getTime()
  return { start, end }
}

// Month keys from the seller's signup month up to the current month, newest
// first — generated from the account age, never by scanning orders.
const buildMonthKeys = (fromTs: number | undefined) => {
  const keys: string[] = []
  const cursor = new Date()
  cursor.setDate(1)
  cursor.setHours(0, 0, 0, 0)

  const floor = new Date(fromTs ?? cursor.getTime())
  floor.setDate(1)
  floor.setHours(0, 0, 0, 0)
  const floorMs = Math.min(floor.getTime(), cursor.getTime())

  // Cap iterations defensively in case `createdAt` is ever bogus.
  for (let i = 0; i < 60 && cursor.getTime() >= floorMs; i++) {
    keys.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`)
    cursor.setMonth(cursor.getMonth() - 1)
  }
  return keys
}

export default function OrdersPage() {
  const router = useRouter()
  const { t, language } = useLanguage()
  const { seller, isLoading, isAuthenticated } = useCurrentSeller()

  const [filterStatus, setFilterStatus] = useState<OrderStatus | 'all'>('all')
  const [filterMonth, setFilterMonth] = useState<string>(() => monthKeyOf(Date.now()))
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null)
  const [deletingOrder, setDeletingOrder] = useState<string | null>(null)
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null)
  const [showImport, setShowImport] = useState(false)
  const [exporting, setExporting] = useState(false)

  const convex = useConvex()

  const isAllMonths = filterMonth === 'all'
  const bounds = isAllMonths ? null : monthBoundsOf(filterMonth)

  // Paginated list — status + month filtering happens server-side via indexes.
  const {
    results: orders,
    status: pageStatus,
    loadMore,
  } = usePaginatedQuery(
    api.orders.listOrders,
    seller
      ? {
          status: filterStatus === 'all' ? undefined : filterStatus,
          monthStart: bounds?.start,
          monthEnd: bounds?.end,
        }
      : 'skip',
    { initialNumItems: PAGE_SIZE }
  )

  // Per-status counts for the filter tabs — only for a specific month (bounded).
  const counts = useQuery(
    api.orders.getOrdersCounts,
    seller && bounds ? { monthStart: bounds.start, monthEnd: bounds.end } : 'skip'
  )

  const updateOrderStatus = useMutation(api.orders.updateOrderStatus)
  const deleteOrder = useMutation(api.orders.deleteOrder)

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

  const monthKeys = buildMonthKeys(seller?.createdAt)

  const monthLocale = language === 'ar' ? 'ar-DZ' : language === 'fr' ? 'fr-FR' : 'en-US'
  const monthLabel = (key: string) => {
    const [year, month] = key.split('-').map(Number)
    return new Date(year, month - 1, 1).toLocaleDateString(monthLocale, { month: 'long', year: 'numeric' })
  }

  const loadMoreLabel = language === 'ar' ? 'تحميل المزيد' : language === 'fr' ? 'Charger plus' : 'Load more'

  const getStatusVariant = (status: OrderStatus) => {
    switch (status) {
      case 'delivered': return 'success'
      case 'shipped': return 'info'
      case 'processing': return 'warning'
      case 'pending': return 'default'
      case 'cancelled': return 'error'
      default: return 'default'
    }
  }

  const getStatusLabel = (status: OrderStatus) => {
    const labels: Record<string, string> = {
      pending: t.dashboard.pending,
      processing: t.dashboard.processing,
      shipped: t.dashboard.shipped,
      delivered: t.dashboard.delivered,
      cancelled: t.dashboard.cancelled,
    }
    return labels[status] || status
  }

  const handleStatusChange = async (orderId: Id<'orders'>, newStatus: OrderStatus) => {
    setUpdatingOrder(orderId)
    try {
      await updateOrderStatus({ orderId, status: newStatus })
    } catch (error) {
      console.error('Failed to update order:', error)
    }
    setUpdatingOrder(null)
  }

  const handleDeleteOrder = async (orderId: Id<'orders'>) => {
    if (!window.confirm(t.dashboard.delete + '?')) return
    setDeletingOrder(orderId)
    try {
      await deleteOrder({ orderId })
    } catch (error) {
      console.error('Failed to delete order:', error)
    }
    setDeletingOrder(null)
  }

  const handleExport = async () => {
    if (exporting) return
    setExporting(true)
    try {
      const rows = await convex.query(
        api.orders.listOrdersForExport,
        bounds ? { monthStart: bounds.start, monthEnd: bounds.end } : {}
      )
      const csv = buildOrdersCsv(rows, language)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `orders-${isAllMonths ? 'all' : filterMonth}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Failed to export orders:', error)
    }
    setExporting(false)
  }

  const exportLabel = language === 'ar' ? 'تصدير' : language === 'fr' ? 'Exporter' : 'Export'
  const importLabel = language === 'ar' ? 'استيراد' : language === 'fr' ? 'Importer' : 'Import'

  const statusOptions: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']

  const isLoadingFirstPage = pageStatus === 'LoadingFirstPage'
  const isEmpty = !isLoadingFirstPage && orders.length === 0

  return (
    <DashboardLayout
      seller={seller}
      title={t.dashboard.orders}
      subtitle={t.dashboard.manageOrders}
    >
      <div className="space-y-4 lg:space-y-6">
        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 lg:p-4 space-y-2">
          {/* Month selector + import/export */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <select
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="w-full sm:w-auto px-2 lg:px-3 py-1.5 lg:py-2 rounded-lg text-xs lg:text-sm font-medium border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/20"
            >
              {monthKeys.map(key => (
                <option key={key} value={key}>{monthLabel(key)}</option>
              ))}
              <option value="all">{t.dashboard.all}</option>
            </select>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowImport(true)}
                className="px-3 py-1.5 lg:py-2 rounded-lg text-xs lg:text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
              >
                ↑ {importLabel}
              </button>
              <button
                onClick={handleExport}
                disabled={exporting}
                className="px-3 py-1.5 lg:py-2 rounded-lg text-xs lg:text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                ↓ {exporting ? t.dashboard.loading : exportLabel}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs lg:text-sm font-medium text-slate-600 mr-1 lg:mr-2">{t.dashboard.filter}:</span>
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-2 lg:px-4 py-1.5 lg:py-2 rounded-lg text-xs lg:text-sm font-medium transition-colors ${
                filterStatus === 'all'
                  ? 'bg-[#0054A6] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {t.dashboard.all}{counts ? ` (${counts.all})` : ''}
            </button>
            {statusOptions.map(status => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-2 lg:px-4 py-1.5 lg:py-2 rounded-lg text-xs lg:text-sm font-medium transition-colors ${
                  filterStatus === status
                    ? 'bg-[#0054A6] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {getStatusLabel(status)}{counts ? ` (${counts[status]})` : ''}
              </button>
            ))}
          </div>
        </div>

        {/* Orders Table - Desktop */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden hidden lg:block">
          {isLoadingFirstPage ? (
            <div className="p-8 lg:p-12 text-center text-slate-400 animate-pulse">{t.dashboard.loading}</div>
          ) : isEmpty ? (
            <div className="p-8 lg:p-12 text-center">
              <p className="text-slate-500 mb-4">{t.dashboard.noOrders}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{t.dashboard.orderId}</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{t.dashboard.customer}</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{t.dashboard.wilaya}</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{t.dashboard.product}</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{t.dashboard.qty}</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{t.dashboard.amount}</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{t.dashboard.status}</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{t.dashboard.delivery}</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">{t.dashboard.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => (
                    <tr key={order._id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <span className="font-medium text-[#0054A6]">{order.orderNumber}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-slate-900">{order.customerName}</p>
                          {order.customerPhone && (
                            <p className="text-sm text-slate-500">{order.customerPhone}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        <div>
                          <span>{order.wilaya}</span>
                          {order.commune && (
                            <p className="text-xs text-slate-400">{order.commune}</p>
                          )}
                          {order.deliveryType && (
                            <p className="text-xs text-slate-400">
                              {order.deliveryType === 'home' ? t.dashboard.homeDelivery : t.dashboard.officeDelivery}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        <div>
                          <span>{order.productName}</span>
                          {(order.selectedSize || order.selectedColor) && (
                            <p className="text-xs text-slate-400">
                              {[order.selectedSize, order.selectedColor].filter(Boolean).join(' / ')}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-slate-600">{order.quantity}</td>
                      <td className="px-6 py-4">
                        <span className="font-medium text-slate-900">
                          {order.amount.toLocaleString()} {t.dashboard.dzd}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={getStatusVariant(order.status)}>
                          {getStatusLabel(order.status)}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <DeliveryOrderActions
                          orderId={order._id}
                          deliveryTracking={order.deliveryTracking}
                          deliveryProviderStatus={order.deliveryProviderStatus}
                          deliveryProvider={order.deliveryProvider}
                          deliveryError={order.deliveryError}
                          yalidineTracking={order.yalidineTracking}
                          yalidineStatus={order.yalidineStatus}
                          hasDeliverySettings={!!seller?.deliverySettings?.isEnabled}
                          confirmationStatus={order.confirmationStatus}
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <select
                            value={order.status}
                            onChange={(e) => handleStatusChange(order._id, e.target.value as OrderStatus)}
                            disabled={updatingOrder === order._id}
                            className="px-2 py-1.5 rounded-lg text-sm border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/20 disabled:opacity-50"
                          >
                            {statusOptions.map(s => (
                              <option key={s} value={s}>{getStatusLabel(s)}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => handleDeleteOrder(order._id)}
                            disabled={deletingOrder === order._id}
                            className="px-2 py-1.5 rounded-lg text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors disabled:opacity-50"
                          >
                            {t.dashboard.delete}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Orders Cards - Mobile */}
        <div className="lg:hidden space-y-2">
          {isLoadingFirstPage ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 animate-pulse">
              {t.dashboard.loading}
            </div>
          ) : isEmpty ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
              <p className="text-slate-500 mb-4">{t.dashboard.noOrders}</p>
            </div>
          ) : (
            orders.map((order) => {
              const isExpanded = expandedOrder === order._id
              return (
                <div key={order._id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  {/* Collapsed summary row — tap to expand */}
                  <button
                    onClick={() => setExpandedOrder(isExpanded ? null : order._id)}
                    className="w-full px-3 py-2.5 text-start"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-[#0054A6] text-sm shrink-0">{order.orderNumber}</span>
                        <span className="text-sm text-slate-900 truncate">{order.customerName}</span>
                      </div>
                      <Badge variant={getStatusVariant(order.status)}>
                        {getStatusLabel(order.status)}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <span className="text-xs text-slate-500 truncate">
                        <span className="font-semibold text-slate-700">
                          {order.amount.toLocaleString()} {t.dashboard.dzd}
                        </span>
                        {' · '}{order.wilaya}
                      </span>
                      <svg
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </button>

                  {/* Expanded details */}
                  {isExpanded && (
                    <div className="px-3 pb-3 pt-2.5 border-t border-slate-100 space-y-2 text-sm">
                      {order.customerPhone && (
                        <a href={`tel:${order.customerPhone}`} className="block text-[#0054A6] font-medium">
                          {order.customerPhone}
                        </a>
                      )}
                      <div>
                        <span className="text-slate-500">{t.dashboard.product}:</span>
                        <span className="ml-1 text-slate-900">{order.productName}</span>
                        {(order.selectedSize || order.selectedColor) && (
                          <span className="ml-1 text-xs text-slate-400">
                            ({[order.selectedSize, order.selectedColor].filter(Boolean).join(' / ')})
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {t.dashboard.qty}: {order.quantity}
                        {order.commune ? ` · ${order.commune}` : ''}
                        {order.deliveryType
                          ? ` · ${order.deliveryType === 'home' ? t.dashboard.homeDelivery : t.dashboard.officeDelivery}`
                          : ''}
                      </div>
                      {/* Delivery Actions */}
                      {seller?.deliverySettings?.isEnabled && (
                        <DeliveryOrderActions
                          orderId={order._id}
                          deliveryTracking={order.deliveryTracking}
                          deliveryProviderStatus={order.deliveryProviderStatus}
                          deliveryProvider={order.deliveryProvider}
                          deliveryError={order.deliveryError}
                          yalidineTracking={order.yalidineTracking}
                          yalidineStatus={order.yalidineStatus}
                          hasDeliverySettings={!!seller?.deliverySettings?.isEnabled}
                          confirmationStatus={order.confirmationStatus}
                        />
                      )}
                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                        <select
                          value={order.status}
                          onChange={(e) => handleStatusChange(order._id, e.target.value as OrderStatus)}
                          disabled={updatingOrder === order._id}
                          className="flex-1 px-2 py-1.5 rounded-lg text-xs border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0054A6]/20 disabled:opacity-50"
                        >
                          {statusOptions.map(s => (
                            <option key={s} value={s}>{getStatusLabel(s)}</option>
                          ))}
                        </select>
                        <button
                          onClick={() => handleDeleteOrder(order._id)}
                          disabled={deletingOrder === order._id}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 transition-colors disabled:opacity-50"
                        >
                          {t.dashboard.delete}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* Load more */}
        {!isLoadingFirstPage && (pageStatus === 'CanLoadMore' || pageStatus === 'LoadingMore') && (
          <div className="flex justify-center">
            <button
              onClick={() => loadMore(PAGE_SIZE)}
              disabled={pageStatus === 'LoadingMore'}
              className="px-5 py-2.5 rounded-xl text-sm font-medium bg-white border border-slate-200 text-[#0054A6] hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              {pageStatus === 'LoadingMore' ? t.dashboard.loading : loadMoreLabel}
            </button>
          </div>
        )}
      </div>

      {showImport && <OrderImportModal onClose={() => setShowImport(false)} />}
    </DashboardLayout>
  )
}
