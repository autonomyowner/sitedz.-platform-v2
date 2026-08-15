'use client'

import { useQuery } from 'convex/react'
import { api } from '@/convex/_generated/api'
import AdminDashboardLayout from '@/components/admin/AdminDashboardLayout'
import { useAdminAuth } from '@/hooks/useAdminAuth'

export default function AdminStorefronts() {
  const { isAdmin } = useAdminAuth()

  const storefronts = useQuery(api.admin.getAllStorefronts, isAdmin ? {} : 'skip')

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    )
  }

  return (
    <AdminDashboardLayout title="Storefronts" subtitle={`${storefronts?.length || 0} total storefronts`}>
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-6 mb-8">
        <div className="rounded-2xl p-6 bg-white border border-slate-200">
          <p className="text-sm text-slate-500 mb-1">Total Storefronts</p>
          <p className="text-3xl font-bold text-slate-900" style={{ fontFamily: 'var(--font-outfit)' }}>
            {storefronts?.length || 0}
          </p>
        </div>
        <div className="rounded-2xl p-6 bg-white border border-slate-200">
          <p className="text-sm text-slate-500 mb-1">Published</p>
          <p className="text-3xl font-bold text-[#22B14C]" style={{ fontFamily: 'var(--font-outfit)' }}>
            {storefronts?.filter((s) => s.isPublished).length || 0}
          </p>
        </div>
        <div className="rounded-2xl p-6 bg-white border border-slate-200">
          <p className="text-sm text-slate-500 mb-1">Draft</p>
          <p className="text-3xl font-bold text-[#F7941D]" style={{ fontFamily: 'var(--font-outfit)' }}>
            {storefronts?.filter((s) => !s.isPublished).length || 0}
          </p>
        </div>
      </div>

      {/* Storefronts Table */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Storefront</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Seller</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Status</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Created</th>
                <th className="text-left px-6 py-4 text-sm font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {storefronts?.map((storefront) => (
                <tr key={storefront._id} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-slate-900 font-medium">{storefront.boutiqueName}</p>
                      <p className="text-sm text-slate-500">/{storefront.slug}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-slate-900">{storefront.sellerName}</p>
                      <p className="text-sm text-slate-500">{storefront.sellerEmail}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                        storefront.isPublished
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {storefront.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-600">
                    {new Date(storefront.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <a
                      href={`/${storefront.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        storefront.isPublished
                          ? 'bg-[#0054A6] text-white hover:bg-[#004490]'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                      onClick={(e) => {
                        if (!storefront.isPublished) {
                          e.preventDefault()
                        }
                      }}
                    >
                      Visit Store
                    </a>
                  </td>
                </tr>
              ))}
              {(!storefronts || storefronts.length === 0) && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                    No storefronts found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminDashboardLayout>
  )
}
