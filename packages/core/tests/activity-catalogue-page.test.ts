import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityCatalogueCursorSchema,
  ActivityCatalogueQuerySchema,
  ActivityLibraryItemsQuerySchema,
  activityBandFilterOf,
  GuardianCatalogueQuerySchema,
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

test('as atividades de uma biblioteca vêm até 100 por vez; sem pedir, continuam 20', () => {
  expect(ActivityLibraryItemsQuerySchema.parse({}).limit).toBe(20)
  expect(ActivityLibraryItemsQuerySchema.parse({ limit: '100' }).limit).toBe(100)
  expect(ActivityLibraryItemsQuerySchema.safeParse({ limit: '101' }).success).toBe(false)
  expect(ActivityLibraryItemsQuerySchema.safeParse({ limit: '5', actor: 'x' }).success).toBe(false)
})

test('o filtro pela faixa (U2): faixa e modo juntos, só dentro de uma biblioteca', () => {
  const libraryId = randomUUID()
  const ok = GuardianCatalogueQuerySchema.parse({
    libraryId,
    band: 'explorador',
    bandMode: 'faixa',
  })
  expect(activityBandFilterOf(ok)).toEqual({ band: 'explorador', mode: 'faixa' })
  expect(activityBandFilterOf(GuardianCatalogueQuerySchema.parse({ libraryId }))).toBeNull()
  for (const query of [
    { libraryId, band: 'explorador' },
    { libraryId, bandMode: 'desafio' },
    { band: 'explorador', bandMode: 'faixa' },
    { libraryId, band: 'adulto', bandMode: 'faixa' },
    { libraryId, band: 'explorador', bandMode: 'todas' },
  ])
    expect(GuardianCatalogueQuerySchema.safeParse(query).success).toBe(false)
})
