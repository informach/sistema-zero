import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { CourseHealthView } from '@sistemazero/core/course-health'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { CourseHealthService } from '../src/application/editorial/course-health.service'
import { EditorialService } from '../src/application/editorial/editorial.service'
import { LearningIndicatorsService } from '../src/application/editorial/learning-indicators.service'
import { LessonQuestionService } from '../src/application/editorial/lesson-question.service'
import { PedagogicalIndicatorsService } from '../src/application/editorial/pedagogical-indicators.service'
import { TeachingScope } from '../src/application/editorial/teaching-scope'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { lessonQuestionRoutes } from '../src/interfaces/http/routes/lesson-questions.routes'
import { InMemoryEditorialRepository } from './fakes/editorial-in-memory'
import { InMemoryLessonQuestionRepository } from './fakes/lesson-question-in-memory'

/** Rotas da triagem das dúvidas (melhoria do admin, Lote 10): sessão própria da equipe. */
const token = 'duvidas-token-interno'
const KNOWN_COURSE = randomUUID()
const health = (courseId: string): CourseHealthView => ({
  courseId,
  title: 'Vilão em aliado',
  starters: 12,
  finishers: null,
  eligibleForReturn: null,
  returned: null,
  returnRate: null,
  downloadsSince: null,
  questionsState: 'available',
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

const PROFESSOR = randomUUID()

function indicators(from: Date, to: Date) {
  return {
    window: { from: from.toISOString(), to: to.toISOString() },
    scope: 'tudo' as const,
    parentActivation: { newParents: 20, activated: 12, rate: 0.6 },
    weeklyUsage: [],
    bandCounts: [],
    activitySteps: [],
    courseRatings: [],
    biggestDrops: [],
    questionsAsked: 0,
    questionTopics: [],
  }
}

function app() {
  const repository = new InMemoryLessonQuestionRepository()
  const windows: { from: string; to: string; excludeAccountIds: readonly string[] }[] = []
  const scopes: (readonly string[] | null)[] = []
  const pedagogicalReads: { courseIds: readonly string[] | null; excluded: readonly string[] }[] =
    []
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
        pedagogy: new PedagogicalIndicatorsService(
          {
            contents: async (_query, courseIds) => {
              pedagogicalReads.push({ courseIds, excluded: [] })
              return { items: [], hasMore: false }
            },
            read: async ({ filters, now, courseIds, excludeAccountIds }) => {
              pedagogicalReads.push({ courseIds, excluded: excludeAccountIds })
              return {
                version: 1,
                scope: courseIds === null ? 'platform' : 'courses',
                generatedAt: now.toISOString(),
                window: { from: filters.from, to: filters.to, timeZone: 'America/Sao_Paulo' },
                groups: [],
                stock: null,
                coverage: {
                  testExclusions: courseIds === null ? 'applied' : 'unavailable',
                  notes: [],
                },
              }
            },
          },
          () => new Date('2026-12-04T12:00:00.000Z'),
        ),
        indicators: new LearningIndicatorsService(
          {
            read: async ({ from, to, excludeAccountIds, courseIds }) => {
              windows.push({ from: from.toISOString(), to: to.toISOString(), excludeAccountIds })
              scopes.push(courseIds)
              return indicators(from, to)
            },
          },
          () => new Date('2026-12-04T12:00:00.000Z'),
        ),
        scope: new TeachingScope({
          coursesOf: async (id) =>
            id === PROFESSOR
              ? [
                  {
                    courseId: KNOWN_COURSE,
                    title: 'Vilão',
                    audience: 'adult',
                    status: 'published',
                    roles: ['revisor'],
                  },
                ]
              : [],
        }),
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
  return { call, repository, windows, scopes, pedagogicalReads }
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

  test('os indicadores de aprendizagem: a equipe lê com período; período errado é 400', async () => {
    const { call, windows } = app()
    const ok = await call('GET', '/members/admin/indicators/learning', team('staff'))
    expect(ok.status).toBe(200)
    expect(
      ((await ok.json()) as { parentActivation: { rate: number } }).parentActivation.rate,
    ).toBe(0.6)
    expect(windows[0]).toEqual({
      from: '2026-11-04T12:00:00.000Z',
      to: '2026-12-04T12:00:00.000Z',
      excludeAccountIds: [],
    })
    const chosen = await call(
      'GET',
      '/members/admin/indicators/learning?from=2026-10-01T03:00:00.000Z&to=2026-11-01T03:00:00.000Z',
      team('staff'),
    )
    expect(chosen.status).toBe(200)
    expect(windows[1]?.from).toBe('2026-10-01T03:00:00.000Z')
    const backwards = await call(
      'GET',
      '/members/admin/indicators/learning?from=2026-11-01T03:00:00.000Z&to=2026-10-01T03:00:00.000Z',
      team('staff'),
    )
    expect(backwards.status).toBe(400)
    const tooLong = await call(
      'GET',
      '/members/admin/indicators/learning?from=2024-01-01T03:00:00.000Z&to=2026-01-01T03:00:00.000Z',
      team('staff'),
    )
    expect(tooLong.status).toBe(400)
    const testAccount = randomUUID()
    const excluded = await call(
      'GET',
      `/members/admin/indicators/learning?excludeAccountIds=${testAccount},${testAccount.toUpperCase()}`,
      team('staff'),
    )
    expect(excluded.status).toBe(200)
    expect(windows.at(-1)?.excludeAccountIds).toEqual([testAccount])
    expect(
      (
        await call(
          'GET',
          '/members/admin/indicators/learning?excludeAccountIds=nao-e-conta',
          team('staff'),
        )
      ).status,
    ).toBe(400)
    expect((await call('GET', '/members/admin/indicators/learning', team('user'))).status).toBe(403)
  })

  test('o professor: só as aulas, a Saúde e os indicadores dos cursos dele, e "Meus cursos"', async () => {
    const { call, repository, scopes, windows } = app()
    const professor = team('professor', { 'x-auth-user-id': PROFESSOR })
    const mineLesson = randomUUID()
    const otherLesson = randomUUID()
    repository.lessonList.push(
      {
        lessonId: mineLesson,
        lessonTitle: 'Minha',
        courseId: KNOWN_COURSE,
        courseTitle: 'Vilão',
        audience: 'adult',
      },
      {
        lessonId: otherLesson,
        lessonTitle: 'Outra',
        courseId: randomUUID(),
        courseTitle: 'Chave',
        audience: 'adult',
      },
    )
    for (const lessonId of [mineLesson, otherLesson])
      repository.questionList.push({
        lessonId,
        messageId: randomUUID(),
        conversationId: randomUUID(),
        sectionTitle: 'Parte',
        body: 'Por quê?',
        videoSecond: 30,
        createdAt: new Date().toISOString(),
        answered: false,
        groupId: null,
      })
    const lessons = await call('GET', '/members/admin/lesson-questions/lessons', professor)
    expect(
      ((await lessons.json()) as { lessons: { lessonId: string }[] }).lessons.map(
        (l) => l.lessonId,
      ),
    ).toEqual([mineLesson])
    expect(
      (await call('GET', `/members/admin/lesson-questions/lessons/${otherLesson}`, professor))
        .status,
    ).toBe(403)
    expect(
      (
        await call('POST', '/members/admin/lesson-question-groups', professor, {
          lessonId: otherLesson,
          subject: 'Fora do meu curso',
          messageIds: [randomUUID()],
        })
      ).status,
    ).toBe(403)
    expect(
      (await call('GET', `/members/admin/course-health/${KNOWN_COURSE}`, professor)).status,
    ).toBe(200)
    expect(
      (await call('GET', `/members/admin/course-health/${randomUUID()}`, professor)).status,
    ).toBe(403)
    // A lista de contas a tirar não é do professor: o Members a ignora na leitura dele.
    expect(
      (
        await call(
          'GET',
          `/members/admin/indicators/learning?excludeAccountIds=${randomUUID()}`,
          professor,
        )
      ).status,
    ).toBe(200)
    expect(scopes.at(-1)).toEqual([KNOWN_COURSE])
    expect(windows.at(-1)?.excludeAccountIds).toEqual([])
    await call('GET', '/members/admin/indicators/learning', team('staff'))
    expect(scopes.at(-1)).toBeNull()
    const mine = await call('GET', '/members/admin/teaching/courses', professor)
    expect(
      ((await mine.json()) as { courses: { courseId: string }[] }).courses.map((c) => c.courseId),
    ).toEqual([KNOWN_COURSE])
    expect((await call('GET', '/members/admin/teaching/courses', team('customer'))).status).toBe(
      403,
    )
  })
})

test('indicadores pedagógicos requalificam o escopo editorial e recusam filtros de pessoa', async () => {
  const { call, pedagogicalReads } = app(),
    path = '/members/admin/indicators/pedagogical?from=2026-12-01&to=2026-12-03',
    excluded = randomUUID()
  expect((await call('GET', path, team('customer'))).status).toBe(403)
  expect((await call('GET', path, team('staff', { 'x-internal-token': 'outro' }))).status).toBe(401)
  expect((await call('GET', `${path}&profileId=${randomUUID()}`, team('staff'))).status).toBe(400)
  expect((await call('GET', `${path}&to=2027-01-01`, team('staff'))).status).toBe(400)
  expect(
    (
      await call(
        'GET',
        `${path}&excludeAccountIds=${excluded}`,
        team('professor', { 'x-auth-user-id': PROFESSOR }),
      )
    ).status,
  ).toBe(200)
  expect(pedagogicalReads.at(-1)).toEqual({ courseIds: [KNOWN_COURSE], excluded: [] })
  expect((await call('GET', `${path}&excludeAccountIds=${excluded}`, team('staff'))).status).toBe(
    200,
  )
  expect(pedagogicalReads.at(-1)).toEqual({ courseIds: null, excluded: [excluded] })
  expect(
    (
      await call(
        'GET',
        '/members/admin/indicators/pedagogical/contents?q=teste',
        team('professor', { 'x-auth-user-id': PROFESSOR }),
      )
    ).status,
  ).toBe(200)
  expect(pedagogicalReads.at(-1)?.courseIds).toEqual([KNOWN_COURSE])
})
