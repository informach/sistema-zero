import { afterAll, beforeEach, expect, mock, test } from 'bun:test'

/** Virada das criações (lote V7b-admin): o BFF refaz o corpo pelo esquema estrito e só repassa. */
mock.module('server-only', () => ({}))
const originalGateway = { ...(await import('../../src/server/gateway')) }
const originalSession = { ...(await import('../../src/server/session')) }
const calls: {
  path: string
  method: string
  body: unknown
  timeoutMs?: number
  retryOn401?: boolean
}[] = []
let reply: { status: number; body: unknown } = { status: 200, body: { ok: true } }
let session: unknown = { id: 'admin', role: 'admin' }
const cookies: unknown[] = []
const accessCookies: unknown[] = []
type Opts = { method?: string; body?: unknown; timeoutMs?: number }
mock.module('../../src/server/gateway', () => ({
  ...originalGateway,
  gatewayFetch: async (path: string, opts: Opts = {}) => {
    calls.push({ path, method: opts.method ?? 'GET', body: opts.body, timeoutMs: opts.timeoutMs })
    return reply
  },
  // A prova da confirmação vai sem o refresh-on-401 (marcada aqui para o teste distinguir).
  gatewayFetchWithoutRetry: async (path: string, opts: Opts = {}) => {
    calls.push({
      path,
      method: opts.method ?? 'GET',
      body: opts.body,
      timeoutMs: opts.timeoutMs,
      retryOn401: false,
    })
    return reply
  },
}))
mock.module('../../src/server/session', () => ({
  ...originalSession,
  getSession: async () => session,
  setSessionCookies: async (tokens: unknown) => {
    cookies.push(tokens)
  },
  setAccessCookie: async (tokens: unknown) => {
    accessCookies.push(tokens)
  },
}))
afterAll(() => {
  mock.module('../../src/server/gateway', () => originalGateway)
  mock.module('../../src/server/session', () => originalSession)
})

const inventory = await import('../../src/app/api/creation-cut/inventory/route')
const status = await import('../../src/app/api/creation-cut/status/route')
const preview = await import('../../src/app/api/creation-cut/steps/[step]/preview/route')
const apply = await import('../../src/app/api/creation-cut/steps/[step]/apply/route')
const stepUp = await import('../../src/app/api/session/step-up/route')
const stepUpRequest = await import('../../src/app/api/session/step-up/request/route')
const { STEP_UP_PROOF_REFUSAL_CODES, STEP_UP_PROOF_REFUSAL_MESSAGES } = await import(
  '../../src/lib/session-step-up'
)

const OPERATION = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const post = (body: unknown) =>
  new Request('http://admin.test/x', { method: 'POST', body: JSON.stringify(body) })
const params = (step: string) => ({ params: Promise.resolve({ step }) })
const token = 't'.repeat(40)

beforeEach(() => {
  calls.length = 0
  cookies.length = 0
  accessCookies.length = 0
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

test('confirmar a identidade: a senha ou o código, nunca os dois; o access novo regrava só o cookie dele', async () => {
  // A forma real do Auth: só o access novo da mesma sessão, sem refreshToken.
  const access = {
    accessToken: 'a',
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshExpiresIn: 3600,
  }
  reply = { status: 200, body: { tokens: access } }
  expect((await stepUp.POST(post({ password: 'segredo' }))).status).toBe(200)
  expect(calls.at(-1)).toEqual({
    path: '/auth/session/step-up',
    method: 'POST',
    body: { password: 'segredo' },
    timeoutMs: undefined,
    retryOn401: false,
  })
  expect(accessCookies).toEqual([access])
  // O refresh vigente fica: nada regrava o par.
  expect(cookies).toEqual([])
  for (const body of [{ password: 'x', code: '1234' }, {}, { code: '!!' }])
    expect((await stepUp.POST(post(body))).status).toBe(400)
  reply = { status: 401, body: { error: { code: 'INVALID_CREDENTIALS' } } }
  expect((await stepUp.POST(post({ password: 'errada' }))).status).toBe(401)
  expect(accessCookies).toHaveLength(1)
  // Uma resposta sem o access recusa sem gravar cookie nenhum.
  for (const tokens of [{ ...access, accessToken: undefined }, { refreshToken: 'r' }, null]) {
    reply = { status: 200, body: { tokens } }
    expect((await stepUp.POST(post({ password: 'segredo' }))).status).toBe(503)
  }
  expect(accessCookies).toHaveLength(1)
  expect(cookies).toEqual([])
  reply = { status: 200, body: { sent: true } }
  const requested = await stepUpRequest.POST(post({}))
  expect(await requested.json()).toEqual({ ok: true, sent: true })
  session = null
  expect((await stepUp.POST(post({ password: 'segredo' }))).status).toBe(401)
})

test('a rota de confirmação limita o stream e barra origem cruzada antes de encaminhar a prova', async () => {
  const oversized = await stepUp.POST(post({ password: 'x'.repeat(8192) }))
  expect(oversized.status).toBe(413)
  const crossOrigin = new Request('https://admin.test/api/session/step-up', {
    method: 'POST',
    headers: { origin: 'https://outra.test' },
    body: JSON.stringify({ password: 'não-enviar' }),
  })
  expect((await stepUp.POST(crossOrigin)).status).toBe(403)
  expect(calls).toHaveLength(0)
})

test('a prova da confirmação nunca passa pelo refresh-on-401 do gatewayFetch', async () => {
  reply = { status: 401, body: { error: { code: 'INVALID_OTP' } } }
  expect((await stepUp.POST(post({ code: '123456' }))).status).toBe(401)
  // Uma chamada só, pela via sem repetição; a via com a rotação do refresh nunca é usada.
  expect(calls.filter((call) => call.path === '/auth/session/step-up')).toEqual([
    {
      path: '/auth/session/step-up',
      method: 'POST',
      body: { code: '123456' },
      timeoutMs: undefined,
      retryOn401: false,
    },
  ])
})

test('o 401 da confirmação sai explícito: a prova recusada com o código dela, o resto como sessão que caiu', async () => {
  const body = async (response: Response): Promise<Record<string, unknown>> => ({
    status: response.status,
    ...((await response.json()) as Record<string, unknown>),
  })
  for (const code of STEP_UP_PROOF_REFUSAL_CODES) {
    reply = { status: 401, body: { error: { code, message: 'Credenciais inválidas' } } }
    expect(await body(await stepUp.POST(post({ password: 'errada' })))).toEqual({
      status: 401,
      error: { code, message: STEP_UP_PROOF_REFUSAL_MESSAGES[code] },
    })
  }
  // A sessão que caiu no Auth (ou um 401 sem corpo) nunca vira recusa da prova: o cliente vai ao login.
  for (const failure of [
    { error: { code: 'UNAUTHORIZED', message: 'Entre novamente para continuar.' } },
    null,
  ]) {
    reply = { status: 401, body: failure }
    expect(await body(await stepUp.POST(post({ password: 'segredo' })))).toEqual({
      status: 401,
      error: { code: 'UNAUTHENTICATED', message: 'Entre de novo para continuar.' },
    })
  }
  expect(accessCookies).toEqual([])
})
