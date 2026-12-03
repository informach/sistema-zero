import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearnerLegacyAccessOriginScopeSchema } from '../src/learning-identity/legacy-access-origin'
import {
  LearnerLegacyAccessOriginV2RequestSchema,
  LearnerLegacyAccessOriginV2ScopeSchema,
} from '../src/learning-identity/legacy-access-origin-v2'

function family() {
  const creator = randomUUID(),
    financial = randomUUID(),
    familyId = randomUUID()
  return {
    state: 'resolved' as const,
    request: {
      purpose: 'learner_legacy_access_origin_v2' as const,
      actor: { userId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() },
    },
    identity: {
      kind: 'learner_profile' as const,
      profileId: '',
      creatorAccountSnapshotId: creator,
    },
    authorizationVersion: 1,
    family: { familyId, legacyAccountId: financial },
    financialOrigin: { kind: 'family_legacy' as const, accountId: financial, familyId },
    checkedAt: '2026-12-02T12:00:00.000Z',
    validUntil: '2026-12-02T12:00:02.000Z',
  }
}
function sample() {
  const input = family()
  input.identity.profileId = input.request.actor.profileId
  return input
}
test('família mantém A/P/B/C distintos e financeiro Cnull conhecido sem fallback', () => {
  const input = sample(),
    parsed = LearnerLegacyAccessOriginV2ScopeSchema.parse(input)
  expect(parsed).toEqual(input)
  expect(
    LearnerLegacyAccessOriginV2ScopeSchema.parse({
      ...input,
      family: { ...input.family, legacyAccountId: null },
      financialOrigin: { ...input.financialOrigin, accountId: null },
    }),
  ).toMatchObject({ financialOrigin: { kind: 'family_legacy' as const, accountId: null } })
})
test('privado exige conta financeira = ator original = criador, sem família', () => {
  const input = sample(),
    accountId = input.identity.creatorAccountSnapshotId,
    privateScope = {
      ...input,
      request: { ...input.request, actor: { ...input.request.actor, userId: accountId } },
      family: null,
      financialOrigin: { kind: 'legacy_private' as const, accountId },
    }
  expect(LearnerLegacyAccessOriginV2ScopeSchema.parse(privateScope)).toEqual(privateScope)
  for (const candidate of [
    {
      ...privateScope,
      financialOrigin: { kind: 'legacy_private' as const, accountId: randomUUID() },
    },
    { ...privateScope, request: input.request },
    { ...privateScope, family: input.family },
  ])
    expect(LearnerLegacyAccessOriginV2ScopeSchema.safeParse(candidate).success).toBe(false)
})
test('família/origem/identidade/prazo divergentes e autoridade extra são recusados', () => {
  const input = sample()
  for (const candidate of [
    { ...input, financialOrigin: { ...input.financialOrigin, familyId: randomUUID() } },
    { ...input, financialOrigin: { ...input.financialOrigin, accountId: null } },
    { ...input, family: null },
    { ...input, identity: { ...input.identity, profileId: randomUUID() } },
    { ...input, validUntil: '2026-12-02T12:00:02.001Z' },
    { ...input, license: true },
  ])
    expect(LearnerLegacyAccessOriginV2ScopeSchema.safeParse(candidate).success).toBe(false)
  expect(
    LearnerLegacyAccessOriginV2RequestSchema.safeParse({
      ...input.request,
      financialOrigin: input.financialOrigin,
    }).success,
  ).toBe(false)
})
test('V1 literal permanece outro purpose/shape; V2 não aceita V1 silenciosamente', () => {
  const current = sample(),
    { financialOrigin: _financial, ...old } = current,
    v1 = { ...old, request: { ...old.request, purpose: 'learner_legacy_access_origin' as const } }
  expect(LearnerLegacyAccessOriginScopeSchema.parse(v1)).toEqual(v1)
  expect(
    LearnerLegacyAccessOriginScopeSchema.safeParse({
      ...v1,
      financialOrigin: current.financialOrigin,
    }).success,
  ).toBe(false)
  expect(LearnerLegacyAccessOriginV2ScopeSchema.safeParse(v1).success).toBe(false)
  expect(
    LearnerLegacyAccessOriginV2ScopeSchema.parse({ state: 'denied', request: current.request }),
  ).toEqual({ state: 'denied', request: current.request })
})
