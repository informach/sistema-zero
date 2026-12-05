import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { SignJWT } from 'jose'

/**
 * Lote K (Sistema Zero Escola): o BFF do tablet da escola (`/api/escola/*`). Os cookies próprios do
 * tablet, a sessão do crachá só por esta porta, a prova da página, o que vai para a borda (e o que
 * nunca vai: o token do aparelho para o navegador, a escola ou o perfil vindos do corpo).
 */
mock.module('server-only', () => ({}))
const jar = new Map<string, string>()
const cookieWrites: string[] = []
mock.module('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => {
      cookieWrites.push(`${name}=${value ? 'set' : 'clear'}`)
      if (value) jar.set(name, value)
      else jar.delete(name)
    },
  }),
}))
process.env.GATEWAY_URL = 'http://gateway.test'
process.env.JWT_HS256_SECRET = 'segredo-de-teste-com-32-caracteres!'
delete process.env.JWT_JWKS_URL
const { getEnv } = await import('../src/lib/env')
const { createShell } = await import('../src/index')
const { kidsMayUseBff } = await import('../src/lib/kids-bff-policy')
const { decodeSchoolNickname, encodeSchoolNickname } = await import('../src/lib/school-tablet')
const shell = createShell({ cookieBase: 'test_kids', audience: 'kids', serviceName: 'kids-test' })
const routes = shell.routes
const names = shell.schoolTablet.names

const PERFIL = '22222222-2222-4222-8222-222222222222'
const SESSAO = '33333333-3333-4333-8333-333333333333'
const OUTRA_SESSAO = '33333333-3333-4333-8333-000000000009'
const TABLET = '44444444-4444-4444-8444-444444444444'
const ESCOLA = '55555555-5555-4555-8555-555555555555'
const CRACHA = '66666666-6666-4666-8666-666666666666'
const ATIVIDADE = '77777777-7777-4777-8777-777777777777'
const AULA = '88888888-8888-4888-8888-888888888888'
const DEVICE_TOKEN = 'a'.repeat(43)

type Sent = { method: string; path: string; headers: Headers; body: unknown }
const sent: Sent[] = []
let reply: (call: Sent) => Response = () => Response.json({ ok: true })
const originalFetch = globalThis.fetch
afterAll(() => {
  globalThis.fetch = originalFetch
})

async function schoolToken(
  options: { kids?: Record<string, unknown>; extra?: Record<string, unknown>; exp?: string } = {},
) {
  const env = getEnv()
  let jwt = new SignJWT({
    role: 'customer',
    status: 'active',
    typ: 'access',
    kids: options.kids ?? {
      kind: 'school',
      sessionId: SESSAO,
      deviceId: TABLET,
      institutionId: ESCOLA,
      badgeId: CRACHA,
    },
    ...options.extra,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(PERFIL)
    .setIssuedAt()
    .setExpirationTime(options.exp ?? '10m')
  if (env.JWT_ISSUER) jwt = jwt.setIssuer(env.JWT_ISSUER)
  if (env.JWT_AUDIENCE) jwt = jwt.setAudience(env.JWT_AUDIENCE)
  return jwt.sign(new TextEncoder().encode(env.JWT_HS256_SECRET))
}

function req(path: string, init: { method?: string; body?: unknown; session?: string } = {}) {
  const headers = new Headers({ 'content-type': 'application/json' })
  if (init.session) headers.set('x-sz-session', init.session)
  return new Request(`http://kids.test${path}`, {
    method: init.method ?? 'GET',
    headers,
    ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
  })
}
const params = (id: string) => ({ params: Promise.resolve({ id }) })
const lesson = (lessonId: string) => ({ params: Promise.resolve({ lessonId }) })

async function json(res: Response) {
  return { status: res.status, body: (await res.json()) as Record<string, unknown> }
}

async function signedIn() {
  jar.set(names.deviceCookie, DEVICE_TOKEN)
  jar.set(names.accessCookie, await schoolToken())
  jar.set(names.nicknameCookie, encodeSchoolNickname(SESSAO, 'Raio Azul'))
}

beforeEach(() => {
  jar.clear()
  sent.length = 0
  cookieWrites.length = 0
  reply = () => Response.json({ ok: true })
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    const call: Sent = {
      method: init?.method ?? 'GET',
      path: `${url.pathname}${url.search}`,
      headers: new Headers(init?.headers),
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    sent.push(call)
    return reply(call)
  }) as typeof fetch
})

describe('preparar o tablet e entrar com o crachá (K1)', () => {
  test('preparar guarda o token do aparelho só no cookie; o navegador vê o nome do tablet', async () => {
    reply = () =>
      Response.json(
        {
          deviceToken: DEVICE_TOKEN,
          device: { label: 'Tablet 07', location: null, institutionName: 'Escola Ipê Amarelo' },
        },
        { status: 201 },
      )
    jar.set(names.accessCookie, 'sessao-antiga')
    const res = await json(
      await routes.schoolTabletDevice.POST(
        req('/api/escola/tablet', { method: 'POST', body: { code: 'ES4-8273' } }),
      ),
    )
    expect(res.status).toBe(201)
    expect(res.body).toEqual({
      device: { label: 'Tablet 07', location: null, institutionName: 'Escola Ipê Amarelo' },
    })
    expect(JSON.stringify(res.body)).not.toContain(DEVICE_TOKEN)
    expect(sent.map((c) => [c.method, c.path, c.body])).toEqual([
      ['POST', '/auth/school/device/register', { code: 'ES4-8273' }],
    ])
    expect(jar.get(names.deviceCookie)).toBe(DEVICE_TOKEN)
    // A sessão do crachá de antes não vale mais neste aparelho.
    expect(jar.has(names.accessCookie)).toBe(false)
    // O código errado volta como o Auth disse, sem gravar nada.
    jar.clear()
    reply = () => Response.json({ error: { code: 'SCHOOL_DEVICE_CODE_INVALID' } }, { status: 403 })
    const errado = await json(
      await routes.schoolTabletDevice.POST(
        req('/api/escola/tablet', { method: 'POST', body: { code: 'XXX' } }),
      ),
    )
    expect([errado.status, jar.size]).toEqual([403, 0])
  })

  test('o "É você?" e o entrar levam o token do aparelho; entrar grava só a sessão do crachá', async () => {
    const vazio = await json(
      await routes.schoolTabletBadge.POST(
        req('/api/escola/cracha', { method: 'POST', body: { code: 'QM74P2' } }),
      ),
    )
    expect([vazio.status, sent.length]).toEqual([409, 0])
    jar.set(names.deviceCookie, DEVICE_TOKEN)
    reply = () =>
      Response.json({
        badge: { nickname: 'Raio Azul', className: '5º ano B', institutionName: 'Escola Ipê' },
      })
    const preview = await json(
      await routes.schoolTabletBadge.POST(
        req('/api/escola/cracha', { method: 'POST', body: { code: 'QM7 4P2' } }),
      ),
    )
    expect(preview.body.badge).toMatchObject({ nickname: 'Raio Azul' })
    expect(sent[0]?.body).toEqual({ deviceToken: DEVICE_TOKEN, code: 'QM7 4P2' })
    const access = await schoolToken()
    reply = () =>
      Response.json({
        tokens: { accessToken: access, tokenType: 'Bearer', expiresIn: 600 },
        profile: { id: PERFIL, nickname: 'Raio Azul' },
        session: { idleExpiresAt: 'x', expiresAt: 'y' },
      })
    const entrou = await json(
      await routes.schoolTabletEnter.POST(
        req('/api/escola/entrar', { method: 'POST', body: { qr: 'SZE1-ABC' } }),
      ),
    )
    expect(entrou.status).toBe(200)
    expect(entrou.body.profile).toEqual({ nickname: 'Raio Azul' })
    expect((entrou.body.session as { sessionId: string }).sessionId).toBe(SESSAO)
    // O perfil e o token não voltam para a página.
    expect(JSON.stringify(entrou.body)).not.toContain(PERFIL)
    expect(JSON.stringify(entrou.body)).not.toContain(access)
    expect(jar.get(names.accessCookie)).toBe(access)
    // O apelido fica só para a tela, preso a esta sessão.
    expect(await shell.schoolTablet.readNickname(SESSAO)).toBe('Raio Azul')
    expect(await shell.schoolTablet.readNickname(OUTRA_SESSAO)).toBeNull()
    // A sessão do Kids (`<base>_access`) nunca é escrita pelo tablet.
    expect(cookieWrites.some((w) => w.startsWith(`${shell.cookies.accessCookie}=`))).toBe(false)
    // Código e QR juntos, ou campo a mais: recusado antes de ir ao Auth.
    const torto = await routes.schoolTabletEnter.POST(
      req('/api/escola/entrar', { method: 'POST', body: { code: 'A', qr: 'B' } }),
    )
    expect(torto.status).toBe(400)
  })

  test('o token de outra sessão (a da família, com conta) nunca entra como sessão do crachá', async () => {
    jar.set(names.deviceCookie, DEVICE_TOKEN)
    const family = await schoolToken({
      kids: { kind: 'student', sessionId: SESSAO, deviceId: TABLET, grantId: CRACHA },
      extra: { pfl: { accountId: ESCOLA, name: 'Ana' } },
    })
    reply = () => Response.json({ tokens: { accessToken: family }, profile: { nickname: 'Ana' } })
    const res = await routes.schoolTabletEnter.POST(
      req('/api/escola/entrar', { method: 'POST', body: { code: 'QM74P2' } }),
    )
    expect(res.status).toBe(502)
    expect(jar.has(names.accessCookie)).toBe(false)
  })

  test('revisão do K: a resposta do Auth fora do combinado nunca chega crua ao navegador', async () => {
    // 201 com o token do aparelho e sem o tablet: erro fixo, sem o corpo do Auth e sem gravar nada.
    reply = () => Response.json({ deviceToken: DEVICE_TOKEN }, { status: 201 })
    const meio = await routes.schoolTabletDevice.POST(
      req('/api/escola/tablet', { method: 'POST', body: { code: 'ES4-8273' } }),
    )
    const meioBody = await meio.text()
    expect([meio.status, meioBody]).toEqual([502, '{"error":{"code":"SERVICE_UNAVAILABLE"}}'])
    expect(jar.size).toBe(0)
    // A recusa leva só o status e o código (e o `retry-after`), nunca o resto do corpo.
    reply = () =>
      Response.json(
        { error: { code: 'RATE_LIMITED', message: 'x' }, deviceToken: DEVICE_TOKEN },
        { status: 429, headers: { 'retry-after': '60' } },
      )
    const muitas = await routes.schoolTabletDevice.POST(
      req('/api/escola/tablet', { method: 'POST', body: { code: 'ES4-8273' } }),
    )
    expect([muitas.status, muitas.headers.get('retry-after'), await muitas.text()]).toEqual([
      429,
      '60',
      '{"error":{"code":"RATE_LIMITED"}}',
    ])
    // O mesmo no "É você?", no entrar e no renovar, que também levam o token do aparelho ao Auth.
    jar.set(names.deviceCookie, DEVICE_TOKEN)
    reply = () => Response.json({ deviceToken: DEVICE_TOKEN, tokens: {} })
    const badge = await routes.schoolTabletBadge.POST(
      req('/api/escola/cracha', { method: 'POST', body: { code: 'QM74P2' } }),
    )
    const enter = await routes.schoolTabletEnter.POST(
      req('/api/escola/entrar', { method: 'POST', body: { code: 'QM74P2' } }),
    )
    await signedIn()
    const renew = await routes.schoolTabletRenew.POST(
      req('/api/escola/sessao/renovar', { method: 'POST', session: SESSAO }),
    )
    for (const res of [badge, enter, renew]) {
      expect([res.status, await res.text()]).toEqual([
        502,
        '{"error":{"code":"SERVICE_UNAVAILABLE"}}',
      ])
    }
    reply = () =>
      Response.json(
        { error: { code: 'SCHOOL_BADGE_INVALID' }, deviceToken: DEVICE_TOKEN },
        { status: 403 },
      )
    const errado = await routes.schoolTabletBadge.POST(
      req('/api/escola/cracha', { method: 'POST', body: { code: 'QM74P2' } }),
    )
    expect([errado.status, await errado.text()]).toEqual([
      403,
      '{"error":{"code":"SCHOOL_BADGE_INVALID"}}',
    ])
  })
})

describe('a sessão do crachá nas rotas do aluno (K2 a K5, K7)', () => {
  test('sem sessão, com o token vencido ou de outro tipo: 401 sem ir à borda', async () => {
    const lista = () => routes.schoolActivities.GET(req('/api/escola/atividades'))
    expect((await lista()).status).toBe(401)
    jar.set(names.accessCookie, await schoolToken({ exp: '-1m' }))
    expect((await lista()).status).toBe(401)
    jar.set(
      names.accessCookie,
      await schoolToken({ extra: { act: { sub: PERFIL, mode: 'readonly' } } }),
    )
    expect((await lista()).status).toBe(401)
    expect(sent).toEqual([])
  })

  test('a lista, abrir, os recados, o chamado, a tentativa e a aula vão à borda com o Bearer do tablet', async () => {
    await signedIn()
    const access = jar.get(names.accessCookie) ?? ''
    await routes.schoolActivities.GET(req('/api/escola/atividades'))
    await routes.schoolActivityOpen.POST(
      req(`/api/escola/atividades/${ATIVIDADE}/abrir`, { method: 'POST', session: SESSAO }),
      params(ATIVIDADE),
    )
    await routes.schoolActivityMessages.GET(
      req(`/api/escola/atividades/${ATIVIDADE}/recados?cursor=abc`),
      params(ATIVIDADE),
    )
    await routes.schoolActivityMessages.POST(
      req(`/api/escola/atividades/${ATIVIDADE}/recados`, {
        method: 'POST',
        session: SESSAO,
        body: { body: 'Terminei!' },
      }),
      params(ATIVIDADE),
    )
    await routes.schoolActivityHelp.POST(
      req(`/api/escola/atividades/${ATIVIDADE}/ajuda`, {
        method: 'POST',
        session: SESSAO,
        body: { part: 'Testar com e sem a chave' },
      }),
      params(ATIVIDADE),
    )
    await routes.schoolActivityAttempt.POST(
      req(`/api/escola/atividades/${ATIVIDADE}/tentativa`, { method: 'POST', session: SESSAO }),
      params(ATIVIDADE),
    )
    await routes.schoolLesson.GET(req(`/api/escola/aulas/${AULA}`), lesson(AULA))
    await routes.schoolLessonPosition.PUT(
      req(`/api/escola/aulas/${AULA}/posicao`, {
        method: 'PUT',
        session: SESSAO,
        body: { seconds: 42 },
      }),
      lesson(AULA),
    )
    await routes.schoolLessonComplete.POST(
      req(`/api/escola/aulas/${AULA}/concluir`, { method: 'POST', session: SESSAO }),
      lesson(AULA),
    )
    expect(sent.map((c) => [c.method, c.path, c.body])).toEqual([
      ['GET', '/institutions/school-student/activities', null],
      ['POST', `/institutions/school-student/activities/${ATIVIDADE}/open`, {}],
      ['GET', `/institutions/school-student/activities/${ATIVIDADE}/thread?cursor=abc`, null],
      [
        'POST',
        `/institutions/school-student/activities/${ATIVIDADE}/messages`,
        { body: 'Terminei!' },
      ],
      [
        'POST',
        `/institutions/school-student/activities/${ATIVIDADE}/messages`,
        { kind: 'ajuda', part: 'Testar com e sem a chave' },
      ],
      ['POST', `/members/school-student/activities/${ATIVIDADE}/attempt`, null],
      ['GET', `/members/school-student/lessons/${AULA}`, null],
      ['PUT', `/members/school-student/lessons/${AULA}/position`, { seconds: 42 }],
      ['POST', `/members/school-student/lessons/${AULA}/complete`, null],
    ])
    for (const call of sent) expect(call.headers.get('authorization')).toBe(`Bearer ${access}`)
  })

  test('o chamado não escolhe a escola, o perfil nem o tipo: só a parte da aula vai junto', async () => {
    await signedIn()
    const torto = await routes.schoolActivityHelp.POST(
      req(`/api/escola/atividades/${ATIVIDADE}/ajuda`, {
        method: 'POST',
        session: SESSAO,
        body: { part: 'x', institutionId: ESCOLA, profileId: PERFIL },
      }),
      params(ATIVIDADE),
    )
    expect(torto.status).toBe(400)
    const recado = await routes.schoolActivityMessages.POST(
      req(`/api/escola/atividades/${ATIVIDADE}/recados`, {
        method: 'POST',
        session: SESSAO,
        body: { body: 'Oi', kind: 'ajuda' },
      }),
      params(ATIVIDADE),
    )
    expect(recado.status).toBe(400)
    const semCorpo = await routes.schoolActivityHelp.POST(
      new Request(`http://kids.test/api/escola/atividades/${ATIVIDADE}/ajuda`, {
        method: 'POST',
        headers: { 'x-sz-session': SESSAO },
      }),
      params(ATIVIDADE),
    )
    expect(semCorpo.status).toBe(200)
    expect(sent.map((c) => c.body)).toEqual([{ kind: 'ajuda' }])
    expect(
      (
        await routes.schoolActivityOpen.POST(
          req('/x', { method: 'POST', session: SESSAO }),
          params('1'),
        )
      ).status,
    ).toBe(400)
  })

  test('a página de outra sessão não fala por quem entrou depois (a prova da página)', async () => {
    await signedIn()
    const sem = await routes.schoolActivityMessages.POST(
      req(`/api/escola/atividades/${ATIVIDADE}/recados`, { method: 'POST', body: { body: 'Oi' } }),
      params(ATIVIDADE),
    )
    const outra = await routes.schoolActivityHelp.POST(
      req(`/api/escola/atividades/${ATIVIDADE}/ajuda`, {
        method: 'POST',
        session: OUTRA_SESSAO,
        body: {},
      }),
      params(ATIVIDADE),
    )
    const leitura = await routes.schoolActivities.GET(
      req('/api/escola/atividades', { session: OUTRA_SESSAO }),
    )
    expect([sem.status, outra.status, leitura.status]).toEqual([409, 409, 409])
    expect(sent).toEqual([])
  })

  test('a borda diz que a sessão acabou (401): o cookie do crachá sai', async () => {
    await signedIn()
    reply = () => Response.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
    const res = await routes.schoolActivities.GET(req('/api/escola/atividades'))
    expect(res.status).toBe(401)
    expect(jar.has(names.accessCookie)).toBe(false)
    expect(jar.get(names.deviceCookie)).toBe(DEVICE_TOKEN)
  })
})

describe('renovar e sair (K6)', () => {
  test('renovar leva o Bearer e o token do aparelho; a sessão encerrada apaga o cookie', async () => {
    await signedIn()
    const renewed = await schoolToken()
    reply = () => Response.json({ tokens: { accessToken: renewed }, session: {} })
    const ok = await json(
      await routes.schoolTabletRenew.POST(
        req('/api/escola/sessao/renovar', { method: 'POST', session: SESSAO }),
      ),
    )
    expect(ok.status).toBe(200)
    expect(sent[0]?.path).toBe('/auth/school/session/renew')
    expect(sent[0]?.body).toEqual({ deviceToken: DEVICE_TOKEN })
    expect(sent[0]?.headers.get('authorization')).toMatch(/^Bearer /)
    expect(jar.get(names.accessCookie)).toBe(renewed)
    reply = () => Response.json({ error: { code: 'SCHOOL_SESSION_INVALID' } }, { status: 401 })
    const fim = await json(
      await routes.schoolTabletRenew.POST(
        req('/api/escola/sessao/renovar', { method: 'POST', session: SESSAO }),
      ),
    )
    expect([fim.status, (fim.body.error as { code: string }).code]).toEqual([
      401,
      'SCHOOL_SESSION_ENDED',
    ])
    expect(jar.has(names.accessCookie)).toBe(false)
  })

  test('sair encerra no Auth e apaga o crachá (também com o Auth fora); o aparelho fica', async () => {
    await signedIn()
    reply = () => Response.json({ ok: true })
    const saiu = await json(
      await routes.schoolTabletExit.POST(
        req('/api/escola/sair', { method: 'POST', session: SESSAO }),
      ),
    )
    expect(saiu.body).toEqual({ ok: true, revoked: true })
    expect(jar.has(names.nicknameCookie)).toBe(false)
    expect(sent.map((c) => [c.path, c.body])).toEqual([
      ['/auth/school/session/exit', { deviceToken: DEVICE_TOKEN }],
    ])
    expect(jar.has(names.accessCookie)).toBe(false)
    expect(jar.get(names.deviceCookie)).toBe(DEVICE_TOKEN)
    // A página de outra sessão não encerra a de quem está no tablet.
    await signedIn()
    const outra = await routes.schoolTabletExit.POST(
      req('/api/escola/sair', { method: 'POST', session: OUTRA_SESSAO }),
    )
    expect(outra.status).toBe(409)
    expect(jar.has(names.accessCookie)).toBe(true)
    // O Auth fora: o cookie sai do mesmo jeito e a resposta diz que não deu para encerrar lá.
    reply = () => new Response('x', { status: 503 })
    const fora = await json(
      await routes.schoolTabletExit.POST(
        req('/api/escola/sair', { method: 'POST', session: SESSAO }),
      ),
    )
    expect(fora.body).toEqual({ ok: true, revoked: false })
    expect(jar.has(names.accessCookie)).toBe(false)
  })
})

describe('a sessão do crachá fora do tablet', () => {
  test('não vira sessão do Kids; a política do BFF deixa /api/escola para os handlers', async () => {
    const access = await schoolToken()
    expect((await shell.session.verifyAccessTokenLocally(access)).ok).toBe(false)
    jar.set(shell.cookies.accessCookie, access)
    jar.set(shell.cookies.refreshCookie, crypto.randomUUID())
    expect(await shell.session.getSession().catch(() => 'erro')).toBeNull()
    const school = {
      kind: 'school' as const,
      sessionId: SESSAO,
      deviceId: TABLET,
      institutionId: ESCOLA,
      badgeId: CRACHA,
    }
    const parent = { kind: 'parent' as const, sessionId: SESSAO, authenticatedAt: 1 }
    expect(kidsMayUseBff(parent, '/api/escola/atividades', 'GET', PERFIL)).toBe(true)
    expect(kidsMayUseBff(school, '/api/escola/sair', 'POST', PERFIL)).toBe(true)
    // O resto do app continua com as regras de antes.
    expect(kidsMayUseBff(parent, '/api/members/lessons/x', 'GET', PERFIL)).toBe(true)
    expect(kidsMayUseBff(parent, '/api/hub/spaces', 'GET', PERFIL)).toBe(false)
  })
})

describe('o apelido da tela (lote K)', () => {
  test('preso à sessão: outra sessão ou o cookie torto não mostram nome', () => {
    const raw = encodeSchoolNickname(SESSAO, 'Lúcia Ó.')
    expect(decodeSchoolNickname(raw, SESSAO)).toBe('Lúcia Ó.')
    expect(decodeSchoolNickname(raw, OUTRA_SESSAO)).toBeNull()
    expect(decodeSchoolNickname(`${SESSAO}.%%%`, SESSAO)).toBeNull()
    expect(decodeSchoolNickname(undefined, SESSAO)).toBeNull()
  })
})
