// Pure fake-order risk scorer. Inputs are pre-fetched by the caller
// (Convex mutation) so this stays unit-testable.

export interface PhoneIntelSnapshot {
  confirmedCount: number
  cancelledCount: number
  noAnswerCount: number
  blacklistedByCount: number
}

export interface RiskInput {
  isBlacklistedBySeller: boolean
  /** Orders from this phone for this seller in the last 24h (excluding the one being created). */
  recentSameSellerOrders24h: number
  /** Orders from this phone for this seller still awaiting confirmation. */
  pendingSameSellerOrders: number
  intel: PhoneIntelSnapshot | null | undefined
}

export interface RiskResult {
  score: number // 0–100
  flags: string[] // 'blacklisted' | 'duplicate_recent' | 'network_risk' | 'network_blacklisted'
  blocked: boolean
}

export function computeRiskScore(input: RiskInput): RiskResult {
  if (input.isBlacklistedBySeller) {
    return { score: 100, flags: ['blacklisted'], blocked: true }
  }
  let score = 0
  const flags: string[] = []
  if (input.recentSameSellerOrders24h >= 1 || input.pendingSameSellerOrders >= 3) {
    score += 30
    flags.push('duplicate_recent')
  }
  const intel = input.intel
  if (intel) {
    const bad = intel.cancelledCount + intel.noAnswerCount
    if (bad >= 3 && bad > intel.confirmedCount) {
      score += 40
      flags.push('network_risk')
    }
    if (intel.blacklistedByCount >= 2) {
      score += 30
      flags.push('network_blacklisted')
    }
  }
  return { score: Math.min(score, 100), flags, blocked: false }
}

export function riskBand(score: number): 'high' | 'medium' | 'none' {
  if (score >= 70) return 'high'
  if (score >= 30) return 'medium'
  return 'none'
}
