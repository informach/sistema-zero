import {
  type BandCelebrationView,
  compareAgeBands,
  TRACK_REWARD_CELEBRATION_DAYS,
  type TrackRewardView,
} from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { areaName, bandName, challengeGroups } from './band-tracks'
import type { GamificationMeView } from './types'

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

type Conquistas = GamificationMeView['badges']

/** O prêmio e a conquista nascem do mesmo award, com segundos de distância. */
const MESMO_PREMIO_MS = 5 * 60_000

function conquistaJunto(
  conquistas: Conquistas,
  slugs: readonly string[],
  quando: string,
): string | null {
  const hora = Date.parse(quando)
  return (
    conquistas.find(
      (conquista) =>
        slugs.includes(conquista.slug) &&
        conquista.unlockedAt !== null &&
        Math.abs(Date.parse(conquista.unlockedAt) - hora) <= MESMO_PREMIO_MS,
    )?.slug ?? null
  )
}

const todasAsTrilhas = (view: LearnerTracksView): readonly LearnerTrackView[] => [
  ...view.official,
  ...view.review,
  ...view.free,
]

export interface DadosDaTrilha {
  readonly trilha: LearnerTrackView | null
  /** A primeira trilha completa traz o troféu do quarto. */
  readonly trofeu: boolean
  /** Os desafios do mesmo ensino que ainda esperam. */
  readonly desafios: { readonly quantos: number; readonly ensino: string } | null
}

/** O que a festa da trilha completa conta além do prêmio. */
export function dadosDaTrilha(
  premio: TrackRewardView,
  view: LearnerTracksView | null,
  catalogo: AgeBandsCatalog | null,
  conquistas: Conquistas,
): DadosDaTrilha {
  const trilha = view ? (todasAsTrilhas(view).find(({ id }) => id === premio.id) ?? null) : null
  const ensino = trilha ? areaName(trilha.areaSlug, catalogo) : null
  const quantos =
    view && trilha
      ? challengeGroups(view)
          .filter((grupo) => grupo.areaSlug === trilha.areaSlug)
          .flatMap((grupo) => grupo.items)
          .filter((item) => !item.done).length
      : 0
  return {
    trilha,
    trofeu: conquistaJunto(conquistas, ['track-complete'], premio.at) !== null,
    desafios: ensino && quantos > 0 ? { quantos, ensino } : null,
  }
}

const FOI_ALEM = ['went-beyond', 'went-beyond-3', 'went-beyond-10'] as const

export interface DadosDoDesafio {
  readonly titulo: string | null
  /** A faixa de onde o desafio vem, só quando ela ainda está à frente da faixa de agora. */
  readonly faixaDoDesafio: string | null
  /** A conquista que nasceu junto. */
  readonly conquista: string | null
}

/** O desafio feito: ele está nos desafios ou, depois da faixa nova, na trilha oficial. */
export function dadosDoDesafio(
  premio: TrackRewardView,
  view: LearnerTracksView | null,
  catalogo: AgeBandsCatalog | null,
  conquistas: Conquistas,
): DadosDoDesafio {
  const item = view
    ? [
        ...(view.challenges?.items ?? []),
        ...todasAsTrilhas(view).flatMap((trilha) => trilha.items),
      ].find(({ id }) => id === premio.id)
    : undefined
  const faixa = item?.ageBand ?? null
  const atual = view?.band.band ?? null
  return {
    titulo: item?.title ?? null,
    faixaDoDesafio:
      faixa && (atual === null || compareAgeBands(faixa, atual) > 0)
        ? bandName(faixa, catalogo)
        : null,
    conquista: conquistaJunto(conquistas, FOI_ALEM, premio.at),
  }
}
