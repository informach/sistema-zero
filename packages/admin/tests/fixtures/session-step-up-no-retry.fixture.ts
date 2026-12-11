import { afterAll, expect, mock, spyOn, test } from 'bun:test'
import { SignJWT } from 'jose'
import { ACCESS_COOKIE, REFRESH_COOKIE } from '../../src/lib/cookies'

/**
 * A confirmação de identidade do painel com o gateway e a sessão de verdade (só o `fetch`, os
 * cookies e o ambiente falsos): a prova vai ao Auth uma vez só, sem o refresh-on-401, e a resposta
 * certa regrava só o cookie do access.
 */
const SECRET = 'step-up-no-retry-test-secret'
const jar = new Map<string, string>()
const writes: { name: string; value: string; options: unknown }[] = []
mock.module('server-only', () => ({}))
mock.module('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get(name: string) {
      const value = jar.get(name)
      return value === undefined ? undefined : { value }
    },
    set(name: string, value: string, options: unknown) {
      writes.push({ name, value, options })
      jar.set(name, value)
    },
  }),
}))
mock.module('@/lib/env', () => ({
  getEnv: () => ({ GATEWAY_URL: 'https://gateway.test', JWT_HS256_SECRET: SECRET }),
  isProd: () => false,
}))
const { confirmAdminStepUp, requestAdminStepUpCode } = await import(
  '../../src/server/session-step-up'
)

async function accessToken(expiresInSeconds: number, sessionId?: string) {
  return new SignJWT({
    typ: 'access',
    role: 'admin',
    status: 'active',
    email: 'a@exemplo.com',
    ...(sessionId ? { sid: sessionId, auth_time: Math.floor(Date.now() / 1000) } : {}),
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + expiresInSeconds)
    .sign(new TextEncoder().encode(SECRET))
}

type Sent = { path: string; authorization: string | null; body: string | null }
let sent: Sent[] = []
let reply: (path: string) => Response = () => new Response(null, { status: 500 })
const fetchSpy = spyOn(globalThis, 'fetch').mockImplementation(
  Object.assign(
    async (...[input, init]: Parameters<typeof fetch>) => {
      const path = new URL(String(input)).pathname
      const body = init?.body
      sent.push({
        path,
        authorization: new Headers(init?.headers).get('authorization'),
        body: typeof body === 'string' ? body : null,
      })
      return reply(path)
    },
    { preconnect: globalThis.fetch.preconnect },
  ),
)
afterAll(() => fetchSpy.mockRestore())

function reset(access: string, refresh: string) {
  jar.clear()
  jar.set(ACCESS_COOKIE, access)
  jar.set(REFRESH_COOKIE, refresh)
  writes.length = 0
  sent = []
}

test('a senha errada vai ao Auth uma vez só: sem rotação do refresh e sem repetir a prova', async () => {
  const access = await accessToken(600)
  reset(access, crypto.randomUUID())
  reply = (path) =>
    path === '/auth/session/step-up'
      ? Response.json({ error: { code: 'INVALID_CREDENTIALS' } }, { status: 401 })
      : Response.json({ tokens: { accessToken: 'x', refreshToken: 'y' } })
  const result = await confirmAdminStepUp({ password: 'errada' })
  expect(result.status).toBe(401)
  expect(sent).toEqual([
    {
      path: '/auth/session/step-up',
      authorization: `Bearer ${access}`,
      body: JSON.stringify({ password: 'errada' }),
    },
  ])
  expect(writes).toEqual([])
})

test('a confirmação certa regrava só o access, com os atributos do login; o refresh fica', async () => {
  const refresh = crypto.randomUUID()
  reset(await accessToken(600), refresh)
  reply = () =>
    Response.json({
      tokens: {
        accessToken: 'stepped-up',
        tokenType: 'Bearer',
        expiresIn: 900,
        refreshExpiresIn: 1234,
      },
    })
  const result = await confirmAdminStepUp({ code: '123456' })
  expect(result).toEqual({ status: 200, body: { ok: true } })
  expect(sent.map((request) => request.path)).toEqual(['/auth/session/step-up'])
  expect(writes).toEqual([
    {
      name: ACCESS_COOKIE,
      value: 'stepped-up',
      options: { httpOnly: true, sameSite: 'lax', secure: false, path: '/', maxAge: 1234 },
    },
  ])
  expect(jar.get(REFRESH_COOKIE)).toBe(refresh)
})

test('o access vencido é renovado antes, sem a prova; a prova vai uma vez só', async () => {
  reset(await accessToken(-60), crypto.randomUUID())
  reply = (path) =>
    path === '/auth/refresh'
      ? Response.json({
          tokens: {
            accessToken: 'renewed-access',
            refreshToken: 'renewed-refresh',
            tokenType: 'Bearer',
            expiresIn: 900,
            refreshExpiresIn: 2_592_000,
          },
        })
      : Response.json({ error: { code: 'INVALID_OTP' } }, { status: 401 })
  const result = await confirmAdminStepUp({ code: '123456' })
  expect(result.status).toBe(401)
  expect(sent.map((request) => [request.path, request.authorization])).toEqual([
    ['/auth/refresh', null],
    ['/auth/session/step-up', 'Bearer renewed-access'],
  ])
  // A renovação não leva a prova.
  expect(sent[0]?.body).not.toContain('123456')
})

test('uma página da revisão com SID antigo não envia senha, código nem solicitação pela conta nova', async () => {
  reset(await accessToken(600, crypto.randomUUID()), crypto.randomUUID())
  const oldDocument = crypto.randomUUID()
  for (const body of [{ password: 'não-encaminhar' }, { code: '123456' }])
    expect(await confirmAdminStepUp(body, oldDocument)).toMatchObject({ status: 409 })
  expect(await requestAdminStepUpCode(oldDocument)).toMatchObject({ status: 409 })
  expect(sent).toEqual([])
  expect(writes).toEqual([])
})

test('o marcador documental não concede uma sessão regular ausente', async () => {
  reset(await accessToken(600), crypto.randomUUID())
  expect(
    await confirmAdminStepUp({ password: 'não-encaminhar' }, crypto.randomUUID()),
  ).toMatchObject({ status: 403 })
  expect(sent).toEqual([])
})
