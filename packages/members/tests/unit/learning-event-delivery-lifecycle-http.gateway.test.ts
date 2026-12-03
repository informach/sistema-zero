import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalLearningEventDeliveryLifecycle,
  type LearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  captureLearningEventLifecycle,
  LearningEventDeliveryLifecycleUnavailableError,
} from '../../src/domain/learning/learning-event-lifecycle'
import { createLearningEventDeliveryLifecycleHttpGateway } from '../../src/infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'

function fixture() {
  const base = Date.parse('2026-12-02T15:00:00Z'),
    id = randomUUID(),
    request = {
      purpose: 'learning_event_delivery_lifecycle' as const,
      operationId: randomUUID(),
      subjects: [
        { kind: 'adult_account' as const, accountId: id },
        { kind: 'learner_profile' as const, profileId: id },
      ],
    },
    records: LearningEventDeliveryLifecycle['records'] = [
      { kind: 'adult_account', accountId: id, account: null },
      {
        kind: 'learner_profile',
        profileId: id,
        profile: {
          profileId: id,
          creatorAccountSnapshotId: randomUUID(),
          status: 'active',
          admissionState: 'ready',
          createdAt: '2020-01-01T00:00:00.123456Z',
          detailsVersion: 2,
          registrationKind: 'legacy_private',
          custody: null,
        },
      },
    ],
    facts = LearningEventDeliveryLifecycleSchema.parse({
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request,
      records,
      checkedAt: new Date(base).toISOString(),
      validUntil: new Date(base + 1000).toISOString(),
      snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle({ request, records })),
    })
  let now = base
  return {
    base,
    request,
    facts,
    clock: () => new Date(now),
    set: (at: number) => {
      now = at
    },
  }
}
const failed = (promise: Promise<unknown>) =>
  promise.then(
    (value) => value,
    (error: unknown) => error,
  )

test('janela factual encerrada não reabre após retrocesso do relógio', () => {
  const f = fixture(),
    scope = captureLearningEventLifecycle(f.facts, f.request, f.clock)
  f.set(f.base + 1000)
  expect(scope.assertCurrent).toThrow(LearningEventDeliveryLifecycleUnavailableError)
  f.set(f.base + 1)
  expect(scope.assertCurrent).toThrow(LearningEventDeliveryLifecycleUnavailableError)
})

test('redirecionamento real não transporta a credencial privada do Auth a outro host', async () => {
  const f = fixture()
  let destinationCalls = 0
  const destination = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch: () => {
      destinationCalls++
      return Response.json(f.facts)
    },
  })
  const source = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch: () => Response.redirect(new URL('/captura', destination.url).toString(), 307),
  })
  try {
    const gateway = createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: source.url.toString(),
      internalToken: 'synthetic-redirect-guard',
      clock: f.clock,
    })
    expect(await failed(gateway.read(f.request))).toBeInstanceOf(
      LearningEventDeliveryLifecycleUnavailableError,
    )
    expect(destinationCalls).toBe(0)
  } finally {
    source.stop(true)
    destination.stop(true)
  }
})

test('fonte de eventos usa propósito próprio e preserva geração exata e namespaces com UUID igual', async () => {
  const f = fixture(),
    calls: unknown[] = [],
    gateway = createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: 'http://auth.internal',
      internalToken: 'token-sintetico',
      clock: f.clock,
      fetchImpl: async (url, init) => {
        calls.push([
          url.pathname,
          init?.method,
          init?.headers,
          init?.cache,
          JSON.parse(String(init?.body)),
        ])
        return Response.json(f.facts)
      },
    }),
    result = await gateway.read(f.request)
  expect(result).toEqual(f.facts)
  expect(calls).toEqual([
    [
      '/auth/internal/learning-event-delivery-lifecycle',
      'POST',
      { 'content-type': 'application/json', 'x-internal-token': 'token-sintetico' },
      'no-store',
      f.request,
    ],
  ])
  expect(Object.isFrozen(result.records[1])).toBe(true)
  expect(
    Object.isFrozen(
      result.records[1]?.kind === 'learner_profile' ? result.records[1].profile : null,
    ),
  ).toBe(true)
  expect(Object.isFrozen(result.request.subjects[0])).toBe(true)
})

test('ausência factual nunca substitui falha HTTP, contrato, echo ou hash', async () => {
  const f = fixture(),
    changed = { ...f.request, operationId: randomUUID() },
    altered = {
      ...f.facts,
      request: changed,
      snapshotHash: sha256Hex(
        canonicalLearningEventDeliveryLifecycle({ request: changed, records: f.facts.records }),
      ),
    }
  for (const response of [
    Response.json(f.facts, { status: 503 }),
    Response.json({}),
    Response.json(altered),
    Response.json({ ...f.facts, snapshotHash: '0'.repeat(64) }),
    Response.json({ ...f.facts, records: [...f.facts.records].reverse() }),
  ]) {
    const gateway = createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: 'http://auth.internal',
      internalToken: 'token',
      clock: f.clock,
      fetchImpl: async () => response,
    })
    expect(await failed(gateway.read(f.request))).toBeInstanceOf(
      LearningEventDeliveryLifecycleUnavailableError,
    )
  }
})

test('captura não renova a janela, rejeita futuro, relógio inválido e recuo durante transporte', async () => {
  const f = fixture(),
    captured = captureLearningEventLifecycle(f.facts, f.request, f.clock)
  f.set(f.base + 999)
  captured.assertCurrent()
  f.set(f.base + 1000)
  expect(() => captured.assertCurrent()).toThrow(LearningEventDeliveryLifecycleUnavailableError)
  for (const at of [NaN, f.base - 1, f.base + 1000]) {
    f.set(at)
    expect(() => captureLearningEventLifecycle(f.facts, f.request, f.clock)).toThrow(
      LearningEventDeliveryLifecycleUnavailableError,
    )
  }
  let calls = 0
  const gateway = createLearningEventDeliveryLifecycleHttpGateway({
    baseUrl: 'http://auth.internal',
    internalToken: 'token',
    clock: f.clock,
    fetchImpl: async () => {
      calls++
      f.set(f.base - 1)
      return Response.json(f.facts)
    },
  })
  f.set(NaN)
  expect(await failed(gateway.read(f.request))).toBeInstanceOf(
    LearningEventDeliveryLifecycleUnavailableError,
  )
  expect(calls).toBe(0)
  f.set(f.base)
  expect(await failed(gateway.read(f.request))).toBeInstanceOf(
    LearningEventDeliveryLifecycleUnavailableError,
  )
  expect(calls).toBe(1)
})

test('configuração ausente falha antes da rede e erro privado não escapa', async () => {
  const f = fixture()
  let calls = 0
  for (const config of [
    { baseUrl: undefined, internalToken: 'token' },
    { baseUrl: 'http://auth.internal', internalToken: undefined },
  ]) {
    const gateway = createLearningEventDeliveryLifecycleHttpGateway({
      ...config,
      clock: f.clock,
      fetchImpl: async () => {
        calls++
        throw new Error('SEGREDO_PRIVADO')
      },
    })
    expect(await failed(gateway.read(f.request))).toBeInstanceOf(
      LearningEventDeliveryLifecycleUnavailableError,
    )
  }
  expect(calls).toBe(0)
  const gateway = createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: 'http://auth.internal',
      internalToken: 'token',
      clock: f.clock,
      fetchImpl: async () => {
        throw new Error('SEGREDO_PRIVADO')
      },
    }),
    error = await failed(gateway.read(f.request))
  expect(error).toBeInstanceOf(LearningEventDeliveryLifecycleUnavailableError)
  expect(String(error)).not.toContain('SEGREDO_PRIVADO')
})

test('relógio não pode recuar entre fim da rede e captura dos fatos', async () => {
  const f = fixture(),
    times = [f.base, f.base + 10, f.base + 5]
  const gateway = createLearningEventDeliveryLifecycleHttpGateway({
    baseUrl: 'http://auth.internal',
    internalToken: 'token',
    clock: () => new Date(times.shift() ?? f.base + 5),
    fetchImpl: async () => Response.json(f.facts),
  })
  expect(await failed(gateway.read(f.request))).toBeInstanceOf(
    LearningEventDeliveryLifecycleUnavailableError,
  )
})
