import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { ParentCourseProgressSchema } from '@sistemazero/core/family-identity/parent-progress'
import { ContentNotFoundError } from '../../src/domain/course/course.errors'
import { LearningSubjectClassificationRequiredError } from '../../src/domain/learning/learning-subject.errors'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'
import { buildApp } from '../helpers'

const userId = randomUUID(),
  sessionId = randomUUID(),
  profileId = randomUUID(),
  courseId = randomUUID()
const token = 'guardian-report-private-token'
const headers: Record<string, string> = {
  'x-internal-token': token,
  'x-auth-user-id': userId,
  'x-auth-user-status': 'active',
  'x-auth-kids-context': 'parent',
  'x-auth-kids-session-id': sessionId,
}
const report = ParentCourseProgressSchema.parse({
  profileId,
  courseId,
  title: 'Curso sintético',
  totalLessons: 0,
  completedLessons: 0,
  lastCompletedAt: null,
  lastAccess: null,
  lessons: [],
})
function fixture(problem?: Error) {
  const calls: unknown[] = []
  const ctx = buildApp({
    internalToken: token,
    guardianProgress: {
      internalToken: token,
      service: {
        async execute(actor, profile, course) {
          calls.push({ actor, profile, course })
          if (problem) throw problem
          return report
        },
      },
    },
  })
  const read = (
    inputHeaders: Record<string, string> = headers,
    tail = '',
    target: string = profileId,
  ) =>
    ctx.app.handle(
      new Request(
        `http://members.test/members/parents/children/${target}/courses/${courseId}/progress${tail}`,
        { headers: inputHeaders },
      ),
    )
  return { read, calls }
}
test('servidor composto monta relatório parental com SID próprio, alvo exato e resposta privada sem matrícula', async () => {
  const ctx = fixture(),
    response = await ctx.read()
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual(report)
  expect(ctx.calls).toEqual([
    { actor: { userId, sessionId }, profile: profileId, course: courseId },
  ])
})
test('origem, sessão infantil, conta híbrida, suporte e SID inválido não chegam ao relatório', async () => {
  const variations: readonly Record<string, string>[] = [
    { 'x-internal-token': '' },
    { 'x-internal-token': 'wrong' },
    { 'x-auth-kids-context': 'student' },
    { 'x-auth-kids-context': '' },
    { 'x-auth-account-id': randomUUID() },
    { 'x-auth-impersonator-id': randomUUID() },
    { 'x-auth-kids-session-id': '' },
    { 'x-auth-kids-session-id': 'invalid' },
  ]
  for (const patch of variations) {
    const ctx = fixture(),
      response = await ctx.read({ ...headers, ...patch })
    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(ctx.calls).toHaveLength(0)
  }
})
test('parâmetro/query inválidos não são convertidos em sujeito ou licença de conteúdo', async () => {
  const ctx = fixture()
  expect((await ctx.read(headers, '', 'invalid')).status).toBe(400)
  expect((await ctx.read(headers, '?audience=adult')).status).toBe(400)
  expect(ctx.calls).toHaveLength(0)
})
test('ausência autorizada, histórico pendente e indisponibilidade mantêm códigos distintos sem números inventados', async () => {
  for (const scenario of [
    { cause: new ContentNotFoundError(), status: 404, code: 'CONTENT_NOT_FOUND' },
    {
      cause: new LearningSubjectClassificationRequiredError(),
      status: 409,
      code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED',
    },
    {
      cause: new ParentAuthorityUnavailableError(),
      status: 503,
      code: 'PARENT_AUTHORITY_UNAVAILABLE',
    },
  ]) {
    const response = await fixture(scenario.cause).read()
    expect(response.status).toBe(scenario.status)
    const body = await response.json()
    expect(body.error.code).toBe(scenario.code)
    expect(body.lessons).toBeUndefined()
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
})
test('dependência de relatório ausente continua503 privado em vez de fonte vazia ou404', async () => {
  const ctx = buildApp({ internalToken: token })
  const response = await ctx.app.handle(
    new Request(
      `http://members.test/members/parents/children/${profileId}/courses/${courseId}/progress`,
      { headers },
    ),
  )
  expect(response.status).toBe(503)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
})
