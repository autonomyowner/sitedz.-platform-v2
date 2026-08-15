'use client'

import { useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Id } from '@/convex/_generated/dataModel'
import { useLanguage } from '@/lib/LanguageContext'
import { useState } from 'react'

interface DeliveryOrderActionsProps {
  orderId: Id<'orders'>
  deliveryTracking?: string
  deliveryProviderStatus?: string
  deliveryProvider?: string
  deliveryError?: string
  // Legacy fields for backward compat
  yalidineTracking?: string
  yalidineStatus?: string
  hasDeliverySettings: boolean
  providerLabel?: string
  confirmationStatus?: string
}

export default function DeliveryOrderActions({
  orderId,
  deliveryTracking,
  deliveryProviderStatus,
  deliveryProvider,
  deliveryError,
  yalidineTracking,
  yalidineStatus,
  hasDeliverySettings,
  providerLabel,
  confirmationStatus,
}: DeliveryOrderActionsProps) {
  const { t } = useLanguage()
  const submitToDelivery = useMutation(api.delivery.submitToDelivery)
  const [loading, setLoading] = useState(false)

  if (!hasDeliverySettings) return null

  // Use new fields with fallback to legacy
  const tracking = deliveryTracking || yalidineTracking
  const status = deliveryProviderStatus || yalidineStatus
  const label = providerLabel || (deliveryProvider ? deliveryProvider.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'Yalidine')

  const handleSubmit = async () => {
    setLoading(true)
    try {
      await submitToDelivery({ orderId })
    } catch (err) {
      console.error('Failed to submit to delivery:', err)
    }
    setLoading(false)
  }

  // Already submitted with tracking
  if (tracking) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700 font-medium">
          {t.dashboard.deliverySubmitted}
        </span>
        <span className="text-xs text-slate-500 font-mono">{tracking}</span>
      </div>
    )
  }

  // Submitting in progress
  if (status === 'submitting') {
    return (
      <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700 font-medium">
        {t.dashboard.submittingToDelivery}
      </span>
    )
  }

  // Failed - show retry
  if (status === 'failed') {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-700 font-medium">
            {t.dashboard.deliverySubmitFailed}
          </span>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="text-xs px-2 py-1 rounded-lg bg-[#0054A6] text-white hover:bg-[#0054A6]/90 disabled:opacity-50"
          >
            {t.dashboard.deliveryRetry}
          </button>
        </div>
        {deliveryError && (
          <p className="text-[11px] text-red-600 break-words max-w-[16rem]" dir="ltr">
            {deliveryError}
          </p>
        )}
      </div>
    )
  }

  // Default: show submit button
  return (
    <div className="flex flex-col gap-1">
      {(confirmationStatus === 'unconfirmed' || confirmationStatus === 'callback') && (
        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-md px-2 py-1 mb-1">
          ⚠️ {t.confirmations.unconfirmedWarning}
        </p>
      )}
      <button
        onClick={handleSubmit}
        disabled={loading}
        className="text-xs px-3 py-1.5 rounded-lg bg-[#0054A6] text-white hover:bg-[#0054A6]/90 disabled:opacity-50 font-medium transition-colors"
      >
        {loading ? t.dashboard.submittingToDelivery : `${t.dashboard.sendToDelivery} ${label}`}
      </button>
    </div>
  )
}
