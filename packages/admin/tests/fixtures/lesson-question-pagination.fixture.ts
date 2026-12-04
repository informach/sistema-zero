import { expect, mock, test } from 'bun:test'
import type { LessonQuestionDetail } from '@sistemazero/core/lesson-questions'
import type { CallOpts } from '../../src/server/gateway'

mock.module('server-only', () => ({}))
const id = '00000000-0000-4000-8000-000000000001',
  cursor = {
    lessonId: id,
    videoSecond: null,
    createdAt: '2026-12-04T12:00:00.000001Z',
    messageId: id,
  },
  detail: LessonQuestionDetail = {
    lesson: {
      lessonId: id,
      lessonTitle: 'Lesson',
      courseId: id,
      courseTitle: 'Course',
      audience: 'adult',
      total: 505,
      open: 5,
      oldestOpenAt: null,
    },
    questions: [],
    groups: [],
    nextCursor: cursor,
  },
  calls: Array<{ path: string; options: CallOpts }> = []
let body: unknown = detail
mock.module('../../src/server/gateway', () => ({
  gatewayFetch: async (path: string, options: CallOpts = {}) => {
    calls.push({ path, options })
    return { status: 200, body }
  },
}))
const { getLessonQuestions } = await import('../../src/server/lesson-questions')
const { GET } = await import('../../src/app/api/lesson-questions/lessons/[id]/route')

test('real route carries exact PG microseconds through the private BFF transport', async () => {
  const params = new URLSearchParams({ limit: '500', after: JSON.stringify(cursor) }),
    response = await GET(
      new Request(`https://admin.test/api/lesson-questions/lessons/${id}?${params}`),
      { params: Promise.resolve({ id }) },
    )
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls.at(-1)).toEqual({
    path: `/members/admin/lesson-questions/lessons/${id}`,
    options: { query: { limit: '500', after: JSON.stringify(cursor) } },
  })
  expect(await response.json()).toEqual(detail)
})
test('invalid/extra/repeated page inputs never reach upstream', async () => {
  const before = calls.length
  expect((await getLessonQuestions(id, { after: 'not-json' })).status).toBe(400)
  expect((await getLessonQuestions(id, { limit: 501 })).status).toBe(400)
  expect((await getLessonQuestions(id, { role: 'admin' })).status).toBe(400)
  const response = await GET(
    new Request(`https://admin.test/api/lesson-questions/lessons/${id}?limit=100&limit=500`),
    { params: Promise.resolve({ id }) },
  )
  expect(response.status).toBe(400)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toHaveLength(before)
})
test('missing nextCursor cannot masquerade as a complete page', async () => {
  const { nextCursor: _removed, ...legacy } = detail
  body = legacy
  expect((await getLessonQuestions(id)).status).toBe(502)
})
