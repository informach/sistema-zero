import { expect, test } from 'bun:test'
import { ActivityCataloguePageSchema, GuardianCataloguePageSchema } from '../src/activity-attempts'

const libraryId = '00000000-0000-4000-8000-000000000001'
const item = {
  activityId: '00000000-0000-4000-8000-000000000002',
  revisionId: '00000000-0000-4000-8000-000000000003',
  number: 1,
  title: 'Atividade',
  publishedAt: '2026-12-01T10:00:00.000Z',
  variants: [],
  levels: { from: 1, to: 1 },
}
const page = <T>(items: T[]) => ({ items, hasMore: false, nextCursor: null })

test('biblioteca do responsável: incluída ou avulsa, opcional', () => {
  const library = { libraryId, title: 'Matemática', description: '' }
  for (const access of [undefined, 'included', 'standalone'] as const)
    expect(
      GuardianCataloguePageSchema.safeParse({
        kind: 'libraries',
        page: page([{ ...library, ...(access ? { access } : {}) }]),
      }).success,
    ).toBe(true)
  expect(
    GuardianCataloguePageSchema.safeParse({
      kind: 'libraries',
      page: page([{ ...library, access: 'gratis' }]),
    }).success,
  ).toBe(false)
  expect(
    GuardianCataloguePageSchema.safeParse({
      kind: 'activities',
      libraryId,
      access: 'included',
      page: page([item]),
    }).success,
  ).toBe(true)
})

test('atividade do responsável: idade sugerida e andamento da criança, só na visão dele', () => {
  const full = {
    ...item,
    suggestedAges: { from: 7, to: 8 },
    learnerProgress: 'completed',
  }
  expect(
    GuardianCataloguePageSchema.safeParse({ kind: 'activities', libraryId, page: page([full]) })
      .success,
  ).toBe(true)
  // Sem os campos (members anterior) e com a revisão sem idade na ficha.
  expect(
    GuardianCataloguePageSchema.safeParse({
      kind: 'activities',
      libraryId,
      page: page([item, { ...item, suggestedAges: null, learnerProgress: 'not_started' }]),
    }).success,
  ).toBe(true)
  expect(
    GuardianCataloguePageSchema.safeParse({
      kind: 'activities',
      libraryId,
      page: page([{ ...item, learnerProgress: 'feito' }]),
    }).success,
  ).toBe(false)
  // A página da criança continua estrita: nada novo chega à tela dela.
  expect(ActivityCataloguePageSchema.safeParse(page([full])).success).toBe(false)
  expect(ActivityCataloguePageSchema.safeParse(page([item])).success).toBe(true)
})
