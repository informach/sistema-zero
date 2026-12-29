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

// Mesa da família, lote 6: a cobrança vista por qualquer adulto atual da família.
test('a cobrança da família lista os adultos atuais com o primeiro nome e quem pode cobrar', () => {
  const accountId = randomUUID(),
    familyId = randomUUID(),
    partnerId = randomUUID()
  const request: FamilyCommerceAuthorityRequest = { op: 'billing_view_scope', accountId }
  expect(FamilyCommerceAuthorityRequestSchema.parse(request)).toEqual(request)
  expect(FamilyCommerceAuthorityRequestSchema.parse({ ...request, familyId })).toMatchObject({
    familyId,
  })
  expect(
    FamilyCommerceAuthorityRequestSchema.safeParse({ ...request, permission: 'manage_billing' })
      .success,
  ).toBe(false)
  // A sessão regular (opcional): só uuid.
  const regularSessionId = randomUUID()
  expect(
    FamilyCommerceAuthorityRequestSchema.parse({ ...request, regularSessionId }),
  ).toMatchObject({ regularSessionId })
  expect(
    FamilyCommerceAuthorityRequestSchema.safeParse({ ...request, regularSessionId: 'sid' }).success,
  ).toBe(false)
  const value: FamilyCommerceAuthorityResult = {
    op: 'billing_view_scope',
    accountId: partnerId,
    checkedAt: '2026-12-16T12:00:00.000Z',
    validUntil: '2026-12-16T12:00:02.000Z',
    family: {
      familyId,
      familyVersion: 2,
      principalAccountId: accountId,
      adultAccountIds: [accountId, partnerId],
      adultFirstNames: { [accountId]: 'Ana', [partnerId]: null },
      callerCanManageBilling: false,
    },
  }
  expect(FamilyCommerceAuthorityResultSchema.parse(value)).toEqual(value)
  // A recusa (ex-membro, sem família) é `family: null`.
  expect(FamilyCommerceAuthorityResultSchema.parse({ ...value, family: null })).toMatchObject({
    family: null,
  })
  // A hora da sessão conferida no banco: viva (segundos, 0 = desconhecida) ou `null` (morta).
  for (const session of [{ authenticatedAt: 1_797_000_000 }, { authenticatedAt: 0 }, null])
    expect(FamilyCommerceAuthorityResultSchema.parse({ ...value, session })).toMatchObject({
      session,
    })
  const family = value.family
  if (!family) throw new Error('Família ausente.')
  for (const broken of [
    // O chamador fora dos adultos.
    { ...value, accountId: randomUUID() },
    // Nome de quem não é adulto, ou adulto sem a chave do nome.
    { ...value, family: { ...family, adultFirstNames: { [accountId]: 'Ana' } } },
    {
      ...value,
      family: {
        ...family,
        adultFirstNames: { [accountId]: 'Ana', [partnerId]: null, [randomUUID()]: 'X' },
      },
    },
    { ...value, family: { ...family, adultAccountIds: [accountId, accountId] } },
    { ...value, family: { ...family, callerCanManageBilling: undefined } },
    { ...value, validUntil: '2026-12-16T12:00:02.001Z' },
    { ...value, session: { authenticatedAt: -1 } },
    { ...value, session: { authenticatedAt: 1.5 } },
    { ...value, session: { authenticatedAt: 1, sessionId: randomUUID() } },
  ])
    expect(FamilyCommerceAuthorityResultSchema.safeParse(broken).success).toBe(false)
})
