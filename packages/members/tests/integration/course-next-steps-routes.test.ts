import { describe, expect, test } from 'bun:test'
import type { LearningCourseRequest } from '../../src/application/learning/learning-course-authorization'
import { CourseIdeaNotFoundError } from '../../src/domain/learning/course-next-step.errors'
import { buildApp } from '../helpers'

/** As rotas do lote 4 (Mesa da família): o serviço é um dublê que registra o que recebeu. */
const USER = '11111111-1111-1111-1111-111111111111'
const adult = { 'x-auth-user-id': USER, 'content-type': 'application/json' }
const UPDATED = '2026-12-16T12:00:00.000Z'

function stub() {
  const calls: { method: string; slug?: string; body?: unknown }[] = []
  const service = {
    async get(_request: LearningCourseRequest, slug: string) {
      calls.push({ method: 'get', slug })
      return { nextStep: null }
    },
    async put(_request: LearningCourseRequest, slug: string, body: unknown) {
      calls.push({ method: 'put', slug, body })
      return { nextStep: null }
    },
    async list(_request: LearningCourseRequest) {
      calls.push({ method: 'list' })
      return { nextSteps: [] }
    },
    async markIdeaDone(_request: LearningCourseRequest, slug: string, body: { done: boolean }) {
      calls.push({ method: 'markIdeaDone', slug, body })
      if (slug === 'sem-ideia') throw new CourseIdeaNotFoundError()
      return {
        nextStep: {
          text: 'Ideia',
          lessonId: null,
          spoken: false,
          updatedAt: UPDATED,
          kind: 'ideia' as const,
          doneAt: body.done ? UPDATED : null,
        },
      }
    },
  }
  return { calls, service }
}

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

describe('onde parei e ideia para casa: rotas (Mesa da família, lote 4)', () => {
  test('GET /courses/next-steps é a lista (o literal vence o :slug), sem cache', async () => {
    const { calls, service } = stub()
    const { app } = buildApp({ courseNextStep: service })
    const res = await call(app, 'GET', '/courses/next-steps')
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(await res.json()).toEqual({ nextSteps: [] })
    expect(calls).toEqual([{ method: 'list' }])
  })

  test('PUT com o tipo chega ao serviço; tipo desconhecido é 400', async () => {
    const { calls, service } = stub()
    const { app } = buildApp({ courseNextStep: service })
    const ok = await call(app, 'PUT', '/courses/vilao/next-step', {
      text: '  Uma   ideia ',
      lessonId: null,
      kind: 'ideia',
    })
    expect(ok.status).toBe(200)
    expect(calls).toEqual([
      {
        method: 'put',
        slug: 'vilao',
        body: { text: 'Uma ideia', lessonId: null, spoken: false, kind: 'ideia' },
      },
    ])
    const bad = await call(app, 'PUT', '/courses/vilao/next-step', {
      text: 'x',
      lessonId: null,
      kind: 'tarefa',
    })
    expect(bad.status).toBe(400)
    expect(calls).toHaveLength(1)
  })

  test('PATCH /courses/:slug/next-step/idea marca e desfaz; corpo errado 400; sem ideia 404', async () => {
    const { calls, service } = stub()
    const { app } = buildApp({ courseNextStep: service })
    const done = await call(app, 'PATCH', '/courses/vilao/next-step/idea', { done: true })
    expect(done.status).toBe(200)
    expect(done.headers.get('cache-control')).toBe('private, no-store')
    expect((await done.json()).nextStep).toMatchObject({ kind: 'ideia', doneAt: UPDATED })
    const undone = await call(app, 'PATCH', '/courses/vilao/next-step/idea', { done: false })
    expect((await undone.json()).nextStep.doneAt).toBeNull()
    expect(
      (await call(app, 'PATCH', '/courses/vilao/next-step/idea', { done: 'sim' })).status,
    ).toBe(400)
    expect((await call(app, 'PATCH', '/courses/vilao/next-step/idea', {})).status).toBe(400)
    const missing = await call(app, 'PATCH', '/courses/sem-ideia/next-step/idea', { done: true })
    expect(missing.status).toBe(404)
    expect((await missing.json()).error.code).toBe('COURSE_IDEA_NOT_FOUND')
    expect(calls.map((item) => item.method)).toEqual([
      'markIdeaDone',
      'markIdeaDone',
      'markIdeaDone',
    ])
  })

  test('sem o serviço composto, a lista e o marcar recusam como indisponível', async () => {
    const { app } = buildApp()
    const list = await call(app, 'GET', '/courses/next-steps')
    const mark = await call(app, 'PATCH', '/courses/vilao/next-step/idea', { done: true })
    expect([list.status, mark.status]).toEqual([503, 503])
  })
})
