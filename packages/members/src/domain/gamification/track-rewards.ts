import { type AgeBand, previousAgeBand } from '@sistemazero/core/age-bands'
import { type BandTrackItemKind, learnerTrackSections } from '@sistemazero/core/band-tracks'
import type { AwardXpEventInput } from '../ports/gamification-repository.port'

/**
 * Trilhas por faixa (G2, proposta de gamificação de 06/12/2026): os prêmios das trilhas.
 * - Atividade da biblioteca concluída: 10 XP e 5 moedas (vale como uma aula).
 * - Trilha completa: 100 XP e 60 moedas (a trilha da faixa, de faixas anteriores ou livre).
 * - Item feito como desafio: o XP e as moedas que o item rendeu contam de novo (em dobro).
 * As moedas entram no teto diário, como as de rotina; só os marcos de sequência e o presente da
 * faixa nova ficam fora dele.
 */
export const TRACK_REWARDS = {
  ACTIVITY_COMPLETE: { xp: 10, coins: 5 },
  TRACK_COMPLETE: { xp: 100, coins: 60 },
} as const

/** A atividade da biblioteca concluída (uma vez por atividade: o ledger deduplica). */
export function activityCompletionEvents(activityId: string): AwardXpEventInput[] {
  return [
    {
      sourceType: 'activity_complete',
      sourceId: activityId,
      amount: TRACK_REWARDS.ACTIVITY_COMPLETE.xp,
      coins: TRACK_REWARDS.ACTIVITY_COMPLETE.coins,
    },
  ]
}

export interface TrackItemRef {
  readonly kind: BandTrackItemKind
  readonly id: string
}

export interface RewardTrack {
  readonly id: string
  readonly ageBand: AgeBand | null
  readonly nextTrackId: string | null
  /** Só os itens que a pessoa pode abrir (a mesma régua da tela de trilhas). */
  readonly items: readonly (TrackItemRef & { readonly challenge: boolean })[]
}

/** O que um item rendeu no ledger (aulas, quizzes, projetos e baús do curso; ou a atividade). */
export interface ItemYield {
  readonly xp: number
  readonly coins: number
}

const sameItem = (a: TrackItemRef, b: TrackItemRef) => a.kind === b.kind && a.id === b.id

/** Os itens de trilha concluídos pelos eventos novos de um award (curso ou atividade). */
export function completedTrackItems(
  events: readonly { readonly sourceType: string; readonly sourceId: string }[],
): TrackItemRef[] {
  return events.flatMap((event): TrackItemRef[] =>
    event.sourceType === 'course_complete'
      ? [{ kind: 'course', id: event.sourceId }]
      : event.sourceType === 'activity_complete'
        ? [{ kind: 'activity', id: event.sourceId }]
        : [],
  )
}

/**
 * Os prêmios de trilha que a conclusão de `completed` dispara, com a mesma régua da tela
 * (`learnerTrackSections`):
 * - **Desafio:** o item marcado como desafio numa trilha da faixa seguinte apontada por uma trilha
 *   da faixa da pessoa (a trilha desafio que ela vê). Rende de novo o que rendeu; nada quando não
 *   rendeu nada. Depois do aniversário o item já está concluído e o dobro não volta.
 * - **Trilha completa:** cada trilha da faixa, de faixas anteriores ou livre que contém um item
 *   concluído agora e tem todos os itens concluídos. As trilhas à frente não contam.
 * Idempotente pelo ledger: o sourceId do desafio é o item; o da trilha completa, a trilha.
 */
export function trackRewardEvents(input: {
  band: AgeBand | null
  tracks: readonly RewardTrack[]
  completed: readonly TrackItemRef[]
  isDone: (item: TrackItemRef) => boolean
  yieldOf: (item: TrackItemRef) => ItemYield
}): AwardXpEventInput[] {
  if (input.completed.length === 0) return []
  const sections = learnerTrackSections(input.band, input.tracks)
  const byId = new Map(input.tracks.map((track) => [track.id, track]))
  const challengeTracks = sections.challengeFrom.flatMap((id) => {
    const track = byId.get(id)
    return track?.ageBand && previousAgeBand(track.ageBand) === input.band ? [track] : []
  })
  const events: AwardXpEventInput[] = []
  for (const item of input.completed) {
    const challenge = challengeTracks.some((track) =>
      track.items.some((entry) => entry.challenge && sameItem(entry, item)),
    )
    if (!challenge) continue
    const earned = input.yieldOf(item)
    if (earned.xp <= 0 && earned.coins <= 0) continue
    events.push({
      sourceType: 'challenge_bonus',
      sourceId: item.id,
      amount: Math.max(0, earned.xp),
      coins: Math.max(0, earned.coins),
    })
  }
  const countable = [...sections.official, ...sections.review, ...sections.free]
  for (const id of new Set(countable)) {
    const track = byId.get(id)
    if (
      track &&
      track.items.length > 0 &&
      track.items.some((entry) => input.completed.some((item) => sameItem(entry, item))) &&
      track.items.every((entry) => input.isDone(entry))
    )
      events.push({
        sourceType: 'track_complete',
        sourceId: track.id,
        amount: TRACK_REWARDS.TRACK_COMPLETE.xp,
        coins: TRACK_REWARDS.TRACK_COMPLETE.coins,
      })
  }
  return events
}

/**
 * O que ainda dá para fazer nas trilhas (as missões de trilha somem de quem não tem como cumpri-las,
 * como as de aula): itens por concluir nas trilhas que a pessoa vê (as da faixa, as livres, as
 * anteriores e os itens da trilha desafio), desafios por fazer e trilhas por completar.
 */
export function trackMissionOpportunities(input: {
  band: AgeBand | null
  tracks: readonly RewardTrack[]
  isDone: (item: TrackItemRef) => boolean
}): { trackItems: number; challenges: number; tracks: number } {
  const sections = learnerTrackSections(input.band, input.tracks)
  const byId = new Map(input.tracks.map((track) => [track.id, track]))
  const pick = (ids: readonly string[]) =>
    [...new Set(ids)].flatMap((id) => {
      const track = byId.get(id)
      return track && track.items.length > 0 ? [track] : []
    })
  const visible = pick([...sections.official, ...sections.review, ...sections.free])
  const challengeItems = pick(sections.challengeFrom)
    .filter((track) => track.ageBand && previousAgeBand(track.ageBand) === input.band)
    .flatMap((track) => track.items.filter((item) => item.challenge))
  const key = (item: TrackItemRef) => `${item.kind}:${item.id}`
  const pending = (items: readonly TrackItemRef[]) =>
    new Set(items.filter((item) => !input.isDone(item)).map(key)).size
  return {
    trackItems: pending([...visible.flatMap((track) => track.items), ...challengeItems]),
    challenges: pending(challengeItems),
    tracks: visible.filter((track) => !track.items.every((item) => input.isDone(item))).length,
  }
}

/**
 * As trilhas completas agora (a da faixa, as anteriores e as livres), para conciliar o que ficou
 * completo sem uma conclusão nova (a trilha desafio feita inteira que vira a oficial no aniversário).
 * O ledger deduplica a trilha já premiada.
 */
export function completedTrackEvents(input: {
  band: AgeBand | null
  tracks: readonly RewardTrack[]
  isDone: (item: TrackItemRef) => boolean
}): AwardXpEventInput[] {
  const sections = learnerTrackSections(input.band, input.tracks)
  const byId = new Map(input.tracks.map((track) => [track.id, track]))
  return [...new Set([...sections.official, ...sections.review, ...sections.free])].flatMap(
    (id): AwardXpEventInput[] => {
      const track = byId.get(id)
      return track && track.items.length > 0 && track.items.every((item) => input.isDone(item))
        ? [
            {
              sourceType: 'track_complete',
              sourceId: track.id,
              amount: TRACK_REWARDS.TRACK_COMPLETE.xp,
              coins: TRACK_REWARDS.TRACK_COMPLETE.coins,
            },
          ]
        : []
    },
  )
}
