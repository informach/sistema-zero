import { describe, expect, test } from 'bun:test'
import { indicatorCount, LEARNING_INDICATORS_FLOOR, learningIndicatorsSchema } from './index'

const base = {
  window: { from: '2026-11-04T03:00:00.000Z', to: '2026-12-04T03:00:00.000Z' },
  scope: 'tudo',
  parentActivation: { newParents: null, activated: null, rate: null },
  weeklyUsage: [{ weekStart: '2026-11-30', activeChildren: null, minutes: null }],
  bandCounts: [],
  activitySteps: [],
  courseRatings: [],
  biggestDrops: [],
  questionsAsked: 0,
  questionTopics: [],
}

describe('indicadores de aprendizagem', () => {
  test('o piso de 10 pessoas', () => {
    expect(LEARNING_INDICATORS_FLOOR).toBe(10)
    expect(indicatorCount(9)).toBeNull()
    expect(indicatorCount(10)).toBe(10)
  })

  test('a semana exige escopo global e protege pequenos grupos e complementos', () => {
    const accepts = (
      activated: number | null,
      used: number | null,
      subscribed: number | null,
      scope = 'tudo',
    ) =>
      learningIndicatorsSchema.safeParse({
        ...base,
        scope,
        familyTrial: { activated, used, subscribed },
      }).success
    expect(accepts(null, null, null)).toBe(true)
    expect(accepts(20, 10, 0)).toBe(true)
    expect(accepts(20, 10, 0, 'meus_cursos')).toBe(false)
    expect(accepts(9, null, null)).toBe(false)
    expect(accepts(20, 11, null)).toBe(false)
    expect(accepts(20, null, 1)).toBe(false)
    expect(accepts(null, 10, null)).toBe(false)
  })

  test('o contrato é estrito: nada por pessoa entra', () => {
    expect(learningIndicatorsSchema.safeParse(base).success).toBe(true)
    expect(learningIndicatorsSchema.safeParse({ ...base, people: [] }).success).toBe(false)
    expect(
      learningIndicatorsSchema.safeParse({
        ...base,
        parentActivation: { newParents: 20, activated: 12, rate: 1.2 },
      }).success,
    ).toBe(false)
  })
})
