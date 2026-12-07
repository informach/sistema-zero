/**
 * APRESENTAÇÃO dos tiers de liga (rótulo PT + emoji), chaveada pelos mesmos ids do
 * members (`domain/gamification/league.ts`). Id desconhecido → fallback (forward-compat).
 */
interface TierInfo {
  labelPt: string
  emoji: string
  /** A cor em volta do avatar (trilhas por faixa, G1: a divisão no lugar do posto). */
  color: string
}

const TIER_INFO: Record<string, TierInfo> = {
  bronze: { labelPt: 'Bronze', emoji: '🥉', color: '#b8733a' },
  prata: { labelPt: 'Prata', emoji: '🥈', color: '#9aa3ab' },
  ouro: { labelPt: 'Ouro', emoji: '🥇', color: '#ffc02e' },
  platina: { labelPt: 'Platina', emoji: '💠', color: '#5fb8c9' },
  diamante: { labelPt: 'Diamante', emoji: '💎', color: '#6b8cff' },
}

export function tierInfo(tier: string): TierInfo {
  return TIER_INFO[tier] ?? { labelPt: tier, emoji: '🏅', color: '#9aa3ab' }
}
