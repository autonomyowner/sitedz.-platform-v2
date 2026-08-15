import { useEffect } from 'react'
import { Doc } from '@/convex/_generated/dataModel'
import { gaEvent, GA_EVENTS } from '@/lib/analytics'

// Listed monthly plan prices (DZD) — used as the GA4 conversion `value`.
const PLAN_VALUE: Record<string, number> = {
  basic: 1000,
  plus: 3900,
  gros: 7900,
}

/**
 * Fires a single GA4 `plan_activated` conversion when a seller becomes activated
 * (i.e. upgrades from trial to a paid plan).
 *
 * Activation happens server-side (admin flips `isActivated` after WhatsApp payment
 * proof), so there is no in-browser "upgrade" click to hook. Instead we detect the
 * activated state the next time the seller loads the dashboard and fire once, deduped
 * via localStorage keyed by seller id so reloads/route changes don't double-count.
 */
export function useActivationConversion(seller: Doc<'sellers'> | null | undefined) {
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!seller || !seller.isActivated) return

    const key = `sitedz-ga-activation-${seller._id}`

    let alreadyFired = false
    try {
      alreadyFired = !!localStorage.getItem(key)
    } catch {
      // localStorage unavailable (private mode) — fall through and fire once per mount.
    }
    if (alreadyFired) return

    gaEvent(GA_EVENTS.PLAN_ACTIVATED, {
      method: 'activation',
      plan: seller.plan,
      value: PLAN_VALUE[seller.plan],
      currency: 'DZD',
    })

    try {
      localStorage.setItem(key, String(seller.activatedAt ?? ''))
    } catch {
      // Ignore — best effort dedupe.
    }
  }, [seller?._id, seller?.isActivated, seller?.plan, seller?.activatedAt])
}
