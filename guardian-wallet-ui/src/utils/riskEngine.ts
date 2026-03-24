export type RiskLevel = 'HIGH' | 'MEDIUM' | 'LOW'

export interface RiskData {
  risk: RiskLevel
  score: number
  reasons: string[]
  recommendation: string
}

export function checkRisk(address: string, amount: number): RiskData {
  const normalized = address.trim()
  const reasons: string[] = []
  let score = 0

  if (amount > 1) {
    score += 50
    reasons.push('Amount above 1 ETH adds high exposure.')
  } else if (amount > 0.5) {
    score += 30
    reasons.push('Amount above 0.5 ETH increases risk.')
  }

  if (!normalized.startsWith('0x') || normalized.length !== 42) {
    score += 40
    reasons.push('Recipient address format looks invalid.')
  }

  if (normalized.toLowerCase() === '0x0000000000000000000000000000000000000000') {
    score += 80
    reasons.push('Recipient is the zero address, which is unsafe.')
  }

  const risk: RiskLevel = score > 70 ? 'HIGH' : score > 30 ? 'MEDIUM' : 'LOW'
  const recommendation =
    risk === 'HIGH' ? 'Do NOT proceed' : risk === 'MEDIUM' ? 'Double check' : 'Safe'

  return {
    risk,
    score,
    reasons: reasons.length > 0 ? reasons : ['No obvious risk rules were triggered.'],
    recommendation,
  }
}
