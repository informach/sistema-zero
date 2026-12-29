import { expect, test } from 'bun:test'
import { AGE_BANDS } from '../age-bands'
import { CreatorToolPoliciesSchema, CreatorToolPolicyUpdateSchema } from './tool-policy'

test('políticas editoriais exigem versão explícita e as sete faixas sem duplicatas', () => {
  const bands = AGE_BANDS.map((band) => ({ band, capabilities: ['studio'], revision: null }))
  expect(CreatorToolPoliciesSchema.safeParse({ bands }).success).toBe(true)
  expect(CreatorToolPoliciesSchema.safeParse({ bands: bands.slice(1) }).success).toBe(false)
  expect(
    CreatorToolPoliciesSchema.safeParse({ bands: [...bands.slice(1), bands[1]] }).success,
  ).toBe(false)
  expect(CreatorToolPolicyUpdateSchema.safeParse({ capabilities: ['studio'] }).success).toBe(false)
  expect(
    CreatorToolPolicyUpdateSchema.safeParse({ capabilities: ['studio'], expectedRevision: null })
      .success,
  ).toBe(true)
  expect(
    CreatorToolPolicyUpdateSchema.safeParse({ capabilities: ['pensa'], expectedRevision: null })
      .success,
  ).toBe(false)
})
