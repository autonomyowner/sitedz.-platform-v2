// Pure helpers for per-size stock quantities on products.
// Invariant enforced by callers: when a product has sizeStock,
// product.stock === sumSizeStock(product.sizeStock).

export interface SizeStockEntry {
  size: string
  stock: number
}

export type DecrementResult =
  | { ok: true; entries: SizeStockEntry[]; total: number }
  | { ok: false; reason: 'missing_size' | 'insufficient' | 'invalid_quantity' }

export type ValidateResult = { ok: true } | { ok: false; error: string }

export function sumSizeStock(entries: SizeStockEntry[]): number {
  return entries.reduce((sum, e) => sum + e.stock, 0)
}

/**
 * Align sizeStock entries with a (possibly changed) sizes list.
 * Existing quantities are preserved, removed sizes dropped, new sizes start at 0.
 * Output follows the order of `sizes`.
 */
export function reconcileSizeStock(
  sizes: string[],
  existing: SizeStockEntry[] | undefined
): SizeStockEntry[] {
  const bySize = new Map((existing ?? []).map((e) => [e.size, e.stock]))
  return sizes.map((size) => ({ size, stock: bySize.get(size) ?? 0 }))
}

export function decrementSizeStock(
  entries: SizeStockEntry[],
  size: string,
  quantity: number
): DecrementResult {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { ok: false, reason: 'invalid_quantity' }
  }
  const entry = entries.find((e) => e.size === size)
  if (!entry) return { ok: false, reason: 'missing_size' }
  if (entry.stock < quantity) return { ok: false, reason: 'insufficient' }
  const next = entries.map((e) =>
    e.size === size ? { size: e.size, stock: e.stock - quantity } : e
  )
  return { ok: true, entries: next, total: sumSizeStock(next) }
}

/** Entries must cover exactly the declared sizes, once each, with non-negative integer stock. */
export function validateSizeStock(
  sizes: string[],
  entries: SizeStockEntry[]
): ValidateResult {
  const declared = new Set(sizes)
  const seen = new Set<string>()
  for (const e of entries) {
    if (!declared.has(e.size)) return { ok: false, error: `Unknown size: ${e.size}` }
    if (seen.has(e.size)) return { ok: false, error: `Duplicate size: ${e.size}` }
    seen.add(e.size)
    if (!Number.isInteger(e.stock) || e.stock < 0) {
      return { ok: false, error: `Invalid stock for size ${e.size}` }
    }
  }
  for (const size of declared) {
    if (!seen.has(size)) return { ok: false, error: `Missing stock entry for size: ${size}` }
  }
  return { ok: true }
}
