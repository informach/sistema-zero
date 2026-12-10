/** Synthetic Auth transport; real nominal source and request factory consume the frame. */
import { randomUUID } from 'node:crypto'
import { ResolvedSchoolLearningScopeSchema } from '@sistemazero/core/learning-identity'

/**
 * `creatorAccountSnapshotId`: the badge of a profile created by a family account (the family
 * redeemed the ticket with `link_existing` or took the provisional profile). Omitted, the profile
 * has the institutional origin.
 */
export function schoolExecutionRequestFixture(origin: { creatorAccountSnapshotId?: string } = {}) {
  const institutionId = randomUUID(),
    profileId = randomUUID(),
    sessionId = randomUUID(),
    registrationId = randomUUID(),
    deviceId = randomUUID(),
    badgeId = randomUUID(),
    base = Date.parse('2026-12-05T13:00:00Z'),
    token = 'school-http-test-token'
  let now = base,
    calls = 0,
    version = 1
  const options = {
    internalToken: token,
    clock: () => new Date(now),
    headers: {
      'x-internal-token': token,
      'x-auth-user-id': profileId,
      'x-auth-user-status': 'active',
      'x-auth-kids-context': 'school',
      'x-auth-kids-session-id': sessionId,
      'x-auth-kids-institution-id': institutionId,
    },
    authority: {
      read: async (request: {
        purpose: 'school_learning_scope_v1'
        profileId: string
        sessionId: string
        institutionId: string
      }) => {
        calls++
        return ResolvedSchoolLearningScopeSchema.parse({
          state: 'resolved',
          request,
          identity: origin.creatorAccountSnapshotId
            ? {
                kind: 'learner_profile',
                profileId,
                creatorAccountSnapshotId: origin.creatorAccountSnapshotId,
              }
            : {
                kind: 'learner_profile',
                profileId,
                creatorAccountSnapshotId: null,
                provenance: { kind: 'institution', institutionId, registrationId },
              },
          principal: { kind: 'learner_profile', profileId },
          generationCreatedAt: '2026-12-05T12:00:00.123456Z',
          authorizationVersion: version,
          registrationId,
          deviceId,
          badgeId,
          checkedAt: new Date(now).toISOString(),
          validUntil: new Date(now + 2000).toISOString(),
        })
      },
    },
  }
  return {
    options,
    base,
    profileId,
    institutionId,
    registrationId,
    generationCreatedAt: '2026-12-05T12:00:00.123456Z',
    calls: () => calls,
    advance: (offset: number) => {
      now = base + offset
    },
    change: () => {
      version++
    },
  }
}
