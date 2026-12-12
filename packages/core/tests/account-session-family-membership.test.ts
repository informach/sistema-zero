import { expect, test } from 'bun:test'
import { OwnRegularSessionScopeSchema } from '../src/account-session'

const accountId = '11111111-1111-4111-8111-111111111111',
  familyId = '22222222-2222-4222-8222-222222222222',
  request = {
    purpose: 'own_regular_session',
    actor: {
      userId: accountId,
      sessionId: '33333333-3333-4333-8333-333333333333',
    },
  },
  frame = {
    state: 'resolved',
    request,
    accountId,
    role: 'customer',
    userVersion: 1,
    checkedAt: '2026-12-12T12:00:00.000Z',
    validUntil: '2026-12-12T12:00:02.000Z',
  },
  membership = {
    familyId,
    familyVersion: 3,
    membershipVersion: 4,
    startsAt: '2026-12-01T00:00:00.000Z',
    endsAt: null,
  },
  familyMembership = {
    source: 'auth-family-adult-membership-v1',
    accountId,
    memberships: [membership],
  },
  opted = { ...frame, request: { ...request, includeFamilyMembership: true }, familyMembership }

test('a sessão própria transporta vínculos financeiros factuais somente por solicitação explícita', () => {
  expect(OwnRegularSessionScopeSchema.safeParse(frame).success).toBe(true)
  expect(OwnRegularSessionScopeSchema.safeParse(opted).success).toBe(true)
  expect(OwnRegularSessionScopeSchema.safeParse({ ...frame, familyMembership }).success).toBe(false)
  expect(
    OwnRegularSessionScopeSchema.safeParse({ ...opted, familyMembership: undefined }).success,
  ).toBe(false)
})

test('ausência conhecida é vazia; conta divergente, duplicidade, vínculo futuro ou vencido não valem', () => {
  expect(
    OwnRegularSessionScopeSchema.safeParse({
      ...opted,
      familyMembership: {
        ...familyMembership,
        memberships: [],
      },
    }).success,
  ).toBe(true)
  for (const changed of [
    { ...familyMembership, accountId: familyId },
    { ...familyMembership, memberships: [membership, membership] },
    { ...familyMembership, memberships: [{ ...membership, startsAt: '2026-12-12T12:00:01.000Z' }] },
    { ...familyMembership, memberships: [{ ...membership, endsAt: '2026-12-12T11:59:59.000Z' }] },
  ])
    expect(
      OwnRegularSessionScopeSchema.safeParse({ ...opted, familyMembership: changed }).success,
    ).toBe(false)
})

test('um fim financeiro conhecido não encurta a prova da identidade própria', () => {
  expect(
    OwnRegularSessionScopeSchema.safeParse({
      ...opted,
      familyMembership: {
        ...familyMembership,
        memberships: [{ ...membership, endsAt: '2026-12-12T12:00:01.000Z' }],
      },
    }).success,
  ).toBe(true)
})
