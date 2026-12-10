import { describe, expect, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { trackBadgeSlugs, wentBeyondBadgeSlugs } from '../../src/domain/gamification/gamification'
import { MISSIONS_BY_SLUG, missionSourceTypes } from '../../src/domain/gamification/missions'
import {
  activityCompletionEvents,
  completedTrackEvents,
  completedTrackItems,
  type RewardTrack,
  type TrackItemRef,
  trackMissionOpportunities,
  trackRewardEvents,
} from '../../src/domain/gamification/track-rewards'
import {
  BAND_GIFT_COINS,
  bandCelebrationDecision,
  bandCelebrationView,
  bandGiftSourceId,
} from '../../src/domain/learner-band/band-celebration'

/** Trilhas por faixa (G2): as regras puras dos prêmios das trilhas e da faixa nova. */

const course = (id: string, challenge = false) => ({ kind: 'course' as const, id, challenge })
const activity = (id: string, challenge = false) => ({ kind: 'activity' as const, id, challenge })

const tracks: RewardTrack[] = [
  { id: 'exp', ageBand: 'explorador', nextTrackId: 'con', items: [course('a'), activity('b')] },
  { id: 'con', ageBand: 'construtor', nextTrackId: null, items: [course('d', true), course('e')] },
  { id: 'livre', ageBand: null, nextTrackId: null, items: [course('a')] },
  { id: 'fai', ageBand: 'faisca', nextTrackId: null, items: [course('f')] },
  // Uma trilha do Construtor que nenhuma trilha do Explorador aponta: não é a trilha desafio.
  { id: 'solta', ageBand: 'construtor', nextTrackId: null, items: [course('g', true)] },
  { id: 'inv', ageBand: 'inventor', nextTrackId: null, items: [course('a')] },
]

function rewards(
  band: AgeBand | null,
  completed: TrackItemRef[],
  done: string[],
  earned = { xp: 35, coins: 17 },
) {
  return trackRewardEvents({
    band,
    tracks,
    completed,
    isDone: (item) => done.includes(item.id),
    yieldOf: () => earned,
  })
}

describe('prêmios das trilhas', () => {
  test('a atividade concluída rende como uma aula', () => {
    expect(activityCompletionEvents('atv')).toEqual([
      { sourceType: 'activity_complete', sourceId: 'atv', amount: 10, coins: 5 },
    ])
  })

  test('só o curso e a atividade concluídos são itens de trilha', () => {
    expect(
      completedTrackItems([
        { sourceType: 'lesson_complete', sourceId: 'l' },
        { sourceType: 'course_complete', sourceId: 'c' },
        { sourceType: 'activity_complete', sourceId: 'a' },
        { sourceType: 'live_course_complete', sourceId: 'v' },
      ]),
    ).toEqual([
      { kind: 'course', id: 'c' },
      { kind: 'activity', id: 'a' },
    ])
  })

  test('trilha completa: a da faixa, a livre e a anterior; a à frente, nunca', () => {
    const a = { kind: 'course' as const, id: 'a' }
    // Só o curso a: a livre completa; a do Explorador espera a atividade; a do Inventor está à frente.
    expect(rewards('explorador', [a], ['a']).map((e) => e.sourceId)).toEqual(['livre'])
    const b = { kind: 'activity' as const, id: 'b' }
    expect(rewards('explorador', [b], ['a', 'b'])).toEqual([
      { sourceType: 'track_complete', sourceId: 'exp', amount: 100, coins: 60 },
    ])
    // A da Faísca, para quem já é do Explorador ("para relembrar").
    expect(
      rewards('explorador', [{ kind: 'course', id: 'f' }], ['f']).map((e) => e.sourceId),
    ).toEqual(['fai'])
    // Sem faixa conhecida: só as livres.
    expect(rewards(null, [a], ['a', 'b']).map((e) => e.sourceId)).toEqual(['livre'])
    // O mesmo item, de outro tipo, não conta.
    expect(rewards('explorador', [{ kind: 'activity', id: 'a' }], ['a'])).toEqual([])
  })

  test('desafio: o item marcado na trilha seguinte da faixa rende de novo o que rendeu', () => {
    const d = { kind: 'course' as const, id: 'd' }
    expect(rewards('explorador', [d], ['d'])).toEqual([
      { sourceType: 'challenge_bonus', sourceId: 'd', amount: 35, coins: 17 },
    ])
    // O item não marcado, a trilha que ninguém aponta e quem já é da faixa: sem dobro.
    expect(rewards('explorador', [{ kind: 'course', id: 'e' }], ['e'])).toEqual([])
    expect(rewards('explorador', [{ kind: 'course', id: 'g' }], ['g'])).toEqual([])
    expect(rewards('construtor', [d], ['d'])).toEqual([])
    // O item que não rendeu nada não tem o que dobrar.
    expect(rewards('explorador', [d], ['d'], { xp: 0, coins: 0 })).toEqual([])
  })
})

describe('faixa nova', () => {
  test('só subir conta, e cada faixa uma vez', () => {
    expect(
      bandCelebrationDecision({ celebrated: 'explorador', band: 'construtor', source: 'age' }),
    ).toEqual({ kind: 'celebrate', band: 'construtor', source: 'age', coins: BAND_GIFT_COINS })
    // Pela turma: celebra, sem presente.
    expect(
      bandCelebrationDecision({ celebrated: 'explorador', band: 'construtor', source: 'class' }),
    ).toEqual({ kind: 'celebrate', band: 'construtor', source: 'class', coins: 0 })
    // A mesma faixa, a que desce e a primeira faixa (chegar não é faixa nova): nada.
    for (const input of [
      { celebrated: 'construtor', band: 'construtor', source: 'age' },
      { celebrated: 'construtor', band: 'explorador', source: 'class' },
      { celebrated: null, band: 'construtor', source: 'age' },
      { celebrated: 'construtor', band: null, source: 'none' },
    ] as const)
      expect(bandCelebrationDecision(input)).toEqual({ kind: 'none' })
  })

  test('a vista da última celebração e o sourceId estável de cada faixa', () => {
    const at = new Date('2026-12-07T12:00:00.000Z')
    expect(
      bandCelebrationView({
        celebratedBand: 'inventor',
        celebratedSource: 'age',
        celebratedAt: at,
      }),
    ).toEqual({ band: 'inventor', source: 'age', coins: 100, at: at.toISOString() })
    expect(
      bandCelebrationView({
        celebratedBand: 'inventor',
        celebratedSource: 'class-floor',
        celebratedAt: at,
      })?.coins,
    ).toBe(0)
    expect(
      bandCelebrationView({
        celebratedBand: 'inventor',
        celebratedSource: null,
        celebratedAt: null,
      }),
    ).toBeNull()
    expect(bandGiftSourceId('inventor')).toBe(bandGiftSourceId('inventor'))
    expect(bandGiftSourceId('inventor')).not.toBe(bandGiftSourceId('arquiteto'))
  })
})

describe('missões e medalhas das trilhas', () => {
  test('as três missões da proposta, com o que cada uma conta no ledger', () => {
    expect(
      ['daily-item-trilha', 'weekly-desafio', 'monthly-trilha'].map((slug) => {
        const m = MISSIONS_BY_SLUG.get(slug)
        return [m?.cadence, m?.target, m?.rewardXp, m?.rewardCoins, m?.requiresAccess]
      }),
    ).toEqual([
      ['daily', 1, 10, 10, undefined],
      ['weekly', 1, 40, 45, undefined],
      ['monthly', 1, 150, 100, undefined],
    ])
    expect(missionSourceTypes('track_item')).toEqual(['course_complete', 'activity_complete'])
    expect(missionSourceTypes('challenge_bonus')).toEqual(['challenge_bonus'])
  })

  test('o que ainda dá para fazer nas trilhas que a pessoa vê', () => {
    const isDone = (done: string[]) => (item: TrackItemRef) => done.includes(item.id)
    // Explorador: a, b (trilha dele), a (livre), f (Faísca), d (desafio marcado); e e g não contam.
    expect(trackMissionOpportunities({ band: 'explorador', tracks, isDone: isDone([]) })).toEqual({
      trackItems: 4,
      challenges: 1,
      tracks: 3,
    })
    expect(
      trackMissionOpportunities({
        band: 'explorador',
        tracks,
        isDone: isDone(['a', 'b', 'f', 'd']),
      }),
    ).toEqual({ trackItems: 0, challenges: 0, tracks: 0 })
    // Sem faixa: só a livre, e nenhum desafio.
    expect(trackMissionOpportunities({ band: null, tracks, isDone: isDone([]) })).toEqual({
      trackItems: 1,
      challenges: 0,
      tracks: 1,
    })
  })

  test('as medalhas: trilha completa (1 e 3) e Foi além (1, 3 e 10)', () => {
    expect(trackBadgeSlugs(0)).toEqual([])
    expect(trackBadgeSlugs(3)).toEqual(['track-complete', 'track-complete-3'])
    expect(wentBeyondBadgeSlugs(1)).toEqual(['went-beyond'])
    expect(wentBeyondBadgeSlugs(10)).toEqual(['went-beyond', 'went-beyond-3', 'went-beyond-10'])
  })
})

describe('conciliação das trilhas completas', () => {
  test('as completas que contam na faixa de agora, nunca a à frente', () => {
    const done = (ids: string[]) => (item: TrackItemRef) => ids.includes(item.id)
    // No Construtor, a trilha dele (d, e) completa conta; a do Inventor (a) está à frente.
    expect(
      completedTrackEvents({ band: 'construtor', tracks, isDone: done(['a', 'b', 'd', 'e']) }).map(
        (e) => e.sourceId,
      ),
    ).toEqual(['con', 'exp', 'livre'])
    expect(completedTrackEvents({ band: 'explorador', tracks, isDone: done(['d', 'e']) })).toEqual(
      [],
    )
  })
})
