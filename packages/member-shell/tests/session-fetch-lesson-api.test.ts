import { afterAll, beforeEach, describe, expect, test } from 'bun:test'

/**
 * C2 (Sistema Zero Escola): o documento do tablet declara o BFF do player
 * (`<meta name="sz-lesson-api">`). Só as rotas da aula (`/api/members/lessons/...` e
 * `/api/members/courses/...`) vão para ele, sempre com a prova da sessão; o resto e os documentos
 * sem a meta continuam como antes.
 */
const metas = new Map<string, string>()
const original = {
  document: globalThis.document,
  location: globalThis.location,
  fetch: globalThis.fetch,
}
Object.assign(globalThis, {
  document: {
    querySelector: (selector: string) => {
      const name = /meta\[name="([^"]+)"\]/.exec(selector)?.[1]
      return name && metas.has(name)
        ? {
            content: metas.get(name),
            getAttribute: (attribute: string) => metas.get(attribute) ?? null,
          }
        : null
    },
  },
  location: { href: 'http://kids.test/escola/aula/x', origin: 'http://kids.test' },
})
const sent: { url: string; method: string; session: string | null; profile: string | null }[] = []
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  sent.push({
    url: String(input),
    method: init?.method ?? 'GET',
    session: new Headers(init?.headers).get('x-sz-session'),
    profile: new Headers(init?.headers).get('x-learning-profile-id'),
  })
  return Response.json({ ok: true })
}) as typeof fetch
const SESSION = '33333333-3333-4333-8333-333333333333'
metas.set('sz-session', SESSION)
const { sessionFetch, pageLessonApiBase, resetPageSessionIdForTests } = await import(
  '../src/lib/session-fetch'
)

// A prova da sessão fica guardada no módulo, que o bun compartilha entre os arquivos: cada teste lê
// a meta deste documento, e a prova daqui não segue para o arquivo seguinte (run 47664514443).
afterAll(() => {
  Object.assign(globalThis, original)
  resetPageSessionIdForTests()
})
beforeEach(() => {
  sent.length = 0
  metas.delete('sz-lesson-api')
  metas.delete('data-learning-profile')
  metas.set('sz-session', SESSION)
  resetPageSessionIdForTests()
})

describe('C2: o player do tablet fala com o BFF do crachá', () => {
  test('sem escopo documental não resolve uma URL relativa antes de usar o transporte comum', async () => {
    metas.delete('sz-session')
    const savedLocation = globalThis.location
    Object.assign(globalThis, { location: { href: 'about:blank', origin: 'null' } })
    try {
      expect((await sessionFetch('/api/test')).status).toBe(200)
      expect(sent[0]?.session).toBeNull()
    } finally {
      Object.assign(globalThis, { location: savedLocation })
    }
  })
  test('uma leitura antes da meta existir não impede capturar o documento quando ele fica pronto', async () => {
    metas.delete('sz-session')
    await sessionFetch('/api/test')
    metas.set('sz-session', SESSION)
    await sessionFetch('/api/test', { method: 'POST' })
    expect(sent[1]?.session).toBe(SESSION)
  })
  test('o documento da conta não adota uma seleção que apareceu depois da primeira chamada', async () => {
    await sessionFetch('/api/test')
    metas.set('data-learning-profile', '11111111-1111-4111-8111-111111111111')
    expect((await sessionFetch('/api/test', { method: 'POST' })).status).toBe(409)
    expect(sent).toHaveLength(1)
  })
  test('uma sessão explícita ou documental divergente não é substituída pela sessão atual', async () => {
    expect(
      (
        await sessionFetch('/api/test', {
          method: 'POST',
          headers: { 'x-sz-session': '22222222-2222-4222-8222-222222222222' },
        })
      ).status,
    ).toBe(409)
    metas.set('sz-session', '22222222-2222-4222-8222-222222222222')
    expect((await sessionFetch('/api/test', { method: 'POST' })).status).toBe(409)
    expect(sent).toHaveLength(0)
  })
  test('perfil selecionado fica preso ao documento; troca e cabeçalho divergente não enviam dados', async () => {
    const profile = '11111111-1111-4111-8111-111111111111'
    metas.set('data-learning-profile', profile)
    await sessionFetch('/api/criacoes/livres/studio', { method: 'POST' })
    expect(sent[0]).toMatchObject({ session: SESSION, profile })
    const denied = await sessionFetch('/api/criacoes/livres/studio', {
      method: 'POST',
      headers: { 'x-learning-profile-id': '22222222-2222-4222-8222-222222222222' },
    })
    expect(denied.status).toBe(409)
    metas.set('data-learning-profile', '22222222-2222-4222-8222-222222222222')
    expect((await sessionFetch('/api/criacoes/livres/studio', { method: 'POST' })).status).toBe(409)
    expect(sent).toHaveLength(1)
  })

  test('destino externo não recebe perfil e URL divergente não troca o sujeito documental', async () => {
    metas.set('data-learning-profile', '11111111-1111-4111-8111-111111111111')
    await sessionFetch('https://externo.test/api/test', { method: 'POST' })
    expect(sent[0]?.profile).toBeNull()
    expect(
      (
        await sessionFetch('/api/test?perfilDeEstudo=22222222-2222-4222-8222-222222222222', {
          method: 'POST',
        })
      ).status,
    ).toBe(409)
    expect(sent).toHaveLength(1)
  })
  test('com a meta do tablet, só as rotas da aula vão para /api/escola/membros', async () => {
    metas.set('sz-lesson-api', '/api/escola/membros')
    expect(pageLessonApiBase()).toBe('/api/escola/membros')
    await sessionFetch('/api/members/lessons/a/blocks/b/quiz-attempts', { method: 'POST' })
    await sessionFetch('/api/members/courses/a-chave/lessons/a?x=1')
    await sessionFetch('/api/members/help-requests', { method: 'POST' })
    await sessionFetch('/api/members/creations/studio')
    await sessionFetch('/api/members/lessonsx/a')
    await sessionFetch('https://outro.test/api/members/lessons/a/complete', { method: 'POST' })
    expect(sent.map(({ url, method }) => [new URL(url, 'http://kids.test').href, method])).toEqual([
      ['http://kids.test/api/escola/membros/lessons/a/blocks/b/quiz-attempts', 'POST'],
      ['http://kids.test/api/escola/membros/courses/a-chave/lessons/a?x=1', 'GET'],
      ['http://kids.test/api/members/help-requests', 'POST'],
      ['http://kids.test/api/members/creations/studio', 'GET'],
      ['http://kids.test/api/members/lessonsx/a', 'GET'],
      ['https://outro.test/api/members/lessons/a/complete', 'POST'],
    ])
    // A prova da sessão vai em toda chamada da mesma origem (inclusive as desviadas).
    expect(sent.slice(0, 5).every((call) => call.session === SESSION)).toBe(true)
  })

  test('sem a meta, ou com um valor que não é um BFF conhecido, nada muda', async () => {
    await sessionFetch('/api/members/lessons/a/complete', { method: 'POST' })
    metas.set('sz-lesson-api', 'https://outro.test/api')
    expect(pageLessonApiBase()).toBeNull()
    await sessionFetch('/api/members/lessons/a/complete', { method: 'POST' })
    metas.set('sz-lesson-api', '/api/escola/aulas')
    await sessionFetch('/api/members/lessons/a/complete', { method: 'POST' })
    expect(sent.map((call) => new URL(call.url, 'http://kids.test').pathname)).toEqual([
      '/api/members/lessons/a/complete',
      '/api/members/lessons/a/complete',
      '/api/members/lessons/a/complete',
    ])
  })
})

describe('C2b: a análise Python do editor no tablet', () => {
  test('com a meta do tablet, /api/studio/python-language vai ao BFF do crachá; sem ela, nada muda', async () => {
    metas.set('sz-lesson-api', '/api/escola/membros')
    await sessionFetch('/api/studio/python-language', { method: 'POST' })
    await sessionFetch('/api/studio/python-language/0123456789abcdef0123456789abcdef/start', {
      method: 'POST',
    })
    await sessionFetch('/api/studio/python-language/0123456789abcdef0123456789abcdef', {
      method: 'DELETE',
    })
    await sessionFetch('/api/studio/python-languagex', { method: 'POST' })
    await sessionFetch('/api/studio/free-runtime', { method: 'POST' })
    metas.delete('sz-lesson-api')
    await sessionFetch('/api/studio/python-language', { method: 'POST' })
    expect(
      sent.map(({ url, method }) => [new URL(url, 'http://kids.test').pathname, method]),
    ).toEqual([
      ['/api/escola/python-language', 'POST'],
      ['/api/escola/python-language/0123456789abcdef0123456789abcdef/start', 'POST'],
      ['/api/escola/python-language/0123456789abcdef0123456789abcdef', 'DELETE'],
      ['/api/studio/python-languagex', 'POST'],
      ['/api/studio/free-runtime', 'POST'],
      ['/api/studio/python-language', 'POST'],
    ])
    expect(sent.every((call) => call.session === SESSION)).toBe(true)
  })
})
