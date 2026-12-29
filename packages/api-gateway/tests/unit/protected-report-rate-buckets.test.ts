import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { createContext } from '../../src/application/pipeline/context'
import { createRateLimitStage } from '../../src/application/pipeline/stages/rate-limit.stage'
import { createRateLimiter } from '../../src/application/rate-limit/rate-limiter'
import { loadEnv } from '../../src/infrastructure/config/env'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { loadGatewayConfig } from '../../src/infrastructure/config/load-gateway-config'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { createInMemoryStore } from '../../src/infrastructure/store/in-memory-store'
import { silentLogger } from '../helpers'

const registry = new RouteRegistry(config.routes.map((r) => routeConfigSchema.parse(r)))
for (const [method, privatePath, normalPath, bucket, limit] of [
  ['GET', '/hub/admin/reports', '/hub/admin/spaces', 'hub-admin-read', 120],
  [
    'POST',
    '/hub/admin/reports/7f8ca8ea-78e5-4e45-9f0d-4c235e82f125/resolve',
    '/hub/admin/spaces',
    'hub-admin-write',
    60,
  ],
] as const)
  test(`relatos preservam bucket real ${bucket} com outras operações`, async () => {
    const stage = createRateLimitStage({
      rateLimiter: createRateLimiter(createInMemoryStore()),
      defaultMax: 1,
      defaultWindowMs: 60000,
    })
    for (let i = 0; i <= limit; i++) {
      const path = i % 2 ? privatePath : normalPath,
        ctx = createContext({
          request: new Request(`https://gateway.test${path}`, { method }),
          clientIp: '127.0.0.1',
          logger: silentLogger,
        })
      ctx.route = registry.resolve(method, path, 'v1')
      ctx.principal = { kind: 'jwt', subject: 'synthetic-current-operator' }
      const response = await stage.run(ctx)
      expect(ctx.rateLimit?.key).toBe(`rl:${bucket}:synthetic-current-operator`)
      expect(response?.status).toBe(i === limit ? 429 : undefined)
    }
  })

const env = loadEnv({
  NODE_ENV: 'test',
  JWT_HS256_SECRET: 'synthetic-jwt-secret-with-over-thirty-two-characters',
})
const common = {
  methods: ['POST'],
  service: 'hub',
  auth: { required: true, mode: 'any', strategies: ['jwt'] },
}
const rates = { max: 2, windowMs: 60000, by: 'principal' }
const base = {
  services: { hub: { name: 'hub', upstreamGroups: { default: [{ url: 'http://hub.test' }] } } },
}
test('boot aceita separação de telemetria com bucket e identidade integralmente iguais', async () => {
  const parsed = await loadGatewayConfig(env, {
    ...base,
    routes: [
      { ...common, id: 'old', pathPattern: '/old', rateLimit: rates },
      {
        ...common,
        id: 'private',
        pathPattern: '/private',
        telemetry: 'protected',
        rateLimit: { ...rates, bucketId: 'old' },
      },
    ],
  })
  expect(parsed.routes[1]?.rateLimit?.bucketId).toBe('old')
})
test('boot recusa divergência de regra ou identidade base no mesmo bucket', async () => {
  for (const change of [
    { rateLimit: { ...rates, bucketId: 'old', max: 3 } },
    { rateLimit: { ...rates, bucketId: 'old', windowMs: 30000 } },
    { rateLimit: { ...rates, bucketId: 'old', by: 'ip' } },
    { auth: { required: true, mode: 'any', strategies: ['hmac'] } },
  ]) {
    let error: unknown
    try {
      await loadGatewayConfig(env, {
        ...base,
        routes: [
          { ...common, id: 'old', pathPattern: '/old', rateLimit: rates },
          {
            ...common,
            id: 'private',
            pathPattern: '/private',
            rateLimit: { ...rates, bucketId: 'old' },
            ...change,
          },
        ],
      })
    } catch (e) {
      error = e
    }
    expect(String(error)).toContain('bucketId "old"')
  }
})
test('boot recusa campo de ator diferente em bucket HMAC compartilhado', async () => {
  const auth = { required: true, mode: 'any', strategies: ['hmac'] },
    rateLimit = { max: 2, windowMs: 60000, by: 'json-field', field: 'actor.profileId' }
  let error: unknown
  try {
    await loadGatewayConfig(env, {
      ...base,
      routes: [
        { ...common, auth, id: 'old', pathPattern: '/old', rateLimit },
        {
          ...common,
          auth,
          id: 'private',
          pathPattern: '/private',
          rateLimit: { ...rateLimit, bucketId: 'old', field: 'actor.accountId' },
        },
      ],
    })
  } catch (e) {
    error = e
  }
  expect(String(error)).toContain('bucketId "old"')
})
