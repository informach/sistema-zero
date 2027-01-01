import { expect, test } from 'bun:test'
import { type CourseSession, courseMatchesRead } from '../../src/domain/course/course-distribution'

const family: CourseSession = { app: 'familia', subjectKind: 'adult_account', schoolStaff: false }
const parents = {
  origin: 'app_specific',
  audience: 'kids',
  learner: 'parents',
  destination: 'familia',
} as const
test('detalhe e aula de responsáveis têm um caminho só na sessão da Família', () => {
  expect(courseMatchesRead(parents, 'adult', family)).toBe(true)
  expect(courseMatchesRead(parents, 'adult', { ...family, subjectKind: 'learner_profile' })).toBe(
    false,
  )
  expect(courseMatchesRead(parents, 'adult', { ...family, app: 'kids' })).toBe(false)
  expect(
    courseMatchesRead({ ...parents, learner: 'child', destination: 'kids' }, undefined, family),
  ).toBe(false)
  expect(
    courseMatchesRead(
      { ...parents, audience: 'adult', learner: 'child', destination: 'escola' },
      'adult',
      family,
    ),
  ).toBe(false)
  expect(
    courseMatchesRead({ ...parents, audience: 'adult', learner: 'child' }, 'adult', family),
  ).toBe(true)
})
