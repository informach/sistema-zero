import { expect, test } from 'bun:test'
import { lessonQuestionCursorFor, lessonQuestionPageQuerySchema } from './index'

const id = '00000000-0000-4000-8000-000000000001'
test('question pages keep exact microseconds and accept the bounded strict query', () => {
  const cursor = lessonQuestionCursorFor(id, {
    messageId: id,
    videoSecond: null,
    createdAt: '2026-12-04T12:00:00.000001Z',
  })
  expect(cursor.createdAt).toBe('2026-12-04T12:00:00.000001Z')
  expect(
    lessonQuestionPageQuerySchema.parse({ after: JSON.stringify(cursor), limit: '500' }),
  ).toEqual({ after: cursor, limit: 500 })
  expect(lessonQuestionPageQuerySchema.parse({})).toEqual({ after: null, limit: 100 })
  for (const bad of [
    { limit: 0 },
    { limit: 501 },
    { after: 'garbage' },
    { after: JSON.stringify({ ...cursor, createdAt: '2026-12-04T12:00:00.000Z' }) },
    { role: 'admin' },
    { accountId: id },
  ])
    expect(lessonQuestionPageQuerySchema.safeParse(bad).success).toBe(false)
})
