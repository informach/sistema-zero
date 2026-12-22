import { describe, expect, test } from 'bun:test'
import { createLogger } from '@sistemazero/core/logging'
import { InMemoryRateLimiter } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { SignJWT } from 'jose'
import { SponsoredPlayService } from '../../src/application/sponsored-play/sponsored-play.service'
import type { SponsoredPlayRepository } from '../../src/domain/ports/sponsored-play-repository.port'
import { createGuestTokenIssuer } from '../../src/infrastructure/security/guest-token-issuer'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { sponsoredPlayRoutes } from '../../src/interfaces/http/routes/sponsored-play.routes'
import { hs256Signing, TEST_AUDIENCE, TEST_ISSUER, testTokenIssuer } from '../helpers'

const SPONSOR = '11111111-1111-4111-8111-111111111111'
const GUEST = '22222222-2222-4222-8222-222222222222'
const SESSION = '33333333-3333-4333-8333-333333333333'
// O jose confere o prazo pelo relógio de verdade: as datas acompanham o dia do teste.
const NOW = new Date(Math.floor(Date.now() / 1000) * 1000)
const END = new Date(NOW.getTime() + 24 * 60 * 60_000)
const INTERNAL = 'sponsored-play-internal-token'
const parts = { animal: 'raposa', color: 'roxo', number: 14 } as const

const guestTokens = () =>
  createGuestTokenIssuer({ signing: hs256Signing(), issuer: TEST_ISSUER, audience: TEST_AUDIENCE })

function repository(overrides: Partial<SponsoredPlayRepository> = {}): SponsoredPlayRepository {
  const session = {
    sessionId: SESSION,
    guestId: GUEST,
    sponsorUserId: SPONSOR,
    parts,
    expiresAt: END,
  }
  return {
    async create() {
      return { outcome: 'full' }
    },
    async list() {
      return []
    },
    async remove() {
      return false
    },
    async issueCode() {
      return false
    },
    async exchange() {
      return session
    },
    async session() {
      return session
    },
    ...overrides,
  }
}

function service(repo = repository()) {
  return new SponsoredPlayService({ repository: repo, tokens: guestTokens(), clock: () => NOW })
}

describe('token do convidado (5.4)', () => {
  test('o token do convidado nunca vale como token comum do Auth', async () => {
    const issued = await guestTokens().issue({
      guestId: GUEST,
      guest: { sessionId: SESSION, accountId: SPONSOR, nickname: 'Raposa Roxa 14' },
      expiresAt: END,
      now: NOW,
    })
    // Leitor comum (todas as outras rotas do Auth): ninguém.
    expect(await testTokenIssuer().verifyAccessToken(issued.token)).toBeNull()
    // Leitor próprio: o convidado, a sessão e o prazo da sessão.
    const claims = await guestTokens().verify(issued.token)
    expect(claims?.guestId).toBe(GUEST)
    expect(claims?.expiresAt.toISOString()).toBe(END.toISOString())
  })

  test('claim `guest` junto de outro contexto ou com apelido livre é recusada', async () => {
    const secret = hs256Signing().signKey as Uint8Array
    const sign = (claims: Record<string, unknown>) =>
      new SignJWT({ role: 'customer', status: 'active', typ: 'access', ...claims })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(GUEST)
        .setIssuer(TEST_ISSUER)
        .setAudience(TEST_AUDIENCE)
        .setIssuedAt(Math.floor(Date.now() / 1000))
        .setExpirationTime(Math.floor(Date.now() / 1000) + 600)
        .sign(secret)
    const guest = { sessionId: SESSION, accountId: SPONSOR, nickname: 'Raposa Roxa 14' }
    for (const claims of [
      { guest, pfl: { accountId: SPONSOR } },
      { guest, kids: { kind: 'support', sessionId: SESSION } },
      { guest, act: { sub: SPONSOR } },
      { guest, sid: SESSION },
      { guest, email: 'x@example.test' },
      { guest: { ...guest, nickname: 'Ana Souza' } },
    ])
      expect(await guestTokens().verify(await sign(claims))).toBeNull()
  })
})

describe('serviço dos convidados (5.4)', () => {
  test('o 4º convidado é recusado com código próprio (409)', async () => {
    const error = await service()
      .create(SPONSOR, { nickname: parts })
      .catch((caught: unknown) => caught)
    const response = buildErrorResponse({
      code: 'UNKNOWN',
      error,
      logger: createLogger({ level: 'error' }),
    })
    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('SPONSORED_GUEST_LIMIT_REACHED')
  })

  test('apelido fora da forma não chega ao banco', async () => {
    let called = false
    const svc = service(
      repository({
        async create() {
          called = true
          return { outcome: 'full' }
        },
      }),
    )
    for (const nickname of [
      { animal: 'dragao', color: 'roxo', number: 1 },
      { animal: 'raposa', color: 'roxo', number: 100 },
    ])
      await expect(svc.create(SPONSOR, { nickname } as never)).rejects.toThrow()
    expect(called).toBe(false)
  })

  test('código fora do formato, desconhecido ou recusado pelo banco: a mesma recusa', async () => {
    const svc = service(
      repository({
        async exchange() {
          return null
        },
      }),
    )
    for (const code of ['curto', 'A'.repeat(43), 42]) {
      const error = await svc.exchange(code).catch((caught: unknown) => caught)
      expect((error as { code?: string }).code).toBe('GUEST_CODE_INVALID')
    }
  })

  test('sessão revogada ou com apelido diferente do assinado não vale', async () => {
    const svc = service()
    const session = await svc.exchange('A'.repeat(43))
    expect((await svc.validate(session.accessToken))?.guest.nickname).toBe('Raposa Roxa 14')
    const revoked = service(
      repository({
        async session() {
          return null
        },
      }),
    )
    expect(await revoked.validate(session.accessToken)).toBeNull()
    const renamed = service(
      repository({
        async session() {
          return {
            sessionId: SESSION,
            guestId: GUEST,
            sponsorUserId: SPONSOR,
            parts: { ...parts, number: 15 },
            expiresAt: END,
          }
        },
      }),
    )
    expect(await renamed.validate(session.accessToken)).toBeNull()
    expect(await svc.validate(undefined)).toBeNull()
  })
})

describe('rotas dos convidados (5.4)', () => {
  function app(limiter?: InMemoryRateLimiter) {
    const logger = createLogger({ level: 'error' })
    return new Elysia()
      .onError({ as: 'global' }, ({ code, error, set }) => {
        const result = buildErrorResponse({ code, error, logger })
        set.status = result.status
        return result.body
      })
      .use(
        sponsoredPlayRoutes({
          service: service(),
          guardians: {
            async resolveParentSession() {
              throw new Error('não deveria chegar aqui sem a origem interna')
            },
          } as never,
          internalToken: INTERNAL,
          trustProxy: false,
          trustedProxyHops: 1,
          ...(limiter ? { exchangeLimiter: limiter } : {}),
        }),
      )
  }

  test('sem a sessão do responsável vinda da borda, nada de convidados', async () => {
    for (const [method, path] of [
      ['GET', '/auth/family/guests'],
      ['POST', '/auth/family/guests'],
      ['DELETE', `/auth/family/guests/${GUEST}`],
      ['POST', `/auth/family/guests/${GUEST}/code`],
    ] as const) {
      const response = await app().handle(
        new Request(`http://auth${path}`, {
          method,
          headers: { 'content-type': 'application/json', 'x-auth-user-id': SPONSOR },
          ...(method === 'POST' ? { body: JSON.stringify({ nickname: parts }) } : {}),
        }),
      )
      expect(response.status).toBe(401)
    }
  })

  test('a troca do código tem limite de tentativas', async () => {
    const server = app(new InMemoryRateLimiter(2, 60_000))
    const exchange = () =>
      server.handle(
        new Request('http://auth/auth/guest/session', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ code: 'A'.repeat(43) }),
        }),
      )
    expect((await exchange()).status).toBe(200)
    expect((await exchange()).status).toBe(200)
    expect((await exchange()).status).toBe(429)
  })

  test('a validação da borda recusa token ausente ou comum', async () => {
    const regular = await testTokenIssuer().issueSchoolAccessToken({
      profileId: GUEST,
      kids: {
        kind: 'school',
        sessionId: SESSION,
        deviceId: SESSION,
        institutionId: SESSION,
        badgeId: SESSION,
      },
      expiresInSeconds: 600,
    })
    for (const authorization of [undefined, `Bearer ${regular.token}`]) {
      const response = await app().handle(
        new Request('http://auth/auth/guest/session/validate', {
          method: 'POST',
          headers: authorization ? { authorization } : {},
        }),
      )
      expect(response.status).toBe(401)
    }
  })

  test('a prova S2S exige a origem interna, sem identidade de navegador', async () => {
    const body = JSON.stringify({ accountId: SPONSOR, guestId: GUEST, sessionId: SESSION })
    const ask = (headers: Record<string, string>) =>
      app().handle(
        new Request('http://auth/auth/internal/multiplayer/guest-session', {
          method: 'POST',
          headers: { 'content-type': 'application/json', ...headers },
          body,
        }),
      )
    expect((await ask({})).status).toBe(401)
    expect((await ask({ 'x-internal-token': INTERNAL, 'x-auth-user-id': GUEST })).status).toBe(401)
    const ok = await ask({ 'x-internal-token': INTERNAL })
    expect(ok.status).toBe(200)
    expect(((await ok.json()) as { valid: boolean }).valid).toBe(true)
  })
})
