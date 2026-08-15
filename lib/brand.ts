/**
 * Single source of truth for SiteDZ brand + business identity.
 *
 * This file exists so a rebrand, a phone-number change, or a new payment
 * account is a ONE-FILE edit instead of a hunt across ~114 files.
 *
 * ─────────────────────────────────────────────────────────────────────────
 * ⚠️  REVIEW EVERY VALUE MARKED `INHERITED` BEFORE GOING LIVE.
 *     Those were carried over from the ma5zani codebase this was forked
 *     from. Some are genuinely shared (same owner, same phone); others
 *     MUST be replaced or the two brands will pollute each other's data.
 * ─────────────────────────────────────────────────────────────────────────
 */

export const BRAND = {
  /** Display name. Kept in Latin across ar/en/fr — no Arabic transliteration. */
  name: 'SiteDZ',

  /** Lowercase identifier: R2 bucket, worker name, storage-key prefix. */
  slug: 'sitedz',

  domain: 'sitedz.com',
  url: 'https://www.sitedz.com',

  tagline: {
    ar: 'حلول التوصيل للتجارة الإلكترونية في الجزائر',
    en: 'E-commerce & delivery solutions for Algeria',
    fr: 'Solutions e-commerce et livraison pour l’Algérie',
  },
} as const;

export const CONTACT = {
  /** INHERITED from ma5zani — confirm this is the SiteDZ support line. */
  whatsapp: '213697339450',
  whatsappDisplay: '0697339450',

  /** INHERITED from ma5zani — second support line. */
  phoneSecondary: '+213550174640',

  /** Requires the sitedz.com domain to be verified in Resend before it sends. */
  supportEmail: 'contact@sitedz.com',
  ordersEmail: 'orders@sitedz.com',

  /** Create a NEW bot with @BotFather — do not reuse the ma5zani bot token. */
  telegramBot: 'sitedzBot',
} as const;

export const PAYMENT = {
  /**
   * INHERITED from ma5zani. Replace if SiteDZ collects to a different account,
   * otherwise SiteDZ revenue lands in the ma5zani account.
   */
  baridimob: '00799999002465940317',
} as const;

export const ANALYTICS = {
  /**
   * MUST be a NEW pixel. Reusing ma5zani's pixel would merge the two brands'
   * audiences and corrupt both ad accounts' optimization data.
   * Set NEXT_PUBLIC_META_PIXEL_ID; empty string disables the pixel entirely.
   */
  metaPixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID || '',
} as const;

/** Brand palette — see tailwind.config.ts for the Tailwind token names. */
export const COLORS = {
  deepBlue: '#0054A6',
  brightBlue: '#00AEEF',
  orange: '#F7941D',
  green: '#22B14C',
} as const;
