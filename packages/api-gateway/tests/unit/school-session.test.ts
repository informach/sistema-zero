import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { SignJWT } from 'jose'
import realConfig from '../../gateway.config'
import { createClaimsUserResolver } from '../../src/application/auth/claims-user-resolver'
import { createJwtStrategy } from '../../src/application/auth/jwt.strategy'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import {
  INSTITUTIONS_CONSUMER_ROUTE_IDS,
  institutionsGatewayFromEnv,
} from '../../src/infrastructure/config/institutions-routes'
import {
  IDENTITY_HEADERS,
  injectIdentityHeaders,
  stripIdentityHeaders,
} from '../../src/infrastructure/proxy/header-rules'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { makeContext } from '../helpers'

/**
 * E5 (Sistema Zero Escola): a sessão do crachá da escola na borda. A política deixa a sessão chegar
 * só às rotas do aluno daquela escola (caminho por caminho), a borda confere a sessão no Auth a cada
 * pedido (o tablet, o crachá e o perfil de agora) e os cabeçalhos levam a escola da claim.
 */
const secret = 'isolated-school-gateway-test-secret-32'
const ACTIVITY = '4fa0e474-1f0d-4a52-9a6a-3f2b8c85e010'
const SCHOOL = '5fb1f585-2a1e-4b63-8b7b-4a3c9d96f121'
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
const base = '/institutions/school-student/activities'

describe('Multiplayer na escola: a sala da turma pelo crachá', () => {
  const ROOM = '6ac2a696-3b2f-4c74-9c4d-5b4dae07a232'
  const REQUEST = '7bd3b7a7-4c3a-4d85-8d5e-6c5ebf18b343'
  test('alcança abrir a sala, a lista da turma, o pedido, o fim e a sala, cada um com o seu método', () => {
    const subject = randomUUID()
    for (const [method, path] of [
      ['POST', '/multiplayer/v1/rooms'],
      ['GET', '/multiplayer/v1/school/class-rooms'],
      ['POST', `/multiplayer/v1/school/rooms/${ROOM}/requests`],
      ['GET', `/multiplayer/v1/school/rooms/${ROOM}/outcome`],
      ['POST', `/multiplayer/v1/rooms/${ROOM}/seats`],
      ['POST', `/multiplayer/v1/rooms/${ROOM}/connect`],
      ['POST', `/multiplayer/v1/rooms/${ROOM}/close`],
      ['POST', `/multiplayer/v1/rooms/${ROOM}/reports`],
      ['GET', `/multiplayer/v1/rooms/${ROOM}/artifact`],
      ['GET', `/multiplayer/v1/rooms/${ROOM}/roster`],
      ['GET', `/multiplayer/v1/rooms/${ROOM}/admissions`],
      ['POST', `/multiplayer/v1/rooms/${ROOM}/admissions/${REQUEST}/approve`],
      ['POST', `/multiplayer/v1/rooms/${ROOM}/participants/${REQUEST}/kick`],
      ['GET', `/multiplayer/v1/admissions/${REQUEST}`],
      ['POST', `/multiplayer/v1/admissions/${REQUEST}/cancel`],
    ] as const)
      expect({ method, path, ok: kidsMayAccess(school, path, method, subject) }).toEqual({
        method,
        path,
        ok: true,
      })
  })

  test('não lista salas, não usa convite nem a supervisão', () => {
    const subject = randomUUID()
    for (const [method, path] of [
      ['GET', '/multiplayer/v1/rooms'],
      ['POST', `/multiplayer/v1/rooms/${ROOM}/invitations`],
      ['POST', '/multiplayer/v1/invitations/resolve'],
      ['POST', '/multiplayer/v1/invitations/request'],
      ['POST', '/multiplayer/v1/school/class-rooms'],
      ['GET', `/multiplayer/v1/school/rooms/${ROOM}/requests`],
      ['POST', `/multiplayer/v1/school/rooms/nao-e-uuid/requests`],
      ['GET', `/multiplayer/v1/guardian/children/${subject}/rooms`],
      ['GET', '/multiplayer/v1/admin/rooms'],
      ['POST', `/multiplayer/internal/v1/school/rooms/${ROOM}/close`],
    ] as const)
      expect({ method, path, ok: kidsMayAccess(school, path, method, subject) }).toEqual({
        method,
        path,
        ok: false,
      })
    // A criança da família não alcança as rotas da sala da turma.
    expect(kidsMayAccess(student, '/multiplayer/v1/school/class-rooms', 'GET', subject)).toBe(false)
    expect(
      kidsMayAccess(student, `/multiplayer/v1/school/rooms/${ROOM}/requests`, 'POST', subject),
    ).toBe(false)
  })
})

describe('a política da sessão do crachá (E5)', () => {
  test('alcança só as quatro rotas do aluno, cada uma com o seu método', () => {
    const subject = randomUUID()
    for (const [method, path] of [
      ['GET', base],
      ['POST', `${base}/${ACTIVITY}/open`],
      ['GET', `${base}/${ACTIVITY}/thread`],
      ['POST', `${base}/${ACTIVITY}/messages`],
      ['GET', `${base}/${ACTIVITY.toUpperCase()}/thread`],
      // O caminho canônico: barra repetida e query não mudam a rota.
      ['GET', `/institutions//school-student/activities?x=1`],
    ] as const)
      expect({ method, path, ok: kidsMayAccess(school, path, method, subject) }).toEqual({
        method,
        path,
        ok: true,
      })
    for (const [method, path] of [
      ['POST', base],
      ['DELETE', base],
      ['GET', `${base}/${ACTIVITY}/open`],
      ['POST', `${base}/${ACTIVITY}/thread`],
      ['GET', `${base}/${ACTIVITY}/messages`],
      ['GET', `${base}/${ACTIVITY}`],
      ['POST', `${base}/nao-e-uuid/open`],
      ['POST', `${base}/${ACTIVITY}/open/extra`],
      ['GET', '/INSTITUTIONS/school-student/activities'],
      ['GET', `${base}/..%2f..%2fspace/${SCHOOL}/school/students`],
      ['GET', `/institutions/school-student/../space/${SCHOOL}/school/students`],
    ] as const)
      expect({ method, path, ok: kidsMayAccess(school, path, method, subject) }).toEqual({
        method,
        path,
        ok: false,
      })
  })

  test('nada de outra escola, área dos pais, compra, Members, Hub, Arquipélago ou Auth', () => {
    const subject = randomUUID()
    for (const [method, path] of [
      ['GET', `/institutions/space/${SCHOOL}/school/students`],
      ['GET', `/institutions/space/${SCHOOL}/school/activities`],
      ['POST', `/institutions/space/${SCHOOL}/school/classes/${ACTIVITY}/badges`],
      ['GET', `/institutions/family/children/${subject}/school-messages`],
      ['GET', '/institutions/me/plans'],
      ['POST', '/institutions/internal/class-sessions/status'],
      ['GET', '/members/me'],
      ['GET', `/members/lessons/${ACTIVITY}`],
      ['GET', '/members/courses'],
      ['GET', '/members/parents/dashboard'],
      ['GET', '/members/commerce/access'],
      ['GET', '/payments/my/orders'],
      ['GET', '/catalog/offers/comunidade'],
      ['GET', '/hub/my-walls'],
      ['GET', `/hub/spaces/${ACTIVITY}`],
      ['POST', '/hub/internal/showcase-thread'],
      ['POST', '/helpdesk/learner/protected-reports'],
      ['GET', '/arquipelago/ilha'],
      ['GET', '/auth/me'],
      ['PATCH', `/auth/profiles/${subject}`],
      ['GET', '/auth/kids/profile/details'],
      ['GET', `/auth/internal/profiles/${subject}/public`],
      ['GET', '/auth/profile-session/siblings'],
      ['POST', '/auth/school/session/renew'],
      ['GET', '/referrals/me/ambassador'],
    ] as const)
      expect({ method, path, ok: kidsMayAccess(school, path, method, subject) }).toEqual({
        method,
        path,
        ok: false,
      })
    // E o aluno da família não alcança as rotas do crachá.
    expect(kidsMayAccess(student, base, 'GET', subject)).toBe(false)
  })
})

async function context(path: string, claims: Record<string, unknown>, sub = randomUUID()) {
  const token = await new SignJWT({ role: 'customer', status: 'active', typ: 'access', ...claims })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(sub)
    .setExpirationTime('5m')
    .sign(new TextEncoder().encode(secret))
  return makeContext({
    url: `http://gateway.test${path}`,
    headers: { authorization: `Bearer ${token}` },
  })
}

describe('a sessão do crachá na borda (E5)', () => {
  test('conferida no Auth a cada pedido: a sessão de outro tablet ou encerrada não passa', async () => {
    const seen: string[] = []
    let valid = true
    const strategy = createJwtStrategy({
      hs256Secret: secret,
      validateKidsSession: async (token) => {
        seen.push(token)
        return valid
      },
    })
    const ctx = await context(base, { kids: school })
    expect((await strategy.authenticate(ctx)).ok).toBe(true)
    // O Auth diz que a sessão não é deste tablet (ou acabou): 401, sem cache.
    valid = false
    expect(await strategy.authenticate(ctx)).toMatchObject({
      ok: false,
      status: 401,
      code: 'INVALID_TOKEN',
    })
    expect(seen).toHaveLength(2)
    // Fora da área: 403 antes da ida ao Auth.
    const fora = await strategy.authenticate(await context('/members/me', { kids: school }))
    expect(fora).toMatchObject({ ok: false, status: 403, code: 'KIDS_CONTEXT_FORBIDDEN' })
    expect(seen).toHaveLength(2)
  })

  test('a claim da escola com perfil da família ou suporte não vale', async () => {
    const strategy = createJwtStrategy({
      hs256Secret: secret,
      validateKidsSession: async () => true,
    })
    for (const extra of [{ pfl: { accountId: randomUUID() } }, { act: { sub: randomUUID() } }])
      expect(
        await strategy.authenticate(await context(base, { kids: school, ...extra })),
      ).toMatchObject({ ok: false, status: 401 })
  })

  test('o usuário da sessão: o perfil, sem conta, com a escola da claim nos cabeçalhos', async () => {
    const resolver = createClaimsUserResolver()
    const profileId = randomUUID()
    const user = await resolver.resolve({
      kind: 'jwt',
      subject: profileId,
      claims: { role: 'customer', status: 'active', kids: school },
    })
    expect(user).toMatchObject({
      id: profileId,
      email: '',
      kidsContext: 'school',
      kidsSessionId: school.sessionId,
      kidsInstitutionId: SCHOOL,
      app: 'kids',
    })
    expect(user?.accountId).toBeUndefined()
    expect(
      await resolver.resolve({
        kind: 'jwt',
        subject: profileId,
        claims: { role: 'customer', status: 'active', kids: school, pfl: { accountId: profileId } },
      }),
    ).toBeNull()
    const incoming = new Headers({
      [IDENTITY_HEADERS.kidsInstitutionId]: randomUUID(),
      [IDENTITY_HEADERS.accountId]: randomUUID(),
    })
    stripIdentityHeaders(incoming)
    expect(incoming.get(IDENTITY_HEADERS.kidsInstitutionId)).toBeNull()
    if (!user) throw new Error('usuário')
    injectIdentityHeaders(incoming, user)
    expect(incoming.get('x-auth-kids-context')).toBe('school')
    expect(incoming.get('x-auth-kids-institution-id')).toBe(SCHOOL)
    expect(incoming.get('x-auth-account-id')).toBeNull()
    expect(incoming.get('x-auth-regular-session-id')).toBeNull()
    // A escola só vai junto da sessão do crachá.
    const outro = new Headers()
    injectIdentityHeaders(outro, { ...user, kidsContext: 'student' })
    expect(outro.get('x-auth-kids-institution-id')).toBeNull()
  })
})

describe('as rotas do E5 na borda', () => {
  const institutions = institutionsGatewayFromEnv(
    {
      INSTITUTIONS_URL: 'http://institutions.local:3016',
      INSTITUTIONS_INTERNAL_TOKEN: 'institutions-internal-qa-token',
      INSTITUTIONS_HMAC_SECRET: 'h'.repeat(32),
    },
    { timeoutMs: 15_000 },
    () => {},
    {
      authTransforms: [
        { type: 'header-inject', options: { headers: { 'x-internal-token': 'a'.repeat(20) } } },
      ],
    },
  )
  if (!institutions) throw new Error('com a URL o módulo deveria existir')
  const byId = new Map(institutions.routes.map((route) => [route.id, route]))

  test('internas só do consumidor institutions; tablet e bilhete públicos com o Bearer repassado', () => {
    for (const id of INSTITUTIONS_CONSUMER_ROUTE_IDS.filter((id) =>
      id.startsWith('auth-internal-school'),
    ))
      expect(byId.get(id)).toMatchObject({
        service: 'auth',
        auth: { required: true, strategies: ['hmac'], allowedConsumers: ['institutions'] },
        transforms: [{ type: 'header-inject' }],
      })
    for (const id of [
      'auth-school-device-register',
      'auth-school-device',
      'auth-school-device-disconnect',
      'auth-school-badge',
      'auth-school-enter',
      'auth-school-session-renew',
      'auth-school-session-exit',
      'auth-school-tickets-check',
      'auth-school-tickets-redeem',
    ])
      expect(byId.get(id)).toMatchObject({
        service: 'auth',
        auth: 'public',
        upstreamAuth: 'passthrough',
        transforms: [],
        rateLimit: { by: 'ip' },
      })
    for (const id of [
      'institutions-school-student-activities',
      'institutions-school-student-activity-open',
      'institutions-school-student-activity-thread',
      'institutions-school-student-activity-message',
    ])
      expect(byId.get(id)).toMatchObject({
        service: 'institutions',
        auth: { required: true, strategies: ['jwt'] },
        authorize: { statuses: ['active'] },
        rateLimit: { by: 'principal' },
      })
    expect(institutions.consumer?.allowedRouteIds).toContain('auth-internal-school-tickets')
  })

  test('as rotas novas não colidem com as reais nem entre si', () => {
    const ids = new Set(realConfig.routes.map((route) => route.id))
    expect(institutions.routes.filter((route) => ids.has(route.id))).toEqual([])
    const registry = new RouteRegistry(
      [...realConfig.routes, ...institutions.routes].map((route) => routeConfigSchema.parse(route)),
    )
    const space = `/institutions/space/${SCHOOL}/school`
    for (const [method, path, routeId] of [
      ['POST', `${space}/classes/${ACTIVITY}/tickets`, 'institutions-space-school-class-tickets'],
      ['POST', `${space}/classes/${ACTIVITY}/badges`, 'institutions-space-school-class-badges'],
      [
        'POST',
        `${space}/classes/${ACTIVITY}/session`,
        'institutions-space-school-class-session-open',
      ],
      ['GET', `${space}/devices`, 'institutions-space-school-devices-list'],
      ['POST', `${space}/devices/codes`, 'institutions-space-school-device-code'],
      ['POST', `${space}/devices/${ACTIVITY}/revoke`, 'institutions-space-school-device-revoke'],
      ['GET', base, 'institutions-school-student-activities'],
      ['POST', `${base}/${ACTIVITY}/open`, 'institutions-school-student-activity-open'],
      ['GET', `${base}/${ACTIVITY}/thread`, 'institutions-school-student-activity-thread'],
      ['POST', `${base}/${ACTIVITY}/messages`, 'institutions-school-student-activity-message'],
      ['POST', '/auth/school/device', 'auth-school-device'],
      ['POST', '/auth/school/device/register', 'auth-school-device-register'],
      ['POST', '/auth/school/device/disconnect', 'auth-school-device-disconnect'],
      ['POST', '/auth/school/badge', 'auth-school-badge'],
      ['POST', '/auth/school/enter', 'auth-school-enter'],
      ['POST', '/auth/school/session/renew', 'auth-school-session-renew'],
      ['POST', '/auth/school/session/exit', 'auth-school-session-exit'],
      ['POST', '/auth/school/tickets/check', 'auth-school-tickets-check'],
      ['POST', '/auth/school/tickets/redeem', 'auth-school-tickets-redeem'],
      ['POST', '/auth/internal/school/profiles', 'auth-internal-school-profiles'],
      ['POST', '/auth/internal/school/profiles/resolve', 'auth-internal-school-profiles-resolve'],
      ['POST', '/auth/internal/school/tickets', 'auth-internal-school-tickets'],
      ['POST', '/auth/internal/school/badges', 'auth-internal-school-badges'],
      ['POST', '/auth/internal/school/learners/revoke', 'auth-internal-school-learners-revoke'],
      ['POST', '/auth/internal/school/device-codes', 'auth-internal-school-device-codes'],
      ['POST', '/auth/internal/school/devices/list', 'auth-internal-school-devices-list'],
      ['POST', '/auth/internal/school/devices/revoke', 'auth-internal-school-devices-revoke'],
      // As vizinhas que já existiam continuam com a rota delas.
      ['POST', '/auth/internal/profiles/ownership', 'auth-internal-profiles-ownership'],
      ['POST', '/auth/kids/enter', 'auth-kids-enter'],
    ] as const)
      expect({ method, path, id: registry.resolve(method, path, 'v1')?.route.id }).toEqual({
        method,
        path,
        id: routeId,
      })
    for (const [method, path] of [
      ['GET', '/auth/school/enter'],
      ['GET', `${space}/classes/${ACTIVITY}/tickets`],
      ['DELETE', `${space}/devices/${ACTIVITY}`],
      ['POST', `${base}/${ACTIVITY}`],
      ['GET', '/auth/internal/school/profiles'],
    ] as const)
      expect({ method, path, route: registry.resolve(method, path, 'v1') }).toEqual({
        method,
        path,
        route: undefined,
      })
  })
})

describe('Trilhas por faixa (G1b): o ranking da turma na borda', () => {
  const ranking = '/institutions/school-student/class-ranking'
  const institutions = institutionsGatewayFromEnv(
    {
      INSTITUTIONS_URL: 'http://institutions.local:3016',
      INSTITUTIONS_INTERNAL_TOKEN: 'institutions-internal-qa-token',
      INSTITUTIONS_HMAC_SECRET: 'h'.repeat(32),
    },
    { timeoutMs: 15_000 },
    () => {},
  )
  if (!institutions) throw new Error('com a URL o módulo deveria existir')

  test('a sessão do crachá lê o ranking da turma só com GET, no caminho exato', () => {
    const subject = randomUUID()
    expect(kidsMayAccess(school, ranking, 'GET', subject)).toBe(true)
    expect(kidsMayAccess(school, `${ranking}?x=1`, 'GET', subject)).toBe(true)
    for (const [method, path] of [
      ['POST', ranking],
      ['PUT', ranking],
      ['DELETE', ranking],
      ['GET', `${ranking}/${ACTIVITY}`],
      ['GET', '/INSTITUTIONS/school-student/class-ranking'],
      ['GET', `${ranking}/..%2f..%2fspace/${SCHOOL}/school/classes/${ACTIVITY}/ranking`],
      // A rota do app Escola continua fora do alcance do tablet.
      ['GET', `/institutions/space/${SCHOOL}/school/classes/${ACTIVITY}/ranking`],
      // E o ranking da turma no Members só o serviço das escolas pede (HMAC).
      ['POST', '/members/internal/class-ranking'],
    ] as const)
      expect({ method, path, ok: kidsMayAccess(school, path, method, subject) }).toEqual({
        method,
        path,
        ok: false,
      })
    // O aluno da família não alcança a rota do crachá.
    expect(kidsMayAccess(student, ranking, 'GET', subject)).toBe(false)
  })

  test('as duas rotas existem na borda, só leitura, com o prazo da leitura no Members', () => {
    const registry = new RouteRegistry(
      [...realConfig.routes, ...institutions.routes].map((route) => routeConfigSchema.parse(route)),
    )
    const space = `/institutions/space/${SCHOOL}/school/classes/${ACTIVITY}/ranking`
    for (const [path, id] of [
      [ranking, 'institutions-school-student-class-ranking'],
      [space, 'institutions-space-school-class-ranking'],
    ] as const) {
      expect(registry.resolve('GET', path, 'v1')?.route).toMatchObject({
        id,
        service: 'institutions',
        auth: { required: true, mode: 'any', strategies: ['jwt'] },
        authorize: { statuses: ['active'] },
        rateLimit: { max: 120, by: 'principal' },
        timeoutMs: 15_000,
      })
      expect(registry.resolve('POST', path, 'v1')).toBeUndefined()
    }
  })
})
