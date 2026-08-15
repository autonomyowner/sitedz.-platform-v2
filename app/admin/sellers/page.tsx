'use client'

import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import AdminDashboardLayout from '@/components/admin/AdminDashboardLayout'
import { useAdminAuth } from '@/hooks/useAdminAuth'
import { getActivationExpiry, getActivationDaysLeft, isActivationExpiringSoon } from '@/lib/sellerAccess'

export default function AdminSellersPage() {
  const { isAdmin } = useAdminAuth()
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const sellers = useQuery(api.admin.getAllSellers, isAdmin ? {} : 'skip')

  // Surface callable leads first: has phone + not yet activated (hottest to call
  // for closing), then other sellers-with-phone, then sellers without a phone.
  // Stable within each group, preserving the query's original order.
  const leadRank = (s: { phone?: string; isActivated?: boolean }) =>
    s.phone ? (s.isActivated ? 1 : 0) : 2
  const sortedSellers = sellers
    ? sellers.map((s, i) => ({ s, i })).sort((a, b) => leadRank(a.s) - leadRank(b.s) || a.i - b.i).map(({ s }) => s)
    : sellers
  const updatePlan = useMutation(api.admin.updateSellerPlan)
  const deleteSeller = useMutation(api.admin.deleteSeller)
  const activateSeller = useMutation(api.admin.activateSeller)
  const backfillTrials = useMutation(api.admin.backfillTrials)

  const handleBackfillTrials = async () => {
    if (!isAdmin) return
    try {
      const result = await backfillTrials({})
      alert(`Backfilled ${result.updated} sellers with 14-day trials`)
    } catch (error) {
      console.error('Failed to backfill trials:', error)
    }
  }

  const getTrialStatus = (seller: { isActivated?: boolean; activatedAt?: number; trialEndsAt?: number }) => {
    if (seller.isActivated) {
      const daysLeft = getActivationDaysLeft(seller)
      // activatedAt missing (legacy) — can't compute the year, show plain Active
      if (!seller.activatedAt) return { label: 'Active', color: 'bg-green-100 text-green-700' }
      if (daysLeft <= 0) return { label: 'Year ended', color: 'bg-red-100 text-red-700' }
      if (isActivationExpiringSoon(seller)) return { label: `Active (${daysLeft}d)`, color: 'bg-orange-100 text-orange-700' }
      return { label: `Active (${daysLeft}d)`, color: 'bg-green-100 text-green-700' }
    }
    if (seller.trialEndsAt && seller.trialEndsAt > Date.now()) {
      const days = Math.ceil((seller.trialEndsAt - Date.now()) / (24 * 60 * 60 * 1000))
      return { label: `Trial (${days}d)`, color: 'bg-blue-100 text-blue-700' }
    }
    return { label: 'Expired', color: 'bg-red-100 text-red-700' }
  }

  const getActivationInfo = (seller: { isActivated?: boolean; activatedAt?: number }) => {
    if (!seller.isActivated || !seller.activatedAt) return null
    const expiry = getActivationExpiry(seller)
    return {
      activated: new Date(seller.activatedAt).toLocaleDateString(),
      expires: expiry ? new Date(expiry).toLocaleDateString() : '-',
      daysLeft: getActivationDaysLeft(seller),
      expiringSoon: isActivationExpiringSoon(seller),
    }
  }

  const handlePlanChange = async (sellerId: Id<'sellers'>, plan: 'basic' | 'plus' | 'gros') => {
    if (!isAdmin) return
    setUpdatingId(sellerId)
    try {
      await updatePlan({ sellerId, plan })
    } catch (error) {
      console.error('Failed to update plan:', error)
    }
    setUpdatingId(null)
  }

  const handleActivate = async (
    sellerId: Id<'sellers'>,
    currentStatus: boolean,
    email: string,
    phone?: string,
  ) => {
    if (!isAdmin) return
    setUpdatingId(sellerId)
    try {
      const nextStatus = !currentStatus
      await activateSeller({ sellerId, isActivated: nextStatus })

      if (nextStatus) {
        const eventId = `purchase-${sellerId}`
        fetch('/api/meta-conversions/purchase', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventId,
            email,
            phone,
            value: 6000,
            currency: 'DZD',
            sellerId,
          }),
        }).catch(() => {})
      }
    } catch (error) {
      console.error('Failed to toggle activation:', error)
    }
    setUpdatingId(null)
  }

  const handleDelete = async (sellerId: Id<'sellers'>, name: string) => {
    if (!isAdmin) return
    if (confirm(`Delete seller "${name}" and all their data? This cannot be undone.`)) {
      try {
        await deleteSeller({ sellerId })
      } catch (error) {
        console.error('Failed to delete seller:', error)
      }
    }
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    )
  }

  return (
    <AdminDashboardLayout
      title="Manage Sellers"
      subtitle={`${sellers?.length || 0} registered sellers`}
      headerActions={
        <button
          onClick={handleBackfillTrials}
          className="px-4 py-2 bg-[#0054A6] text-white rounded-lg text-sm font-medium hover:bg-[#003d7a] transition-colors"
        >
          Backfill Trials
        </button>
      }
    >
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        {sellers?.length === 0 ? (
          <div className="p-12 text-center text-slate-400">No sellers registered yet</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Phone</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Plan</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">1-Year Plan</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Joined</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedSellers?.map((seller) => (
                  <tr key={seller._id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <span className="font-medium text-slate-900">{seller.name}</span>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{seller.email}</td>
                    <td className="px-6 py-4 text-slate-600">
                      {seller.phone ? (
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">{seller.phone}</span>
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                            Lead
                          </span>
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <select
                        value={seller.plan}
                        onChange={(e) => handlePlanChange(seller._id, e.target.value as 'basic' | 'plus' | 'gros')}
                        disabled={updatingId === seller._id}
                        className="px-3 py-1.5 rounded-lg bg-white text-slate-900 border border-slate-300 focus:outline-none focus:border-[#0054A6] disabled:opacity-50"
                      >
                        <option value="basic">Basic</option>
                        <option value="plus">Plus</option>
                        <option value="gros">Gros</option>
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      {(() => {
                        const status = getTrialStatus(seller)
                        return (
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.color}`}>
                            {status.label}
                          </span>
                        )
                      })()}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {(() => {
                        const info = getActivationInfo(seller)
                        if (!info) return <span className="text-slate-400">—</span>
                        return (
                          <div className={info.expiringSoon ? 'text-orange-600' : 'text-slate-600'}>
                            <div className="font-medium">
                              {info.daysLeft > 0 ? `${info.daysLeft} days left` : 'Year ended'}
                            </div>
                            <div className="text-xs text-slate-400">
                              {info.activated} → {info.expires}
                            </div>
                          </div>
                        )
                      })()}
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-sm">
                      {new Date(seller.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleActivate(seller._id, !!seller.isActivated, seller.email, seller.phone)}
                          disabled={updatingId === seller._id}
                          className={`px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50 ${
                            seller.isActivated
                              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              : 'bg-green-600 text-white hover:bg-green-700'
                          }`}
                        >
                          {seller.isActivated ? 'Deactivate' : 'Activate'}
                        </button>
                        <button
                          onClick={() => handleDelete(seller._id, seller.name)}
                          className="px-3 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-sm font-medium"
                        >
                          Delete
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
    </AdminDashboardLayout>
  )
}
