import { afterAll, beforeEach, describe, expect, mock, test } from 'bun:test'
import { SignJWT } from 'jose'

/**
 * C2 (Sistema Zero Escola): o BFF do player comum da aula no tablet (`/api/escola/membros/*`). Só os
 * caminhos que a borda abre ao crachá, cada um com o seu método e o corpo do player da família; a
 * sessão do crachá e a prova da página em toda chamada; a recusa sem o corpo privado.
 */
mock.module('server-only', () => ({}))
const jar = new Map<string, string>()
mock.module('next/headers', () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => {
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
const shell = createShell({ cookieBase: 'test_kids', audience: 'kids', serviceName: 'kids-test' })
const route = shell.routes.schoolLearning
const names = shell.schoolTablet.names

const PERFIL = '22222222-2222-4222-8222-222222222222'
const SESSAO = '33333333-3333-4333-8333-333333333333'
const OUTRA = '33333333-3333-4333-8333-000000000009'
const AULA = '88888888-8888-4888-8888-888888888888'
const BLOCO = '99999999-9999-4999-8999-999999999999'
const PARTE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const SLUG = 'a-chave-do-farol'
const REVISAO = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'

type Sent = { method: string; path: string; headers: Headers; body: unknown }
const sent: Sent[] = []
let reply: (call: Sent) => Response = () => Response.json({ ok: true })
const originalFetch = globalThis.fetch
afterAll(() => {
  globalThis.fetch = originalFetch
})

async function schoolToken() {
  const env = getEnv()
  let jwt = new SignJWT({
    role: 'customer',
    status: 'active',
    typ: 'access',
    kids: {
      kind: 'school',
      sessionId: SESSAO,
      deviceId: '44444444-4444-4444-8444-444444444444',
      institutionId: '55555555-5555-4555-8555-555555555555',
      badgeId: '66666666-6666-4666-8666-666666666666',
    },
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(PERFIL)
    .setIssuedAt()
    .setExpirationTime('10m')
  if (env.JWT_ISSUER) jwt = jwt.setIssuer(env.JWT_ISSUER)
  if (env.JWT_AUDIENCE) jwt = jwt.setAudience(env.JWT_AUDIENCE)
  return jwt.sign(new TextEncoder().encode(env.JWT_HS256_SECRET))
}

function call(
  path: string,
  init: { method?: string; body?: unknown; session?: string; viewer?: string; raw?: string } = {},
) {
  const headers = new Headers({ 'content-type': 'application/json' })
  if (init.session) headers.set('x-sz-session', init.session)
  if (init.viewer) headers.set('x-sz-viewer', init.viewer)
  const method = init.method ?? 'GET'
  const request = new Request(`http://kids.test/api/escola/membros/${path}`, {
    method,
    headers,
    ...(init.raw !== undefined
      ? { body: init.raw }
      : init.body === undefined
        ? {}
        : { body: JSON.stringify(init.body) }),
  })
  const ctx = { params: Promise.resolve({ path: path.split('/') }) }
  return method === 'GET' ? route.GET(request, ctx) : route.POST(request, ctx)
}

beforeEach(async () => {
  jar.clear()
  sent.length = 0
  reply = () => Response.json({ ok: true })
  jar.set(names.accessCookie, await schoolToken())
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input))
    const entry: Sent = {
      method: init?.method ?? 'GET',
      path: url.pathname,
      headers: new Headers(init?.headers),
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    sent.push(entry)
    return reply(entry)
  }) as typeof fetch
})

const quiz = { operationId: REVISAO, revision: 'a'.repeat(32), answers: { q1: ['sim'] } }
const progress = { revision: 'a'.repeat(32), answers: {}, hintsUsed: 0, positionSeconds: 12 }

describe('C2: o player comum do tablet pelo BFF do crachá', () => {
  test('cada caminho do player vai à borda com o Bearer do crachá, no método do Members', async () => {
    const access = jar.get(names.accessCookie) ?? ''
    const cases: [string, string, unknown, string, string][] = [
      [
        `courses/${SLUG}/lessons/${AULA}`,
        'GET',
        undefined,
        'GET',
        `/members/courses/${SLUG}/lessons/${AULA}`,
      ],
      [`lessons/${AULA}/complete`, 'POST', undefined, 'POST', `/members/lessons/${AULA}/complete`],
      [
        `lessons/${AULA}/navigation`,
        'POST',
        { sectionId: PARTE },
        'PUT',
        `/members/lessons/${AULA}/navigation`,
      ],
      [
        `lessons/${AULA}/blocks/${BLOCO}/learning-progress`,
        'POST',
        progress,
        'PUT',
        `/members/lessons/${AULA}/blocks/${BLOCO}/learning-progress`,
      ],
      [
        `lessons/${AULA}/blocks/${BLOCO}/quiz-attempts`,
        'POST',
        quiz,
        'POST',
        `/members/lessons/${AULA}/blocks/${BLOCO}/quiz-attempts`,
      ],
      [
        `lessons/${AULA}/sections/${PARTE}/project-check`,
        'POST',
        { revision: REVISAO, project: { name: 'x' } },
        'POST',
        `/members/lessons/${AULA}/sections/${PARTE}/project-check`,
      ],
      [
        `lessons/${AULA}/blocks/${BLOCO}/studio-context`,
        'POST',
        undefined,
        'POST',
        `/members/lessons/${AULA}/blocks/${BLOCO}/studio-context`,
      ],
      [
        `lessons/${AULA}/blocks/${BLOCO}/studio-submission`,
        'GET',
        undefined,
        'GET',
        `/members/lessons/${AULA}/blocks/${BLOCO}/studio-submission`,
      ],
      [
        `lessons/${AULA}/blocks/${BLOCO}/molda-submission`,
        'POST',
        { operationId: REVISAO, revision: 'r1', scene: {} },
        'POST',
        `/members/lessons/${AULA}/blocks/${BLOCO}/molda-submission`,
      ],
      [
        `lessons/${AULA}/blocks/${BLOCO}/art-slots`,
        'GET',
        undefined,
        'GET',
        `/members/lessons/${AULA}/blocks/${BLOCO}/art-slots`,
      ],
      // O modelo da professora no bloco do Pinta (revisão do C2): a leitura que semeia o desenho.
      [
        `lessons/${AULA}/blocks/${BLOCO}/pinta-model`,
        'GET',
        undefined,
        'GET',
        `/members/lessons/${AULA}/blocks/${BLOCO}/pinta-model`,
      ],
    ]
    for (const [path, method, body, upstream, target] of cases) {
      const res = await call(path, { method, body, session: SESSAO })
      expect({ path, status: res.status }).toEqual({ path, status: 200 })
      const last = sent.at(-1)
      expect([last?.method, last?.path]).toEqual([upstream, target])
      expect(last?.headers.get('authorization')).toBe(`Bearer ${access}`)
    }
    expect(sent.length).toBe(cases.length)
    // O corpo vai como o player mandou, depois do esquema (o perfil e a escola nunca vão no corpo).
    expect(sent[4]?.body).toEqual(quiz)
    expect(sent[6]?.body).toEqual({})
  })

  test('a prova da página: sem ela, de outra sessão ou sem a sessão do crachá, nada sai daqui', async () => {
    const path = `lessons/${AULA}/blocks/${BLOCO}/quiz-attempts`
    expect((await call(path, { method: 'POST', body: quiz })).status).toBe(409)
    expect((await call(path, { method: 'POST', body: quiz, session: OUTRA })).status).toBe(409)
    expect(
      (await call(path, { method: 'POST', body: quiz, session: SESSAO, viewer: OUTRA })).status,
    ).toBe(409)
    // O player manda `x-sz-viewer` (o id da sessão do crachá, no tablet): vale como a prova.
    expect((await call(path, { method: 'POST', body: quiz, viewer: SESSAO })).status).toBe(200)
    expect((await call(`courses/${SLUG}/lessons/${AULA}`, {})).status).toBe(409)
    jar.delete(names.accessCookie)
    expect((await call(path, { method: 'POST', body: quiz, session: SESSAO })).status).toBe(401)
    expect(sent.length).toBe(1)
  })

  test('fora da lista é 404 sem ir à borda; corpo torto ou grande para aqui', async () => {
    for (const [path, method] of [
      [`lessons/${AULA}/blocks/${BLOCO}/certificate`, 'GET'],
      [`lessons/${AULA}/blocks/${BLOCO}/certificate`, 'POST'],
      [`lessons/${AULA}/blocks/${BLOCO}/showcase-payload`, 'GET'],
      [`lessons/${AULA}/section-help`, 'POST'],
      [`lessons/${AULA}/sections/${PARTE}/action-check`, 'POST'],
      // C2b: o Python, a entrega do Pinta e a galeria fechada têm prova própria
      // (`school-learning-c2b-bff`); aqui só as formas que continuam fora.
      [`lessons/${AULA}/sections/${PARTE}/project-check/warm`, 'GET'],
      [`lessons/${AULA}/blocks/${BLOCO}/studio-runtime`, 'GET'],
      [`lessons/${AULA}/blocks/${BLOCO}/pinta-document-prepare`, 'POST'],
      [`lessons/${AULA}/blocks/${BLOCO}/gallery-prepare`, 'POST'],
      [`lessons/${AULA}/blocks/${BLOCO}/pinta-submission`, 'POST'],
      [`lessons/${AULA}/blocks/${BLOCO}/pinta-model`, 'POST'],
      [`courses/${SLUG}`, 'GET'],
      [`courses/${SLUG}/progress`, 'GET'],
      [`lessons/${AULA}/complete`, 'GET'],
      [`courses/${SLUG}/lessons/nao-e-uuid`, 'GET'],
      ['help-requests', 'POST'],
      ['creations/studio', 'GET'],
    ] as const)
      expect({
        path,
        method,
        status: (await call(path, { method, session: SESSAO })).status,
      }).toEqual({ path, method, status: 404 })
    const quizPath = `lessons/${AULA}/blocks/${BLOCO}/quiz-attempts`
    expect(
      (
        await call(quizPath, {
          method: 'POST',
          body: { ...quiz, profileId: PERFIL },
          session: SESSAO,
        })
      ).status,
    ).toBe(400)
    expect((await call(quizPath, { method: 'POST', raw: '{', session: SESSAO })).status).toBe(400)
    expect(
      (
        await call(`lessons/${AULA}/navigation`, {
          method: 'POST',
          raw: JSON.stringify({ sectionId: PARTE, pad: 'x'.repeat(70_000) }),
          session: SESSAO,
        })
      ).status,
    ).toBe(413)
    expect(sent).toEqual([])
  })

  test('a recusa volta só com o código e a frase; 401 é a sessão que acabou; 403 estranho vira 502', async () => {
    const path = `lessons/${AULA}/complete`
    reply = () =>
      Response.json(
        { error: { code: 'QUIZ_GATE_NOT_PASSED', message: 'Faça o quiz.', stack: 'x' }, leak: 1 },
        { status: 409 },
      )
    const refused = await call(path, { method: 'POST', session: SESSAO })
    expect([refused.status, await refused.json()]).toEqual([
      409,
      { error: { code: 'QUIZ_GATE_NOT_PASSED', message: 'Faça o quiz.' } },
    ])
    reply = () => Response.json({ error: { code: 'SCHOOL_SEAT_REQUIRED' } }, { status: 403 })
    expect((await call(path, { method: 'POST', session: SESSAO })).status).toBe(403)
    reply = () => Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 })
    expect((await call(path, { method: 'POST', session: SESSAO })).status).toBe(502)
    reply = () => Response.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
    const ended = await call(path, { method: 'POST', session: SESSAO })
    expect([ended.status, await ended.json()]).toEqual([
      401,
      { error: { code: 'SCHOOL_SESSION_REQUIRED' } },
    ])
    // O 401 da borda apaga o cookie do crachá (a sessão acabou no Auth).
    expect(jar.has(names.accessCookie)).toBe(false)
  })

  test('os detalhes da recusa: só as chaves que o player lê, com teto, como no player da família', async () => {
    jar.set(names.accessCookie, await schoolToken())
    const path = `lessons/${AULA}/blocks/${BLOCO}/molda-submission`
    const body = { operationId: REVISAO, revision: 'r1', scene: {} }
    const hash = 'c'.repeat(64)
    reply = () =>
      Response.json(
        {
          error: {
            code: 'CREATION_CLIENT_OUTDATED',
            message: 'Atualize a página.',
            details: {
              requiredVersion: 9,
              currentRevision: 3,
              hashes: [hash, 'nao-e-hash'],
              storageKey: 'privado/x',
              nested: { deep: true },
            },
          },
        },
        { status: 409 },
      )
    const refused = await call(path, { method: 'POST', body, session: SESSAO })
    expect([refused.status, await refused.json()]).toEqual([
      409,
      {
        error: {
          code: 'CREATION_CLIENT_OUTDATED',
          message: 'Atualize a página.',
          details: { requiredVersion: 9, currentRevision: 3, hashes: [hash] },
        },
      },
    ])
    // Valor fora da forma, lista acima do teto ou detalhe que não é objeto: nada vai.
    for (const details of [
      { requiredVersion: -1, currentRevision: 1.5, hashes: 'x' },
      { hashes: Array.from({ length: 65 }, () => hash) },
      ['currentRevision', 1],
      'currentRevision',
    ]) {
      reply = () =>
        Response.json(
          { error: { code: 'CREATION_STALE_BASE', message: 'Base vencida.', details } },
          { status: 409 },
        )
      const res = await call(path, { method: 'POST', body, session: SESSAO })
      expect(await res.json()).toEqual({
        error: { code: 'CREATION_STALE_BASE', message: 'Base vencida.' },
      })
    }
  })

  test('as leituras do Pinta nunca levam um desenho entregue (só a família assina)', async () => {
    reply = () =>
      Response.json({
        asset: { kind: 'pinta-lesson-delivery', source: { storageKey: 'privado/x' } },
      })
    const res = await call(`lessons/${AULA}/blocks/${BLOCO}/pinta-submission`, { session: SESSAO })
    expect(res.status).toBe(502)
    expect(JSON.stringify(await res.json())).not.toContain('privado')
    reply = () => Response.json({ asset: null })
    expect(
      (await call(`lessons/${AULA}/blocks/${BLOCO}/pinta-carryover`, { session: SESSAO })).status,
    ).toBe(200)
  })
})
