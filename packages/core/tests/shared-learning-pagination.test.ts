import { expect, test } from 'bun:test'
import {
  type SharedLearningSessionCursor,
  SharedLearningSessionCursorSchema,
  SharedLearningSessionListSchema,
  SharedLearningSessionPageQuerySchema,
} from '../src/activity-attempts'

const cursor: SharedLearningSessionCursor = {
  kind: 'guardian_sessions',
  profileId: '89000000-0000-4000-8000-000000000001',
  createdAt: '2026-12-05T12:00:00.123456Z',
  id: '89000000-0000-4000-8000-000000000002',
}
test('89: cursor preserva UTC6 e consulta permanece limitada/estrita', () => {
  expect(SharedLearningSessionCursorSchema.parse(cursor)).toEqual(cursor)
  expect(
    SharedLearningSessionCursorSchema.safeParse({
      ...cursor,
      createdAt: '2026-12-05T12:00:00.123Z',
    }).success,
  ).toBe(false)
  expect(
    SharedLearningSessionCursorSchema.safeParse({ ...cursor, kind: 'libraries' }).success,
  ).toBe(false)
  expect(SharedLearningSessionPageQuerySchema.parse({})).toEqual({ limit: 20 })
  for (const input of [
    { limit: 21 },
    { limit: 0 },
    { limit: 1, profileId: cursor.profileId },
    { after: 'x'.repeat(601) },
  ])
    expect(SharedLearningSessionPageQuerySchema.safeParse(input).success).toBe(false)
})
test('89: página vazia com continuação é distinta de fim e arrays legados não são página', () => {
  expect(
    SharedLearningSessionListSchema.parse({ sessions: [], nextCursor: cursor, hasMore: true })
      .hasMore,
  ).toBe(true)
  expect(
    SharedLearningSessionListSchema.safeParse({ sessions: [], nextCursor: null, hasMore: true })
      .success,
  ).toBe(false)
  expect(SharedLearningSessionListSchema.safeParse([]).success).toBe(false)
})
