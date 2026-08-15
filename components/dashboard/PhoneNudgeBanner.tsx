'use client'

import { useState, useEffect } from 'react'
import { useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useLanguage } from '@/lib/LanguageContext'

const DISMISS_KEY = 'sitedz-phone-nudge-dismissed'

/**
 * Soft, dismissible nudge asking sellers without a phone number to add one.
 * Captures inline (no redirect to Settings) and disappears once a phone is set.
 * Dismissal is persisted to localStorage and never reappears until cleared.
 */
export default function PhoneNudgeBanner({ hasPhone }: { hasPhone: boolean }) {
  const { t, dir } = useLanguage()
  const updateProfile = useMutation(api.sellers.updateSellerProfile)

  const [dismissed, setDismissed] = useState(true) // assume dismissed until storage is read (avoids flash)
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setDismissed(localStorage.getItem(DISMISS_KEY) === '1')
  }, [])

  if (hasPhone || dismissed) return null

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1')
    setDismissed(true)
  }

  const handleSave = async () => {
    const value = phone.trim()
    if (!value || saving) return
    setSaving(true)
    try {
      await updateProfile({ phone: value })
      // Banner unmounts once `hasPhone` flips true via the seller query.
    } catch (err) {
      console.error('Failed to save phone:', err)
      setSaving(false)
    }
  }

  return (
    <div
      dir={dir}
      className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 lg:p-4 bg-[#22B14C]/10 border border-[#22B14C]/30 rounded-xl"
    >
      <p className="flex-1 text-sm lg:text-base font-bold text-[#22B14C]">
        {t.dashboard.phoneNudgeText}
      </p>
      <div className="flex items-center gap-2">
        <input
          type="tel"
          inputMode="numeric"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSave() }}
          placeholder={t.dashboard.phoneNudgePlaceholder}
          className="w-40 px-3 py-2 rounded-lg border-2 border-[#22B14C]/30 bg-white text-slate-900 placeholder:text-slate-400 text-sm focus:border-[#22B14C] focus:outline-none"
        />
        <button
          onClick={handleSave}
          disabled={saving || !phone.trim()}
          className="px-4 py-2 rounded-lg bg-[#22B14C] text-white text-sm font-semibold hover:bg-[#1c9540] disabled:opacity-50 transition-colors whitespace-nowrap"
        >
          {saving ? '...' : t.dashboard.phoneNudgeSave}
        </button>
        <button
          onClick={handleDismiss}
          aria-label="Dismiss"
          className="p-2 text-[#22B14C]/70 hover:text-[#22B14C] transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M4.3 4.3a1 1 0 011.4 0L10 8.6l4.3-4.3a1 1 0 111.4 1.4L11.4 10l4.3 4.3a1 1 0 01-1.4 1.4L10 11.4l-4.3 4.3a1 1 0 01-1.4-1.4L8.6 10 4.3 5.7a1 1 0 010-1.4z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
    </div>
  )
}
