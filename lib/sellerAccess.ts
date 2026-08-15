export function sellerIsPaid(seller: { isActivated?: boolean }): boolean {
  return seller.isActivated === true
}

export function sellerHasAccess(seller: { isActivated?: boolean; trialEndsAt?: number }): boolean {
  if (seller.isActivated) return true
  if (seller.trialEndsAt && seller.trialEndsAt > Date.now()) return true
  return false
}

export function getTrialDaysLeft(seller: { trialEndsAt?: number }): number {
  if (!seller.trialEndsAt) return 0
  const ms = seller.trialEndsAt - Date.now()
  return Math.max(0, Math.ceil(ms / (24 * 60 * 60 * 1000)))
}

export function isTrialActive(seller: { isActivated?: boolean; trialEndsAt?: number }): boolean {
  return !seller.isActivated && !!seller.trialEndsAt && seller.trialEndsAt > Date.now()
}

// Activation lasts 1 year from the day the admin activated the seller.
export const ACTIVATION_DURATION_DAYS = 365
const DAY_MS = 24 * 60 * 60 * 1000
// Warn the seller (and flag in admin) when the year is within this many days of ending.
export const ACTIVATION_EXPIRY_WARNING_DAYS = 30
// Show the "you're activated" welcome banner only for this many days after activation.
export const ACTIVATION_WELCOME_DAYS = 7

// Timestamp (ms) when the 1-year activation ends, or null if not activated / unknown.
export function getActivationExpiry(seller: { isActivated?: boolean; activatedAt?: number }): number | null {
  if (!seller.isActivated || !seller.activatedAt) return null
  return seller.activatedAt + ACTIVATION_DURATION_DAYS * DAY_MS
}

// Whole days left on the activation year (0 if expired/unknown).
export function getActivationDaysLeft(seller: { isActivated?: boolean; activatedAt?: number }): number {
  const expiry = getActivationExpiry(seller)
  if (expiry === null) return 0
  return Math.max(0, Math.ceil((expiry - Date.now()) / DAY_MS))
}

// True while activated and still inside the year.
export function isActivationCurrent(seller: { isActivated?: boolean; activatedAt?: number }): boolean {
  const expiry = getActivationExpiry(seller)
  return expiry !== null && expiry > Date.now()
}

// True when activated and the year ends within the warning window.
export function isActivationExpiringSoon(seller: { isActivated?: boolean; activatedAt?: number }): boolean {
  if (!isActivationCurrent(seller)) return false
  return getActivationDaysLeft(seller) <= ACTIVATION_EXPIRY_WARNING_DAYS
}

// True only in the first few days after activation — for the one-time welcome banner.
export function isActivationRecent(seller: { isActivated?: boolean; activatedAt?: number }): boolean {
  if (!isActivationCurrent(seller) || !seller.activatedAt) return false
  return Date.now() - seller.activatedAt <= ACTIVATION_WELCOME_DAYS * DAY_MS
}
