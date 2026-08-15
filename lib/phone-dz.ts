// Algerian mobile phone helpers. Pure TS — imported by both Convex functions
// and client components, so no Node/browser APIs here.

/** Normalize any user-entered Algerian mobile to `0XXXXXXXXX`, or null if invalid. */
export function normalizeDzPhone(raw: string): string | null {
  if (!raw) return null
  let s = raw.replace(/[\s.\-()]/g, '')
  if (s.startsWith('+213')) s = '0' + s.slice(4)
  else if (s.startsWith('00213')) s = '0' + s.slice(5)
  else if (s.startsWith('213') && s.length === 12) s = '0' + s.slice(3)
  return /^0[567]\d{8}$/.test(s) ? s : null
}

export function isValidDzMobile(raw: string): boolean {
  return normalizeDzPhone(raw) !== null
}

/** `0551234567` → `213551234567` (wa.me format). Input must already be normalized. */
export function toWhatsAppNumber(normalized: string): string {
  return '213' + normalized.slice(1)
}
