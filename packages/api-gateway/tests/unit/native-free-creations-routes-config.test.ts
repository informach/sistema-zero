import { expect, test } from 'bun:test'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { nativeFreeCreationsBodyLimit } from '../../../members/src/interfaces/http/native-free-creations-body-limit'
import config from '../../gateway.config'
import { createAuthChain } from '../../src/application/auth/auth-chain'
import { createHmacStrategy } from '../../src/application/auth/hmac.strategy'
import { createAuthStage } from '../../src/application/pipeline/stages/auth.stage'
import { createRateLimitStage } from '../../src/application/pipeline/stages/rate-limit.stage'
import { createRouteResolveStage } from '../../src/application/pipeline/stages/route-resolve.stage'
import { createRateLimiter } from '../../src/application/rate-limit/rate-limiter'
import {
  consumerConfigSchema,
  routeConfigSchema,
} from '../../src/infrastructure/config/gateway-config.schema'
import { nativeFreeCreationsGatewayRoutes } from '../../src/infrastructure/config/native-free-creations-routes'
import { createStaticConsumerRepository } from '../../src/infrastructure/routing/consumer-registry'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { createInMemoryStore } from '../../src/infrastructure/store/in-memory-store'
import { makeContext } from '../helpers'

const routes = nativeFreeCreationsGatewayRoutes([]).map((route) => routeConfigSchema.parse(route))
const registry = new RouteRegistry(routes)
const subject = '11111111-1111-4111-8111-111111111111'
const secret = 'test-only-free-creations-hmac-secret'
function route(kind: 'learner' | 'adult', operation = 'list') {
  const resolved = registry.resolve(
    'POST',
    `/members/internal/free-creations/${kind}/${operation}`,
    'v1',
  )
  if (!resolved) throw new Error('Missing prepared route')
  return resolved
}
function context(
  kind: 'learner' | 'adult',
  id = subject,
  operation = 'list',
  consumer = 'member-shell',
  signed = true,
) {
  const path = `/members/internal/free-creations/${kind}/${operation}`,
    body = JSON.stringify({
      actor: kind === 'learner' ? { actor: { profileId: id } } : { accountId: id },
    }),
    timestamp = Math.floor(Date.now() / 1000)
  const signature = signHmac(
    secret,
    canonicalHmacMessage({ method: 'POST', path, body }),
    timestamp,
  )
  const ctx = makeContext({
    method: 'POST',
    url: `http://gateway${path}`,
    body,
    headers: signed
      ? { 'x-consumer-id': consumer, 'x-signature': `t=${timestamp},v1=${signature}` }
      : { authorization: 'Bearer not-an-internal-proof' },
  })
  ctx.route = route(kind, operation)
  return ctx
}
const auth = createAuthStage(
  createAuthChain({
    hmac: createHmacStrategy({
      consumers: createStaticConsumerRepository(
        ['member-shell', 'funnel'].map((id) =>
          consumerConfigSchema.parse({ id, hmacSecret: secret }),
        ),
      ),
      toleranceSeconds: 300,
    }),
  }),
)

test('24 literal routes are private/protected, preserve rates, match Members limits and are registered once', () => {
  expect(routes).toHaveLength(24)
  expect(new Set(routes.map((r) => r.id)).size).toBe(24)
  for (const r of routes) {
    expect(r.auth).toEqual({
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['member-shell'],
    })
    expect(r.telemetry).toBe('protected')
    expect(r.audit).toBeUndefined()
    expect(r.maxBodyBytes).toBe(nativeFreeCreationsBodyLimit(r.pathPattern))
    expect(r.rateLimit?.field).toBe(
      r.pathPattern.includes('/learner/') ? 'actor.actor.profileId' : 'actor.accountId',
    )
    expect(r.rateLimit?.by).toBe('json-field')
    // Virada, lote V5: no registro, escuras antes da V7 (o Members recusa fora de `canonical`).
    expect(config.routes.filter((active) => active.id === r.id)).toHaveLength(1)
  }
  for (const kind of ['learner', 'adult'] as const) {
    for (const [operation, max] of [
      ['list', 120],
      ['reserve', 300],
      ['confirm', 300],
      ['download', 300],
      ['remove', 120],
    ] as const)
      expect(route(kind, operation).route.rateLimit?.max).toBe(max)
  }
  for (const path of [
    '/members/internal/free-creations/admin/list',
    '/members/internal/free-creations/learner/unknown',
    '/members/internal/free-creations/learner/list/extra',
  ])
    expect(registry.resolve('POST', path, 'v1')).toBeUndefined()
  expect(
    registry.resolve('GET', '/members/internal/free-creations/learner/list', 'v1'),
  ).toBeUndefined()
})

test('real HMAC strategy accepts only member-shell; valid foreign consumer and Bearer-only cannot dispatch', async () => {
  for (const kind of ['learner', 'adult'] as const) {
    expect(await auth.run(context(kind))).toBeUndefined()
    const foreign = await auth.run(context(kind, subject, 'list', 'funnel'))
    expect(foreign).toBeInstanceOf(Response)
    if (!(foreign instanceof Response)) throw new Error('Missing rejection')
    expect(foreign.status).toBe(403)
    const bearer = await auth.run(context(kind, subject, 'list', 'member-shell', false))
    if (!(bearer instanceof Response)) throw new Error('Missing rejection')
    expect(bearer.status).toBe(401)
    const changed = context(kind)
    changed.request.headers.set('x-signature', 't=1,v1=forged')
    const bad = await auth.run(changed)
    if (!(bad instanceof Response)) throw new Error('Missing rejection')
    expect(bad.status).toBe(401)
  }
})

test('real limiter separates profiles under one HMAC credential, equal adult UUID and operation buckets', async () => {
  const stage = createRateLimitStage({
    rateLimiter: createRateLimiter(createInMemoryStore()),
    defaultMax: 100,
    defaultWindowMs: 60_000,
  })
  const run = async (kind: 'learner' | 'adult', id = subject, operation = 'list') => {
    const ctx = context(kind, id, operation)
    expect(await auth.run(ctx)).toBeUndefined()
    if (!ctx.route?.route.rateLimit) throw new Error('Missing policy')
    // Lower only the threshold in this isolated pipeline fixture to reach the same key branch.
    ctx.route = {
      ...ctx.route,
      route: { ...ctx.route.route, rateLimit: { ...ctx.route.route.rateLimit, max: 1 } },
    }
    const result = await stage.run(ctx)
    return { result, key: ctx.rateLimit?.key }
  }
  const first = await run('learner')
  expect(first.result).toBeUndefined()
  const repeat = await run('learner')
  if (!(repeat.result instanceof Response)) throw new Error('Expected rate limit')
  expect(repeat.result.status).toBe(429)
  const otherProfile = await run('learner', '22222222-2222-4222-8222-222222222222')
  const adult = await run('adult')
  const otherOperation = await run('learner', subject, 'usage')
  for (const next of [otherProfile, adult, otherOperation]) {
    expect(next.result).toBeUndefined()
    expect(next.key).not.toBe(first.key)
  }
})

test('real resolver bounds Content-Length by operation and protects telemetry even before authentication', async () => {
  const stage = createRouteResolveStage({
    resolver: registry,
    defaultVersion: 'v1',
    versionHeaders: { explicit: 'x-api-version', accept: 'accept-version' },
    maxBodyBytes: 2 * 1024 * 1024,
  })
  for (const [operation, bytes, expected] of [
    ['confirm', 84_703, undefined],
    ['confirm', 262_145, 413],
    ['usage', 16_385, 413],
  ] as const) {
    const ctx = makeContext({
      method: 'POST',
      url: `http://gateway/members/internal/free-creations/learner/${operation}`,
      headers: { 'content-length': String(bytes) },
    })
    const result = await stage.run(ctx)
    expect(ctx.route?.route.telemetry).toBe('protected')
    if (expected === undefined) expect(result).toBeUndefined()
    else {
      if (!(result instanceof Response)) throw new Error('Expected body rejection')
      expect(result.status).toBe(expected)
    }
  }
})
