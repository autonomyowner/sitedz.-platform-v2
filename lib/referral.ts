// Referral code capture/apply helpers.
// Flow: /offer?ref=CODE (or /signup?ref=CODE) stores the code in localStorage,
// then onboarding applies it via api.referrals.applyReferralCode right after
// the seller record is created.

const REF_STORAGE_KEY = 'sitedz-ref'

export function captureReferralCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = new URLSearchParams(window.location.search).get('ref')
    if (!raw) return null
    const code = raw.toUpperCase().trim()
    if (!/^[A-Z0-9]{6}$/.test(code)) return null
    localStorage.setItem(REF_STORAGE_KEY, code)
    return code
  } catch {
    return null
  }
}

export function getStoredReferralCode(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const code = localStorage.getItem(REF_STORAGE_KEY)
    return code && /^[A-Z0-9]{6}$/.test(code) ? code : null
  } catch {
    return null
  }
}

export function clearStoredReferralCode(): void {
  try {
    localStorage.removeItem(REF_STORAGE_KEY)
  } catch {
    // ignore
  }
}
