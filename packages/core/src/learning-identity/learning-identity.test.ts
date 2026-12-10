import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearnerStorageScopeSchema, LearningStorageContextSchema, LearningSubjectSchema } from '.'

const profileId = randomUUID(),
  creator = randomUUID(),
  currentGuardian = randomUUID()
const actor = { userId: currentGuardian, profileId, sessionId: randomUUID() }
const scope = {
  state: 'resolved',
  actor,
  verifiedActor: {
    kind: 'learner',
    actorId: actor.userId,
    sessionId: actor.sessionId,
    effectiveProfileId: actor.profileId,
    familyId: randomUUID(),
    supportCaseId: null,
    authorizationVersion: 3,
  },
  identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator },
  authorizationVersion: 3,
  checkedAt: '2026-12-01T00:00:00.000Z',
  validUntil: '2026-12-01T00:00:02.000Z',
}
test('same UUID remains two distinct subjects rather than a synthetic account', () => {
  expect(LearningSubjectSchema.parse({ kind: 'adult_account', accountId: profileId })).not.toEqual(
    LearningSubjectSchema.parse({ kind: 'learner_profile', profileId }),
  )
  expect(
    LearningSubjectSchema.safeParse({ kind: 'learner_profile', accountId: profileId }).success,
  ).toBe(false)
})
test('scope preserves creator provenance separately from the current session authorizer', () => {
  expect(LearnerStorageScopeSchema.parse(scope)).toMatchObject({
    actor: { userId: currentGuardian },
    identity: { creatorAccountSnapshotId: creator },
  })
  const parsed = LearnerStorageScopeSchema.parse(scope)
  if (parsed.state !== 'resolved') throw new Error('Fixture sem scope.')
  expect(Object.isFrozen(parsed.verifiedActor)).toBe(true)
})

test('o fato financeiro é privado, correlacionado e não encerra a identidade após25', () => {
  const familyDependency = {
    state: 'known',
    profileId,
    familyId: scope.verifiedActor.familyId,
    profileAgeVersion: 2,
    dependentUntil: '2026-11-30T03:00:00.000Z',
  }
  expect(LearnerStorageScopeSchema.safeParse({ ...scope, familyDependency }).success).toBe(true)
  expect(
    LearnerStorageScopeSchema.safeParse({
      ...scope,
      familyDependency: { ...familyDependency, profileId: randomUUID() },
    }).success,
  ).toBe(false)
  expect(
    LearnerStorageScopeSchema.safeParse({
      ...scope,
      familyDependency: { ...familyDependency, familyId: randomUUID() },
    }).success,
  ).toBe(false)
  expect(
    LearnerStorageScopeSchema.safeParse({
      ...scope,
      familyDependency: { state: 'unknown', profileId },
    }).success,
  ).toBe(true)
})

test('a janela da identidade não atravessa o corte financeiro futuro', () => {
  const familyDependency = {
    state: 'known',
    profileId,
    familyId: scope.verifiedActor.familyId,
    profileAgeVersion: 2,
    dependentUntil: '2026-12-01T00:00:01.000Z',
  }
  expect(LearnerStorageScopeSchema.safeParse({ ...scope, familyDependency }).success).toBe(false)
  expect(
    LearnerStorageScopeSchema.safeParse({
      ...scope,
      validUntil: familyDependency.dependentUntil,
      familyDependency,
    }).success,
  ).toBe(true)
})
test('storage context requires a resolved child scope and keeps account namespace closed', () => {
  expect(LearningStorageContextSchema.safeParse({ kind: 'learner_profile', scope }).success).toBe(
    true,
  )
  expect(
    LearningStorageContextSchema.safeParse({
      kind: 'learner_profile',
      scope: { state: 'denied', actor: scope.actor },
    }).success,
  ).toBe(false)
  expect(
    LearningStorageContextSchema.safeParse({ kind: 'adult_account', accountId: profileId, scope })
      .success,
  ).toBe(false)
})

test.each([
  { ...scope, identity: { ...scope.identity, profileId: randomUUID() } },
  { ...scope, validUntil: '2026-12-01T00:00:02.001Z' },
  { ...scope, validUntil: scope.checkedAt },
  { state: 'denied', actor: scope.actor, identity: scope.identity },
  { ...scope, verifiedActor: { ...scope.verifiedActor, actorId: randomUUID() } },
  { ...scope, verifiedActor: { ...scope.verifiedActor, sessionId: randomUUID() } },
  { ...scope, verifiedActor: { ...scope.verifiedActor, effectiveProfileId: randomUUID() } },
  { ...scope, verifiedActor: { ...scope.verifiedActor, kind: 'adult' } },
  { ...scope, verifiedActor: { ...scope.verifiedActor, authorizationVersion: 4 } },
  { state: 'denied', actor: scope.actor, verifiedActor: scope.verifiedActor },
])('scope refuses foreign identity, invalid deadline or provenance on denial', (input) => {
  expect(LearnerStorageScopeSchema.safeParse(input).success).toBe(false)
})
