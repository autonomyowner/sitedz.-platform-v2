import { describe, it, expect } from 'vitest'
import {
  sumSizeStock,
  reconcileSizeStock,
  decrementSizeStock,
  validateSizeStock,
  type SizeStockEntry,
} from '../lib/size-stock'

const entries: SizeStockEntry[] = [
  { size: 'S', stock: 20 },
  { size: 'M', stock: 10 },
  { size: 'L', stock: 20 },
]

describe('sumSizeStock', () => {
  it('sums all quantities', () => {
    expect(sumSizeStock(entries)).toBe(50)
  })
  it('empty array → 0', () => {
    expect(sumSizeStock([])).toBe(0)
  })
})

describe('reconcileSizeStock', () => {
  it('keeps existing quantities, in sizes order', () => {
    const out = reconcileSizeStock(['M', 'S'], entries)
    expect(out).toEqual([
      { size: 'M', stock: 10 },
      { size: 'S', stock: 20 },
    ])
  })
  it('new sizes start at 0', () => {
    const out = reconcileSizeStock(['S', 'M', 'L', 'XL'], entries)
    expect(out).toEqual([...entries, { size: 'XL', stock: 0 }])
  })
  it('removed sizes are dropped', () => {
    const out = reconcileSizeStock(['M'], entries)
    expect(out).toEqual([{ size: 'M', stock: 10 }])
  })
  it('no prior entries → all sizes at 0', () => {
    expect(reconcileSizeStock(['S', 'M'], undefined)).toEqual([
      { size: 'S', stock: 0 },
      { size: 'M', stock: 0 },
    ])
  })
})

describe('decrementSizeStock', () => {
  it('decrements the matching size and returns new total', () => {
    const r = decrementSizeStock(entries, 'M', 3)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.entries).toEqual([
        { size: 'S', stock: 20 },
        { size: 'M', stock: 7 },
        { size: 'L', stock: 20 },
      ])
      expect(r.total).toBe(47)
    }
  })
  it('exact-to-zero succeeds', () => {
    const r = decrementSizeStock(entries, 'M', 10)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.entries.find((e) => e.size === 'M')?.stock).toBe(0)
      expect(r.total).toBe(40)
    }
  })
  it('insufficient stock for the size → error even if total would cover it', () => {
    const r = decrementSizeStock(entries, 'M', 11)
    expect(r).toEqual({ ok: false, reason: 'insufficient' })
  })
  it('unknown size → missing_size', () => {
    const r = decrementSizeStock(entries, 'XXL', 1)
    expect(r).toEqual({ ok: false, reason: 'missing_size' })
  })
  it('does not mutate the input', () => {
    const before = JSON.parse(JSON.stringify(entries))
    decrementSizeStock(entries, 'S', 5)
    expect(entries).toEqual(before)
  })
  it('quantity must be a positive integer', () => {
    expect(decrementSizeStock(entries, 'S', 0)).toEqual({ ok: false, reason: 'invalid_quantity' })
    expect(decrementSizeStock(entries, 'S', -1)).toEqual({ ok: false, reason: 'invalid_quantity' })
    expect(decrementSizeStock(entries, 'S', 1.5)).toEqual({ ok: false, reason: 'invalid_quantity' })
  })
})

describe('validateSizeStock', () => {
  it('valid entries matching sizes → ok', () => {
    expect(validateSizeStock(['S', 'M', 'L'], entries)).toEqual({ ok: true })
  })
  it('entry for a size not in sizes → error', () => {
    expect(validateSizeStock(['S', 'M'], entries).ok).toBe(false)
  })
  it('missing entry for a declared size → error', () => {
    expect(validateSizeStock(['S', 'M', 'L', 'XL'], entries).ok).toBe(false)
  })
  it('negative quantity → error', () => {
    expect(validateSizeStock(['S'], [{ size: 'S', stock: -1 }]).ok).toBe(false)
  })
  it('non-integer quantity → error', () => {
    expect(validateSizeStock(['S'], [{ size: 'S', stock: 2.5 }]).ok).toBe(false)
  })
  it('duplicate size entries → error', () => {
    expect(
      validateSizeStock(['S'], [{ size: 'S', stock: 1 }, { size: 'S', stock: 2 }]).ok
    ).toBe(false)
  })
  it('all zeros is valid (fully sold out)', () => {
    expect(validateSizeStock(['S'], [{ size: 'S', stock: 0 }])).toEqual({ ok: true })
  })
})
