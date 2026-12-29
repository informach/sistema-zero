import { expect, mock, test } from 'bun:test'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))
const { createMembersClient } = await import('../src/server/clients')
const { createShellRoutes } = await import('../src/routes')

/** Transcrição da aula e dúvida do curso (Mesa da família, lote 4, 16/12/2026). */
const USER = {
  id: 'user-1',
  email: 'adulto@example.com',
  firstName: 'Adulto',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
}
const READONLY = {
  ...USER,
  act: { sub: 'admin-1', email: 'admin@example.com', mode: 'readonly' as const },
}
const LESSON = '11111111-1111-4111-8111-111111111111'
const BLOCK = '22222222-2222-4222-8222-222222222222'
const THREAD = '33333333-3333-4333-8333-333333333333'
const lessonParams = (slug: string, lessonId = LESSON) => ({
  params: Promise.resolve({ slug, lessonId }),
})
const slugParams = (slug: string) => ({ params: Promise.resolve({ slug }) })
const get = (query = '') => new Request(`https://familia.test/api${query}`)
const post = (body: unknown) =>
  new Request('https://familia.test/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

test('cliente: a transcrição pede o público do app (ou o curso para pais) e a dúvida vai por POST', async () => {
  const calls: unknown[] = [],
    stopped = new Error('Transporte observado.'),
    record =
      (kind: string) =>
      async <T>(path: string, options?: CallOpts): Promise<GatewayResponse<T>> => {
        calls.push([kind, path, options])
        throw stopped
      },
    members = createMembersClient(
      {
        gatewayFetch: record('fetch'),
        gatewayFetchReadonly: record('readonly'),
        gatewayFetchHmac: record('hmac'),
      },
      { audience: 'adult' },
    )
  for (const operation of [
    () => members.getLessonTranscripts('curso-a', LESSON),
    () => members.getLessonTranscripts('curso-a', LESSON, { parents: true }),
    () => members.askCourseHelp('curso a', { body: 'Como começo?' }),
  ])
    expect(
      await operation().then(
        () => null,
        (error: unknown) => error,
      ),
    ).toBe(stopped)
  expect(calls).toEqual([
    [
      'fetch',
      `/members/courses/curso-a/lessons/${LESSON}/transcripts`,
      { query: { audience: 'adult' } },
    ],
    ['fetch', `/members/courses/curso-a/lessons/${LESSON}/transcripts`, undefined],
    [
      'fetch',
      '/members/courses/curso%20a/course-help',
      { method: 'POST', body: { body: 'Como começo?' } },
    ],
  ])
})

test('transcrição: repassa a lista conferida, sem cache; fora do contrato vira 502', async () => {
  const seen: unknown[] = []
  let answer: unknown = {
    lessonId: LESSON,
    transcripts: [{ blockId: BLOCK, lang: 'pt-BR', paragraphs: ['Olá.', 'Vamos começar.'] }],
  }
  const routes = createShellRoutes({
    session: { getSession: async () => USER },
    members: {
      getLessonTranscripts: async (slug: string, lessonId: string, options?: unknown) => {
        seen.push([slug, lessonId, options])
        return slug === 'fechado'
          ? { status: 403, body: { error: { code: 'ACCESS_DENIED' } } }
          : { status: 200, body: answer }
      },
    },
  } as never)

  const ok = await routes.lessonTranscripts.GET(get(), lessonParams('curso-a'))
  expect(ok.status).toBe(200)
  expect(ok.headers.get('cache-control')).toBe('private, no-store')
  expect(await ok.json()).toEqual(answer)

  const parents = await routes.lessonTranscripts.GET(get('?parents=1'), lessonParams('curso-a'))
  expect(parents.status).toBe(200)

  const denied = await routes.lessonTranscripts.GET(get(), lessonParams('fechado'))
  expect(denied.status).toBe(403)

  answer = { lessonId: LESSON, transcripts: [], extra: true }
  expect((await routes.lessonTranscripts.GET(get(), lessonParams('curso-a'))).status).toBe(502)
  answer = { lessonId: BLOCK, transcripts: [] }
  expect((await routes.lessonTranscripts.GET(get(), lessonParams('curso-a'))).status).toBe(502)

  // Endereço torto nem chega ao Members.
  expect((await routes.lessonTranscripts.GET(get(), lessonParams('Curso A'))).status).toBe(404)
  expect((await routes.lessonTranscripts.GET(get(), lessonParams('curso-a', 'x'))).status).toBe(404)
  expect(seen).toEqual([
    ['curso-a', LESSON, undefined],
    ['curso-a', LESSON, { parents: true }],
    ['fechado', LESSON, undefined],
    ['curso-a', LESSON, undefined],
    ['curso-a', LESSON, undefined],
  ])
})

test('dúvida do curso: corpo conferido, recibo conferido e o suporte somente leitura não envia', async () => {
  const seen: unknown[] = []
  let receipt: unknown = { threadId: THREAD }
  const members = {
    askCourseHelp: async (slug: string, body: unknown) => {
      seen.push([slug, body])
      return { status: 200, body: receipt }
    },
  }
  const routes = createShellRoutes({
    session: { getSession: async () => USER },
    members,
  } as never)

  const ok = await routes.courseHelp.POST(
    post({ body: '  Por onde começo?  ', spoken: true }),
    slugParams('curso-a'),
  )
  expect(ok.status).toBe(200)
  expect(ok.headers.get('cache-control')).toBe('private, no-store')
  expect(await ok.json()).toEqual({ threadId: THREAD })

  for (const body of [
    {},
    { body: '   ' },
    { body: 'Oi', extra: 1 },
    { body: 'Oi', requestId: 'x' },
  ])
    expect((await routes.courseHelp.POST(post(body), slugParams('curso-a'))).status).toBe(400)
  expect((await routes.courseHelp.POST(post({ body: 'Oi' }), slugParams('Curso'))).status).toBe(404)

  receipt = { threadId: 'não é id' }
  expect((await routes.courseHelp.POST(post({ body: 'Oi' }), slugParams('curso-a'))).status).toBe(
    502,
  )

  const readonly = createShellRoutes({
    session: { getSession: async () => READONLY },
    members,
  } as never)
  expect((await readonly.courseHelp.POST(post({ body: 'Oi' }), slugParams('curso-a'))).status).toBe(
    403,
  )
  expect(seen).toEqual([
    ['curso-a', { body: 'Por onde começo?', spoken: true }],
    ['curso-a', { body: 'Oi' }],
  ])
})
