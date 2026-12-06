import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import realConfig from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import {
  SCHOOL_LESSON_DELIVERY_KINDS,
  SCHOOL_LESSON_DELIVERY_OPERATIONS,
} from '../../src/infrastructure/config/school-lesson-creations-routes'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

/**
 * Revisão do C3b (Sistema Zero Escola): o transporte privado da entrega do desenho do Pinta em casa
 * do perfil que a família assumiu da escola. Caminho por caminho: só o HMAC do member-shell, as duas
 * operações, o limite pelo perfil do corpo, e nenhuma sessão do Kids (perfil, crachá ou
 * responsável) alcança o transporte direto. D3: a galeria da aula tem as mesmas duas operações.
 */
const LESSON = '1f1c2c55-4f0b-4c3e-9d8a-7d3a1d7c9b01'
const BLOCK = '7ad3b7a7-4c30-4d85-ad9d-6c5e1fb8b343'
const base = `/members/internal/school-origin/lesson-deliveries/pinta/${LESSON}/${BLOCK}`
const registry = new RouteRegistry(realConfig.routes.map((route) => routeConfigSchema.parse(route)))

describe('entrega do desenho do Pinta em casa do perfil da escola na borda (revisão do C3b)', () => {
  test('quatro rotas exatas (Pinta e galeria), só POST, só HMAC do member-shell, limite por perfil', () => {
    const routes = realConfig.routes.filter((route) =>
      route.id.startsWith('members-internal-school-origin-lesson-delivery-'),
    )
    expect(routes.map((route) => route.id).sort()).toEqual(
      SCHOOL_LESSON_DELIVERY_KINDS.flatMap((kind) =>
        Object.keys(SCHOOL_LESSON_DELIVERY_OPERATIONS).map(
          (operation) => `members-internal-school-origin-lesson-delivery-${kind}-${operation}`,
        ),
      ).sort(),
    )
    for (const route of routes) {
      expect(route.methods).toEqual(['POST'])
      expect(route.service).toBe('members')
      expect(route.auth).toEqual({
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      })
      expect(route.rateLimit).toMatchObject({ by: 'json-field', field: 'actor.actor.profileId' })
      expect(route.maxBodyBytes).toBeLessThanOrEqual(16 * 1024)
      expect(route.transforms).toBeDefined()
    }
  })

  test('cada caminho resolve na sua rota; o resto não existe', () => {
    for (const kind of SCHOOL_LESSON_DELIVERY_KINDS)
      for (const operation of Object.keys(SCHOOL_LESSON_DELIVERY_OPERATIONS))
        expect(
          registry.resolve('POST', `${base.replace('/pinta/', `/${kind}/`)}/${operation}`, 'v1')
            ?.route.id,
        ).toBe(`members-internal-school-origin-lesson-delivery-${kind}-${operation}`)
    for (const [method, path] of [
      ['GET', `${base}/prepare`],
      ['PUT', `${base}/commit`],
      ['POST', `${base}/admission`],
      [
        'GET',
        `/members/internal/school-origin/lesson-deliveries/gallery/${LESSON}/${BLOCK}/prepare`,
      ],
      ['POST', `/members/internal/school-origin/lesson-deliveries/gallery/${LESSON}/prepare`],
      [
        'POST',
        `/members/internal/school-origin/lesson-deliveries/molda/${LESSON}/${BLOCK}/prepare`,
      ],
      ['POST', `/members/internal/school-origin/lesson-deliveries/pinta/${LESSON}/prepare`],
    ] as const)
      expect({ method, path, id: registry.resolve(method, path, 'v1')?.route.id }).toEqual({
        method,
        path,
        id: undefined,
      })
  })

  test('nenhuma sessão do Kids alcança o transporte privado', () => {
    const claims: KidsSessionClaim[] = [
      { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
      {
        kind: 'school',
        sessionId: randomUUID(),
        deviceId: randomUUID(),
        institutionId: randomUUID(),
        badgeId: randomUUID(),
      },
      { kind: 'parent', sessionId: randomUUID(), authenticatedAt: 1 },
    ]
    for (const claim of claims)
      for (const kind of SCHOOL_LESSON_DELIVERY_KINDS)
        for (const operation of Object.keys(SCHOOL_LESSON_DELIVERY_OPERATIONS))
          expect(
            kidsMayAccess(
              claim,
              `${base.replace('/pinta/', `/${kind}/`)}/${operation}`,
              'POST',
              randomUUID(),
            ),
          ).toBe(false)
  })
})
