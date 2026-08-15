'use client'

import { useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import AdminDashboardLayout from '@/components/admin/AdminDashboardLayout'
import { useAdminAuth } from '@/hooks/useAdminAuth'

export default function AdminReferralsPage() {
  const { isAdmin } = useAdminAuth()
  const [payingId, setPayingId] = useState<string | null>(null)

  const referrals = useQuery(api.admin.getAllReferrals, isAdmin ? {} : 'skip')
  const markPaid = useMutation(api.admin.markReferralPaid)
  const backfillCodes = useMutation(api.admin.backfillReferralCodes)

  const handleMarkPaid = async (referralId: Id<'referrals'>) => {
    if (!isAdmin) return
    setPayingId(referralId)
    try {
      await markPaid({ referralId })
    } catch (error) {
      console.error('Failed to mark as paid:', error)
    }
    setPayingId(null)
  }

  const handleBackfill = async () => {
    if (!isAdmin) return
    try {
      const result = await backfillCodes({})
      alert(`Generated referral codes for ${result.updated} sellers`)
    } catch (error) {
      console.error('Failed to backfill:', error)
    }
  }

  const statusColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-700'
      case 'activated':
        return 'bg-orange-100 text-orange-700'
      default:
        return 'bg-slate-100 text-slate-600'
    }
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse text-slate-400">Loading...</div>
      </div>
    )
  }

  const pendingPayments = referrals?.filter((r) => r.status === 'activated').length ?? 0
  const totalPaid = referrals?.filter((r) => r.status === 'paid').length ?? 0

  return (
    <AdminDashboardLayout
      title="Referral Program"
      subtitle="Track referrals and manage payouts"
      headerActions={
        <button
          onClick={handleBackfill}
          className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg text-sm hover:bg-slate-200 transition-colors"
        >
          Backfill Codes
        </button>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <p className="text-slate-500 text-sm mb-1">Total Referrals</p>
          <p className="text-3xl font-bold text-slate-900" style={{ fontFamily: 'var(--font-outfit)' }}>
            {referrals?.length ?? 0}
          </p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <p className="text-slate-500 text-sm mb-1">Pending Payouts</p>
          <p className="text-3xl font-bold text-[#F7941D]" style={{ fontFamily: 'var(--font-outfit)' }}>
            {pendingPayments} <span className="text-lg">({pendingPayments * 500} DA)</span>
          </p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <p className="text-slate-500 text-sm mb-1">Total Paid</p>
          <p className="text-3xl font-bold text-[#22B14C]" style={{ fontFamily: 'var(--font-outfit)' }}>
            {totalPaid} <span className="text-lg">({totalPaid * 500} DA)</span>
          </p>
        </div>
      </div>

      {/* Referrals Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="text-left px-6 py-4 text-slate-500 text-sm font-medium">Referrer</th>
                <th className="text-left px-6 py-4 text-slate-500 text-sm font-medium">Referred</th>
                <th className="text-left px-6 py-4 text-slate-500 text-sm font-medium">Status</th>
                <th className="text-left px-6 py-4 text-slate-500 text-sm font-medium">Reward</th>
                <th className="text-left px-6 py-4 text-slate-500 text-sm font-medium">Date</th>
                <th className="text-left px-6 py-4 text-slate-500 text-sm font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {referrals?.map((r) => (
                <tr key={r._id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <p className="text-slate-900 text-sm font-medium">{r.referrerName}</p>
                    <p className="text-slate-500 text-xs">{r.referrerEmail}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-slate-900 text-sm font-medium">{r.referredName}</p>
                    <p className="text-slate-500 text-xs">{r.referredEmail}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${statusColor(r.status)}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-900 text-sm">{r.referrerReward} DA</td>
                  <td className="px-6 py-4 text-slate-500 text-sm">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    {r.status === 'activated' && (
                      <button
                        onClick={() => handleMarkPaid(r._id)}
                        disabled={payingId === r._id}
                        className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-500 transition-colors disabled:opacity-50"
                      >
                        {payingId === r._id ? 'Paying...' : 'Mark Paid'}
                      </button>
                    )}
                    {r.status === 'paid' && r.paidAt && (
                      <span className="text-green-600 text-xs">
                        Paid {new Date(r.paidAt).toLocaleDateString()}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {(!referrals || referrals.length === 0) && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    No referrals yet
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
