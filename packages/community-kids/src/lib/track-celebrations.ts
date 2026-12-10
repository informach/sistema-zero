import {
  type BandCelebrationView,
  TRACK_REWARD_CELEBRATION_DAYS,
  type TrackRewardView,
} from '@sistemazero/core/age-bands'

/**
 * Trilhas por faixa (U1, pranchas GK-FaixaNova, GK-Trilha e GK-FoiAlem): o que celebrar ao abrir o
 * Kids. O servidor diz o que aconteceu (a faixa nova e os prêmios de trilha dos últimos dias); o
 * aparelho guarda o que já foi celebrado, para cada festa aparecer uma vez.
 *
 * Uma festa de cada tipo por vez, na ordem: a faixa nova, a trilha completa e o desafio. Com mais de
 * um prêmio do mesmo tipo (duas trilhas fechadas juntas), a festa é a do mais novo, e fechar marca
 * todos daquele tipo como vistos: a criança nunca encara uma fila de painéis iguais.
 */
export type PendingCelebration =
  | { readonly kind: 'band'; readonly keys: readonly string[]; readonly band: BandCelebrationView }
  | {
      readonly kind: 'track' | 'challenge'
      readonly keys: readonly string[]
      readonly reward: TrackRewardView
    }

const DAY_MS = 86_400_000
/** Quantas chaves o aparelho guarda (as mais novas): 14 dias de prêmios cabem com folga. */
const MAX_SEEN = 200

export const bandKey = (band: BandCelebrationView) => `band:${band.band}`
export const rewardKey = (reward: TrackRewardView) =>
  `${reward.kind === 'track_complete' ? 'track' : 'challenge'}:${reward.id}`

export function pendingCelebrations({
  bandCelebration,
  trackRewards,
  seen,
  now,
}: {
  bandCelebration: BandCelebrationView | null | undefined
  trackRewards: readonly TrackRewardView[] | undefined
  seen: ReadonlySet<string>
  now: number
}): PendingCelebration[] {
  const recent = (at: string) => now - Date.parse(at) <= TRACK_REWARD_CELEBRATION_DAYS * DAY_MS
  const pending: PendingCelebration[] = []
  if (bandCelebration && recent(bandCelebration.at) && !seen.has(bandKey(bandCelebration)))
    pending.push({ kind: 'band', keys: [bandKey(bandCelebration)], band: bandCelebration })
  for (const kind of ['track', 'challenge'] as const) {
    const unseen = (trackRewards ?? [])
      .filter((reward) => (reward.kind === 'track_complete') === (kind === 'track'))
      .filter((reward) => recent(reward.at) && !seen.has(rewardKey(reward)))
      .sort((a, b) => b.at.localeCompare(a.at))
    const latest = unseen[0]
    if (latest) pending.push({ kind, keys: unseen.map(rewardKey), reward: latest })
  }
  return pending
}

/** As chaves vistas guardadas no aparelho (lixo ou formato antigo = nada visto). */
export function parseSeen(raw: string | null): Set<string> {
  if (!raw) return new Set()
  try {
    const parsed: unknown = JSON.parse(raw)
    return new Set(
      Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === 'string') : [],
    )
  } catch {
    return new Set()
  }
}

/** Junta as chaves novas às vistas, guardando só as mais novas. */
export function serializeSeen(seen: ReadonlySet<string>, added: readonly string[]): string {
  const keys = [...[...seen].filter((key) => !added.includes(key)), ...added]
  return JSON.stringify(keys.slice(-MAX_SEEN))
}

export const seenStorageKey = (profileKey: string) => `sz:kids:celebrated:${profileKey}`
