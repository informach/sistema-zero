import { expect, test } from 'bun:test'
import {
  FamilyShowcaseCursorSchema,
  FamilyShowcaseQuerySchema,
  FamilyShowcaseViewSchema,
} from '../src/family-membership'

const cursor = {
  viewerId: crypto.randomUUID(),
  rosterHash: 'a'.repeat(64),
  createdAt: '2026-12-05T01:02:03.123456Z',
  threadId: crypto.randomUUID(),
}
test('FAM90: página limitada, cursor UTC6 estrito e sentinela coerente', () => {
  expect(FamilyShowcaseQuerySchema.parse({})).toEqual({ limit: 48 })
  for (const query of [
    { limit: 49 },
    { limit: 0 },
    { limit: 1, viewerId: cursor.viewerId },
    { after: 'x'.repeat(601) },
  ])
    expect(FamilyShowcaseQuerySchema.safeParse(query).success).toBe(false)
  expect(FamilyShowcaseCursorSchema.safeParse(cursor).success).toBe(true)
  expect(
    FamilyShowcaseCursorSchema.safeParse({ ...cursor, createdAt: '2026-12-05T01:02:03.123Z' })
      .success,
  ).toBe(false)
  expect(
    FamilyShowcaseViewSchema.safeParse({ items: [], hasMore: true, nextCursor: cursor }).success,
  ).toBe(true)
  expect(
    FamilyShowcaseViewSchema.safeParse({ items: [], hasMore: true, nextCursor: null }).success,
  ).toBe(false)
  expect(
    FamilyShowcaseViewSchema.safeParse({ items: [], hasMore: false, nextCursor: cursor }).success,
  ).toBe(false)
})

test('Mesa da família, lote 5: playsCount é opcional, inteiro e não negativo', () => {
  const item = {
    threadId: crypto.randomUUID(),
    playId: crypto.randomUUID(),
    title: 'Fuga do Robô',
    coverImageUrl: null,
    createdAt: '2026-12-05T01:02:03.123Z',
    authorKind: 'child' as const,
    authorId: crypto.randomUUID(),
    displayName: 'Ana',
    isViewer: false,
  }
  const page = (extra: object) =>
    FamilyShowcaseViewSchema.safeParse({
      items: [{ ...item, ...extra }],
      hasMore: false,
      nextCursor: null,
    }).success
  // Sem o campo: o Hub de antes continua valendo.
  expect(page({})).toBe(true)
  expect(page({ playsCount: 0 })).toBe(true)
  expect(page({ playsCount: 12 })).toBe(true)
  for (const playsCount of [-1, 1.5, '12', null]) expect(page({ playsCount })).toBe(false)
})
