import { expect, test } from 'bun:test'
import { LearnerLegacyAccessOriginV2ScopeSchema } from './legacy-access-origin-v2'

const profile = '10000000-0000-4000-8000-000000000001'
const account = '10000000-0000-4000-8000-000000000002'
const session = '10000000-0000-4000-8000-000000000003'
const familyId = '10000000-0000-4000-8000-000000000004'
const proof = {
  state: 'resolved',
  request: {
    purpose: 'learner_legacy_access_origin_v2',
    actor: { userId: account, profileId: profile, sessionId: session },
  },
  identity: { kind: 'learner_profile', profileId: profile, creatorAccountSnapshotId: account },
  authorizationVersion: 2,
  family: null,
  financialOrigin: { kind: 'profile_allocation', accountId: null, familyId: null },
  checkedAt: '2026-12-05T12:00:00.000Z',
  validUntil: '2026-12-05T12:00:02.000Z',
}

test('assumir o perfil da escola não cria origem financeira na conta responsável', () => {
  expect(LearnerLegacyAccessOriginV2ScopeSchema.safeParse(proof).success).toBe(true)
  expect(
    LearnerLegacyAccessOriginV2ScopeSchema.safeParse({
      ...proof,
      family: { familyId, legacyAccountId: account },
      financialOrigin: { kind: 'profile_allocation', accountId: null, familyId },
    }).success,
  ).toBe(true)
})

test('a origem por alocação não aceita pagador nem família diferentes dos fatos', () => {
  for (const financialOrigin of [
    { kind: 'profile_allocation', accountId: account, familyId: null },
    { kind: 'profile_allocation', accountId: null, familyId },
  ])
    expect(
      LearnerLegacyAccessOriginV2ScopeSchema.safeParse({ ...proof, financialOrigin }).success,
    ).toBe(false)
})

test('a expansão conserva a origem privada legada efetivamente atestada', () => {
  expect(
    LearnerLegacyAccessOriginV2ScopeSchema.safeParse({
      ...proof,
      financialOrigin: { kind: 'legacy_private', accountId: account },
    }).success,
  ).toBe(true)
})
