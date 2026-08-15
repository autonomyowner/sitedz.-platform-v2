// CSV helpers for the orders dashboard: export current orders to an
// Excel/Sheets-friendly file, and map an uploaded leads sheet onto the fields
// `bulkCreateOrders` expects. Pure TS (no Node/browser APIs) so it can be unit
// tested and imported anywhere on the client.
import Papa from 'papaparse'
import type { Language } from './translations'

type Loc = { ar: string; en: string; fr: string }
const pick = (l: Loc, lang: Language) => l[lang] ?? l.en

// ----------------------------- Export -----------------------------

// Minimal shape we read off an order document for export. Kept loose on purpose
// so the Convex `Doc<"orders">` (with all its optional fields) satisfies it.
export type ExportableOrder = {
  orderNumber: string
  createdAt: number
  customerName: string
  customerPhone?: string
  wilaya: string
  commune?: string
  deliveryType?: 'office' | 'home'
  deliveryAddress?: string
  productName: string
  quantity: number
  selectedSize?: string
  selectedColor?: string
  amount: number
  deliveryFee?: number
  status: string
  confirmationStatus?: string
  deliveryProvider?: string
  deliveryTracking?: string
}

type ExportColumn = {
  header: Loc
  get: (o: ExportableOrder) => string | number
}

const EXPORT_COLUMNS: ExportColumn[] = [
  { header: { ar: 'رقم الطلب', en: 'Order #', fr: 'N° commande' }, get: (o) => o.orderNumber },
  {
    header: { ar: 'التاريخ', en: 'Date', fr: 'Date' },
    // ISO date (YYYY-MM-DD) — unambiguous and sorts correctly in any locale.
    get: (o) => new Date(o.createdAt).toISOString().slice(0, 10),
  },
  { header: { ar: 'الزبون', en: 'Customer', fr: 'Client' }, get: (o) => o.customerName },
  { header: { ar: 'الهاتف', en: 'Phone', fr: 'Téléphone' }, get: (o) => o.customerPhone ?? '' },
  { header: { ar: 'الولاية', en: 'Wilaya', fr: 'Wilaya' }, get: (o) => o.wilaya },
  { header: { ar: 'البلدية', en: 'Commune', fr: 'Commune' }, get: (o) => o.commune ?? '' },
  {
    header: { ar: 'نوع التوصيل', en: 'Delivery type', fr: 'Type livraison' },
    get: (o) => o.deliveryType ?? '',
  },
  { header: { ar: 'العنوان', en: 'Address', fr: 'Adresse' }, get: (o) => o.deliveryAddress ?? '' },
  { header: { ar: 'المنتج', en: 'Product', fr: 'Produit' }, get: (o) => o.productName },
  { header: { ar: 'الكمية', en: 'Qty', fr: 'Qté' }, get: (o) => o.quantity },
  { header: { ar: 'المقاس', en: 'Size', fr: 'Taille' }, get: (o) => o.selectedSize ?? '' },
  { header: { ar: 'اللون', en: 'Color', fr: 'Couleur' }, get: (o) => o.selectedColor ?? '' },
  { header: { ar: 'المبلغ', en: 'Amount', fr: 'Montant' }, get: (o) => o.amount },
  { header: { ar: 'سعر التوصيل', en: 'Delivery fee', fr: 'Frais livraison' }, get: (o) => o.deliveryFee ?? '' },
  { header: { ar: 'الحالة', en: 'Status', fr: 'Statut' }, get: (o) => o.status },
  {
    header: { ar: 'حالة التأكيد', en: 'Confirmation', fr: 'Confirmation' },
    get: (o) => o.confirmationStatus ?? '',
  },
  { header: { ar: 'شركة التوصيل', en: 'Carrier', fr: 'Transporteur' }, get: (o) => o.deliveryProvider ?? '' },
  { header: { ar: 'رقم التتبع', en: 'Tracking', fr: 'Suivi' }, get: (o) => o.deliveryTracking ?? '' },
]

/**
 * Build an Excel/Sheets-friendly CSV string. Prepends a UTF-8 BOM so Excel
 * renders Arabic correctly instead of mojibake.
 */
export function buildOrdersCsv(orders: ExportableOrder[], language: Language): string {
  const headers = EXPORT_COLUMNS.map((c) => pick(c.header, language))
  const rows = orders.map((o) => EXPORT_COLUMNS.map((c) => c.get(o)))
  const csv = Papa.unparse({ fields: headers, data: rows })
  return '﻿' + csv
}

// ----------------------------- Import -----------------------------

// Target fields a row maps onto. `productId` is chosen once for the whole
// batch in the UI, so it is not part of the per-row mapping.
export type ImportField =
  | 'customerName'
  | 'customerPhone'
  | 'wilaya'
  | 'commune'
  | 'deliveryAddress'
  | 'quantity'
  | 'amount'

export type ImportFieldDef = {
  key: ImportField
  label: Loc
  required: boolean
  // Lowercased header fragments we auto-match against (covers ar/en/fr + common sheet headers).
  aliases: string[]
}

export const IMPORT_FIELDS: ImportFieldDef[] = [
  {
    key: 'customerName',
    label: { ar: 'اسم الزبون', en: 'Customer name', fr: 'Nom client' },
    required: true,
    aliases: ['name', 'nom', 'client', 'customer', 'الاسم', 'اسم', 'الزبون'],
  },
  {
    key: 'customerPhone',
    label: { ar: 'الهاتف', en: 'Phone', fr: 'Téléphone' },
    required: true,
    aliases: ['phone', 'tel', 'téléphone', 'telephone', 'mobile', 'gsm', 'numero', 'numéro', 'هاتف', 'رقم', 'تليفون'],
  },
  {
    key: 'wilaya',
    label: { ar: 'الولاية', en: 'Wilaya', fr: 'Wilaya' },
    required: true,
    aliases: ['wilaya', 'willaya', 'state', 'province', 'ولاية', 'الولاية'],
  },
  {
    key: 'commune',
    label: { ar: 'البلدية', en: 'Commune', fr: 'Commune' },
    required: false,
    aliases: ['commune', 'baladiya', 'city', 'ville', 'بلدية', 'البلدية', 'مدينة'],
  },
  {
    key: 'deliveryAddress',
    label: { ar: 'العنوان', en: 'Address', fr: 'Adresse' },
    required: false,
    aliases: ['address', 'adresse', 'addr', 'عنوان', 'العنوان'],
  },
  {
    key: 'quantity',
    label: { ar: 'الكمية', en: 'Quantity', fr: 'Quantité' },
    required: false,
    aliases: ['qty', 'quantity', 'quantité', 'quantite', 'كمية', 'الكمية', 'عدد'],
  },
  {
    key: 'amount',
    label: { ar: 'السعر / المبلغ', en: 'Price / Amount', fr: 'Prix / Montant' },
    required: false,
    aliases: ['amount', 'price', 'prix', 'montant', 'total', 'سعر', 'المبلغ', 'الثمن', 'مبلغ'],
  },
]

export const importFieldLabel = (key: ImportField, language: Language) =>
  pick(IMPORT_FIELDS.find((f) => f.key === key)!.label, language)

/**
 * Best-effort initial mapping: for each target field pick the first CSV header
 * whose lowercased text contains one of the field's aliases. Returns a
 * field→header map (header empty string = unmapped).
 */
export function autoDetectMapping(headers: string[]): Record<ImportField, string> {
  const used = new Set<string>()
  const map = {} as Record<ImportField, string>
  for (const field of IMPORT_FIELDS) {
    const match = headers.find((h) => {
      if (used.has(h)) return false
      const hl = h.toLowerCase().trim()
      return field.aliases.some((a) => hl.includes(a))
    })
    map[field.key] = match ?? ''
    if (match) used.add(match)
  }
  return map
}

export type ParsedRow = Record<string, string>

export type MappedOrderRow = {
  customerName: string
  customerPhone?: string
  wilaya: string
  commune?: string
  deliveryAddress?: string
  quantity?: number
  amount?: number
}

/** A parsed row is importable only if it has the required text fields. */
export function isRowValid(row: ParsedRow, mapping: Record<ImportField, string>): boolean {
  const name = mapping.customerName ? (row[mapping.customerName] ?? '').trim() : ''
  const wilaya = mapping.wilaya ? (row[mapping.wilaya] ?? '').trim() : ''
  return name.length > 0 && wilaya.length > 0
}

/** Apply the column mapping to a parsed row, coercing quantity/amount to numbers. */
export function mapRow(row: ParsedRow, mapping: Record<ImportField, string>): MappedOrderRow {
  const val = (field: ImportField) => {
    const col = mapping[field]
    return col ? (row[col] ?? '').trim() : ''
  }
  const num = (s: string) => {
    const n = Number(s.replace(/[^\d.]/g, ''))
    return Number.isFinite(n) && n > 0 ? n : undefined
  }
  const phone = val('customerPhone')
  const commune = val('commune')
  const address = val('deliveryAddress')
  return {
    customerName: val('customerName'),
    customerPhone: phone || undefined,
    wilaya: val('wilaya'),
    commune: commune || undefined,
    deliveryAddress: address || undefined,
    quantity: num(val('quantity')),
    amount: num(val('amount')),
  }
}

/** Parse a CSV file's text into headers + row objects (keyed by header). */
export function parseCsv(text: string): { headers: string[]; rows: ParsedRow[] } {
  const result = Papa.parse<ParsedRow>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  })
  const headers = (result.meta.fields ?? []).filter((h) => h.length > 0)
  return { headers, rows: result.data }
}
