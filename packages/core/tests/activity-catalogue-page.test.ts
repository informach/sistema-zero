import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityCatalogueCursorSchema,
  ActivityCatalogueQuerySchema,
  LearnerLibraryPageSchema,
} from '../src/activity-attempts'

test('catalogue cursor preserves PG microseconds and resource scope', () => {
  const cursor = {
    kind: 'activities',
    libraryId: randomUUID(),
    id: randomUUID(),
    createdAt: '2026-12-04T12:00:00.123456Z',
  }
  expect(ActivityCatalogueCursorSchema.parse(cursor).createdAt).toBe(cursor.createdAt)
  expect(
    ActivityCatalogueCursorSchema.safeParse({ ...cursor, createdAt: '2026-12-04T12:00:00.123Z' })
      .success,
  ).toBe(false)
  expect(ActivityCatalogueCursorSchema.safeParse({ ...cursor, kind: 'libraries' }).success).toBe(
    false,
  )
})
test('empty filtered page may have more candidates; navigation is bounded per page', () => {
  const cursor = {
    kind: 'libraries',
    libraryId: null,
    id: randomUUID(),
    createdAt: '2026-12-04T12:00:00.000001Z',
  }
  expect(
    LearnerLibraryPageSchema.parse({ items: [], hasMore: true, nextCursor: cursor }).hasMore,
  ).toBe(true)
  expect(
    LearnerLibraryPageSchema.safeParse({ items: [], hasMore: true, nextCursor: null }).success,
  ).toBe(false)
  expect(ActivityCatalogueQuerySchema.parse({ limit: '20' }).limit).toBe(20)
  expect(ActivityCatalogueQuerySchema.safeParse({ limit: '21' }).success).toBe(false)
  expect(
    ActivityCatalogueQuerySchema.safeParse({ actor: { accountId: randomUUID() } }).success,
  ).toBe(false)
})
