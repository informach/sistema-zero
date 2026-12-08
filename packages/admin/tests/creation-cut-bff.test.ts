import { afterAll, beforeEach, expect, mock, test } from 'bun:test'

/** Virada das criações (lote V7b-admin): o BFF refaz o corpo pelo esquema estrito e só repassa. */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../src/server/gateway')) }
const originalSession = { ...(await import('../src/server/session')) }
const calls: { path: string; method: string; body: unknown; timeoutMs?: number }[] = []
let reply: { status: number; body: unknown } = { status: 200, body: { ok: true } }
let session: unknown = { id: 'admin', role: 'admin' }
const cookies: unknown[] = []
mock.module('../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (
    path: string,
    opts: { method?: string; body?: unknown; timeoutMs?: number } = {},
  ) => {
    calls.push({ path, method: opts.method ?? 'GET', body: opts.body, timeoutMs: opts.timeoutMs })
    return reply
  },
}))
mock.module('../src/server/session', () => ({
  ...originalSession,
  getSession: async () => session,
  setSessionCookies: async (tokens: unknown) => {
    cookies.push(tokens)
  },
}))
afterAll(() => {
  mock.module('../src/server/gateway', () => originalGateway)
  mock.module('../src/server/session', () => originalSession)
})

const inventory = await import('../src/app/api/creation-cut/inventory/route')
const status = await import('../src/app/api/creation-cut/status/route')
const preview = await import('../src/app/api/creation-cut/steps/[step]/preview/route')
const apply = await import('../src/app/api/creation-cut/steps/[step]/apply/route')
const stepUp = await import('../src/app/api/session/step-up/route')
const stepUpRequest = await import('../src/app/api/session/step-up/request/route')

const OPERATION = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const post = (body: unknown) =>
  new Request('http://admin.test/x', { method: 'POST', body: JSON.stringify(body) })
const params = (step: string) => ({ params: Promise.resolve({ step }) })
const token = 't'.repeat(40)

beforeEach(() => {
  calls.length = 0
  cookies.length = 0
  reply = { status: 200, body: { ok: true } }
  session = { id: 'admin', role: 'admin' }
})

test('o inventário, o estado, a prévia e a aplicação vão ao Gateway com o corpo refeito', async () => {
  expect((await inventory.GET()).status).toBe(200)
  expect((await status.GET()).status).toBe(200)
  expect((await preview.POST(post({ operation: OPERATION }), params('freeze'))).status).toBe(200)
  const applied = await apply.POST(
    post({ token, confirmation: ' CONGELAR ', acceptSkipsConfirmation: 'ACEITAR-PULADOS' }),
    params('activate'),
  )
  expect(applied.status).toBe(200)
  expect(applied.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toEqual([
    {
      path: '/members/admin/creation-source-cut/inventory',
      method: 'GET',
      body: undefined,
      timeoutMs: 65_000,
    },
    {
      path: '/members/admin/creation-source-cut/status',
      method: 'GET',
      body: undefined,
      timeoutMs: 35_000,
    },
    {
      path: '/members/admin/creation-source-cut/steps/freeze/preview',
      method: 'POST',
      body: { operation: OPERATION },
      timeoutMs: 125_000,
    },
    {
      path: '/members/admin/creation-source-cut/steps/activate/apply',
      method: 'POST',
      body: { token, confirmation: 'CONGELAR', acceptSkipsConfirmation: 'ACEITAR-PULADOS' },
      timeoutMs: 125_000,
    },
  ])
})

test('passo desconhecido, ator no corpo, campo a mais ou operação inválida recusam sem chamar o Gateway', async () => {
  expect((await preview.POST(post({ operation: OPERATION }), params('apagar'))).status).toBe(404)
  for (const body of [
    { operation: OPERATION, actor: { userId: OPERATION, sessionId: OPERATION } },
    { operation: 'nao-e-uuid' },
    {},
  ])
    expect((await preview.POST(post(body), params('freeze'))).status).toBe(400)
  for (const body of [
    { token, confirmation: 'CONGELAR', actor: { userId: OPERATION } },
    { token: 'curto', confirmation: 'CONGELAR' },
    { token },
  ])
    expect((await apply.POST(post(body), params('freeze'))).status).toBe(400)
  expect(calls).toEqual([])
})

test('a recusa do Members chega com o código (o login recente), sem o corpo interno', async () => {
  reply = {
    status: 403,
    body: { error: { code: 'CREATION_CUT_RECENT_LOGIN_REQUIRED', message: 'Confirme.' } },
  }
  const refused = await apply.POST(post({ token, confirmation: 'CONGELAR' }), params('freeze'))
  expect(refused.status).toBe(403)
  expect(((await refused.json()) as { error: { code: string } }).error.code).toBe(
    'CREATION_CUT_RECENT_LOGIN_REQUIRED',
  )
})

test('confirmar a identidade: a senha ou o código, nunca os dois; os tokens novos viram os cookies', async () => {
  reply = {
    status: 200,
    body: {
      tokens: {
        accessToken: 'a',
        refreshToken: 'r',
        tokenType: 'Bearer',
        expiresIn: 900,
        refreshExpiresIn: 3600,
      },
    },
  }
  expect((await stepUp.POST(post({ password: 'segredo' }))).status).toBe(200)
  expect(calls.at(-1)).toMatchObject({ path: '/auth/session/step-up', method: 'POST' })
  expect(cookies).toHaveLength(1)
  for (const body of [{ password: 'x', code: '1234' }, {}, { code: '!!' }])
    expect((await stepUp.POST(post(body))).status).toBe(400)
  reply = { status: 401, body: { error: { code: 'INVALID_CREDENTIALS' } } }
  expect((await stepUp.POST(post({ password: 'errada' }))).status).toBe(401)
  expect(cookies).toHaveLength(1)
  reply = { status: 200, body: { sent: true } }
  const requested = await stepUpRequest.POST()
  expect(await requested.json()).toEqual({ ok: true, sent: true })
  session = null
  expect((await stepUp.POST(post({ password: 'segredo' }))).status).toBe(401)
})
