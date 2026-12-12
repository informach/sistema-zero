/**
 * APRESENTAÇÃO das divisões da liga (rótulo PT, emoji e cor), chaveada pelos mesmos ids e na mesma
 * ordem do members (`domain/gamification/league.ts`). Id desconhecido → fallback (forward-compat).
 */
interface TierInfo {
  labelPt: string
  emoji: string
  /** A cor em volta do avatar (trilhas por faixa, G1: a divisão no lugar do posto). */
  color: string
}

/** As divisões, da primeira à última (a ordem do members). */
const TIER_ORDER = ['bronze', 'prata', 'ouro', 'platina', 'diamante'] as const
/** As divisões na ordem, para a fila do Explorador. */
export const LEAGUE_TIERS = TIER_ORDER

const TIER_INFO: Record<(typeof TIER_ORDER)[number], TierInfo> = {
  bronze: { labelPt: 'Bronze', emoji: '🥉', color: '#b8733a' },
  prata: { labelPt: 'Prata', emoji: '🥈', color: '#9aa3ab' },
  ouro: { labelPt: 'Ouro', emoji: '🥇', color: '#ffc02e' },
  platina: { labelPt: 'Platina', emoji: '💠', color: '#5fb8c9' },
  diamante: { labelPt: 'Diamante', emoji: '💎', color: '#6b8cff' },
}

/** A divisão é uma das conhecidas (as outras não ganham anel nem nome inventado). */
export function knownTier(tier: string | null | undefined): tier is (typeof TIER_ORDER)[number] {
  return typeof tier === 'string' && (TIER_ORDER as readonly string[]).includes(tier)
}

export function tierInfo(tier: string): TierInfo {
  return knownTier(tier) ? TIER_INFO[tier] : { labelPt: tier, emoji: '🏅', color: '#9aa3ab' }
}

/** A divisão de baixo (para onde os últimos descem); `null` na primeira ou numa desconhecida. */
export function prevTier(tier: string): string | null {
  if (!knownTier(tier)) return null
  return TIER_ORDER[TIER_ORDER.indexOf(tier) - 1] ?? null
}

/** A divisão de cima (para onde os primeiros sobem); `null` na última ou numa desconhecida. */
export function nextTier(tier: string): string | null {
  if (!knownTier(tier)) return null
  return TIER_ORDER[TIER_ORDER.indexOf(tier) + 1] ?? null
}
