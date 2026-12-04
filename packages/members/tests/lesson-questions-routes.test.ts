import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { CourseHealthService } from '../src/application/editorial/course-health.service'
import { EditorialService } from '../src/application/editorial/editorial.service'
import { LessonQuestionService } from '../src/application/editorial/lesson-question.service'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { lessonQuestionRoutes } from '../src/interfaces/http/routes/lesson-questions.routes'
import { InMemoryEditorialRepository } from './fakes/editorial-in-memory'
import { InMemoryLessonQuestionRepository } from './fakes/lesson-question-in-memory'

/** Rotas da triagem das dúvidas (melhoria do admin, Lote 10): sessão própria da equipe. */
const token = 'duvidas-token-interno'
const KNOWN_COURSE = randomUUID()
const health = (courseId: string) => ({
  courseId,
  title: 'Vilão em aliado',
  starters: 12,
  finishers: null,
  eligibleForReturn: null,
  returned: null,
  returnRate: null,
  downloadsSince: null,
  lessons: [],
})
const team = (role: string, extra: Record<string, string> = {}): Record<string, string> => ({
  'x-internal-token': token,
  'x-auth-user-id': randomUUID(),
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
  'x-auth-user-name': encodeURIComponent('Júlio Prado'),
  'content-type': 'application/json',
  ...extra,
})

function app() {
  const repository = new InMemoryLessonQuestionRepository()
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(
      lessonQuestionRoutes({
        health: new CourseHealthService({
          read: async (courseId) => (courseId === KNOWN_COURSE ? health(courseId) : null),
        }),
        questions: new LessonQuestionService(
          repository,
          new EditorialService(new InMemoryEditorialRepository()),
        ),
        internalToken: token,
        requireAdminEnabled: true,
      }),
    )
  const call = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    server.handle(
      new Request(`http://members.test${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    )
  return { call, repository }
}

describe('rotas da triagem das dúvidas', () => {
  test('a equipe lê as aulas, agrupa e decide; aula desconhecida é 404', async () => {
    const { call, repository } = app()
    const lessonId = randomUUID()
    const messageId = randomUUID()
    repository.lessonList.push({
      lessonId,
      lessonTitle: 'O laço',
      courseId: randomUUID(),
      courseTitle: 'Vilão em aliado',
      audience: 'adult',
    })
    repository.questionList.push({
      lessonId,
      messageId,
      conversationId: randomUUID(),
      sectionTitle: 'Repetir',
      body: 'Por quê?',
      videoSecond: 60,
      createdAt: '2026-12-01T12:00:00.000Z',
      answered: false,
      groupId: null,
    })
    const lessons = await call(
      'GET',
      '/members/admin/lesson-questions/lessons?audience=adult',
      team('staff'),
    )
    expect(((await lessons.json()) as { lessons: unknown[] }).lessons).toHaveLength(1)
    const created = await call('POST', '/members/admin/lesson-question-groups', team('staff'), {
      lessonId,
      subject: 'Por que repete',
      messageIds: [messageId],
    })
    expect(created.status).toBe(201)
    const group = (await created.json()) as { id: string; version: number }
    const decided = await call(
      'POST',
      `/members/admin/lesson-question-groups/${group.id}/decision`,
      team('staff'),
      { version: group.version, decision: 'sem_mudanca' },
    )
    expect(decided.status).toBe(200)
    expect(
      (await call('GET', `/members/admin/lesson-questions/lessons/${randomUUID()}`, team('staff')))
        .status,
    ).toBe(404)
  })

  test('em nome de outra pessoa, sem token ou fora da equipe não entra', async () => {
    const { call } = app()
    const path = '/members/admin/lesson-questions/lessons'
    expect(
      (await call('GET', path, team('staff', { 'x-auth-impersonator-id': randomUUID() }))).status,
    ).toBe(403)
    const { 'x-internal-token': _token, ...semToken } = team('staff')
    expect((await call('GET', path, semToken)).status).toBe(401)
    expect((await call('GET', path, team('user'))).status).toBe(403)
  })

  test('a Saúde do curso: a equipe lê; curso que não existe é 404', async () => {
    const { call } = app()
    const ok = await call('GET', `/members/admin/course-health/${KNOWN_COURSE}`, team('staff'))
    expect(ok.status).toBe(200)
    expect(((await ok.json()) as { starters: number }).starters).toBe(12)
    expect(
      (await call('GET', `/members/admin/course-health/${randomUUID()}`, team('staff'))).status,
    ).toBe(404)
    expect(
      (await call('GET', `/members/admin/course-health/${KNOWN_COURSE}`, team('user'))).status,
    ).toBe(403)
  })
})
