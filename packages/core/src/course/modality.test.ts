import { describe, expect, test } from 'bun:test'
import {
  cohortCourseSource,
  LIVE_COHORT_ELIGIBLE_KEY,
  recordedCourseLiveCohortEligible,
} from './modality'

describe('curso gravado usado em turma ao vivo', () => {
  test('só o gravado com a marcação verdadeira é elegível', () => {
    expect(
      recordedCourseLiveCohortEligible({
        modality: 'recorded',
        metadata: { [LIVE_COHORT_ELIGIBLE_KEY]: true },
      }),
    ).toBe(true)
    expect(recordedCourseLiveCohortEligible({ modality: 'recorded', metadata: null })).toBe(false)
    expect(
      recordedCourseLiveCohortEligible({
        modality: 'recorded',
        metadata: { [LIVE_COHORT_ELIGIBLE_KEY]: 'true' },
      }),
    ).toBe(false)
    expect(
      recordedCourseLiveCohortEligible({
        modality: 'live',
        metadata: { [LIVE_COHORT_ELIGIBLE_KEY]: true },
      }),
    ).toBe(false)
  })

  test('a turma sai do curso ao vivo ou do gravado marcado', () => {
    expect(cohortCourseSource({ modality: 'live' })).toBe('live')
    expect(
      cohortCourseSource({ modality: 'recorded', metadata: { [LIVE_COHORT_ELIGIBLE_KEY]: true } }),
    ).toBe('recorded')
    expect(cohortCourseSource({ modality: 'recorded', metadata: {} })).toBeNull()
  })
})
