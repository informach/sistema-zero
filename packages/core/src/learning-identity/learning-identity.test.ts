import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearnerStorageScopeSchema, LearningStorageContextSchema, LearningSubjectSchema } from '.'

const profileId = randomUUID(),
  creator = randomUUID(),
  currentGuardian = randomUUID()
const scope = {
  state: 'resolved',
  actor: { userId: currentGuardian, profileId, sessionId: randomUUID() },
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
])('scope refuses foreign identity, invalid deadline or provenance on denial', (input) => {
  expect(LearnerStorageScopeSchema.safeParse(input).success).toBe(false)
})
