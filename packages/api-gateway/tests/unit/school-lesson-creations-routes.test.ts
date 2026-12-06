import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import realConfig from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import {
  SCHOOL_LESSON_CREATION_OPERATIONS,
  SCHOOL_LESSON_CREATION_TOOLS,
  SCHOOL_LESSON_DELIVERY_KINDS,
  SCHOOL_LESSON_DELIVERY_OPERATIONS,
} from '../../src/infrastructure/config/school-lesson-creations-routes'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

/**
 * C1 (Sistema Zero Escola): o transporte privado dos rascunhos da aula do tablet. Caminho por
 * caminho: só o HMAC do member-shell, cada ferramenta no seu caminho literal, e nada disso abre
 * para a sessão do crachá, a criança da família ou o responsável.
 */
const BLOCK = '7ad3b7a7-4c30-4d85-ad9d-6c5e1fb8b343'
const base = (tool: string) => `/members/internal/school-student/lesson-creations/${tool}/${BLOCK}`
const registry = new RouteRegistry(realConfig.routes.map((route) => routeConfigSchema.parse(route)))

describe('rascunhos da aula do tablet na borda (C1)', () => {
  test('dezoito rotas exatas, só POST, só HMAC do member-shell, limite por perfil do crachá', () => {
    const routes = realConfig.routes.filter((route) =>
      route.id.startsWith('members-internal-school-lesson-creations-'),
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
      expect(route.rateLimit).toMatchObject({ by: 'json-field', field: 'actor.school.profileId' })
      expect(route.maxBodyBytes).toBeLessThanOrEqual(64 * 1024)
      expect(route.transforms).toBeDefined()
    }
  })

  test('cada caminho resolve na sua rota; o resto não existe', () => {
    for (const tool of SCHOOL_LESSON_CREATION_TOOLS)
      for (const operation of Object.keys(SCHOOL_LESSON_CREATION_OPERATIONS))
        expect(registry.resolve('POST', `${base(tool)}/${operation}`, 'v1')?.route.id).toBe(
          `members-internal-school-lesson-creations-${tool}-${operation}`,
        )
    for (const [method, path] of [
      ['GET', `${base('lesson-pinta')}/read`],
      ['PUT', `${base('lesson-pinta')}/reserve`],
      ['POST', `${base('studio')}/read`],
      ['POST', `${base('pinta')}/reserve`],
      ['POST', `${base('lesson-pinta')}/list`],
      ['POST', `${base('lesson-pinta')}/admission`],
      ['POST', `/members/internal/school-student/lesson-creations/lesson-pinta/read`],
    ] as const)
      expect({ method, path, id: registry.resolve(method, path, 'v1')?.route.id }).toEqual({
        method,
        path,
        id: undefined,
      })
  })

  test('nenhuma sessão do Kids alcança o transporte privado', () => {
    const claims: KidsSessionClaim[] = [
      {
        kind: 'school',
        sessionId: randomUUID(),
        deviceId: randomUUID(),
        institutionId: randomUUID(),
        badgeId: randomUUID(),
      },
      { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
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

const LESSON = '6ad3b7a7-4c30-4d85-ad9d-6c5e1fb8b342'
const delivery = `/members/internal/school-student/lesson-deliveries/pinta/${LESSON}/${BLOCK}`

describe('a entrega do desenho do Pinta (C2b) e a galeria da aula (D3) do crachá na borda', () => {
  test('quatro rotas exatas, só POST, só HMAC do member-shell, limite por perfil do crachá', () => {
    const routes = realConfig.routes.filter((route) =>
      route.id.startsWith('members-internal-school-lesson-delivery-'),
    )
    expect(routes.map((route) => route.id).sort()).toEqual([
      'members-internal-school-lesson-delivery-gallery-commit',
      'members-internal-school-lesson-delivery-gallery-prepare',
      'members-internal-school-lesson-delivery-pinta-commit',
      'members-internal-school-lesson-delivery-pinta-prepare',
    ])
    for (const route of routes) {
      expect(route.methods).toEqual(['POST'])
      expect(route.service).toBe('members')
      expect(route.auth).toEqual({
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      })
      expect(route.rateLimit).toEqual({
        max: 20,
        windowMs: 60_000,
        by: 'json-field',
        field: 'actor.school.profileId',
      })
      expect(route.maxBodyBytes).toBeLessThanOrEqual(16 * 1024)
      expect(route.transforms).toBeDefined()
    }
  })

  test('cada caminho resolve na sua rota; outra ferramenta ou outra forma não existem', () => {
    for (const kind of SCHOOL_LESSON_DELIVERY_KINDS)
      for (const operation of Object.keys(SCHOOL_LESSON_DELIVERY_OPERATIONS))
        expect(
          registry.resolve('POST', `${delivery.replace('/pinta/', `/${kind}/`)}/${operation}`, 'v1')
            ?.route.id,
        ).toBe(`members-internal-school-lesson-delivery-${kind}-${operation}`)
    for (const [method, path] of [
      ['GET', `${delivery}/prepare`],
      ['PUT', `${delivery}/commit`],
      ['POST', `${delivery}/remove`],
      ['GET', `${delivery.replace('/pinta/', '/gallery/')}/prepare`],
      ['POST', `${delivery.replace('/pinta/', '/gallery/')}/remove`],
      ['POST', `/members/internal/school-student/lesson-deliveries/gallery/${BLOCK}/prepare`],
      ['POST', `${delivery.replace('/pinta/', '/studio/')}/prepare`],
      ['POST', `/members/internal/school-student/lesson-deliveries/pinta/${BLOCK}/prepare`],
    ] as const)
      expect({ method, path, id: registry.resolve(method, path, 'v1')?.route.id }).toEqual({
        method,
        path,
        id: undefined,
      })
  })

  test('nenhuma sessão do Kids alcança a entrega privada', () => {
    const claims: KidsSessionClaim[] = [
      {
        kind: 'school',
        sessionId: randomUUID(),
        deviceId: randomUUID(),
        institutionId: randomUUID(),
        badgeId: randomUUID(),
      },
      { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
      { kind: 'parent', sessionId: randomUUID(), authenticatedAt: 1 },
    ]
    for (const claim of claims)
      for (const kind of SCHOOL_LESSON_DELIVERY_KINDS)
        for (const operation of Object.keys(SCHOOL_LESSON_DELIVERY_OPERATIONS))
          expect(
            kidsMayAccess(
              claim,
              `${delivery.replace('/pinta/', `/${kind}/`)}/${operation}`,
              'POST',
              randomUUID(),
            ),
          ).toBe(false)
  })
})
