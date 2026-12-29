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
      return name && metas.has(name) ? { content: metas.get(name) } : null
    },
  },
  location: { href: 'http://kids.test/escola/aula/x', origin: 'http://kids.test' },
})
const sent: { url: string; method: string; session: string | null }[] = []
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  sent.push({
    url: String(input),
    method: init?.method ?? 'GET',
    session: new Headers(init?.headers).get('x-sz-session'),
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
  resetPageSessionIdForTests()
})

describe('C2: o player do tablet fala com o BFF do crachá', () => {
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
