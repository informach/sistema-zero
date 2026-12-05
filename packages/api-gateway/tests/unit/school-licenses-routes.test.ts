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
import { SCHOOL_LICENSES_CONSUMER_ROUTE_IDS } from '../../src/infrastructure/config/school-licenses-routes'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

/**
 * E6 (Sistema Zero Escola): as vagas e as licenças da escola no Members (HMAC só do consumidor
 * `institutions`), a aula da Jornada no tablet (só a sessão do crachá, caminho por caminho) e a
 * gravação das referências da BNCC no Admin.
 */
const LESSON = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
const SCHOOL = '5fb1f585-2a1e-4b63-8b7b-4a3c9d96f121'
const lesson = `/members/school-student/lessons/${LESSON}`
const ACTIVITY = '6fc2a696-3b2f-4c74-9c8c-5b4d0ea7a232'
const attempt = `/members/school-student/activities/${ACTIVITY}/attempt`
const school: KidsSessionClaim = {
  kind: 'school',
  sessionId: randomUUID(),
  deviceId: randomUUID(),
  institutionId: SCHOOL,
  badgeId: randomUUID(),
}
const student: KidsSessionClaim = {
  kind: 'student',
  sessionId: randomUUID(),
  deviceId: randomUUID(),
  grantId: randomUUID(),
}
const parent: KidsSessionClaim = { kind: 'parent', sessionId: randomUUID(), authenticatedAt: 1 }

describe('a sessão do crachá na aula da Jornada (E6)', () => {
  test('alcança ler, guardar a posição e concluir, cada um com o seu método', () => {
    const subject = randomUUID()
    for (const [method, path, ok] of [
      ['GET', lesson, true],
      ['PUT', `${lesson}/position`, true],
      ['POST', `${lesson}/complete`, true],
      ['POST', lesson, false],
      ['GET', `${lesson}/position`, false],
      ['GET', `${lesson}/complete`, false],
      ['DELETE', lesson, false],
      ['GET', '/members/school-student/lessons/nao-e-uuid', false],
      ['GET', `${lesson}/draft`, false],
      ['GET', `/members/school-student/lessons/${LESSON}/../../parents/x`, false],
      ['GET', '/members/school-student/activity-attempts', false],
      ['GET', `/members/lessons/${LESSON}`, false],
      ['PUT', '/members/internal/school-access/seats', false],
      ['GET', `/hub/spaces/mural-${SCHOOL}`, false],
    ] as const)
      expect({ method, path, ok: kidsMayAccess(school, path, method, subject) }).toEqual({
        method,
        path,
        ok,
      })
  })

  test('a criança da família e o responsável não alcançam a aula pela vaga da escola', () => {
    const subject = randomUUID()
    for (const claim of [student, parent])
      for (const [method, path] of [
        ['GET', lesson],
        ['PUT', `${lesson}/position`],
        ['POST', `${lesson}/complete`],
        ['GET', '/members/School-Student/lessons'],
      ] as const)
        expect(kidsMayAccess(claim, path, method, subject)).toBe(false)
    // O resto do Members da criança continua como antes.
    expect(kidsMayAccess(student, `/members/lessons/${LESSON}`, 'GET', subject)).toBe(true)
  })
})

describe('a sessão do crachá na atividade da biblioteca (lote K)', () => {
  test('alcança só começar a tentativa da atividade da escola, com POST', () => {
    const subject = randomUUID()
    for (const [method, path, ok] of [
      ['POST', attempt, true],
      ['GET', attempt, false],
      ['PUT', attempt, false],
      ['POST', `/members/school-student/activities/${ACTIVITY}`, false],
      ['POST', `/members/school-student/activities/${ACTIVITY}/attempt/x`, false],
      ['POST', '/members/school-student/activities/nao-e-uuid/attempt', false],
      ['POST', `/members/school-student/activities/${ACTIVITY}/../../lessons/${LESSON}`, false],
      ['POST', '/members/activity-attempts', false],
      ['POST', `/members/activity-attempts/${ACTIVITY}/project`, false],
      ['POST', '/institutions/internal/school-student/recipient', false],
    ] as const)
      expect({ method, path, ok: kidsMayAccess(school, path, method, subject) }).toEqual({
        method,
        path,
        ok,
      })
  })

  test('a criança da família e o responsável não começam a tentativa da escola', () => {
    const subject = randomUUID()
    for (const claim of [student, parent])
      expect(kidsMayAccess(claim, attempt, 'POST', subject)).toBe(false)
  })
})

describe('as rotas do E6 na borda', () => {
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
  const byId = new Map(institutions.routes.map((route) => [route.id, route]))

  test('as vagas e as licenças: só o consumidor institutions, com o token interno do Members', () => {
    for (const id of SCHOOL_LICENSES_CONSUMER_ROUTE_IDS) {
      expect(byId.get(id)).toMatchObject({
        service: 'members',
        methods: ['PUT'],
        auth: { required: true, strategies: ['hmac'], allowedConsumers: ['institutions'] },
        transforms: [{ type: 'header-inject' }],
      })
      expect(INSTITUTIONS_CONSUMER_ROUTE_IDS).toContain(id)
      expect(institutions.consumer?.allowedRouteIds).toContain(id)
    }
  })

  test('a aula no tablet: JWT de sessão ativa, limite por sessão', () => {
    for (const id of [
      'members-school-student-lesson',
      'members-school-student-lesson-position',
      'members-school-student-lesson-complete',
      // Lote K: a tentativa da escola na atividade da biblioteca.
      'members-school-student-activity-attempt',
    ])
      expect(byId.get(id)).toMatchObject({
        service: 'members',
        auth: { required: true, strategies: ['jwt'] },
        authorize: { statuses: ['active'] },
        rateLimit: { by: 'principal' },
      })
  })

  test('lote K: quem recebeu a atividade da biblioteca é pergunta só do HMAC do members', () => {
    expect(byId.get('institutions-internal-school-student-recipient')).toMatchObject({
      service: 'institutions',
      methods: ['POST'],
      auth: { required: true, strategies: ['hmac'], allowedConsumers: ['members'] },
      maxBodyBytes: 4096,
    })
    // O consumidor `institutions` não alcança a rota (ela é do Members perguntar).
    expect(institutions.consumer?.allowedRouteIds).not.toContain(
      'institutions-internal-school-student-recipient',
    )
  })

  test('a BNCC no Admin: gravar só a administração, com trilha; ler pelo curinga da equipe', () => {
    const write = realConfig.routes.find(
      (route) => route.id === 'members-admin-lesson-curriculum-refs-write',
    )
    expect(write).toMatchObject({
      methods: ['PUT'],
      service: 'members',
      authorize: { roles: ['superadmin', 'admin'], statuses: ['active'] },
      audit: {},
    })
  })

  test('as rotas novas não colidem e cada caminho cai na rota certa', () => {
    const ids = new Set(realConfig.routes.map((route) => route.id))
    expect(institutions.routes.filter((route) => ids.has(route.id))).toEqual([])
    const registry = new RouteRegistry(
      [...realConfig.routes, ...institutions.routes].map((route) => routeConfigSchema.parse(route)),
    )
    for (const [method, path, routeId] of [
      [
        'PUT',
        `/members/internal/school-access/contracts/${LESSON}`,
        'members-internal-school-access-contract',
      ],
      ['PUT', '/members/internal/school-access/seats', 'members-internal-school-access-seats'],
      ['PUT', '/members/internal/school-access/staff', 'members-internal-school-access-staff'],
      ['GET', lesson, 'members-school-student-lesson'],
      ['PUT', `${lesson}/position`, 'members-school-student-lesson-position'],
      ['POST', `${lesson}/complete`, 'members-school-student-lesson-complete'],
      ['POST', attempt, 'members-school-student-activity-attempt'],
      [
        'POST',
        '/institutions/internal/school-student/recipient',
        'institutions-internal-school-student-recipient',
      ],
      [
        'PUT',
        `/members/admin/lessons/${LESSON}/curriculum-refs`,
        'members-admin-lesson-curriculum-refs-write',
      ],
      ['GET', `/members/admin/lessons/${LESSON}/curriculum-refs`, 'members-admin-lessons-read'],
    ] as const)
      expect({ method, path, id: registry.resolve(method, path, 'v1')?.route.id }).toEqual({
        method,
        path,
        id: routeId,
      })
  })
})
