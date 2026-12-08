import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { nativeFreeCreationsBodyLimit } from '../../../members/src/interfaces/http/native-free-creations-body-limit'
import realConfig from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { createRateLimitStage } from '../../src/application/pipeline/stages/rate-limit.stage'
import { createRateLimiter } from '../../src/application/rate-limit/rate-limiter'
import {
  CANONICAL_PINTA_CAUSAL_PATHS,
  canonicalCreationsGatewayRoutes,
} from '../../src/infrastructure/config/canonical-creations-routes'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import {
  SCHOOL_LESSON_CREATION_OPERATIONS,
  SCHOOL_LESSON_CREATION_TOOLS,
} from '../../src/infrastructure/config/school-lesson-creations-routes'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { createInMemoryStore } from '../../src/infrastructure/store/in-memory-store'
import { makeContext } from '../helpers'

/**
 * Virada, lote V5: os transportes canônicos de todo sujeito na borda. Só o HMAC do member-shell,
 * cada caminho literal, o teto igual ao do Members, o limite por sujeito do corpo, e nenhuma sessão
 * do Kids alcança o transporte direto.
 */
const BLOCK = '7ad3b7a7-4c30-4d85-ad9d-6c5e1fb8b343'
const routes = canonicalCreationsGatewayRoutes([]).map((route) => routeConfigSchema.parse(route))
const registry = new RouteRegistry(realConfig.routes.map((route) => routeConfigSchema.parse(route)))
const lessonCount =
  SCHOOL_LESSON_CREATION_TOOLS.length * Object.keys(SCHOOL_LESSON_CREATION_OPERATIONS).length

describe('transportes canônicos na borda (virada, lote V5)', () => {
  test('livres, Pinta causal e rascunhos da aula: só POST, só HMAC do member-shell, uma vez no registro', () => {
    expect(routes).toHaveLength(24 + 2 * CANONICAL_PINTA_CAUSAL_PATHS.length + lessonCount)
    expect(new Set(routes.map((route) => route.id)).size).toBe(routes.length)
    for (const route of routes) {
      expect(route.methods).toEqual(['POST'])
      expect(route.service).toBe('members')
      expect(route.auth).toEqual({
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      })
      expect(route.authorize).toBeUndefined()
      expect(route.telemetry).toBe('protected')
      expect(route.rateLimit?.by).toBe('json-field')
      expect(realConfig.routes.filter((active) => active.id === route.id)).toHaveLength(1)
    }
  })

  test('o Pinta causal: o teto igual ao do Members e o limite pelo sujeito do caminho', () => {
    for (const kind of ['learner', 'adult'] as const)
      for (const [path] of CANONICAL_PINTA_CAUSAL_PATHS) {
        const full = `/members/internal/free-creations/${kind}/pinta/${path}`
        const resolved = registry.resolve('POST', full, 'v1')?.route
        expect(resolved?.id).toBe(
          `members-canonical-pinta-causal-${kind}-${path.replace('/', '-')}`,
        )
        expect(resolved?.maxBodyBytes).toBe(nativeFreeCreationsBodyLimit(full))
        expect(resolved?.rateLimit?.field).toBe(
          kind === 'learner' ? 'actor.actor.profileId' : 'actor.accountId',
        )
      }
    for (const path of [
      '/members/internal/free-creations/learner/pinta/units/unknown',
      '/members/internal/free-creations/admin/pinta/graph/page',
      '/members/internal/free-creations/learner/pinta/palette/head',
    ])
      expect(registry.resolve('POST', path, 'v1')).toBeUndefined()
  })

  test('os rascunhos da aula: cada ferramenta no seu caminho, limite por `subjectId`; o resto não existe', () => {
    for (const tool of SCHOOL_LESSON_CREATION_TOOLS)
      for (const [operation, max] of Object.entries(SCHOOL_LESSON_CREATION_OPERATIONS)) {
        const resolved = registry.resolve(
          'POST',
          `/members/internal/lesson-creations/${tool}/${BLOCK}/${operation}`,
          'v1',
        )?.route
        expect(resolved?.id).toBe(`members-internal-lesson-creations-${tool}-${operation}`)
        expect(resolved?.maxBodyBytes).toBe(max)
        expect(resolved?.rateLimit?.field).toBe('subjectId')
      }
    for (const [method, path] of [
      ['GET', `/members/internal/lesson-creations/lesson-molda/${BLOCK}/read`],
      ['POST', `/members/internal/lesson-creations/studio/${BLOCK}/read`],
      ['POST', `/members/internal/lesson-creations/lesson-molda/${BLOCK}/list`],
      ['POST', '/members/internal/lesson-creations/lesson-molda/read'],
    ] as const)
      expect(registry.resolve(method, path, 'v1')).toBeUndefined()
    // O transporte da casa da escola (C3b) segue no caminho dele.
    expect(
      registry.resolve(
        'POST',
        `/members/internal/school-origin/lesson-creations/lesson-molda/${BLOCK}/read`,
        'v1',
      )?.route.id,
    ).toBe('members-internal-school-origin-lesson-creations-lesson-molda-read')
  })

  test('o limite dos rascunhos separa sujeitos que chegam pela mesma origem', async () => {
    const stage = createRateLimitStage({
      rateLimiter: createRateLimiter(createInMemoryStore()),
      defaultMax: 100,
      defaultWindowMs: 60_000,
    })
    const path = `/members/internal/lesson-creations/lesson-pinta/${BLOCK}/remove`
    const resolved = registry.resolve('POST', path, 'v1')
    if (!resolved) throw new Error('Rota ausente.')
    const run = (subjectId: string) => {
      const body = JSON.stringify({ subjectId })
      const ctx = makeContext({ method: 'POST', url: `http://gateway${path}`, body })
      // O corpo cru que o estágio de autenticação HMAC deixa no contexto.
      ctx.rawBody = body
      ctx.route = resolved
      return stage.run(ctx)
    }
    const first = randomUUID(),
      second = randomUUID()
    for (let i = 0; i < 30; i += 1) expect(await run(first)).toBeUndefined()
    const blocked = await run(first)
    expect(blocked instanceof Response && blocked.status).toBe(429)
    expect(await run(second)).toBeUndefined()
  })

  test('nenhuma sessão do Kids alcança os transportes privados', () => {
    const claims: KidsSessionClaim[] = [
      { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
      {
        kind: 'school',
        sessionId: randomUUID(),
        deviceId: randomUUID(),
        institutionId: randomUUID(),
        badgeId: randomUUID(),
      },
    ]
    for (const claim of claims)
      for (const route of routes)
        expect(
          kidsMayAccess(claim, route.pathPattern.replace(':blockId', BLOCK), 'POST', randomUUID()),
        ).toBe(false)
  })
})
