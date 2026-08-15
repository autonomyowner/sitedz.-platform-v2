import { describe, it, expect } from 'vitest'
import { computeRiskScore, riskBand, type RiskInput } from '../lib/risk-score'

const base: RiskInput = {
  isBlacklistedBySeller: false,
  recentSameSellerOrders24h: 0,
  pendingSameSellerOrders: 0,
  intel: null,
}

describe('computeRiskScore', () => {
  it('clean phone → 0, not blocked', () => {
    expect(computeRiskScore(base)).toEqual({ score: 0, flags: [], blocked: false })
  })
  it('seller blacklist → 100 + blocked, ignores other signals', () => {
    const r = computeRiskScore({ ...base, isBlacklistedBySeller: true, recentSameSellerOrders24h: 5 })
    expect(r).toEqual({ score: 100, flags: ['blacklisted'], blocked: true })
  })
  it('duplicate within 24h → +30', () => {
    const r = computeRiskScore({ ...base, recentSameSellerOrders24h: 1 })
    expect(r.score).toBe(30)
    expect(r.flags).toEqual(['duplicate_recent'])
    expect(r.blocked).toBe(false)
  })
  it('2 pending same-seller orders → below threshold, score 0', () => {
    const r = computeRiskScore({ ...base, pendingSameSellerOrders: 2 })
    expect(r.score).toBe(0)
    expect(r.flags).toEqual([])
  })
  it('3+ pending same-seller orders → +30 (same flag, not doubled)', () => {
    const r = computeRiskScore({ ...base, pendingSameSellerOrders: 3 })
    expect(r.score).toBe(30)
    expect(r.flags).toEqual(['duplicate_recent'])
  })
  it('network risk: cancelled+noAnswer >= 3 and > confirmed → +40', () => {
    const r = computeRiskScore({ ...base, intel: { confirmedCount: 1, cancelledCount: 2, noAnswerCount: 1, blacklistedByCount: 0 } })
    expect(r.score).toBe(40)
    expect(r.flags).toEqual(['network_risk'])
  })
  it('no network risk when confirmations dominate', () => {
    const r = computeRiskScore({ ...base, intel: { confirmedCount: 10, cancelledCount: 2, noAnswerCount: 1, blacklistedByCount: 0 } })
    expect(r.score).toBe(0)
  })
  it('blacklisted by 2+ other sellers → +30', () => {
    const r = computeRiskScore({ ...base, intel: { confirmedCount: 0, cancelledCount: 0, noAnswerCount: 0, blacklistedByCount: 2 } })
    expect(r.score).toBe(30)
    expect(r.flags).toEqual(['network_blacklisted'])
  })
  it('signals stack and cap at 100', () => {
    const r = computeRiskScore({
      ...base,
      recentSameSellerOrders24h: 2,
      intel: { confirmedCount: 0, cancelledCount: 5, noAnswerCount: 0, blacklistedByCount: 3 },
    })
    expect(r.score).toBe(100) // 30 + 40 + 30
    expect(r.flags).toEqual(['duplicate_recent', 'network_risk', 'network_blacklisted'])
    expect(r.blocked).toBe(false) // high score flags, only seller blacklist blocks
  })
})

describe('riskBand', () => {
  it('bands per spec', () => {
    expect(riskBand(0)).toBe('none')
    expect(riskBand(29)).toBe('none')
    expect(riskBand(30)).toBe('medium')
    expect(riskBand(69)).toBe('medium')
    expect(riskBand(70)).toBe('high')
    expect(riskBand(100)).toBe('high')
  })
})
