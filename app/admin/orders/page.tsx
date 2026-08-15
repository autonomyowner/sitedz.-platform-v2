'use client'

import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import AdminDashboardLayout from '@/components/admin/AdminDashboardLayout'
import { useAdminAuth } from '@/hooks/useAdminAuth'

type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'

export default function AdminOrdersPage() {
  const { isAdmin } = useAdminAuth()
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<OrderStatus | 'all'>('all')

  const orders = useQuery(api.admin.getAllOrders, isAdmin ? {} : 'skip')
  const sellers = useQuery(api.admin.getAllSellers, isAdmin ? {} : 'skip')
  const updateStatus = useMutation(api.admin.adminUpdateOrderStatus)
  const deleteOrder = useMutation(api.admin.deleteOrder)

  const handleStatusChange = async (orderId: Id<'orders'>, status: OrderStatus) => {
    if (!isAdmin) return
    setUpdatingId(orderId)
    try {
      await updateStatus({ orderId, status })
    } catch (error) {
      console.error('Failed to update status:', error)
    }
    setUpdatingId(null)
  }

  const handleDelete = async (orderId: Id<'orders'>, orderNumber: string) => {
    if (!isAdmin) return
    if (confirm(`Delete order "${orderNumber}"?`)) {
      try {
        await deleteOrder({ orderId })
      } catch (error) {
        console.error('Failed to delete order:', error)
      }
    }
  }

  const getSellerName = (sellerId: Id<'sellers'>) => {
    return sellers?.find((s) => s._id === sellerId)?.name || 'Unknown'
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    )
  }

  const filteredOrders = orders?.filter((o) => filterStatus === 'all' || o.status === filterStatus) || []
  const statusOptions: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']

  return (
    <AdminDashboardLayout title="All Orders" subtitle={`${orders?.length || 0} total orders`}>
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-slate-600 mr-2">Filter:</span>
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filterStatus === 'all' ? 'bg-[#0054A6] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All ({orders?.length || 0})
          </button>
          {statusOptions.map((status) => {
            const count = orders?.filter((o) => o.status === status).length || 0
            return (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                  filterStatus === status ? 'bg-[#0054A6] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status} ({count})
              </button>
            )
          })}
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center text-slate-400">No orders found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Order #</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Seller</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Wilaya</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <span className="font-medium text-[#0054A6]">{order.orderNumber}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{getSellerName(order.sellerId)}</td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-slate-900">{order.customerName}</p>
                        <p className="text-sm text-slate-500">{order.productName}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{order.wilaya}</td>
                    <td className="px-6 py-4 text-slate-900 font-medium">{order.amount.toLocaleString()} DZD</td>
                    <td className="px-6 py-4">
                      <select
                        value={order.status}
                        onChange={(e) => handleStatusChange(order._id, e.target.value as OrderStatus)}
                        disabled={updatingId === order._id}
                        className="px-3 py-1.5 rounded-lg bg-white text-slate-900 border border-slate-300 focus:outline-none focus:border-[#0054A6] disabled:opacity-50"
                      >
                        {statusOptions.map((status) => (
                          <option key={status} value={status}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleDelete(order._id, order.orderNumber)}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminDashboardLayout>
  )
}
