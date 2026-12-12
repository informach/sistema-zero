import { expect, test } from 'bun:test'
import { isStagingPublicationEnvironment as allowsActivityAuthorApproval } from '../../src/domain/shared/staging-publication-environment'

test('aprovação pelo autor é exclusiva do ambiente Railway de staging identificado', () => {
  expect(
    allowsActivityAuthorApproval({ id: 'f634cff6-aafb-4804-8b69-172fad4e946e', name: 'staging' }),
  ).toBe(true)
  expect(allowsActivityAuthorApproval({ id: 'production', name: 'production' })).toBe(false)
  expect(allowsActivityAuthorApproval({ id: 'production', name: 'staging' })).toBe(false)
  expect(
    allowsActivityAuthorApproval({
      id: 'f634cff6-aafb-4804-8b69-172fad4e946e',
      name: 'production',
    }),
  ).toBe(false)
  expect(allowsActivityAuthorApproval({ id: 'f634cff6-aafb-4804-8b69-172fad4e946e' })).toBe(false)
  expect(allowsActivityAuthorApproval({ name: 'staging' })).toBe(false)
  expect(allowsActivityAuthorApproval({})).toBe(false)
})
