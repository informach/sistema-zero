import { expect, test } from 'bun:test'
import { CreatorJourneyViewSchema, projectCreatorJourney } from '../src/journey'
import {
  creatorCatalogFixture,
  creatorCurriculumFixture,
  creatorPostCompletions,
} from './fixtures/creator-curriculum'

test('contrato público conserva projeções reais de entrada, conclusão, pausa e catálogo indisponível', () => {
  const curriculum = creatorCurriculumFixture()
  for (const input of [
    { curriculum, completedCourseIds: [] },
    { curriculum, completedCourseIds: creatorPostCompletions(curriculum, 0) },
    { curriculum, completedCourseIds: [], paused: true },
    {
      curriculum,
      completedCourseIds: [],
      catalog: creatorCatalogFixture(curriculum).map((course) => ({
        ...course,
        title: `  ${'Curso '.repeat(34)}  `,
      })),
      audience: 'kids' as const,
    },
    {
      curriculum,
      completedCourseIds: [],
      catalog: creatorCatalogFixture(curriculum).filter((c) => c.audience === 'adult'),
      audience: 'kids' as const,
    },
  ]) {
    const view = projectCreatorJourney(input)
    expect(CreatorJourneyViewSchema.parse(JSON.parse(JSON.stringify(view)))).toEqual(view)
  }
})
test('contrato de projeção não aceita prova, fonte ou payload editorial dentro do retrato', () => {
  const view = projectCreatorJourney({
    curriculum: creatorCurriculumFixture(),
    completedCourseIds: [],
  })
  expect(
    CreatorJourneyViewSchema.safeParse({ ...view, actor: { userId: 'private' } }).success,
  ).toBe(false)
  expect(
    CreatorJourneyViewSchema.safeParse({
      ...view,
      masteries: view.masteries.map((m) => ({
        ...m,
        levels: m.levels.map((l) => ({ ...l, reviewerId: 'private' })),
      })),
    }).success,
  ).toBe(false)
  expect(
    CreatorJourneyViewSchema.safeParse({
      ...view,
      stages: view.stages.map((s) => ({ ...s, base2d: { ...s.base2d, blocks: [] } })),
    }).success,
  ).toBe(false)
})
