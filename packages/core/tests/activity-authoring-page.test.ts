import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityAuthoringCursorSchema,
  ActivityAuthoringLibrariesPageSchema,
  ActivityAuthoringQuerySchema,
  activityAuthoringCursor,
  parseActivityAuthoringQuery,
} from '../src/activity-library'
import { ValidationError } from '../src/errors'

test('authoring query/cursor retain exact microseconds and bind kind/library', () => {
  const id = randomUUID(),
    libraryId = randomUUID(),
    cursor = { kind: 'activities', libraryId, id, createdAt: '2026-12-04T12:00:00.123456Z' }
  expect(ActivityAuthoringCursorSchema.parse(cursor).createdAt).toBe(cursor.createdAt)
  expect(
    ActivityAuthoringCursorSchema.safeParse({ ...cursor, createdAt: '2026-12-04T12:00:00.123Z' })
      .success,
  ).toBe(false)
  const query = ActivityAuthoringQuerySchema.parse({ after: JSON.stringify(cursor) })
  expect(query.limit).toBe(20)
  expect(activityAuthoringCursor(query, 'activities', libraryId)?.id).toBe(id)
  expect(() => activityAuthoringCursor(query, 'activities', randomUUID())).toThrow()
  expect(() => activityAuthoringCursor(query, 'materials')).toThrow()
  expect(ActivityAuthoringQuerySchema.safeParse({ limit: 21 }).success).toBe(false)
  expect(ActivityAuthoringQuerySchema.safeParse({ limit: 0 }).success).toBe(false)
  expect(ActivityAuthoringQuerySchema.safeParse({ role: 'admin' }).success).toBe(false)
  expect(() => parseActivityAuthoringQuery({ limit: 21 })).toThrow(ValidationError)
})
test('authoring pages distinguish continuation from final empty and reject legacy arrays', () => {
  const cursor = {
    kind: 'libraries',
    libraryId: null,
    id: randomUUID(),
    createdAt: '2026-12-04T12:00:00.123456Z',
  }
  expect(
    ActivityAuthoringLibrariesPageSchema.parse({ items: [], hasMore: true, nextCursor: cursor })
      .hasMore,
  ).toBe(true)
  expect(ActivityAuthoringLibrariesPageSchema.safeParse([]).success).toBe(false)
  expect(
    ActivityAuthoringLibrariesPageSchema.safeParse({ items: [], hasMore: true, nextCursor: null })
      .success,
  ).toBe(false)
  expect(
    ActivityAuthoringLibrariesPageSchema.safeParse({
      items: [],
      hasMore: true,
      nextCursor: { ...cursor, kind: 'materials' },
    }).success,
  ).toBe(false)
})
