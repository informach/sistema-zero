import { expect, spyOn, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { createContext } from '../../src/application/pipeline/context'
import { createPipeline } from '../../src/application/pipeline/pipeline'
import { createAuditStage } from '../../src/application/pipeline/stages/audit.stage'
import { createFinalizeStage } from '../../src/application/pipeline/stages/finalize.stage'
import { createProxyStage } from '../../src/application/pipeline/stages/proxy.stage'
import { createRouteResolveStage } from '../../src/application/pipeline/stages/route-resolve.stage'
import type { RateLimiter } from '../../src/application/rate-limit/rate-limiter'
import { loadEnv } from '../../src/infrastructure/config/env'
import {
  routeConfigSchema,
  serviceConfigSchema,
} from '../../src/infrastructure/config/gateway-config.schema'
import { RoundRobinLoadBalancer } from '../../src/infrastructure/load-balancing/round-robin.lb'
import { UpstreamStats } from '../../src/infrastructure/load-balancing/upstream-stats'
import { MetricsRegistry } from '../../src/infrastructure/observability/metrics-registry'
import { ProxyEngine } from '../../src/infrastructure/proxy/proxy-engine'
import { InMemoryHealthRegistry } from '../../src/infrastructure/resilience/health-registry'
import { StoreCircuitBreaker } from '../../src/infrastructure/resilience/store-circuit-breaker'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { createInMemoryStore } from '../../src/infrastructure/store/in-memory-store'
import { createGatewayApp } from '../../src/interfaces/http/gateway-plugin'

const canary = 'PRIVATE_PERSON_AND_TEXT_CANARY',
  opaqueInput = 'external_private_request_canary'
const rate: RateLimiter = {
  check: async () => ({ allowed: true, limit: 1, remaining: 1, retryAfterSeconds: 0, resetMs: 0 }),
  refund: async () => {},
}
async function run(status: number, protectedRoute: boolean, crash = false) {
  const logs: string[] = [],
    spies = [
      spyOn(console, 'log').mockImplementation((x) => logs.push(String(x))),
      spyOn(console, 'warn').mockImplementation((x) => logs.push(String(x))),
      spyOn(console, 'error').mockImplementation((x) => logs.push(String(x))),
    ]
  const emitted: unknown[] = []
  try {
    const route = routeConfigSchema.parse({
        id: 'protected-intake',
        methods: ['POST'],
        pathPattern: '/help/:id',
        service: protectedRoute ? 'helpdesk' : 'payments',
        telemetry: protectedRoute ? 'protected' : undefined,
        audit: {},
      }),
      registry = new RouteRegistry([route])
    const ctx = createContext({
      request: new Request(`http://gateway.test/help/${canary}?private=${canary}`, {
        method: 'POST',
        headers: { 'x-request-id': opaqueInput, 'user-agent': canary, 'x-private': canary },
        body: canary,
      }),
      clientIp: '203.0.113.199',
      logger: createLogger({ level: 'debug' }),
    })
    const pipeline = createPipeline(
      [
        createRouteResolveStage({
          resolver: registry,
          defaultVersion: 'v1',
          versionHeaders: { accept: 'accept', explicit: 'x-api-version' },
          maxBodyBytes: 10240,
        }),
        {
          name: 'effect',
          run(current) {
            current.principal = { kind: 'jwt', subject: canary }
            current.user = {
              id: canary,
              email: `${canary}@example.test`,
              firstName: canary,
              lastName: canary,
              role: 'admin',
              status: 'active',
            }
            current.logger.warn(canary, {
              identity: canary,
              headers: { secret: canary },
              error: new Error(canary),
            })
            if (crash) throw new Error(canary)
            return new Response('receipt', { status })
          },
        },
      ],
      [
        createAuditStage({
          emitter: {
            name: 'protected-telemetry-proof',
            async emit(event) {
              emitted.push(event)
            },
          },
        }),
        createFinalizeStage(rate, undefined, true),
      ],
    )
    const response = await pipeline.run(ctx)
    return { logs, emitted, response }
  } finally {
    for (const spy of spies) spy.mockRestore()
  }
}
for (const status of [200, 401, 404, 503])
  test(`rota protegida não identifica denunciante em ${status}`, async () => {
    const r = await run(status, true)
    expect(r.response.status).toBe(status)
    expect(r.logs.length).toBeGreaterThan(0)
    const all = r.logs.join('\n')
    expect(all).not.toContain(canary)
    expect(all).not.toContain(opaqueInput)
    expect(all).not.toContain('203.0.113.199')
    expect(r.emitted).toEqual([])
    for (const line of r.logs) {
      const data = JSON.parse(line)
      expect(
        Object.keys(data).every((k) =>
          [
            'level',
            'time',
            'message',
            'route',
            'method',
            'status',
            'latencyMs',
            'requestId',
          ].includes(k),
        ),
      ).toBe(true)
      expect(data.route).toBe('protected-intake')
      expect(data.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f-]{27}$/)
    }
  })
test('falha do stage não manda erro privado ao log nem à auditoria comum', async () => {
  const r = await run(200, true, true)
  expect(r.response.status).toBe(500)
  expect(r.logs.join('\n')).not.toContain(canary)
  expect(r.emitted).toEqual([])
})
test('rota comum mantém diagnóstico, identidade e auditoria previamente configurados', async () => {
  const r = await run(200, false)
  expect(r.logs.join('\n')).toContain(canary)
  expect(r.logs.join('\n')).toContain(opaqueInput)
  expect(r.emitted).toHaveLength(1)
})

for (const mode of ['network', 'abort', 'circuit'] as const)
  test(`proxy real aplica logger protegido antes de ${mode}`, async () => {
    const logs: string[] = [],
      spies = [
        spyOn(console, 'log').mockImplementation((x) => logs.push(String(x))),
        spyOn(console, 'warn').mockImplementation((x) => logs.push(String(x))),
        spyOn(console, 'error').mockImplementation((x) => logs.push(String(x))),
      ]
    try {
      const logger = createLogger({ level: 'debug' }),
        controller = new AbortController(),
        ctx = createContext({
          request: new Request(`http://gateway.test/help/${canary}`, {
            method: 'POST',
            headers: { 'x-request-id': opaqueInput },
            body: canary,
            signal: controller.signal,
          }),
          clientIp: '203.0.113.199',
          logger,
        })
      const route = routeConfigSchema.parse({
        id: 'protected-intake',
        methods: ['POST'],
        pathPattern: '/help/:id',
        service: 'helpdesk',
        telemetry: 'protected',
      })
      const registry = new RouteRegistry([route]),
        service = serviceConfigSchema.parse({
          name: 'helpdesk',
          upstreamGroups: { default: [{ url: 'http://upstream.test' }] },
        }),
        store = createInMemoryStore()
      const breaker = new StoreCircuitBreaker(store, () =>
        mode === 'circuit'
          ? { enabled: true, failureRate: 0.5, minThroughput: 1, cooldownMs: 60000 }
          : undefined,
      )
      if (mode === 'circuit') await breaker.onResult('helpdesk', canary, false)
      const engine = new ProxyEngine({
        logger,
        health: new InMemoryHealthRegistry(),
        stats: new UpstreamStats(),
        breaker,
        forwarder: {
          async forward() {
            if (mode === 'abort') controller.abort()
            throw new Error(canary)
          },
        },
      })
      const response = await createPipeline(
        [
          createRouteResolveStage({
            resolver: registry,
            defaultVersion: 'v1',
            versionHeaders: { accept: 'accept', explicit: 'x-api-version' },
            maxBodyBytes: 10240,
          }),
          createProxyStage({
            engine,
            getService: () => service,
            getTargets: () => [{ id: canary, baseUrl: 'http://upstream.test', weight: 1 }],
            getLoadBalancer: () => new RoundRobinLoadBalancer(),
            via: 'test',
            maxBodyBytes: 10240,
          }),
        ],
        [createFinalizeStage(rate, undefined, true)],
      ).run(ctx)
      expect(response.status).toBe(mode === 'abort' ? 499 : mode === 'circuit' ? 503 : 502)
      expect(logs.length).toBeGreaterThan(0)
      expect(logs.join('\n')).not.toContain(canary)
      expect(logs.join('\n')).not.toContain(opaqueInput)
      expect(response.headers.get('x-request-id')).toMatch(/^[0-9a-f]{8}-[0-9a-f-]{27}$/)
    } finally {
      for (const spy of spies) spy.mockRestore()
    }
  })
test('erro Elysia fora do pipeline reconsulta política de roteamento antes de registrar', async () => {
  const logs: string[] = [],
    spies = [
      spyOn(console, 'log').mockImplementation((x) => logs.push(String(x))),
      spyOn(console, 'warn').mockImplementation((x) => logs.push(String(x))),
      spyOn(console, 'error').mockImplementation((x) => logs.push(String(x))),
    ]
  try {
    const route = routeConfigSchema.parse({
        id: 'protected-intake',
        methods: ['POST'],
        pathPattern: '/help/:id',
        service: 'helpdesk',
        telemetry: 'protected',
      }),
      resolver = new RouteRegistry([route])
    const app = createGatewayApp({
      env: loadEnv({ NODE_ENV: 'test' }),
      logger: createLogger({ level: 'debug' }),
      pipeline: {
        async run() {
          throw new Error(canary)
        },
      },
      routing: {
        resolver,
        defaultVersion: 'v1',
        versionHeaders: { accept: 'accept', explicit: 'x-api-version' },
      },
      health: new InMemoryHealthRegistry(),
      store: createInMemoryStore(),
      metrics: new MetricsRegistry(),
      targetIds: [],
      getDraining: () => false,
      maxUpstreamTimeoutMs: 1000,
    })
    const response = await app.handle(
      new Request(`http://gateway.test/help/${canary}`, {
        method: 'POST',
        headers: { 'x-request-id': opaqueInput, 'x-private': canary },
        body: canary,
      }),
    )
    expect(response.status).toBe(500)
    expect(await response.text()).not.toContain(canary)
    expect(logs.length).toBeGreaterThan(0)
    expect(logs.join('\n')).not.toContain(canary)
    expect(logs.join('\n')).not.toContain(opaqueInput)
  } finally {
    for (const spy of spies) spy.mockRestore()
  }
})
