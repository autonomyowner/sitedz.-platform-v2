import { ANALYTICS } from '@/lib/brand';

// No hardcoded fallback: an unset pixel id must disable tracking, never
// silently fall back to another brand's pixel.
export const META_PIXEL_ID = ANALYTICS.metaPixelId;

/**
 * Resolve the effective list of Meta Pixel IDs for a storefront.
 * Merges the legacy single `metaPixelId` with the newer `metaPixelIds` array,
 * trims, drops empties, and dedupes. Single source of truth for pixel init.
 */
export function getPixelIds(storefront: {
  metaPixelId?: string;
  metaPixelIds?: string[];
}): string[] {
  const raw = [storefront.metaPixelId, ...(storefront.metaPixelIds ?? [])];
  const cleaned = raw
    .map((id) => (id ?? '').trim())
    .filter((id) => id.length > 0);
  return [...new Set(cleaned)];
}

/**
 * Generate a unique event ID for deduplication between Pixel and Conversions API.
 */
export function generateEventId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

type Fbq = (...args: unknown[]) => void;

// The pixel script loads `afterInteractive`, but mount effects can run before it —
// retry briefly so events fired on first paint (e.g. InitiateCheckout) aren't dropped.
const RETRY_INTERVAL_MS = 250;
const MAX_RETRIES = 20; // ~5s

function withFbq(fn: (fbq: Fbq) => void, attempt = 0) {
  if (typeof window === 'undefined') return;
  const fbq = (window as unknown as { fbq?: Fbq }).fbq;
  if (fbq) {
    fn(fbq);
    return;
  }
  if (attempt >= MAX_RETRIES) return;
  setTimeout(() => withFbq(fn, attempt + 1), RETRY_INTERVAL_MS);
}

/**
 * Track a Meta Pixel event (client-side).
 * Optionally accepts an eventId for deduplication with server-side CAPI.
 */
export function trackEvent(
  eventName: string,
  params?: Record<string, unknown>,
  eventId?: string
) {
  withFbq((fbq) => {
    if (eventId) {
      fbq('track', eventName, params, { eventID: eventId });
    } else {
      fbq('track', eventName, params);
    }
  });
}

/**
 * Track a custom (non-standard) Meta Pixel event via trackCustom.
 * Use for engagement signals (e.g. CTA scroll clicks) that must NOT count
 * toward standard funnel events like InitiateCheckout in Ads Manager.
 */
export function trackCustomEvent(
  eventName: string,
  params?: Record<string, unknown>
) {
  withFbq((fbq) => {
    fbq('trackCustom', eventName, params);
  });
}

/**
 * Normalize an Algerian phone number to international format for Meta matching
 * (e.g. "0550 12 34 56" → "213550123456"). Returns null if it doesn't look like a phone.
 */
export function normalizePhoneForMeta(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (/^0[567]\d{8}$/.test(digits)) return `213${digits.slice(1)}`;
  if (/^213[567]\d{8}$/.test(digits)) return digits;
  return digits.length >= 8 ? digits : null;
}

/**
 * Pass customer data to the pixel for advanced matching (the pixel hashes it
 * client-side before sending). On COD stores phone is the strongest match key —
 * call this right before tracking Purchase, once the customer has filled the form.
 */
export function setAdvancedMatching(
  pixelIds: string[],
  data: { phone?: string; fullName?: string }
) {
  const userData: Record<string, string> = {};
  if (data.phone) {
    const ph = normalizePhoneForMeta(data.phone);
    if (ph) userData.ph = ph;
  }
  if (data.fullName) {
    const parts = data.fullName.trim().toLowerCase().split(/\s+/);
    if (parts[0]) userData.fn = parts[0];
    if (parts.length > 1) userData.ln = parts.slice(1).join(' ');
  }
  if (Object.keys(userData).length === 0) return;
  withFbq((fbq) => {
    pixelIds.forEach((id) => fbq('init', id, userData));
  });
}

/**
 * Send an event to the server-side Conversions API for deduplication.
 */
export async function sendServerEvent(data: {
  eventName: string;
  eventId: string;
  sourceUrl: string;
  userData?: {
    email?: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
  };
  customData?: Record<string, unknown>;
}) {
  try {
    await fetch('/api/meta-conversions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  } catch {
    // Silent fail - don't block user experience for tracking
  }
}

// Standard event names
export const META_EVENTS = {
  PAGE_VIEW: 'PageView',
  VIEW_CONTENT: 'ViewContent',
  ADD_TO_CART: 'AddToCart',
  LEAD: 'Lead',
  COMPLETE_REGISTRATION: 'CompleteRegistration',
  INITIATE_CHECKOUT: 'InitiateCheckout',
  PURCHASE: 'Purchase',
} as const;
