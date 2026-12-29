import { expect, test } from 'bun:test'
import { Elysia } from 'elysia'
import { MetricsRegistry } from '../../src/infrastructure/observability/metrics-registry'
import { StoreCircuitBreaker } from '../../src/infrastructure/resilience/store-circuit-breaker'
import { createInMemoryStore } from '../../src/infrastructure/store/in-memory-store'
import { metricsRoutes } from '../../src/interfaces/http/routes/metrics.routes'

const config = { enabled: true, failureRate: 0.5, minThroughput: 4, cooldownMs: 10_000 }

test('inspection observes cooldown without taking a trial or exposing its token', async () => {
  let now = Date.now()
  const store = createInMemoryStore(),
    breaker = new StoreCircuitBreaker(
      store,
      () => config,
      0,
      () => now,
    )
  await breaker.beforeCall('hub', 'up')
  for (let index = 0; index < 4; index++) await breaker.onResult('hub', 'up', false)
  const state = structuredClone(await store.get('cb:state:hub:up'))
  expect(await breaker.inspect('hub', 'up')).toMatchObject({
    enabled: true,
    state: 'open',
    localState: 'open',
    openedAtUnixMs: now,
    observedAtUnixMs: now,
    cooldownRemainingMs: 10_000,
  })
  now += 10_001
  expect((await breaker.inspect('hub', 'up')).cooldownRemainingMs).toBe(0)
  expect(await store.get('cb:state:hub:up')).toEqual(state)
  const trial = await breaker.beforeCall('hub', 'up')
  expect(trial.allow).toBe(true)
  if (!trial.token) throw new Error('Expected a real trial token.')
  const inspected = await breaker.inspect('hub', 'up')
  expect(inspected).toMatchObject({
    state: 'half-open',
    trialPending: true,
    cooldownRemainingMs: null,
  })
  expect(JSON.stringify(inspected)).not.toContain(trial.token)
  expect((await breaker.beforeCall('hub', 'up')).allow).toBe(false)
  await breaker.onResult('hub', 'up', true, trial.token)
  expect((await breaker.inspect('hub', 'up')).state).toBe('closed')
})

test('inspection distinguishes invalid stored state and unavailable storage', async () => {
  const store = createInMemoryStore()
  await store.set('cb:state:hub:up', { unexpected: 'private-value' }, 10_000)
  const breaker = new StoreCircuitBreaker(store, () => config)
  const invalid = await breaker.inspect('hub', 'up')
  expect(invalid.state).toBe('invalid')
  expect(JSON.stringify(invalid)).not.toContain('private-value')
  const unavailable = new StoreCircuitBreaker(
    {
      ...store,
      get: async () => {
        throw new Error('offline')
      },
    },
    () => config,
  )
  expect((await unavailable.inspect('hub', 'up')).state).toBe('unavailable')
})

test('circuit observations require the existing metrics token and leave Prometheus unchanged', async () => {
  const store = createInMemoryStore(),
    breaker = new StoreCircuitBreaker(store, () => config)
  let inspections = 0
  const app = new Elysia().use(
    metricsRoutes({
      metrics: new MetricsRegistry(),
      token: 'synthetic-metrics-token',
      health: {
        isHealthy: () => true,
        recordSuccess() {},
        recordFailure() {},
        snapshot: () => ({}),
      },
      circuits: async () => {
        inspections++
        return [await breaker.inspect('hub', 'up')]
      },
    }),
  )
  const url = 'http://localhost/metrics',
    headers = { 'x-metrics-token': 'synthetic-metrics-token' }
  expect((await app.handle(new Request(url))).status).toBe(401)
  expect(inspections).toBe(0)
  const response = await app.handle(new Request(url, { headers }))
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toMatchObject({
    circuits: [{ serviceId: 'hub', upstreamId: 'up', state: 'closed' }],
  })
  expect(inspections).toBe(1)
  expect((await app.handle(new Request(`${url}?format=prom`, { headers }))).status).toBe(200)
  expect(inspections).toBe(1)
})
