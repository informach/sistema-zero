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
 * `institutions`) e a gravação das referências da BNCC no Admin. C2: a aula do tablet pelo player
 * comum, nos caminhos nativos, abertos à sessão do crachá caminho por caminho.
 */
const LESSON = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
const SCHOOL = '5fb1f585-2a1e-4b63-8b7b-4a3c9d96f121'
const BLOCK = '7fd3b7a7-4c30-4d85-8d9d-6c5e1fb8b343'
const SECTION = '8fe4c8b8-5d41-4e96-9eae-7d6f20c9c454'
const SLUG = 'a-chave-do-farol'
const oldLesson = `/members/school-student/lessons/${LESSON}`
const course = `/members/courses/${SLUG}`
const lesson = `${course}/lessons/${LESSON}`
const native = `/members/lessons/${LESSON}`
const block = `${native}/blocks/${BLOCK}`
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

/** C2: o que a sessão do crachá alcança do player comum, cada caminho com o seu método. */
const OPEN: readonly (readonly [string, string])[] = [
  ['GET', course],
  // O tablet chega ao curso pelo id da atividade da escola (o Members aceita o id ou o slug).
  ['GET', `/members/courses/${LESSON}`],
  ['GET', lesson],
  ['POST', `${native}/complete`],
  ['PUT', `${native}/navigation`],
  ['PUT', `${block}/learning-progress`],
  ['POST', `${block}/learning-attempts`],
  ['POST', `${block}/quiz-attempts`],
  ['POST', `${native}/sections/${SECTION}/project-check`],
  ['POST', `${block}/studio-context`],
  ['GET', `${block}/studio-submission`],
  ['POST', `${block}/studio-submission`],
  ['GET', `${block}/molda-submission`],
  ['POST', `${block}/molda-submission`],
  ['GET', `${block}/pinta-submission`],
  ['GET', `${block}/studio-carryover`],
  ['GET', `${block}/pinta-carryover`],
  // O modelo da professora no bloco do Pinta (a mesma autorização das outras leituras, sem admitir).
  ['GET', `${block}/pinta-model`],
  ['GET', `${block}/art-slots`],
  // C2b: o Python do bloco do Estúdio (ambiente, aquecimento dos objetivos e análise da linguagem).
  ['POST', `${block}/studio-runtime`],
  ['POST', `${native}/sections/${SECTION}/project-check/warm`],
  ['POST', '/members/studio/python-analysis'],
]

describe('C2: a sessão do crachá no player comum da aula', () => {
  test('alcança cada caminho do player com o seu método, e só ele', () => {
    const subject = randomUUID()
    for (const [method, path] of OPEN) {
      expect({ method, path, ok: kidsMayAccess(school, path, method, subject) }).toEqual({
        method,
        path,
        ok: true,
      })
      for (const other of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].filter((m) => m !== method))
        if (!OPEN.some(([m, p]) => m === other && p === path))
          expect({ other, path, ok: kidsMayAccess(school, path, other, subject) }).toEqual({
            other,
            path,
            ok: false,
          })
    }
  })

  test('fica fora o que o crachá não alcança, inclusive as rotas antigas do E6', () => {
    const subject = randomUUID()
    for (const [method, path] of [
      // As três rotas da aula do E6 saíram.
      ['GET', oldLesson],
      ['PUT', `${oldLesson}/position`],
      ['POST', `${oldLesson}/complete`],
      // A posição do curso (o player grava o vídeo pelo progresso do bloco), Minha lista,
      // progresso, opinião, baú, anexos e e-book.
      ['PUT', `${lesson}/position`],
      ['GET', '/members/courses/saved'],
      // As anotações do adulto (Mesa da família, lote 4) não são curso nem do crachá.
      ['GET', '/members/courses/next-steps'],
      ['PATCH', `${course}/next-step/idea`],
      ['PUT', `${course}/saved`],
      ['GET', `${course}/progress`],
      ['GET', `${course}/rating`],
      ['PUT', `${course}/rating`],
      ['POST', `${course}/units/${BLOCK}/chest/claim`],
      ['GET', `${lesson}/attachments/${BLOCK}/resolve`],
      ['GET', `${lesson}/blocks/${BLOCK}/ebook/resolve`],
      ['GET', '/members/courses'],
      // Certificado, mural, ajuda e ação na plataforma.
      ['GET', `${block}/certificate`],
      ['POST', `${block}/certificate`],
      ['GET', `${block}/showcase-payload`],
      ['POST', `${native}/section-help`],
      ['POST', `${native}/sections/${SECTION}/action-check`],
      // C2b: só a forma exata dos caminhos do Python abre.
      ['GET', `${block}/studio-runtime`],
      ['POST', `${block}/studio-runtime/x`],
      ['POST', `${native}/sections/nao-e-uuid/project-check/warm`],
      ['GET', '/members/studio/python-analysis'],
      ['POST', '/members/studio/python-analysis/x'],
      ['POST', '/members/studio/free-runtime'],
      ['POST', '/members/studio/student-tests'],
      ['GET', '/members/studio/free-options'],
      // C2b: a entrega do desenho do Pinta do crachá vai só pelo transporte privado do BFF
      // (HMAC); a da conta e a galeria seguem fora da sessão do crachá.
      ['POST', `${block}/pinta-submission`],
      ['POST', `${block}/pinta-document-prepare`],
      ['POST', `${block}/gallery-prepare`],
      [
        'POST',
        `/members/internal/school-student/lesson-deliveries/pinta/${LESSON}/${BLOCK}/prepare`,
      ],
      ['POST', '/members/studio/publish'],
      ['POST', '/hub/internal/showcase-thread-studio'],
      // Caminhos tortos, outros formatos e as áreas que nunca são do crachá.
      ['GET', '/members/courses/Curso-Maiusculo'],
      ['GET', `/members/courses/${SLUG}/lessons/nao-e-uuid`],
      ['POST', `/members/lessons/nao-e-uuid/complete`],
      ['POST', `${native}/complete/x`],
      ['GET', `${course}/../parents/x`],
      ['GET', `/members/lessons/${LESSON}`],
      ['GET', '/members/creations/studio'],
      ['GET', '/members/gamification/me'],
      ['GET', '/members/parents/children'],
      ['PUT', '/members/internal/school-access/seats'],
      ['GET', `/hub/spaces/mural-${SCHOOL}`],
    ] as const)
      expect({ method, path, ok: kidsMayAccess(school, path, method, subject) }).toEqual({
        method,
        path,
        ok: false,
      })
  })

  test('a criança da família continua com a aula pelo caminho de sempre; o responsável sem a escola', () => {
    const subject = randomUUID()
    for (const [method, path] of OPEN)
      expect(kidsMayAccess(student, path, method, subject)).toBe(true)
    for (const claim of [student])
      for (const [method, path] of [
        ['GET', oldLesson],
        ['POST', `${oldLesson}/complete`],
        ['GET', '/members/School-Student/lessons'],
      ] as const)
        expect(kidsMayAccess(claim, path, method, subject)).toBe(false)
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
    expect(kidsMayAccess(student, attempt, 'POST', subject)).toBe(false)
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

  test('a tentativa no tablet: JWT de sessão ativa, limite por sessão; as rotas da aula do E6 saíram', () => {
    expect(byId.get('members-school-student-activity-attempt')).toMatchObject({
      service: 'members',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      rateLimit: { by: 'principal' },
    })
    for (const id of [
      'members-school-student-lesson',
      'members-school-student-lesson-position',
      'members-school-student-lesson-complete',
    ])
      expect(byId.has(id)).toBe(false)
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
    expect(registry.resolve('GET', oldLesson, 'v1')).toBeFalsy()
    for (const [method, path, routeId] of [
      [
        'PUT',
        `/members/internal/school-access/contracts/${LESSON}`,
        'members-internal-school-access-contract',
      ],
      ['PUT', '/members/internal/school-access/seats', 'members-internal-school-access-seats'],
      ['PUT', '/members/internal/school-access/staff', 'members-internal-school-access-staff'],
      // C2: o player do tablet cai nas rotas nativas de sempre (JWT, sessão ativa).
      ['GET', course, 'members-course-detail'],
      ['GET', lesson, 'members-lesson-detail'],
      ['PUT', `${lesson}/position`, 'members-video-position'],
      ['POST', `${native}/complete`, 'members-lesson-complete'],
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

describe('C2b: o Python do bloco na borda, com o limite pelo perfil do crachá', () => {
  const registry = new RouteRegistry(
    realConfig.routes.map((route) => routeConfigSchema.parse(route)),
  )
  test('cada caminho do Python resolve na sua rota JWT, com o limite por principal (o perfil)', () => {
    for (const [path, id] of [
      [`${block}/studio-runtime`, 'members-studio-lesson-runtime'],
      [`${native}/sections/${SECTION}/project-check/warm`, 'members-section-project-check-warm'],
      ['/members/studio/python-analysis', 'members-studio-python-analysis'],
    ] as const) {
      const route = registry.resolve('POST', path, 'v1')?.route
      expect(route?.id).toBe(id)
      expect(route?.auth).toMatchObject({ strategies: ['jwt'] })
      // O principal da sessão do crachá é o perfil da escola (o `sub` do token do tablet).
      expect(route?.rateLimit?.by).toBe('principal')
    }
  })
})
