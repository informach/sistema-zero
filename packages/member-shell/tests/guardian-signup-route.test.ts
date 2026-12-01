import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import type { SessionUser } from '../src/lib/types'
import { createGuardianSignupRoute } from '../src/routes/guardian-signup'
import type { AccessVerdict, AuthTokens } from '../src/server/session'

const userId = randomUUID(),
  sessionId = randomUUID(),
  user: SessionUser = {
    id: userId,
    email: 'convidado@example.test',
    firstName: 'Ana',
    lastName: 'Silva',
    role: 'customer',
    status: 'active',
    kids: { kind: 'parent', sessionId, authenticatedAt: 1796000000 },
  },
  tokens: AuthTokens = {
    accessToken: 'new-access',
    refreshToken: 'new-refresh',
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshExpiresIn: 43200,
  },
  input = {
    email: ' Convidado@Example.Test ',
    firstName: 'Ana',
    lastName: 'Silva',
    password: 'senha-segura-123',
  }
function fixture(
  options: {
    current?: SessionUser | null
    verdict?: AccessVerdict
    status?: number
    body?: unknown
    oldSessionRevocable?: boolean
    afterRegistered?: () => void
    cookieFails?: boolean
  } = {},
) {
  const calls: { path: string; body: unknown }[] = [],
    cookies: AuthTokens[] = [],
    revoked: string[] = []
  const route = createGuardianSignupRoute({
    logger: createLogger({ level: 'error' }),
    session: {
      audience: 'kids',
      getSession: async () => options.current ?? null,
      getRefreshToken: async () => 'old-refresh',
      setSessionCookies: async (value) => {
        cookies.push(value)
        if (options.cookieFails) throw new Error('Cookie write failed')
      },
      verifyAccessToken: async () => options.verdict ?? { ok: true, user },
    },
    gateway: {
      logoutRequest: async (refresh) => {
        revoked.push(refresh)
        return refresh === 'old-refresh' ? options.oldSessionRevocable !== false : true
      },
    },
    publicPost: async (path, body) => {
      calls.push({ path, body })
      options.afterRegistered?.()
      return {
        status: options.status ?? 201,
        body: options.body ?? { user: { id: userId, email: user.email }, tokens },
      }
    },
  })
  return { route, calls, cookies, revoked }
}
function request(body: unknown = input, origin = 'https://kids.test', signal?: AbortSignal) {
  return new Request('https://kids.test/api/auth/guardian-signup', {
    method: 'POST',
    signal,
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('cadastro do convidado usa parent Kids, valida o token e só grava cookies após revogar sessão anterior', async () => {
  const f = fixture(),
    response = await f.route.POST(request())
  expect(response.status).toBe(201)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual({ next: '/pais/responsaveis/convite' })
  expect(f.calls).toEqual([
    {
      path: '/auth/register',
      body: { ...input, email: user.email, platform: 'kids', source: 'guardian-invitation' },
    },
  ])
  expect(f.revoked).toEqual(['old-refresh'])
  expect(f.cookies).toEqual([tokens])
})
test('cadastro do convidado não troca sessão por token de outro usuário ou sem contexto parental', async () => {
  for (const verdict of [
    { ok: true as const, user: { ...user, id: randomUUID() } },
    { ok: true as const, user: { ...user, kids: undefined } },
    { ok: false as const, expired: false, unavailable: true },
  ]) {
    const f = fixture({ verdict }),
      response = await f.route.POST(request())
    expect(response.status).toBe(503)
    expect(f.cookies).toHaveLength(0)
    expect(f.revoked).toEqual(['new-refresh'])
    expect(await response.text()).not.toContain(tokens.accessToken)
  }
})
test('cadastro do convidado falha sem sobrescrever cookies quando não consegue retirar a sessão anterior', async () => {
  const f = fixture({ oldSessionRevocable: false })
  expect((await f.route.POST(request())).status).toBe(503)
  expect(f.cookies).toHaveLength(0)
  expect(f.revoked).toEqual(['old-refresh', 'new-refresh'])
})
test('cadastro do convidado recusa outra origem, suporte, injeção de papel e corpo excessivo antes de cadastrar', async () => {
  const f = fixture()
  expect((await f.route.POST(request(input, 'https://outro.test'))).status).toBe(403)
  expect((await f.route.POST(request({ ...input, role: 'admin' }))).status).toBe(400)
  expect((await f.route.POST(request({ ...input, password: 'a'.repeat(9000) }))).status).toBe(413)
  expect(f.calls).toHaveLength(0)
  const support = fixture({ current: { ...user, act: { sub: randomUUID(), mode: 'writable' } } })
  expect((await support.route.POST(request())).status).toBe(403)
  expect(support.calls).toHaveLength(0)
})
test('cadastro do convidado preserva conflito de email e recusa payload inválido sem revelar tokens', async () => {
  const conflict = fixture({ status: 409 })
  expect(await (await conflict.route.POST(request())).json()).toMatchObject({
    error: { code: 'EMAIL_ALREADY_IN_USE' },
  })
  const broken = fixture({ body: { user: { id: userId }, tokens } }),
    result = await broken.route.POST(request())
  expect(result.status).toBe(503)
  expect(broken.cookies).toHaveLength(0)
  expect(await result.text()).not.toContain(tokens.refreshToken)
})

test('cadastro do convidado compensa emissão que retorna depois do aborto da requisição', async () => {
  const controller = new AbortController(),
    f = fixture({ afterRegistered: () => controller.abort() })
  await expect(
    f.route.POST(request(input, 'https://kids.test', controller.signal)),
  ).rejects.toThrow()
  expect(f.cookies).toHaveLength(0)
  expect(f.revoked).toEqual(['new-refresh'])
})

test('cadastro do convidado compensa nova sessão quando gravação de cookies falha', async () => {
  const f = fixture({ cookieFails: true }),
    response = await f.route.POST(request())
  expect(response.status).toBe(503)
  expect(f.revoked).toEqual(['old-refresh', 'new-refresh'])
  expect(await response.json()).toMatchObject({ error: { code: 'ACCOUNT_CREATED' } })
})

test('cadastro do convidado apresenta mínimo configurado da senha sem repassar mensagens arbitrárias', async () => {
  const policy = fixture({
    status: 400,
    body: {
      error: { code: 'VALIDATION_ERROR', message: 'A senha deve ter ao menos 14 caracteres' },
    },
  })
  expect(await (await policy.route.POST(request())).json()).toMatchObject({
    error: { message: 'A senha deve ter ao menos 14 caracteres' },
  })
  const unexpected = fixture({
    status: 400,
    body: { error: { code: 'VALIDATION_ERROR', message: tokens.refreshToken } },
  })
  expect(await (await unexpected.route.POST(request())).text()).not.toContain(tokens.refreshToken)
})
