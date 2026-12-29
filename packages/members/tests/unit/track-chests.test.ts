import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  trackUnitGroups,
  unitChestPlan,
  unitChestView,
} from '../../src/application/band-tracks/learner-tracks.service'
import { NativeOwnGamificationService } from '../../src/application/gamification/native-own-gamification.service'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import type { OpenableTrackItem } from '../../src/domain/band-tracks/band-tracks'
import type { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { UnitNotCompletedError } from '../../src/domain/gamification/gamification.errors'
import { trackChestEvents } from '../../src/domain/gamification/learning-awards'
import { missionSourceTypes } from '../../src/domain/gamification/missions'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

/** Marco B (B5): as unidades da trilha e o baú no fim de cada uma. */
const time = () => new Date('2026-12-12T12:00:00.000Z')
const profile = randomUUID()
const account = randomUUID()
const TRACK = randomUUID()
const U1 = randomUUID()
const U2 = randomUUID()
const crianca = {
  kind: 'learner_profile',
  actor: { userId: account, profileId: profile, sessionId: randomUUID() },
  sessionExpiresAt: '2026-12-12T13:00:00.000Z',
} as const
const KIDS = { app: 'kids', subjectKind: 'learner_profile', schoolStaff: false } as const

const item = (id: string, extra: Partial<OpenableTrackItem> = {}): OpenableTrackItem => ({
  kind: 'course',
  id,
  distribution: null,
  slug: id,
  title: id,
  subtitle: null,
  coverImageUrl: null,
  ageBand: 'construtor',
  challenge: false,
  activity: null,
  ...extra,
})

function montar(
  unit: { state: 'fechado' | 'pronto' | 'aberto' },
  plan: { courseSlugs: string[]; extra: { xp: number; coins: number } | null },
  options: { courseMs?: number; closeAtEnd?: boolean; changeOwner?: boolean } = {},
) {
  const creator = randomUUID()
  const familyId = randomUUID()
  let now = time().getTime()
  let checks = 0
  const clock = () => new Date(now)
  const pagos: { unitId: string; prize: { xp: number; coins: number } }[] = []
  const delta = (xp: number, coins: number) => ({
    xpAwarded: xp,
    totalXp: xp,
    streak: { current: 1, best: 1, extended: false },
    badgesUnlocked: [],
    unitCompleted: false,
    coinsAwarded: coins,
    coinBalance: coins,
  })
  const service = new NativeOwnGamificationService({
    actors: {
      resolve: async (actor) =>
        currentLearningActorFixture(
          actor.kind === 'learner_profile'
            ? {
                kind: 'learner_profile',
                profileId: actor.actor.profileId,
                creatorAccountSnapshotId:
                  options.changeOwner && checks > 0 ? randomUUID() : creator,
                authorizerAccountId: actor.actor.userId,
                familyId,
                financialOriginAccountId: null,
                clock,
                deliveryActor: actor,
                authCreatedAtUTC6: '2026-01-01T00:00:00.123456Z',
              }
            : {
                kind: 'adult_account',
                accountId: actor.accountId,
                role: 'customer',
                clock,
                deliveryActor: actor,
                authCreatedAtUTC6: '2026-01-01T00:00:00.654321Z',
              },
        ),
    },
    store: {
      courseChest: async (context: LearningCreationContext) => {
        now += options.courseMs ?? 0
        context.assertCurrent()
        return delta(25, 15)
      },
      trackChest: async (
        context: LearningCreationContext,
        unitId: string,
        prize: { xp: number; coins: number },
      ) => {
        context.assertCurrent()
        pagos.push({ unitId, prize })
        return delta(prize.xp, prize.coins)
      },
    } as never,
    // O curso da unidade fora do acesso: o baú da unidade abre mesmo assim, sem os módulos dele.
    courses: {
      course: async (request: LearningCourseRequest) => {
        if (!options.courseMs) throw new AccessDeniedError()
        const context = await request.storage.resolve()
        return { mode: 'study', context, window: context.executionWindow, assertCurrent: () => now }
      },
    } as never,
    community: {} as never,
    bands: {} as never,
    tools: {} as never,
    tracks: {
      unitChest: async () => {
        checks++
        return {
          unit: {
            id: U1,
            title: 'Primeiros passos',
            start: 0,
            count: 2,
            done: 2,
            chest: {
              state: options.closeAtEnd && checks > 1 ? ('fechado' as const) : unit.state,
              xp: 60,
              coins: 35,
            },
          },
          plan: { pendingModules: 0, allModules: 0, ...plan },
        }
      },
    },
    clock,
  })
  return { service, pagos }
}

describe('as unidades da trilha', () => {
  test('o item sem unidade vai para a primeira; sem unidades, a "Unidade 1" implícita', () => {
    const groups = trackUnitGroups({
      id: TRACK,
      units: [
        { id: U2, title: 'Depois', position: 1, chest: null },
        { id: U1, title: 'Antes', position: 0, chest: { xp: 90, coins: 40 } },
      ],
      items: [item('a', { unitId: U2 }), item('b'), item('c', { unitId: randomUUID() })],
    })
    expect(groups.map((group) => [group.title, group.items.map((entry) => entry.id)])).toEqual([
      ['Antes', ['b', 'c']],
      ['Depois', ['a']],
    ])
    const implicita = trackUnitGroups({ id: TRACK, units: [], items: [item('a')] })
    expect([implicita[0]?.id, implicita[0]?.title]).toEqual([TRACK, 'Unidade 1'])
    // A unidade sem item visível some.
    expect(
      trackUnitGroups({
        id: TRACK,
        units: [{ id: U1, title: 'Vazia', position: 0, chest: null }],
        items: [],
      }),
    ).toEqual([])
  })

  test('o baú da unidade: a soma dos módulos dos cursos; sem curso, o padrão da faixa', () => {
    const [comCurso] = trackUnitGroups({ id: TRACK, units: [], items: [item('curso')] })
    const [semCurso] = trackUnitGroups({
      id: TRACK,
      units: [],
      items: [item('atividade', { kind: 'activity', slug: null })],
    })
    if (!comCurso || !semCurso) throw new Error('sem unidade')
    const modulos = new Map([['curso', { units: 4, opened: 1 }]])
    const plano = unitChestPlan(comCurso, 'construtor', modulos)
    expect(plano).toEqual({ courseSlugs: ['curso'], pendingModules: 3, allModules: 4, extra: null })
    expect(unitChestView(plano, false, 1, 1)).toEqual({ state: 'pronto', xp: 75, coins: 45 })
    expect(unitChestView(plano, true, 1, 1)).toEqual({ state: 'aberto', xp: 100, coins: 60 })
    expect(unitChestView(plano, false, 0, 1).state).toBe('fechado')
    const padrao = unitChestPlan(semCurso, 'construtor', modulos)
    expect(padrao.extra).toEqual({ xp: 60, coins: 35 })
    expect(unitChestView(padrao, false, 1, 1)).toEqual({ state: 'pronto', xp: 60, coins: 35 })
    // O prêmio da equipe troca o padrão (e soma aos módulos dos cursos).
    const proprio = unitChestPlan(
      { ...comCurso, chest: { xp: 20, coins: 10 } },
      'construtor',
      modulos,
    )
    expect(unitChestView(proprio, false, 1, 1)).toEqual({ state: 'pronto', xp: 95, coins: 55 })
  })

  test('retomar depois de um pagamento parcial só chama cursos pendentes ou sem contagem', () => {
    const [group] = trackUnitGroups({
      id: TRACK,
      items: [item('pago'), item('parcial'), item('sem-contagem')],
    })
    if (!group) throw Error('Faltou a unidade implícita.')
    const plan = unitChestPlan(
      group,
      'faisca',
      new Map([
        ['pago', { units: 2, opened: 2 }],
        ['parcial', { units: 2, opened: 1 }],
      ]),
    )
    expect(plan.courseSlugs).toEqual(['parcial', 'sem-contagem'])
    expect([plan.pendingModules, plan.allModules]).toEqual([1, 4])
    expect(unitChestView(plan, true, 3, 3)).toEqual({ state: 'aberto', xp: 100, coins: 60 })
  })

  test('abrir: paga o prêmio a mais pela unidade; curso fora do acesso não segura; fechado recusa', async () => {
    const pronto = montar(
      { state: 'pronto' },
      { courseSlugs: ['curso'], extra: { xp: 60, coins: 35 } },
    )
    const aberto = await pronto.service.trackUnitChest(crianca, KIDS, TRACK, U1)
    expect([aberto.xpAwarded, aberto.coinsAwarded]).toEqual([60, 35])
    expect(pronto.pagos).toEqual([{ unitId: U1, prize: { xp: 60, coins: 35 } }])
    const fechado = montar({ state: 'fechado' }, { courseSlugs: [], extra: null })
    expect(
      await fechado.service.trackUnitChest(crianca, KIDS, TRACK, U1).catch((e) => e),
    ).toBeInstanceOf(UnitNotCompletedError)
    expect(fechado.pagos).toEqual([])
    // Sem prêmio a mais, o baú da unidade fica marcado como aberto (o ledger, com zero).
    const zero = montar({ state: 'pronto' }, { courseSlugs: [], extra: null })
    await zero.service.trackUnitChest(crianca, KIDS, TRACK, U1)
    expect(zero.pagos).toEqual([{ unitId: U1, prize: { xp: 0, coins: 0 } }])
  })

  test('sete cursos podem levar mais de dois segundos sem pagar com a primeira autorização', async () => {
    const plan = { courseSlugs: Array.from({ length: 7 }, (_, i) => `curso-${i}`), extra: null }
    const ok = montar({ state: 'pronto' }, plan, { courseMs: 350 })
    const reward = await ok.service.trackUnitChest(crianca, KIDS, TRACK, U1)
    expect([reward.xpAwarded, reward.coinsAwarded]).toEqual([175, 105])
    expect(ok.pagos).toHaveLength(1)
    for (const options of [{ closeAtEnd: true }, { changeOwner: true }, { courseMs: 2100 }]) {
      const blocked = montar({ state: 'pronto' }, plan, { courseMs: 350, ...options })
      await expect(blocked.service.trackUnitChest(crianca, KIDS, TRACK, U1)).rejects.toThrow()
      expect(blocked.pagos).toEqual([])
    }
  })

  test('o evento do ledger e a missão "Abra 1 baú"', () => {
    expect(trackChestEvents(U1, { xp: 60, coins: 35 })).toEqual([
      { sourceType: 'track_chest', sourceId: U1, amount: 60, coins: 35 },
    ])
    expect(missionSourceTypes('unit_complete')).toEqual(['unit_complete', 'track_chest'])
  })
})
