import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SignJWT } from 'jose'
import config from '../../gateway.config'
import { createClaimsUserResolver } from '../../src/application/auth/claims-user-resolver'
import { guestMayAccess } from '../../src/application/auth/guest-access-policy'
import { createJwtStrategy } from '../../src/application/auth/jwt.strategy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { injectIdentityHeaders } from '../../src/infrastructure/proxy/header-rules'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { makeContext } from '../helpers'

const secret = 'isolated-guest-gateway-test-secret-32'
const ROOM = randomUUID()
const guest = { sessionId: randomUUID(), accountId: randomUUID(), nickname: 'Raposa Roxa 14' }

async function token(claims: Record<string, unknown>, subject = randomUUID()) {
  return new SignJWT({ typ: 'access', role: 'customer', status: 'active', ...claims })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(subject)
    .setExpirationTime('5m')
    .sign(new TextEncoder().encode(secret))
}
async function context(method: string, path: string, claims: Record<string, unknown>) {
  return makeContext({
    method,
    url: `http://gateway.test${path}`,
    headers: { authorization: `Bearer ${await token(claims)}` },
  })
}

/** Cada família de rota que o convidado NÃO alcança (5.4), com o método de verdade. */
const FORBIDDEN: readonly (readonly [string, string, string])[] = [
  // Curso e aula.
  ['curso', 'GET', '/members/courses/cade-todo-mundo'],
  ['curso', 'GET', `/members/courses/cade-todo-mundo/lessons/${ROOM}`],
  ['curso', 'POST', `/members/lessons/${ROOM}/complete`],
  ['curso', 'GET', '/members/catalog'],
  // Editor (Estúdio, Pinta, Molda, Pensa).
  ['editor', 'POST', `/members/lessons/${ROOM}/blocks/${ROOM}/studio-submission`],
  ['editor', 'POST', '/members/studio/python-analysis'],
  ['editor', 'GET', '/members/pensa/projects'],
  ['editor', 'GET', '/members/cenarios/modelos'],
  ['editor', 'POST', '/members/internal/free-creations/learner/pinta/read'],
  // Publicação (Mural, fórum, link de jogar).
  ['publicação', 'POST', '/hub/internal/showcase-thread-studio'],
  ['publicação', 'POST', '/hub/threads'],
  ['publicação', 'GET', '/hub/spaces'],
  // Recompensas.
  ['recompensa', 'GET', '/members/gamification/me'],
  ['recompensa', 'POST', '/members/gamification/missions/primeiro-jogo/claim'],
  ['recompensa', 'POST', `/members/avatar/parts/${ROOM}/buy`],
  ['recompensa', 'POST', `/members/room/items/${ROOM}/buy`],
  ['recompensa', 'GET', '/arquipelago/acesso'],
  // Compras.
  ['compra', 'GET', '/payments/my'],
  ['compra', 'POST', '/funnel/internal/commerce/checkout'],
  ['compra', 'GET', '/catalog/member-promotions'],
  ['compra', 'GET', '/members/commerce/access'],
  // Área dos pais e a própria conta.
  ['pais', 'GET', '/auth/family/guests'],
  ['pais', 'POST', `/auth/family/guests/${ROOM}/code`],
  ['pais', 'GET', '/auth/me'],
  ['pais', 'GET', '/members/parents/dashboard'],
  // Abrir, fechar e mandar na sala (o convidado nunca hospeda).
  ['hospedar', 'POST', '/multiplayer/v1/rooms'],
  ['hospedar', 'POST', `/multiplayer/v1/rooms/${ROOM}/close`],
  ['hospedar', 'POST', `/multiplayer/v1/rooms/${ROOM}/invitations`],
  ['hospedar', 'GET', `/multiplayer/v1/rooms/${ROOM}/admissions`],
  ['hospedar', 'POST', `/multiplayer/v1/rooms/${ROOM}/admissions/${ROOM}/approve`],
  ['hospedar', 'POST', `/multiplayer/v1/rooms/${ROOM}/participants/${ROOM}/kick`],
  ['hospedar', 'GET', `/multiplayer/v1/guardian/children/${ROOM}/admissions`],
  ['hospedar', 'POST', `/multiplayer/v1/guardian/admissions/${ROOM}/approve`],
  ['hospedar', 'GET', `/multiplayer/v1/rooms/${ROOM}/participants`],
  ['hospedar', 'POST', `/multiplayer/v1/guardian/trusted-links/${ROOM}/revoke`],
  // Método errado e caminho ambíguo.
  ['método', 'GET', `/multiplayer/v1/rooms/${ROOM}/seats`],
  ['método', 'POST', '/auth/guest/me'],
  ['método', 'GET', `/multiplayer/v1/admissions/${ROOM}/cancel`],
  ['método', 'POST', `/multiplayer/v1/rooms/${ROOM}/roster`],
  ['método', 'POST', `/multiplayer/v1/rooms/${ROOM}/outcome`],
  ['ambíguo', 'POST', `/multiplayer/v1/rooms/${ROOM}/%2e%2e/close`],
  ['ambíguo', 'POST', `/multiplayer/v1/rooms/${ROOM}%2fclose`],
]

const ALLOWED: readonly (readonly [string, string])[] = [
  ['GET', '/auth/guest/me'],
  ['POST', '/multiplayer/v1/invitations/resolve'],
  ['POST', '/multiplayer/v1/invitations/request'],
  ['GET', `/multiplayer/v1/admissions/${ROOM}`],
  ['POST', `/multiplayer/v1/rooms/${ROOM}/seats`],
  ['POST', `/multiplayer/v1/rooms/${ROOM}/connect`],
  ['GET', `/multiplayer/v1/rooms/${ROOM}/artifact`],
  ['POST', `/multiplayer/v1/rooms/${ROOM}/reports`],
  // MP-46: o convidado cancela o próprio pedido e vê os lugares da sala em que tem lugar.
  ['POST', `/multiplayer/v1/admissions/${ROOM}/cancel`],
  ['GET', `/multiplayer/v1/rooms/${ROOM}/roster`],
  // MP-63: como a sala acabou (a tela de fim).
  ['GET', `/multiplayer/v1/rooms/${ROOM}/outcome`],
]

describe('convidado gratuito na borda (5.4): o que o token alcança', () => {
  test('nenhuma família de rota proibida passa pela política', () => {
    for (const [, method, path] of FORBIDDEN) expect(guestMayAccess(path, method)).toBe(false)
  })

  test('só o próprio perfil, o convite e a sala', () => {
    for (const [method, path] of ALLOWED) expect(guestMayAccess(path, method)).toBe(true)
  })

  test('rota proibida é recusada com 403 ANTES da ida ao Auth', async () => {
    let checks = 0
    const strategy = createJwtStrategy({
      hs256Secret: secret,
      validateGuestSession: async () => {
        checks++
        return true
      },
    })
    for (const [, method, path] of FORBIDDEN)
      expect(await strategy.authenticate(await context(method, path, { guest }))).toMatchObject({
        ok: false,
        status: 403,
        code: 'GUEST_CONTEXT_FORBIDDEN',
      })
    expect(checks).toBe(0)
  })

  test('a sessão é conferida no Auth a cada pedido; apagada ou fora do ar não passa', async () => {
    let valid = true
    const strategy = createJwtStrategy({
      hs256Secret: secret,
      validateGuestSession: async () => valid,
    })
    const ctx = await context('POST', `/multiplayer/v1/rooms/${ROOM}/seats`, { guest })
    expect((await strategy.authenticate(ctx)).ok).toBe(true)
    valid = false
    expect(await strategy.authenticate(ctx)).toMatchObject({ ok: false, status: 401 })
    const offline = createJwtStrategy({
      hs256Secret: secret,
      validateGuestSession: async () => {
        throw new Error('offline')
      },
    })
    expect(await offline.authenticate(ctx)).toMatchObject({ ok: false, status: 503 })
    // Sem a introspecção configurada, nenhum convidado vale.
    const unset = createJwtStrategy({ hs256Secret: secret })
    expect(await unset.authenticate(ctx)).toMatchObject({ ok: false, status: 401 })
  })

  test('a claim `guest` junto de outro contexto ou fora da forma é recusada', async () => {
    const strategy = createJwtStrategy({
      hs256Secret: secret,
      validateGuestSession: async () => true,
    })
    const path = `/multiplayer/v1/rooms/${ROOM}/seats`
    for (const claims of [
      { guest, pfl: { accountId: guest.accountId } },
      { guest, act: { sub: randomUUID() } },
      { guest, sid: randomUUID() },
      { guest, email: 'responsavel@example.test' },
      { guest: { ...guest, nickname: 'Ana Souza' } },
      { guest, typ: 'reset' },
    ])
      expect(await strategy.authenticate(await context('POST', path, claims))).toMatchObject({
        ok: false,
        status: 401,
      })
  })
})

describe('convidado gratuito na borda (5.4): identidade ao upstream', () => {
  test('o convidado vira o perfil, a conta é a do responsável e o nome é o apelido', async () => {
    const guestId = randomUUID()
    const user = await createClaimsUserResolver().resolve({
      kind: 'jwt',
      subject: guestId,
      claims: { guest, role: 'admin', status: 'active', typ: 'access' },
    })
    // O papel do token nunca vale: o convidado é sempre cliente (fora da trava da equipe).
    expect(user).toMatchObject({
      id: guestId,
      role: 'customer',
      accountId: guest.accountId,
      profileName: 'Raposa Roxa 14',
      guestSessionId: guest.sessionId,
    })
    const headers = new Headers({
      'x-auth-guest-session-id': randomUUID(),
      'x-auth-regular-session-id': randomUUID(),
    })
    if (!user) throw new Error('sem usuário')
    injectIdentityHeaders(headers, user)
    expect(headers.get('x-auth-guest-session-id')).toBe(guest.sessionId)
    expect(headers.get('x-auth-account-id')).toBe(guest.accountId)
    expect(headers.get('x-auth-regular-session-id')).toBeNull()
    expect(headers.get('x-auth-kids-context')).toBeNull()
    expect(headers.get('x-auth-user-email')).toBeNull()
  })

  test('sessão comum nunca recebe o cabeçalho do convidado (o do navegador some)', () => {
    const headers = new Headers({ 'x-auth-guest-session-id': randomUUID() })
    injectIdentityHeaders(headers, {
      id: randomUUID(),
      email: 'a@example.test',
      firstName: 'A',
      lastName: 'B',
      role: 'customer',
      status: 'active',
      regularSessionId: randomUUID(),
    })
    expect(headers.get('x-auth-guest-session-id')).toBeNull()
  })

  test('claim `guest` com perfil, Kids ou ator não resolve usuário', async () => {
    const resolver = createClaimsUserResolver()
    for (const extra of [
      { pfl: { accountId: guest.accountId } },
      { kids: { kind: 'support', sessionId: randomUUID() } },
      { act: { sub: randomUUID() } },
    ])
      expect(
        await resolver.resolve({
          kind: 'jwt',
          subject: randomUUID(),
          claims: { guest, role: 'customer', status: 'active', ...extra },
        }),
      ).toBeNull()
  })
})

describe('convidado gratuito na borda (5.4): rotas reais', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const guestId = randomUUID()

  test('o responsável gere os convidados com JWT de conta ativa, trilha e token interno', () => {
    for (const [method, path, id] of [
      ['GET', '/auth/family/guests', 'auth-family-guests-list'],
      ['POST', '/auth/family/guests', 'auth-family-guest-create'],
      ['DELETE', `/auth/family/guests/${guestId}`, 'auth-family-guest-delete'],
      ['POST', `/auth/family/guests/${guestId}/code`, 'auth-family-guest-code'],
    ] as const) {
      const route = registry.resolve(method, path, 'v1')?.route
      expect(route?.id).toBe(id)
      expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
      expect(route?.authorize?.statuses).toEqual(['active'])
      // A trava da equipe saiu em 22/12/2026: qualquer conta ativa gere os PRÓPRIOS convidados
      // (o Auth exige a sessão regular própria e a conta adulta).
      expect(route?.authorize?.roles).toBeUndefined()
      if (method !== 'GET') expect(route?.audit).toBeDefined()
    }
  })

  test('a troca do código é pública com limite por IP; o próprio perfil exige o JWT', () => {
    const exchange = registry.resolve('POST', '/auth/guest/session', 'v1')?.route
    expect(exchange?.id).toBe('auth-guest-session-exchange')
    expect(exchange?.auth).toBe('public')
    expect(exchange?.rateLimit).toMatchObject({ by: 'ip', max: 10 })
    const self = registry.resolve('GET', '/auth/guest/me', 'v1')?.route
    expect(self?.id).toBe('auth-guest-me')
    expect(self?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    // A introspecção não tem rota na borda (a própria borda chama o Auth).
    expect(registry.resolve('POST', '/auth/guest/session/validate', 'v1')).toBeUndefined()
  })
})
