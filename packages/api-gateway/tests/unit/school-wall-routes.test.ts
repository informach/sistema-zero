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
  SCHOOL_WALL_HUB_ROUTES,
  SCHOOL_WALL_MEMBERS_ROUTES,
  SCHOOL_WALL_RUNTIME_ROUTES,
  SCHOOL_WALL_SPACE_ROUTES,
  SCHOOL_WALL_STUDENT_ROUTES,
} from '../../src/infrastructure/config/school-wall-routes'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

/**
 * C4 (Sistema Zero Escola, S03): o mural da escola na borda, caminho por caminho. O crachá alcança
 * só as cinco rotas do aluno no serviço das escolas; a equipe, as quatro do espaço; o hub e a fonte
 * do jogo no Members, só o HMAC do consumidor `institutions`. Nada do hub ou do Members abre ao
 * crachá, ao aluno de casa ou ao responsável.
 */
const hubToken = [
  { type: 'header-inject', options: { headers: { 'x-internal-token': 'h'.repeat(20) } } },
]
const membersToken = [
  { type: 'header-inject', options: { headers: { 'x-internal-token': 'm'.repeat(20) } } },
]
const institutions = institutionsGatewayFromEnv(
  {
    INSTITUTIONS_URL: 'http://institutions.local:3016',
    INSTITUTIONS_INTERNAL_TOKEN: 'institutions-internal-qa-token',
    INSTITUTIONS_HMAC_SECRET: 's'.repeat(32),
  },
  { timeoutMs: 15_000 },
  () => {},
  { hubTransforms: hubToken as never, membersTransforms: membersToken as never },
)
if (!institutions) throw new Error('com a URL o módulo deveria existir')
const registry = new RouteRegistry(
  [...realConfig.routes, ...institutions.routes].map((route) => routeConfigSchema.parse(route)),
)
const route = (id: string) => institutions.routes.find((item) => item.id === id)
const POST = randomUUID()
const SCHOOL = randomUUID()
const concrete = (path: string) => path.replace(':postId', POST).replace(':institutionId', SCHOOL)

const school: KidsSessionClaim = {
  kind: 'school',
  sessionId: randomUUID(),
  deviceId: randomUUID(),
  institutionId: randomUUID(),
  badgeId: randomUUID(),
}
const student: KidsSessionClaim = {
  kind: 'student',
  sessionId: randomUUID(),
  deviceId: randomUUID(),
  grantId: randomUUID(),
}
const parent: KidsSessionClaim = { kind: 'parent', sessionId: randomUUID(), authenticatedAt: 1 }

describe('C4: o mural da escola na borda', () => {
  test('cada caminho resolve na sua rota, com o seu método, e nenhum outro método passa', () => {
    for (const [id, method, path] of [...SCHOOL_WALL_STUDENT_ROUTES, ...SCHOOL_WALL_SPACE_ROUTES]) {
      expect(registry.resolve(method, concrete(path), 'v1')?.route.id).toBe(id)
      const other = method === 'GET' ? 'POST' : 'GET'
      expect(registry.resolve(other, concrete(path), 'v1')?.route.id).not.toBe(id)
    }
    for (const [id, path] of [...SCHOOL_WALL_HUB_ROUTES, ...SCHOOL_WALL_MEMBERS_ROUTES]) {
      expect(registry.resolve('POST', path, 'v1')?.route.id).toBe(id)
      expect(registry.resolve('GET', path, 'v1')?.route.id).not.toBe(id)
    }
    // Revisão do C4: a conta exata do P1 e do P2 é uma rota própria do hub, só para o institutions.
    expect(registry.resolve('POST', '/hub/internal/school-wall/count', 'v1')?.route.id).toBe(
      'hub-internal-school-wall-count',
    )
    // Nenhuma existe sem o serviço das escolas (a borda de produção sem a variável fica igual).
    const ids = new Set(realConfig.routes.map((item) => item.id))
    for (const [id] of [...SCHOOL_WALL_STUDENT_ROUTES, ...SCHOOL_WALL_HUB_ROUTES])
      expect(ids.has(id)).toBe(false)
  })

  test('o aluno e a equipe chegam pelo JWT ao serviço das escolas; decidir tem trilha', () => {
    for (const [id] of [...SCHOOL_WALL_STUDENT_ROUTES, ...SCHOOL_WALL_SPACE_ROUTES]) {
      expect(route(id)).toMatchObject({
        service: 'institutions',
        auth: { required: true, strategies: ['jwt'] },
        authorize: { statuses: ['active'] },
        transforms: [{ type: 'header-inject' }],
      })
    }
    expect(route('institutions-space-school-wall-decision')?.audit).toEqual({})
    expect(route('institutions-school-student-wall-submit')?.maxBodyBytes).toBeLessThanOrEqual(
      4 * 1024,
    )
  })

  test('o hub e o Members: só o HMAC do institutions, com o token interno do destino', () => {
    for (const [id] of SCHOOL_WALL_HUB_ROUTES) {
      expect(route(id)).toMatchObject({
        service: 'hub',
        methods: ['POST'],
        auth: { required: true, strategies: ['hmac'], allowedConsumers: ['institutions'] },
        transforms: hubToken,
      })
      expect(INSTITUTIONS_CONSUMER_ROUTE_IDS as readonly string[]).toContain(id)
      expect(institutions.consumer?.allowedRouteIds).toContain(id)
    }
    for (const [id] of SCHOOL_WALL_MEMBERS_ROUTES) {
      expect(route(id)).toMatchObject({
        service: 'members',
        methods: ['POST'],
        auth: { required: true, strategies: ['hmac'], allowedConsumers: ['institutions'] },
        transforms: membersToken,
      })
      expect(institutions.consumer?.allowedRouteIds).toContain(id)
    }
    // O consumidor institutions não alcança as rotas de pessoa do próprio mural.
    for (const [id] of [...SCHOOL_WALL_STUDENT_ROUTES, ...SCHOOL_WALL_SPACE_ROUTES])
      expect(institutions.consumer?.allowedRouteIds).not.toContain(id)
  })

  test('a política do Kids: o crachá só nas rotas do aluno, cada uma com o seu método', () => {
    for (const [, method, path] of SCHOOL_WALL_STUDENT_ROUTES) {
      expect(kidsMayAccess(school, concrete(path), method, randomUUID())).toBe(true)
      const other = method === 'GET' ? 'POST' : 'GET'
      expect(kidsMayAccess(school, concrete(path), other, randomUUID())).toBe(false)
      // O aluno de casa e o responsável nunca chegam ao mural da escola.
      expect(kidsMayAccess(student, concrete(path), method, randomUUID())).toBe(false)
      expect(kidsMayAccess(parent, concrete(path), method, randomUUID())).toBe(false)
    }
    for (const [, method, path] of SCHOOL_WALL_SPACE_ROUTES)
      for (const claim of [school, student, parent])
        expect(kidsMayAccess(claim, concrete(path), method, randomUUID())).toBe(false)
    for (const [, path] of [...SCHOOL_WALL_HUB_ROUTES, ...SCHOOL_WALL_MEMBERS_ROUTES])
      for (const claim of [school, student, parent])
        expect(kidsMayAccess(claim, path, 'POST', randomUUID())).toBe(false)
    // Caminhos parecidos, mas fora da lista exata.
    for (const [method, path] of [
      ['GET', '/institutions/school-student/wall/posts'],
      ['POST', `/institutions/school-student/wall/posts/${POST}/decision`],
      ['GET', `/institutions/school-student/wall/posts/${POST}/play`],
      ['POST', `/institutions/school-student/wall/posts/nao-e-uuid/play`],
      ['GET', '/hub/channels'],
      ['GET', '/hub/my-walls'],
    ] as const)
      expect(kidsMayAccess(school, path, method, randomUUID())).toBe(false)
  })
  test('D2: o ambiente Python do jogo do mural: só o HMAC do member-shell, na borda de sempre', () => {
    for (const [id, path] of SCHOOL_WALL_RUNTIME_ROUTES) {
      expect(registry.resolve('POST', path, 'v1')?.route.id).toBe(id)
      expect(registry.resolve('GET', path, 'v1')?.route.id).not.toBe(id)
      const runtime = realConfig.routes.find((item) => item.id === id)
      // Fica na borda de produção (o BFF do Escola e o do tablet), fora do módulo do institutions.
      expect(runtime).toMatchObject({
        service: 'members',
        methods: ['POST'],
        auth: { required: true, strategies: ['hmac'], allowedConsumers: ['member-shell'] },
        rateLimit: { by: 'json-field', field: 'request.context.postId' },
      })
      expect(route(id)).toBeUndefined()
      expect(institutions.consumer?.allowedRouteIds).not.toContain(id)
      for (const claim of [school, student, parent])
        expect(kidsMayAccess(claim, path, 'POST', randomUUID())).toBe(false)
    }
    // As fontes e o download do mural continuam só do institutions.
    for (const [id] of SCHOOL_WALL_MEMBERS_ROUTES)
      expect(route(id)?.auth).toMatchObject({ allowedConsumers: ['institutions'] })
  })
})
