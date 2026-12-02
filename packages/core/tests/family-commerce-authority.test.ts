import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type FamilyCommerceAuthorityRequest,
  FamilyCommerceAuthorityRequestSchema,
  type FamilyCommerceAuthorityResult,
  FamilyCommerceAuthorityResultSchema,
} from '../src/family-identity'

test('seleção comercial atesta a conta, a família e exatamente os perfis pedidos', () => {
  const accountId = randomUUID(),
    familyId = randomUUID(),
    profileId = randomUUID()
  const request: FamilyCommerceAuthorityRequest = {
    op: 'selection_scope',
    accountId,
    familyId,
    profileIds: [profileId],
  }
  expect(FamilyCommerceAuthorityRequestSchema.parse(request)).toEqual(request)
  expect(
    FamilyCommerceAuthorityRequestSchema.safeParse({
      ...request,
      profileIds: [profileId, profileId],
    }).success,
  ).toBe(false)
  expect(
    FamilyCommerceAuthorityResultSchema.parse({
      op: 'selection_scope',
      accountId,
      familyId,
      profileIds: [profileId],
      allowed: true,
      checkedAt: '2026-12-02T12:00:00.000Z',
      validUntil: '2026-12-02T12:00:02.000Z',
    }),
  ).toMatchObject({ allowed: true, accountId, familyId, profileIds: [profileId] })
})

test('família comercial contém os fatos completos e uma janela curta, nunca estendida', () => {
  const accountId = randomUUID(),
    familyId = randomUUID()
  const value: FamilyCommerceAuthorityResult = {
    op: 'checkout_scope',
    accountId,
    checkedAt: '2026-12-02T12:00:00.000Z',
    validUntil: '2026-12-02T12:00:02.000Z',
    family: { familyId, familyVersion: 1, legacyAccountIds: [accountId], profileIds: [] },
  }
  expect(FamilyCommerceAuthorityResultSchema.parse(value)).toEqual(value)
  expect(
    FamilyCommerceAuthorityResultSchema.safeParse({
      ...value,
      validUntil: '2026-12-02T12:00:02.001Z',
    }).success,
  ).toBe(false)
  expect(
    FamilyCommerceAuthorityResultSchema.safeParse({
      ...value,
      family: { ...value.family, legacyAccountIds: [accountId, accountId] },
    }).success,
  ).toBe(false)
})
