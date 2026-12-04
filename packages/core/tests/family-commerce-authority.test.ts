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

test('crédito do curso atesta a família ativa e os adultos atuais, sem repetição nem excesso', () => {
  const accountId = randomUUID(),
    familyId = randomUUID(),
    partnerId = randomUUID()
  const request: FamilyCommerceAuthorityRequest = { op: 'course_credit_scope', accountId, familyId }
  expect(FamilyCommerceAuthorityRequestSchema.parse(request)).toEqual(request)
  expect(
    FamilyCommerceAuthorityRequestSchema.safeParse({ ...request, profileIds: [] }).success,
  ).toBe(false)
  const value: FamilyCommerceAuthorityResult = {
    op: 'course_credit_scope',
    accountId,
    familyId,
    checkedAt: '2026-12-02T12:00:00.000Z',
    validUntil: '2026-12-02T12:00:02.000Z',
    family: {
      familyVersion: 3,
      principalAccountId: accountId,
      adultAccountIds: [accountId, partnerId],
    },
  }
  expect(FamilyCommerceAuthorityResultSchema.parse(value)).toEqual(value)
  expect(FamilyCommerceAuthorityResultSchema.parse({ ...value, family: null })).toMatchObject({
    family: null,
  })
  for (const adultAccountIds of [[], [accountId, accountId], [accountId, partnerId, randomUUID()]])
    expect(
      FamilyCommerceAuthorityResultSchema.safeParse({
        ...value,
        family: { ...value.family, adultAccountIds },
      }).success,
    ).toBe(false)
  expect(
    FamilyCommerceAuthorityResultSchema.safeParse({
      ...value,
      validUntil: '2026-12-02T12:00:02.001Z',
    }).success,
  ).toBe(false)
})
