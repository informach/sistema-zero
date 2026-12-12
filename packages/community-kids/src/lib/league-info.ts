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

/** Um degrau da escadinha da liga no Início: uma pessoa, ou a linha de até onde se sobe. */
export type DegrauDaLiga =
  | {
      readonly kind: 'pessoa'
      readonly position: number
      readonly nome: string
      readonly xp: number
      readonly eu: boolean
    }
  | { readonly kind: 'sobem'; readonly ate: number }

/**
 * Marco C (C2): a escadinha da liga do cartão "Seu dia" do Início: quem está logo acima, você e quem
 * está logo abaixo, com a linha "Sobem até o Nº" no lugar dela (antes de todos, se todos ficaram
 * abaixo da linha; depois, se todos ficaram acima). Sem a pessoa nas linhas da liga, vazio.
 */
export function escadinhaDaLiga(liga: {
  readonly tier: string
  readonly promotionCount: number
  readonly entries: readonly {
    readonly position: number
    readonly weeklyXp: number
    readonly isMe: boolean
    readonly firstName?: string | null
  }[]
}): DegrauDaLiga[] {
  const linhas = [...liga.entries].sort((a, b) => a.position - b.position)
  const eu = linhas.findIndex((entry) => entry.isMe)
  if (eu < 0) return []
  const pessoas: DegrauDaLiga[] = linhas.slice(Math.max(0, eu - 1), eu + 2).map((entry) => ({
    kind: 'pessoa',
    position: entry.position,
    nome: entry.isMe
      ? `${entry.firstName?.trim() || 'Você'}${entry.firstName?.trim() ? ' (você)' : ''}`
      : entry.firstName?.trim() || 'Colega',
    xp: entry.weeklyXp,
    eu: entry.isMe,
  }))
  const ate = liga.promotionCount
  if (ate <= 0 || nextTier(liga.tier) === null) return pessoas
  const linha: DegrauDaLiga = { kind: 'sobem', ate }
  const depois = pessoas.findIndex((degrau) => degrau.kind === 'pessoa' && degrau.position > ate)
  if (depois < 0) return [...pessoas, linha]
  return [...pessoas.slice(0, depois), linha, ...pessoas.slice(depois)]
}
