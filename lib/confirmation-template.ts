import { toWhatsAppNumber } from './phone-dz'

// Customer-facing message: 100% Algerian Darija per sitedz-tone-dz.md.
export const DEFAULT_CONFIRMATION_TEMPLATE = `سلام {name}، معاك {boutique} 🌟
وصلتنا الكوموند تاعك: {product} بـ {amount} دج، ليفريزون لـ {wilaya}.
باش نأكدو الكوموند، جاوبنا هنا: أكد ✅ ولا ألغي ❌
يعطيك الصحة 🙏`

export interface TemplateVars {
  name: string
  boutique: string
  product: string
  amount: string
  wilaya: string
}

export function fillTemplate(template: string, vars: TemplateVars): string {
  return template.replace(/\{(name|boutique|product|amount|wilaya)\}/g, (_, key: keyof TemplateVars) => vars[key] ?? '')
}

/** phone: normalized `0XXXXXXXXX` form. Throws on non-normalized input. */
export function buildWhatsAppUrl(phone: string, message: string): string {
  if (!/^0[567]\d{8}$/.test(phone)) throw new Error(`buildWhatsAppUrl: phone must be normalized (got: ${phone})`)
  return `https://wa.me/${toWhatsAppNumber(phone)}?text=${encodeURIComponent(message)}`
}
