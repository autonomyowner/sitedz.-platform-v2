type GtagFn = (command: string, eventName: string, params?: Record<string, unknown>) => void;

export const GA_EVENTS = {
  SIGN_UP: 'sign_up',
  TRIAL_STARTED: 'trial_started',
  // Seller upgraded from trial to a paid (activated) plan. Mark as a conversion / key event in GA4.
  PLAN_ACTIVATED: 'plan_activated',
  BEGIN_CHECKOUT: 'begin_checkout',
  PURCHASE: 'purchase',
  VIEW_ITEM: 'view_item',
  ADD_TO_CART: 'add_to_cart',
} as const;

// gtag.js loads `afterInteractive`, but mount effects can run before it —
// retry briefly so events fired on first paint (e.g. begin_checkout) aren't dropped.
const RETRY_INTERVAL_MS = 250;
const MAX_RETRIES = 20; // ~5s

export function gaEvent(eventName: string, params?: Record<string, unknown>, attempt = 0) {
  if (typeof window === 'undefined') return;
  const gtag = (window as unknown as { gtag?: GtagFn }).gtag;
  if (gtag) {
    gtag('event', eventName, params);
    return;
  }
  if (attempt >= MAX_RETRIES) return;
  setTimeout(() => gaEvent(eventName, params, attempt + 1), RETRY_INTERVAL_MS);
}
