import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import realConfig from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import {
  SCHOOL_LESSON_CREATION_OPERATIONS,
  SCHOOL_LESSON_CREATION_TOOLS,
} from '../../src/infrastructure/config/school-lesson-creations-routes'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

/**
 * C3b (Sistema Zero Escola): o transporte privado dos rascunhos da aula em casa do perfil que a
 * família assumiu da escola. Caminho por caminho: só o HMAC do member-shell, cada ferramenta no seu
 * caminho literal, o limite pelo perfil do corpo, e nenhuma sessão do Kids (perfil, crachá ou
 * responsável) alcança o transporte direto.
 */
const BLOCK = '7ad3b7a7-4c30-4d85-ad9d-6c5e1fb8b343'
const base = (tool: string) => `/members/internal/school-origin/lesson-creations/${tool}/${BLOCK}`
const registry = new RouteRegistry(realConfig.routes.map((route) => routeConfigSchema.parse(route)))

describe('rascunhos da aula em casa do perfil da escola na borda (C3b)', () => {
  test('dezoito rotas exatas, só POST, só HMAC do member-shell, limite por perfil', () => {
    const routes = realConfig.routes.filter((route) =>
      route.id.startsWith('members-internal-school-origin-lesson-creations-'),
    )
    expect(routes.length).toBe(
      SCHOOL_LESSON_CREATION_TOOLS.length * Object.keys(SCHOOL_LESSON_CREATION_OPERATIONS).length,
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
      expect(route.maxBodyBytes).toBeLessThanOrEqual(64 * 1024)
      expect(route.transforms).toBeDefined()
    }
  })

  test('cada caminho resolve na sua rota; o resto não existe', () => {
    for (const tool of SCHOOL_LESSON_CREATION_TOOLS)
      for (const operation of Object.keys(SCHOOL_LESSON_CREATION_OPERATIONS))
        expect(registry.resolve('POST', `${base(tool)}/${operation}`, 'v1')?.route.id).toBe(
          `members-internal-school-origin-lesson-creations-${tool}-${operation}`,
        )
    for (const [method, path] of [
      ['GET', `${base('lesson-molda')}/read`],
      ['PUT', `${base('lesson-molda')}/reserve`],
      ['POST', `${base('studio')}/read`],
      ['POST', `${base('pinta')}/reserve`],
      ['POST', `${base('lesson-molda')}/list`],
      ['POST', `${base('lesson-molda')}/admission`],
      ['POST', '/members/internal/school-origin/lesson-creations/lesson-molda/read'],
      ['POST', '/members/internal/school-origin/free-creations/list'],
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
      for (const tool of SCHOOL_LESSON_CREATION_TOOLS)
        for (const operation of Object.keys(SCHOOL_LESSON_CREATION_OPERATIONS))
          expect(kidsMayAccess(claim, `${base(tool)}/${operation}`, 'POST', randomUUID())).toBe(
            false,
          )
  })
})
