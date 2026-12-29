import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { CurrentRankingService } from '../../src/application/gamification/current-ranking.service'
import { NativeOwnGamificationService } from '../../src/application/gamification/native-own-gamification.service'
import { CurrentCohortWindow } from '../../src/domain/gamification/current-cohort'
import { CurrentRankingAges } from '../../src/domain/gamification/current-ranking'
import { ADULT_LEARNER_BAND_READING } from '../../src/domain/learner-band/learner-band-snapshot'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

test('coorte opcional lenta conserva dados próprios antes do prazo original e descarta resposta tardia', async () => {
  const start = performance.now(),
    clock = () => new Date()
  const source = currentLearningActorFixture({
    kind: 'adult_account',
    accountId: randomUUID(),
    role: 'customer',
    clock,
    authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
  })
  let signal: AbortSignal | undefined,
    deadline: string | undefined,
    late = false
  const deps = {
    clock,
    actors: { resolve: async () => source },
    store: {
      me: async () => {
        await new Promise((resolve) => setTimeout(resolve, 1000))
        return { xp: 100, coins: { balance: 7 } }
      },
    },
    bands: { readingOf: async () => ADULT_LEARNER_BAND_READING },
    tools: { forSession: async () => ({}) },
    courses: {},
    community: {},
    ranking: {
      monthly: async (
        _actor: unknown,
        options: Parameters<CurrentRankingService['monthly']>[1],
      ) => {
        signal = options.signal
        deadline = options.validUntil
        // Esta porta ignora o cancelamento de propósito: o orçamento externo também deve protegê-la.
        await new Promise((resolve) => setTimeout(resolve, 1500))
        late = true
        return { me: { position: 1 }, total: 1 }
      },
    },
  } as unknown as ConstructorParameters<typeof NativeOwnGamificationService>[0]
  const result = await new NativeOwnGamificationService(deps).me(source.actor, 'adult', true)
  const elapsed = performance.now() - start
  expect(result.xp).toBe(100)
  expect(result.coins.balance).toBe(7)
  expect(result.rankingUnavailable).toBe(true)
  expect(result).not.toHaveProperty('ranking')
  expect(signal?.aborted).toBe(true)
  expect(Date.parse(deadline!)).toBe(Date.parse(source.validUntil) - 300)
  expect(elapsed).toBeLessThan(2000)
  expect(late).toBe(false)
  await new Promise((resolve) => setTimeout(resolve, 1000))
  expect(late).toBe(true)
  expect(result).not.toHaveProperty('ranking')
  expect(result.xp).toBe(100)
}, 6000)

test('faixa pessoal do dia anterior expira à meia-noite de São Paulo dentro da janela original', () => {
  let at = Date.parse('2026-12-10T02:59:59.900Z')
  const clock = () => new Date(at),
    profileId = randomUUID(),
    account = randomUUID()
  const viewer = currentLearningActorFixture({
    kind: 'learner_profile',
    profileId,
    creatorAccountSnapshotId: account,
    authorizerAccountId: account,
    familyId: randomUUID(),
    financialOriginAccountId: account,
    clock,
    authCreatedAtUTC6: '2020-01-01T00:00:00.000001Z',
  })
  const window = CurrentCohortWindow.begin(viewer, clock, randomUUID())
  const evidence = {
    window,
    capture: { candidates: [{ target: { identity: viewer.identity } }] },
    assertCurrent: () => window.assertCurrent(),
  } as unknown as Parameters<typeof CurrentRankingAges.accept>[0]
  const ages = CurrentRankingAges.accept(evidence, [
    {
      today: '2026-12-09',
      bands: [{ profileId, band: 'visionario' }],
    },
  ])
  expect(window.validUntil).toBe('2026-12-10T03:00:00.000Z')
  expect(ages.viewerBand).toBe('visionario')
  at += 200
  let errorCode: string | undefined
  try {
    void ages.viewerBand
  } catch (error) {
    errorCode = (error as { code: string }).code
  }
  expect(errorCode).toBe('CURRENT_COHORT_UNAVAILABLE')
})

test('não monta a coorte oculta e respeita a escolha da família mesmo na Faísca', async () => {
  const account = randomUUID()
  let ranking: boolean | null = null
  let stale = false
  let calls = 0
  const source = currentLearningActorFixture({
    kind: 'learner_profile',
    profileId: randomUUID(),
    creatorAccountSnapshotId: account,
    authorizerAccountId: account,
    familyId: randomUUID(),
    financialOriginAccountId: account,
    clock: () => new Date(),
    authCreatedAtUTC6: '2020-01-01T00:00:00.000001Z',
  })
  const service = new NativeOwnGamificationService({
    clock: () => new Date(),
    actors: { resolve: async () => source },
    store: {
      me: async () => ({ xp: 12, parentControls: { ranking } }),
      celebrateBand: async () => ({ view: null, coinsGranted: 0 }),
    },
    bands: { readingOf: async () => ({ ageBand: 'faisca', view: { band: 'explorador', stale } }) },
    tools: { forSession: async () => ({}) },
    ranking: {
      monthly: async () => {
        calls++
        return { me: { position: 1 }, total: 3 }
      },
    },
  } as unknown as ConstructorParameters<typeof NativeOwnGamificationService>[0])
  const read = () => service.me(source.actor, 'kids', true)
  expect(await read()).not.toHaveProperty('ranking')
  ranking = false
  expect(await read()).not.toHaveProperty('ranking')
  expect(calls).toBe(0)
  ranking = true
  expect(await read()).toHaveProperty('ranking.position', 1)
  stale = true
  ranking = null
  await read()
  expect(calls).toBe(2)
})
