import { expect, test } from 'bun:test'
import { ParentCourseProgressSchema } from '@sistemazero/core/family-identity/parent-progress'
import { SessionUnavailableError } from '../src/lib/session-errors'
import type { SessionUser } from '../src/lib/types'
import { createParentCourseProgressRoutes } from '../src/routes/parent-course-progress'

const userId = '11111111-1111-4111-8111-111111111111',
  sessionId = '22222222-2222-4222-8222-222222222222',
  profileId = '33333333-3333-4333-8333-333333333333',
  courseId = '44444444-4444-4444-8444-444444444444',
  lessonId = '55555555-5555-4555-8555-555555555555'
const parent: SessionUser = {
  id: userId,
  email: 'parent@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
  kids: { kind: 'parent', sessionId, authenticatedAt: 1800000000 },
}
const report = ParentCourseProgressSchema.parse({
  profileId,
  courseId,
  title: 'Curso',
  totalLessons: 1,
  completedLessons: 1,
  lastCompletedAt: '2026-12-01T00:00:00Z',
  lastAccess: null,
  lessons: [{ id: lessonId, title: 'Aula', completed: true }],
})
const context = (profile = profileId, course = courseId) => ({
  params: Promise.resolve({ profileId: profile, courseId: course }),
})
const request = (tail = '', sid = sessionId, signal?: AbortSignal) =>
  new Request(
    `https://kids.test/api/parents/children/${profileId}/courses/${courseId}/progress${tail}`,
    { headers: { 'x-sz-session': sid }, signal },
  )
type Gateway = Parameters<typeof createParentCourseProgressRoutes>[1]
function fixture(body: unknown = report, status = 200, user: SessionUser | null = parent) {
  const calls: { path: string; options: Parameters<Gateway>[1] }[] = []
  const route = createParentCourseProgressRoutes(
    { getSession: async () => user },
    async (path, options) => {
      calls.push({ path, options })
      return { status, body }
    },
  )
  return { route, calls }
}
test('relatório transporta somente rota parental e conserva perfil/curso qualificados sem conteúdo privado', async () => {
  const ctx = fixture(),
    res = await ctx.route.GET(request(), context())
  expect(res.status).toBe(200)
  expect(res.headers.get('cache-control')).toBe('private, no-store')
  expect(await res.json()).toEqual(report)
  expect(ctx.calls.map((c) => c.path)).toEqual([
    `/members/parents/children/${profileId}/courses/${courseId}/progress`,
  ])
})
test('sessão e documento são conferidos antes da rede; indisponibilidade real da sessão vira503', async () => {
  for (const user of [
    null,
    { ...parent, kids: undefined },
    { ...parent, act: { sub: userId, mode: 'readonly' as const } },
    { ...parent, activeProfile: { accountId: userId } },
  ]) {
    const ctx = fixture(report, 200, user),
      res = await ctx.route.GET(request(), context())
    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(ctx.calls).toHaveLength(0)
  }
  const changed = fixture()
  expect((await changed.route.GET(request('', profileId), context())).status).toBe(409)
  expect(changed.calls).toHaveLength(0)
  const route = createParentCourseProgressRoutes(
    {
      getSession: async () => {
        throw new SessionUnavailableError()
      },
    },
    async () => {
      throw new Error('Não deve chamar')
    },
  )
  expect((await route.GET(request(), context())).status).toBe(503)
})
test('IDs inválidos e query extra são recusados antes de chamar a fonte', async () => {
  const ctx = fixture()
  for (const selected of [context('invalid'), context(profileId, 'invalid')])
    expect((await ctx.route.GET(request(), selected)).status).toBe(400)
  expect((await ctx.route.GET(request('?audience=adult'), context())).status).toBe(400)
  expect(ctx.calls).toHaveLength(0)
})
test('resposta incoerente, de outro alvo ou com conteúdo não vira relatório', async () => {
  for (const body of [
    { ...report, profileId: userId },
    { ...report, courseId: userId },
    { ...report, totalLessons: 2 },
    { ...report, completedLessons: 0 },
    { ...report, lessons: [...report.lessons, ...report.lessons] },
    { ...report, lessons: [{ ...report.lessons[0], blocks: [] }] },
    { ...report, creatorAccountSnapshotId: userId },
  ]) {
    const response = await fixture(body).route.GET(request(), context())
    expect(response.status).toBe(503)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
})
test('classificação pendente, ausência conhecida e falha desconhecida continuam distintas', async () => {
  for (const item of [
    { status: 404, code: 'CONTENT_NOT_FOUND', expected: 404 },
    { status: 404, code: 'COURSE_NOT_FOUND', expected: 404 },
    { status: 404, code: 'NOT_FOUND', expected: 503 },
    { status: 409, code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED', expected: 409 },
    { status: 409, code: 'LEARNING_CONFLICT', expected: 503 },
    { status: 503, code: 'PARENT_AUTHORITY_UNAVAILABLE', expected: 503 },
  ]) {
    const res = await fixture({ error: { code: item.code } }, item.status).route.GET(
      request(),
      context(),
    )
    expect(res.status).toBe(item.expected)
    expect((await res.json()).lessons).toBeUndefined()
  }
})
test('abortar a página descarta progresso tardio sem resposta parcial', async () => {
  const controller = new AbortController(),
    ready = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  const route = createParentCourseProgressRoutes({ getSession: async () => parent }, async () => {
    ready.resolve()
    await release.promise
    return { status: 200, body: report }
  })
  const pending = route.GET(request('', sessionId, controller.signal), context()).then(
    () => null,
    (e) => e,
  )
  await ready.promise
  controller.abort()
  release.resolve()
  expect(await pending).toBeInstanceOf(Error)
})
