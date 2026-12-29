import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityLibraryCommercialAnswerSchema,
  ActivityLibraryCommercialQuerySchema,
  activityLibraryCommercialIdentityText,
} from '../src/activity-library'

test('seleção comercial normaliza ordem sem aceitar duplicação, omissão ou associação divergente', () => {
  const a = randomUUID(),
    b = randomUUID(),
    query = ActivityLibraryCommercialQuerySchema.parse({ by: 'id', values: [b, a] }),
    answer = {
      request: query,
      entries: query.values.map((lookupKey) => ({ lookupKey, library: null, sellable: false })),
      checkedAt: '2027-01-10T15:00:00.000Z',
      validUntil: '2027-01-10T15:00:02.000Z',
    }
  expect(query.values).toEqual([a, b].sort())
  expect(ActivityLibraryCommercialQuerySchema.safeParse({ by: 'id', values: [a, a] }).success).toBe(
    false,
  )
  expect(ActivityLibraryCommercialAnswerSchema.safeParse(answer).success).toBe(true)
  expect(
    ActivityLibraryCommercialAnswerSchema.safeParse({ ...answer, entries: answer.entries.slice(1) })
      .success,
  ).toBe(false)
  expect(
    ActivityLibraryCommercialAnswerSchema.safeParse({
      ...answer,
      entries: answer.entries.toReversed(),
    }).success,
  ).toBe(false)
  expect(
    ActivityLibraryCommercialAnswerSchema.safeParse({
      ...answer,
      entries: answer.entries.map((entry) => ({ ...entry, sellable: true })),
    }).success,
  ).toBe(false)
  expect(
    ActivityLibraryCommercialAnswerSchema.safeParse({
      ...answer,
      validUntil: '2027-01-10T15:00:02.001Z',
    }).success,
  ).toBe(false)
  expect(Object.isFrozen(query.values)).toBe(true)
})
test('texto da identidade é estável e não deriva assunto, acervo, vendabilidade ou preço', () => {
  const libraryId = randomUUID(),
    identity = { libraryId, slug: 'biblia', title: 'Bíblia', metadataVersion: 3 }
  expect(activityLibraryCommercialIdentityText(identity)).toBe(JSON.stringify(identity))
  expect(
    ActivityLibraryCommercialQuerySchema.safeParse({ by: 'slug', values: ['matematica', 'biblia'] })
      .success,
  ).toBe(true)
  expect(
    ActivityLibraryCommercialQuerySchema.safeParse({
      by: 'id',
      values: Array.from({ length: 101 }, () => randomUUID()),
    }).success,
  ).toBe(false)
})
