'use client'

import Link from 'next/link'
import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import AdminDashboardLayout from '@/components/admin/AdminDashboardLayout'
import { useAdminAuth } from '@/hooks/useAdminAuth'

export default function AdminDashboard() {
  const { isAdmin } = useAdminAuth()

  const stats = useQuery(api.admin.getAdminStats, isAdmin ? {} : 'skip')

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    )
  }

  return (
    <AdminDashboardLayout title="Admin Dashboard" subtitle="Platform overview and management">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 lg:gap-6 mb-8">
        <div className="rounded-2xl p-6 bg-white border border-slate-200">
          <p className="text-sm text-slate-500 mb-1">Total Sellers</p>
          <p className="text-3xl font-bold text-slate-900" style={{ fontFamily: 'var(--font-outfit)' }}>
            {stats?.totalSellers || 0}
          </p>
        </div>
        <div className="rounded-2xl p-6 bg-white border border-slate-200">
          <p className="text-sm text-slate-500 mb-1">Storefronts</p>
          <p className="text-3xl font-bold text-[#0054A6]" style={{ fontFamily: 'var(--font-outfit)' }}>
            {stats?.totalStorefronts || 0}
          </p>
          <p className="text-sm text-slate-500">{stats?.publishedStorefronts || 0} published</p>
        </div>
        <div className="rounded-2xl p-6 bg-white border border-slate-200">
          <p className="text-sm text-slate-500 mb-1">Total Orders</p>
          <p className="text-3xl font-bold text-[#0054A6]" style={{ fontFamily: 'var(--font-outfit)' }}>
            {stats?.totalOrders || 0}
          </p>
        </div>
        <div className="rounded-2xl p-6 bg-white border border-slate-200">
          <p className="text-sm text-slate-500 mb-1">Total Products</p>
          <p className="text-3xl font-bold text-[#F7941D]" style={{ fontFamily: 'var(--font-outfit)' }}>
            {stats?.totalProducts || 0}
          </p>
        </div>
        <div className="rounded-2xl p-6 bg-white border border-slate-200">
          <p className="text-sm text-slate-500 mb-1">Total Revenue</p>
          <p className="text-3xl font-bold text-[#22B14C]" style={{ fontFamily: 'var(--font-outfit)' }}>
            {(stats?.totalRevenue || 0).toLocaleString()}
          </p>
          <p className="text-sm text-slate-500">DZD</p>
        </div>
      </div>

      {/* Plan Distribution */}
      <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
        <div className="rounded-2xl p-6 bg-white border border-slate-200">
          <h3 className="text-lg font-bold text-[#0054A6] mb-4" style={{ fontFamily: 'var(--font-outfit)' }}>
            Sellers by Plan
          </h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-600">Basic</span>
              <span className="text-xl font-bold text-slate-900">{stats?.planCounts?.basic || 0}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-600">Plus</span>
              <span className="text-xl font-bold text-[#0054A6]">{stats?.planCounts?.plus || 0}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
              <span className="text-slate-600">Gros</span>
              <span className="text-xl font-bold text-[#F7941D]">{stats?.planCounts?.gros || 0}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl p-6 bg-white border border-slate-200">
          <h3 className="text-lg font-bold text-[#0054A6] mb-4" style={{ fontFamily: 'var(--font-outfit)' }}>
            Quick Actions
          </h3>
          <div className="space-y-3">
            <Link href="/admin/sellers" className="block w-full px-4 py-3 rounded-xl text-slate-600 hover:text-[#0054A6] hover:bg-slate-100 font-medium text-left transition-colors">
              Manage Sellers
            </Link>
            <Link href="/admin/storefronts" className="block w-full px-4 py-3 rounded-xl text-slate-600 hover:text-[#0054A6] hover:bg-slate-100 font-medium text-left transition-colors">
              View Storefronts ({stats?.publishedStorefronts || 0} live)
            </Link>
            <Link href="/admin/orders" className="block w-full px-4 py-3 rounded-xl text-slate-600 hover:text-[#0054A6] hover:bg-slate-100 font-medium text-left transition-colors">
              View All Orders ({stats?.pendingOrders || 0} pending)
            </Link>
            <Link href="/admin/products" className="block w-full px-4 py-3 rounded-xl text-slate-600 hover:text-[#0054A6] hover:bg-slate-100 font-medium text-left transition-colors">
              View All Products
            </Link>
            <Link href="/" className="block w-full px-4 py-3 rounded-xl text-slate-600 hover:text-[#0054A6] hover:bg-slate-100 font-medium text-left transition-colors">
              View Live Site
            </Link>
          </div>
        </div>
      </div>
    </AdminDashboardLayout>
  )
}
