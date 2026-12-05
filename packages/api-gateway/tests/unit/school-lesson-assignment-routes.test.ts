import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import realConfig from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import {
  INSTITUTIONS_CONSUMER_ROUTE_IDS,
  institutionsGatewayFromEnv,
} from '../../src/infrastructure/config/institutions-routes'
import {
  SCHOOL_LESSON_ASSIGNMENT_PATH,
  SCHOOL_LESSON_ASSIGNMENT_ROUTE_ID,
} from '../../src/infrastructure/config/school-lesson-assignment-routes'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

/**
 * Revisão do C2 (Sistema Zero Escola): a pergunta do Members ao serviço das escolas antes de manter
 * a trava de sequência da aula no tablet (a professora mandou esta aula ao aluno?). Só o HMAC do
 * consumidor `members`, só `POST`, corpo pequeno; nenhuma sessão do Kids, nem o consumidor
 * `institutions`, alcança a rota.
 */
const institutions = institutionsGatewayFromEnv(
  {
    INSTITUTIONS_URL: 'http://institutions.local:3016',
    INSTITUTIONS_INTERNAL_TOKEN: 'institutions-internal-qa-token',
    INSTITUTIONS_HMAC_SECRET: 'h'.repeat(32),
  },
  { timeoutMs: 15_000 },
  () => {},
  {
    membersTransforms: [
      { type: 'header-inject', options: { headers: { 'x-internal-token': 'm'.repeat(20) } } },
    ],
  },
)
if (!institutions) throw new Error('com a URL o módulo deveria existir')

describe('revisão do C2: a atividade da aula para a trava do tablet, na borda', () => {
  test('só o HMAC do members, só POST, com o token interno do serviço das escolas', () => {
    const route = institutions.routes.find((item) => item.id === SCHOOL_LESSON_ASSIGNMENT_ROUTE_ID)
    expect(route).toMatchObject({
      service: 'institutions',
      methods: ['POST'],
      pathPattern: SCHOOL_LESSON_ASSIGNMENT_PATH,
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
      transforms: [{ type: 'header-inject' }],
    })
    expect(route?.maxBodyBytes).toBeLessThanOrEqual(1024)
    expect(route?.rateLimit).toMatchObject({ by: 'principal' })
    // O consumidor `institutions` não pergunta isso (é o Members quem pergunta).
    expect(INSTITUTIONS_CONSUMER_ROUTE_IDS as readonly string[]).not.toContain(
      SCHOOL_LESSON_ASSIGNMENT_ROUTE_ID,
    )
    expect(institutions.consumer?.allowedRouteIds).not.toContain(SCHOOL_LESSON_ASSIGNMENT_ROUTE_ID)
  })

  test('o caminho resolve na rota; outro método ou caminho não', () => {
    const ids = new Set(realConfig.routes.map((route) => route.id))
    expect(ids.has(SCHOOL_LESSON_ASSIGNMENT_ROUTE_ID)).toBe(false)
    const registry = new RouteRegistry(
      [...realConfig.routes, ...institutions.routes].map((route) => routeConfigSchema.parse(route)),
    )
    expect(registry.resolve('POST', SCHOOL_LESSON_ASSIGNMENT_PATH, 'v1')?.route.id).toBe(
      SCHOOL_LESSON_ASSIGNMENT_ROUTE_ID,
    )
    for (const [method, path] of [
      ['GET', SCHOOL_LESSON_ASSIGNMENT_PATH],
      ['PUT', SCHOOL_LESSON_ASSIGNMENT_PATH],
      ['POST', `${SCHOOL_LESSON_ASSIGNMENT_PATH}/x`],
    ] as const)
      expect(registry.resolve(method, path, 'v1')?.route.id).not.toBe(
        SCHOOL_LESSON_ASSIGNMENT_ROUTE_ID,
      )
  })

  test('nenhuma sessão do Kids alcança a pergunta', () => {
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
      for (const method of ['GET', 'POST'])
        expect(kidsMayAccess(claim, SCHOOL_LESSON_ASSIGNMENT_PATH, method, randomUUID())).toBe(
          false,
        )
  })
})
