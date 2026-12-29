import { expect, test } from 'bun:test'
import { familyAdmissionGuidance } from '../src/app/(app)/minha-familia/criancas/nova/family-admission-guidance'

test('vaga e fonte permitem nova escolha; regularização não é apresentada como falta de vaga', () => {
  for (const code of [
    'PROFILE_CAPACITY_FULL',
    'PROFILE_SOURCE_UNAVAILABLE',
    'PROFILE_RESERVATION_CONFLICT',
  ])
    expect(familyAdmissionGuidance(code).canChooseSource).toBe(true)
  for (const code of [
    'RESPONSIBILITY_REQUIRED',
    'AGE_REGULARIZATION_REQUIRED',
    'PROFILE_CUSTODY_CHANGED',
    'LEARNER_PROFILE_CONFLICT',
    'UNKNOWN',
  ])
    expect(familyAdmissionGuidance(code).canChooseSource).toBe(false)
  expect(familyAdmissionGuidance('AGE_REGULARIZATION_REQUIRED').message).toContain(
    'declaração de idade',
  )
  expect(familyAdmissionGuidance('RESPONSIBILITY_REQUIRED').message).toContain('responsabilidade')
})
