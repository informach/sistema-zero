import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LearnerTrackView } from '@sistemazero/core/band-tracks'
import {
  courseChestView,
  trackChestView,
} from '../../src/application/band-tracks/learner-tracks.service'
import { NativeOwnGamificationService } from '../../src/application/gamification/native-own-gamification.service'
import { UnitNotCompletedError } from '../../src/domain/gamification/gamification.errors'
import { trackChestEvents } from '../../src/domain/gamification/learning-awards'
import { missionSourceTypes } from '../../src/domain/gamification/missions'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

/** Marco B (B4): o baú da etapa do curso e o baú do fim da trilha. */
const time = () => new Date('2026-12-12T12:00:00.000Z')
const profile = randomUUID()
const account = randomUUID()
const TRACK = randomUUID()
const crianca = {
  kind: 'learner_profile',
  actor: { userId: account, profileId: profile, sessionId: randomUUID() },
  sessionExpiresAt: '2026-12-12T13:00:00.000Z',
} as const
const KIDS = { app: 'kids', subjectKind: 'learner_profile', schoolStaff: false } as const

function montar(track: Partial<LearnerTrackView>) {
  const pagos: { trackId: string; prize: { xp: number; coins: number } }[] = []
  const service = new NativeOwnGamificationService({
    actors: {
      resolve: async (actor) =>
        currentLearningActorFixture(
          actor.kind === 'learner_profile'
            ? {
                kind: 'learner_profile',
                profileId: actor.actor.profileId,
                creatorAccountSnapshotId: randomUUID(),
                authorizerAccountId: actor.actor.userId,
                familyId: randomUUID(),
                financialOriginAccountId: null,
                clock: time,
                deliveryActor: actor,
                authCreatedAtUTC6: '2026-01-01T00:00:00.123456Z',
              }
            : {
                kind: 'adult_account',
                accountId: actor.accountId,
                role: 'customer',
                clock: time,
                deliveryActor: actor,
                authCreatedAtUTC6: '2026-01-01T00:00:00.654321Z',
              },
        ),
    },
    store: {
      trackChest: async (_context, trackId, prize) => {
        pagos.push({ trackId, prize })
        return {
          xpAwarded: prize.xp,
          totalXp: prize.xp,
          streak: { current: 1, best: 1, extended: false },
          badgesUnlocked: [],
          unitCompleted: false,
          coinsAwarded: prize.coins,
          coinBalance: prize.coins,
        }
      },
    } as never,
    courses: {} as never,
    community: {} as never,
    bands: {} as never,
    tools: {} as never,
    tracks: {
      track: async () =>
        ({
          id: TRACK,
          name: 'Criação de Jogos · Construtor',
          objective: 'Fazer jogos.',
          areaSlug: 'criacao-de-jogos',
          ageBand: 'construtor',
          goals: [],
          items: [],
          done: 3,
          total: 3,
          ...track,
        }) as LearnerTrackView,
    },
    clock: time,
  })
  return { service, pagos }
}

describe('os baús da trilha', () => {
  test('o baú da etapa: soma das unidades; pronto só com o curso terminado', () => {
    expect(courseChestView({ units: 4, opened: 0 }, false)).toEqual({
      state: 'fechado',
      xp: 100,
      coins: 60,
    })
    expect(courseChestView({ units: 4, opened: 1 }, true)).toEqual({
      state: 'pronto',
      xp: 75,
      coins: 45,
    })
    expect(courseChestView({ units: 4, opened: 4 }, true).state).toBe('aberto')
  })

  test('o baú do fim: o padrão da faixa ou o da equipe; pronto com tudo feito', () => {
    expect(trackChestView({ ageBand: 'construtor', chest: null }, false, 2, 3)).toEqual({
      state: 'fechado',
      xp: 60,
      coins: 35,
    })
    expect(
      trackChestView({ ageBand: 'construtor', chest: { xp: 120, coins: 70 } }, false, 3, 3),
    ).toEqual({ state: 'pronto', xp: 120, coins: 70 })
    expect(trackChestView({ ageBand: null, chest: null }, true, 0, 0).state).toBe('aberto')
  })

  test('abrir o baú do fim paga o prêmio da trilha; fechado recusa; adulto recusa', async () => {
    const pronto = montar({ chest: { state: 'pronto', xp: 60, coins: 35 } })
    const aberto = await pronto.service.trackChest(crianca, KIDS, TRACK)
    expect([aberto.xpAwarded, aberto.coinsAwarded]).toEqual([60, 35])
    expect(pronto.pagos).toEqual([{ trackId: TRACK, prize: { xp: 60, coins: 35 } }])
    const fechado = montar({ chest: { state: 'fechado', xp: 60, coins: 35 } })
    expect(await fechado.service.trackChest(crianca, KIDS, TRACK).catch((e) => e)).toBeInstanceOf(
      UnitNotCompletedError,
    )
    expect(fechado.pagos).toEqual([])
    const adulto = {
      kind: 'adult_account',
      accountId: account,
      sessionId: randomUUID(),
      sessionExpiresAt: '2026-12-12T13:00:00.000Z',
    } as const
    expect(
      String(
        await pronto.service
          .trackChest(
            adulto,
            { app: 'familia', subjectKind: 'adult_account', schoolStaff: false },
            TRACK,
          )
          .catch((e) => e),
      ),
    ).toContain('Error')
  })

  test('o evento do ledger e a missão "Abra 1 baú"', () => {
    expect(trackChestEvents(TRACK, { xp: 60, coins: 35 })).toEqual([
      { sourceType: 'track_chest', sourceId: TRACK, amount: 60, coins: 35 },
    ])
    expect(missionSourceTypes('unit_complete')).toEqual(['unit_complete', 'track_chest'])
  })
})
