import { describe, expect, test } from 'bun:test'
import { buildApp } from '../helpers'

/** As rotas do lote 4 (Mesa da família): transcrição da aula e dúvida do curso, com dublês. */
const USER = '11111111-1111-1111-1111-111111111111'
const LESSON = '22222222-2222-4222-8222-222222222222'
const THREAD = '33333333-3333-4333-8333-333333333333'
const adult = { 'x-auth-user-id': USER, 'content-type': 'application/json' }

const call = (
  app: ReturnType<typeof buildApp>['app'],
  method: string,
  path: string,
  body?: unknown,
) =>
  app.handle(
    new Request(`http://localhost/members${path}`, {
      method,
      headers: adult,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  )

describe('transcrição e dúvida do curso: rotas (Mesa da família, lote 4)', () => {
  test('GET .../transcripts chega ao serviço com o público e sem cache', async () => {
    const calls: unknown[] = []
    const { app } = buildApp({
      lessonTranscripts: {
        async read(_request, slug, lessonId, audience) {
          calls.push({ slug, lessonId, audience })
          return { lessonId, transcripts: [] }
        },
      },
    })
    const res = await call(app, 'GET', `/courses/curso/lessons/${LESSON}/transcripts?audience=kids`)
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(await res.json()).toEqual({ lessonId: LESSON, transcripts: [] })
    expect(calls).toEqual([{ slug: 'curso', lessonId: LESSON, audience: 'kids' }])
  })

  test('sem o serviço composto, a transcrição é indisponível (nunca um vazio inventado)', async () => {
    const { app } = buildApp()
    const res = await call(app, 'GET', `/courses/curso/lessons/${LESSON}/transcripts`)
    expect(res.status).toBe(503)
  })

  test('POST /courses/:slug/course-help confere o corpo antes do serviço', async () => {
    const calls: unknown[] = []
    const { app } = buildApp({
      courseHelp: {
        async ask(_request, slug, input) {
          calls.push({ slug, input })
          return { threadId: THREAD }
        },
      },
    })
    const ok = await call(app, 'POST', '/courses/curso/course-help', { body: '  Oi  ' })
    expect(ok.status).toBe(200)
    expect(ok.headers.get('cache-control')).toBe('private, no-store')
    expect(await ok.json()).toEqual({ threadId: THREAD })
    const bad = await call(app, 'POST', '/courses/curso/course-help', {
      body: 'Oi',
      sectionId: LESSON,
    })
    expect(bad.status).toBe(400)
    const empty = await call(app, 'POST', '/courses/curso/course-help', { body: '' })
    expect(empty.status).toBe(400)
    expect(calls).toEqual([{ slug: 'curso', input: { body: 'Oi' } }])
  })
})
