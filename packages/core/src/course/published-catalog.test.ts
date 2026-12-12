import { expect, test } from 'bun:test'
import { PublishedCourseCatalogSchema } from './published-catalog'

const metadata = {
  courseId: '11111111-1111-4111-8111-111111111111',
  courseSlug: 'curso',
  title: 'Curso',
  subtitle: null,
  coverImageUrl: null,
  audience: 'adult',
  level: 'iniciante',
  track: '2d',
  salesPageUrl: null,
  salesOfferRef: null,
  description: null,
  createdAt: '2026-12-01T00:00:00.000Z',
}
test('o contrato publicado conserva a descrição e recusa dados pessoais ou concessões', () => {
  expect(PublishedCourseCatalogSchema.parse({ courses: [metadata] }).courses[0]?.courseId).toBe(
    metadata.courseId,
  )
  for (const extra of [
    { hasAccess: true },
    { milestones: { completed: true, showcased: true } },
    { accessReason: 'staff' },
    { progress: { completedLessons: 4 } },
  ])
    expect(
      PublishedCourseCatalogSchema.safeParse({ courses: [{ ...metadata, ...extra }] }).success,
    ).toBe(false)
})

test('o catálogo não aceita duas descrições para o mesmo id físico', () => {
  expect(
    PublishedCourseCatalogSchema.safeParse({
      courses: [metadata, { ...metadata, title: 'Outro título' }],
    }).success,
  ).toBe(false)
})
