/** Protocolo/facade com portas sintéticas explícitas; não é classificação produtiva do histórico. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import {
  canonicalRankingCohortFacts,
  type RankingCohortFactsRequest,
  RankingCohortFactsRequestSchema,
  RankingCohortFactsSchema,
} from '@sistemazero/core/ranking-cohort-facts'
import { sha256Hex } from '@sistemazero/core/security'
import {
  type SubjectFinancialFactsTarget,
  subjectFinancialFactsKey,
} from '@sistemazero/core/subject-financial-facts'
import { PrepareCurrentCohortService } from '../../src/application/gamification/prepare-current-cohort.service'
import {
  CohortCaptureSchema,
  type CohortScope,
  CohortScopeSchema,
  CurrentCohortEvidence,
  CurrentCohortUnavailableError,
  CurrentCohortWindow,
  cohortCaptureHash,
} from '../../src/domain/gamification/current-cohort'
import type { GamificationCohortRepository } from '../../src/domain/ports/gamification-cohort.port'
import { createRankingCohortFactsHttpGateway } from '../../src/infrastructure/gateways/ranking-cohort-facts-http.gateway'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

const base = Date.parse('2026-12-03T12:00:00.000Z'),
  birth = '2026-01-01T00:00:00.123456Z'
function fixture(size = 1) {
  let time = base
  const clock = () => new Date(time),
    viewer = currentLearningActorFixture({
      kind: 'adult_account',
      accountId: randomUUID(),
      role: 'customer',
      clock,
      authCreatedAtUTC6: birth,
    })
  const scope: CohortScope = {
      kind: 'ranking',
      monthKey: 'm:2026-12',
      audience: 'adult',
      xpSnapshot: { kind: 'capture' },
    },
    body = {
      scope,
      xpSnapshot: '100:100:',
      candidates: Array.from(
        { length: size },
        (): { target: SubjectFinancialFactsTarget; factsHash: string } => ({
          target: {
            identity: { kind: 'adult_account', accountId: randomUUID() },
            generationCreatedAt: birth,
          },
          factsHash: 'a'.repeat(64),
        }),
      ).sort((a, b) =>
        subjectFinancialFactsKey(a.target).localeCompare(subjectFinancialFactsKey(b.target)),
      ),
    }
  const capture = CohortCaptureSchema.parse({ ...body, fingerprint: cohortCaptureHash(body) })
  const store: GamificationCohortRepository = {
    async capture() {
      return capture
    },
    async readQualified() {
      throw new Error('Leitor SQL não é dublado como aceite.')
    },
  }
  const window = () => CurrentCohortWindow.begin(viewer, clock, randomUUID())
  return {
    viewer,
    scope,
    capture,
    store,
    clock,
    window,
    setTime: (value: number) => {
      time = value
    },
  }
}
function response(input: RankingCohortFactsRequest) {
  const records = input.targets.map((target) => ({
    target,
    result: { state: 'not_current' as const, reason: 'absent' as const },
  }))
  return RankingCohortFactsSchema.parse({
    source: 'auth-ranking-cohort-facts-v1',
    request: input,
    records,
    checkedAt: input.window.checkedAt,
    validUntil: input.window.validUntil,
    snapshotHash: sha256Hex(canonicalRankingCohortFacts({ request: input, records })),
  })
}
const requestFor = (f: ReturnType<typeof fixture>, window: CurrentCohortWindow) =>
  RankingCohortFactsRequestSchema.parse({
    purpose: 'ranking_cohort_facts_v1',
    operationId: window.operationId,
    targets: f.capture.candidates.map((row) => row.target),
    window: { checkedAt: window.checkedAt, validUntil: window.validUntil },
  })
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
test('gateway usa path/token/consumer corretos, não encaminha identidade humana e não segue redirect/cache', async () => {
  const f = fixture(),
    window = f.window(),
    input = requestFor(f, window)
  let calls = 0
  const gateway = createRankingCohortFactsHttpGateway({
    baseUrl: 'http://auth.example.invalid/base',
    internalToken: 'private-ranking',
    fetchImpl: async (url, init) => {
      calls++
      expect(url.pathname).toBe('/auth/internal/ranking-cohort-facts')
      expect(init.redirect).toBe('error')
      expect(init.cache).toBe('no-store')
      expect(init.headers).toEqual({
        'content-type': 'application/json',
        'x-internal-token': 'private-ranking',
        'x-consumer-id': 'members',
      })
      expect(init.signal).toBeInstanceOf(AbortSignal)
      return Response.json(
        response(RankingCohortFactsRequestSchema.parse(JSON.parse(String(init.body)))),
      )
    },
  })
  expect((await gateway.read(input, window)).request).toEqual(input)
  expect(calls).toBe(1)
})
test('qualquer eco/hash/µs/status divergente fecha a evidência, nunca aceita conjunto parcial', async () => {
  const variants = ['hash', 'operation', 'generation', 'partial', 'status']
  for (const variant of variants) {
    const f = fixture(),
      window = f.window(),
      input = requestFor(f, window),
      frame = response(input)
    const gateway = createRankingCohortFactsHttpGateway({
      baseUrl: 'http://auth.example.invalid',
      internalToken: 'private',
      fetchImpl: async () => {
        if (variant === 'status') return Response.json(frame, { status: 307 })
        if (variant === 'hash') return Response.json({ ...frame, snapshotHash: '0'.repeat(64) })
        if (variant === 'operation')
          return Response.json({
            ...frame,
            request: { ...frame.request, operationId: randomUUID() },
          })
        if (variant === 'partial') return Response.json({ ...frame, records: [] })
        return Response.json({
          ...frame,
          records: frame.records.map((record) => ({
            ...record,
            target: { ...record.target, generationCreatedAt: '2026-01-01T00:00:00.123457Z' },
          })),
        })
      },
    })
    expect(await failure(gateway.read(input, window))).toBeInstanceOf(CurrentCohortUnavailableError)
    expect(() => window.assertCurrent()).toThrow(CurrentCohortUnavailableError)
  }
})
test('prazo original inclui captura, transporte e parse; relógio regressivo não reabre janela', async () => {
  const f = fixture(),
    window = f.window(),
    input = requestFor(f, window)
  const gateway = createRankingCohortFactsHttpGateway({
    baseUrl: 'http://auth.example.invalid',
    internalToken: 'private',
    fetchImpl: async () => {
      f.setTime(base + 2000)
      return Response.json(response(input))
    },
  })
  expect(await failure(gateway.read(input, window))).toBeInstanceOf(CurrentCohortUnavailableError)
  f.setTime(base)
  expect(() => window.assertCurrent()).toThrow()
  const g = fixture(),
    other = g.window()
  g.setTime(base - 1)
  expect(() => other.assertCurrent()).toThrow()
  g.setTime(base)
  expect(() => other.assertCurrent()).toThrow()
})
test('façade completa >200 alvos em batches50 com concorrência máxima4 e um único relógio', async () => {
  const f = fixture(201),
    waiting: Array<() => void> = [],
    started = Promise.withResolvers<void>()
  let active = 0,
    maxActive = 0,
    calls = 0
  const service = new PrepareCurrentCohortService(
    f.store,
    {
      async read(input) {
        calls++
        active++
        maxActive = Math.max(maxActive, active)
        if (calls <= 4) {
          const barrier = Promise.withResolvers<void>()
          waiting.push(() => barrier.resolve())
          if (calls === 4) started.resolve()
          await barrier.promise
        }
        expect(input.window.checkedAt).toBe(f.viewer.checkedAt)
        expect(input.targets.length).toBeLessThanOrEqual(50)
        active--
        return response(input)
      },
    },
    f.clock,
  )
  const pending = service.prepare(f.viewer, f.scope)
  await started.promise
  expect(calls).toBe(4)
  for (const release of waiting) release()
  const evidence = await pending
  expect(evidence).toBeInstanceOf(CurrentCohortEvidence)
  expect(evidence.records.length).toBe(201)
  expect(calls).toBe(5)
  expect(maxActive).toBe(4)
  expect(
    evidence.capture.candidates.some(
      (row) =>
        subjectFinancialFactsKey(row.target) ===
        `adult_account:${f.viewer.identity.kind === 'adult_account' ? f.viewer.identity.accountId : ''}`,
    ),
  ).toBe(false)
})
test('coorte vazia factual não fabrica viewerXP0 nem RPC para participante fictício', async () => {
  const f = fixture(0)
  let calls = 0
  const evidence = await new PrepareCurrentCohortService(
    f.store,
    {
      async read(input) {
        calls++
        return response(input)
      },
    },
    f.clock,
  ).prepare(f.viewer, f.scope)
  expect(evidence.records.length).toBe(0)
  expect(calls).toBe(0)
  expect(evidence.window.viewer.identity).toEqual(f.viewer.identity)
})
test('qualquer C unqualified impede aceitação integral mesmo com outros alvos observados', async () => {
  const f = fixture(),
    window = f.window(),
    input = requestFor(f, window),
    target = input.targets[0]
  if (target?.identity.kind !== 'adult_account') throw new Error('Fixture adulta ausente.')
  const result = {
      state: 'observed' as const,
      lifecycle: {
        kind: 'adult_account' as const,
        accountId: target.identity.accountId,
        account: { active: true, createdAt: birth },
      },
      financialOrigin: {
        state: 'unqualified' as const,
        reason: 'financial_source_unproven' as const,
      },
    },
    records = [{ target, result }]
  const frame = RankingCohortFactsSchema.parse({
    ...response(input),
    records,
    snapshotHash: sha256Hex(canonicalRankingCohortFacts({ request: input, records })),
  })
  expect(() => CurrentCohortEvidence.accept(window, f.capture, [frame])).toThrow(
    CurrentCohortUnavailableError,
  )
})

test('TCP real não vaza token/comando por307 para outro endpoint', async () => {
  let leaked = 0
  const target = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch: async (request) => {
      await request.text()
      leaked++
      return Response.json({ forbidden: true })
    },
  })
  const source = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    fetch: () =>
      new Response(null, {
        status: 307,
        headers: { location: `http://127.0.0.1:${target.port}/wrong` },
      }),
  })
  try {
    const f = fixture(),
      window = f.window(),
      gateway = createRankingCohortFactsHttpGateway({
        baseUrl: `http://127.0.0.1:${source.port}`,
        internalToken: 'TOKEN-CANARIO-SOMENTE-FIXTURE',
      })
    expect(await failure(gateway.read(requestFor(f, window), window))).toBeInstanceOf(
      CurrentCohortUnavailableError,
    )
    expect(leaked).toBe(0)
  } finally {
    await source.stop(true)
    await target.stop(true)
  }
})

test('scope prepara snapshotXP/tupla sem aceitar cursorV2 ou confundir membership com ranking', () => {
  const f = fixture(),
    { fingerprint: _fingerprint, ...body } = f.capture
  expect(
    CohortScopeSchema.safeParse({
      kind: 'ranking',
      monthKey: 'm:2026-12',
      audience: 'adult',
      cursor: 'v2',
    }).success,
  ).toBe(false)
  expect(CohortCaptureSchema.safeParse({ ...f.capture, xpSnapshot: null }).success).toBe(false)
  const scope: CohortScope = {
    kind: 'league',
    audience: 'adult',
    weekKey: 'w:2026-11-30',
    tier: 'bronze',
  }
  const league = { ...body, scope, xpSnapshot: null }
  expect(
    CohortCaptureSchema.safeParse({ ...league, fingerprint: cohortCaptureHash(league) }).success,
  ).toBe(true)
  expect(CohortScopeSchema.safeParse({ ...scope, tier: 'inventado' }).success).toBe(false)
  const replay: CohortScope = {
    kind: 'ranking',
    monthKey: 'm:2026-12',
    audience: 'adult',
    xpSnapshot: { kind: 'replay', value: '101:101:' },
  }
  expect(CohortCaptureSchema.safeParse({ ...f.capture, scope: replay }).success).toBe(false)
})

test('captura de outro escopo não é readotada nem dispara RPC', async () => {
  const f = fixture()
  let calls = 0
  const service = new PrepareCurrentCohortService(
    {
      ...f.store,
      async capture() {
        const scope: CohortScope = {
            kind: 'ranking',
            monthKey: 'm:2026-12',
            audience: 'adult',
            xpSnapshot: { kind: 'replay', value: '101:101:' },
          },
          body = { scope, xpSnapshot: '101:101:', candidates: f.capture.candidates }
        return CohortCaptureSchema.parse({ ...body, fingerprint: cohortCaptureHash(body) })
      },
    },
    {
      async read(input) {
        calls++
        return response(input)
      },
    },
    f.clock,
  )
  expect(await failure(service.prepare(f.viewer, f.scope))).toBeInstanceOf(
    CurrentCohortUnavailableError,
  )
  expect(calls).toBe(0)
})

test('evidência congela fatos profundamente e não renova lease menor do source', () => {
  const f = fixture(),
    window = f.window(),
    input = requestFor(f, window),
    target = input.targets[0]
  if (target?.identity.kind !== 'adult_account') throw new Error('Fixture adulta ausente.')
  const records = [
    {
      target,
      result: {
        state: 'observed' as const,
        lifecycle: {
          kind: 'adult_account' as const,
          accountId: target.identity.accountId,
          account: { active: true, createdAt: birth },
        },
        financialOrigin: {
          state: 'known' as const,
          kind: 'adult_self' as const,
          accountId: target.identity.accountId,
        },
      },
    },
  ]
  const frame = RankingCohortFactsSchema.parse({
    ...response(input),
    records,
    validUntil: new Date(base + 100).toISOString(),
    snapshotHash: sha256Hex(canonicalRankingCohortFacts({ request: input, records })),
  })
  const evidence = CurrentCohortEvidence.accept(window, f.capture, [frame]),
    record = evidence.records[0]
  if (
    record?.result.state !== 'observed' ||
    record.result.lifecycle.kind !== 'adult_account' ||
    !record.result.lifecycle.account
  )
    throw new Error('Fixture observada ausente.')
  const account = record.result.lifecycle.account
  expect(() => {
    account.active = false
  }).toThrow()
  expect(evidence.window.validUntil).toBe(new Date(base + 100).toISOString())
  f.setTime(base + 100)
  expect(() => evidence.assertCurrent()).toThrow(CurrentCohortUnavailableError)
  f.setTime(base)
  expect(() => evidence.assertCurrent()).toThrow(CurrentCohortUnavailableError)
})

test('perfil terminal comprovado mantém motivo factual sem exigir C; ativo não qualificado permanece hold', () => {
  const clock = () => new Date(base),
    viewer = currentLearningActorFixture({
      kind: 'learner_profile',
      profileId: randomUUID(),
      creatorAccountSnapshotId: randomUUID(),
      authorizerAccountId: randomUUID(),
      familyId: randomUUID(),
      financialOriginAccountId: randomUUID(),
      clock,
      authCreatedAtUTC6: birth,
    }),
    target: SubjectFinancialFactsTarget = {
      identity: {
        kind: 'learner_profile',
        profileId: randomUUID(),
        creatorAccountSnapshotId: randomUUID(),
      },
      generationCreatedAt: birth,
    }
  const scope: CohortScope = {
      kind: 'ranking',
      monthKey: 'm:2026-12',
      audience: 'kids',
      xpSnapshot: { kind: 'capture' },
    },
    body = { scope, xpSnapshot: '100:100:', candidates: [{ target, factsHash: 'a'.repeat(64) }] },
    capture = CohortCaptureSchema.parse({ ...body, fingerprint: cohortCaptureHash(body) })
  if (target.identity.kind !== 'learner_profile') throw new Error('Fixture infantil ausente.')
  const identity = target.identity
  for (const status of ['archived', 'active'] as const) {
    const window = CurrentCohortWindow.begin(viewer, clock, randomUUID()),
      request = RankingCohortFactsRequestSchema.parse({
        purpose: 'ranking_cohort_facts_v1',
        operationId: window.operationId,
        targets: [target],
        window: { checkedAt: window.checkedAt, validUntil: window.validUntil },
      })
    const profile = {
      profileId: identity.profileId,
      creatorAccountSnapshotId: identity.creatorAccountSnapshotId,
      createdAt: birth,
      status,
      admissionState: 'ready',
      detailsVersion: 1,
      custody: null,
      registrationKind: 'unproven',
    }
    const projected = [
      {
        target,
        result: {
          state: 'observed',
          lifecycle: { kind: 'learner_profile', profileId: identity.profileId, profile },
          financialOrigin: { state: 'unqualified', reason: 'registration_unproven' },
        },
      },
    ]
    const frame = RankingCohortFactsSchema.parse({
      source: 'auth-ranking-cohort-facts-v1',
      request,
      records: projected,
      checkedAt: request.window.checkedAt,
      validUntil: request.window.validUntil,
      snapshotHash: sha256Hex(canonicalRankingCohortFacts({ request, records: projected })),
    })
    if (status === 'active')
      expect(() => CurrentCohortEvidence.accept(window, capture, [frame])).toThrow(
        CurrentCohortUnavailableError,
      )
    else
      expect(
        CurrentCohortEvidence.accept(window, capture, [frame]).records[0]?.result,
      ).toMatchObject({
        state: 'observed',
        lifecycle: { profile: { status: 'archived' } },
        financialOrigin: { state: 'unqualified' },
      })
  }
})

test('falha da coorte mantém o erro para a tela e sinaliza ao gateway que não repita a conferência', () => {
  const result = buildErrorResponse({
    code: 'UNKNOWN',
    error: new CurrentCohortUnavailableError(),
    logger: createLogger({ level: 'error' }),
  })
  expect(result.status).toBe(503)
  expect(result.body.error.code).toBe('CURRENT_COHORT_UNAVAILABLE')
  expect(result.headers?.['x-sz-planned-pause']).toBe('current-cohort')
})
