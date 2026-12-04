import { randomUUID } from 'node:crypto'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  beginHubActorIdentity,
  type HubActorIdentityContext,
  type HubActorIdentityFrames,
} from '../../src/domain/identity/hub-actor-identity'

/** Provas privadas sintéticas para SQL: passam pelo capturador real, não são prova Auth. */
export function hubGeneralIdentityFixture(
  same: string = randomUUID(),
  generation = '2026-01-01T00:00:00.123456Z',
) {
  let time = Date.now()
  const started = time,
    creator = randomUUID(),
    authorizer = randomUUID(),
    familyId = randomUUID()
  const clock = () => new Date(time)
  function subject(
    kind: 'adult_account' | 'learner_profile',
    role: 'customer' | 'staff' | 'admin' | 'superadmin' = 'customer',
  ) {
    const sid = randomUUID(),
      checkedAt = new Date(started).toISOString(),
      validUntil = new Date(started + 2000).toISOString()
    const capture = beginHubActorIdentity(
      kind === 'adult_account'
        ? {
            kind,
            accountId: same,
            sessionId: sid,
            sessionExpiresAt: new Date(started + 60_000).toISOString(),
          }
        : {
            kind,
            actor: { userId: authorizer, profileId: same, sessionId: sid },
            sessionExpiresAt: new Date(started + 60_000).toISOString(),
          },
      clock,
      randomUUID(),
    )
    const request = capture.lifecycleRequest
    const records =
      kind === 'adult_account'
        ? [
            {
              kind: 'adult_account',
              accountId: same,
              account: { active: true, createdAt: generation },
            },
          ]
        : [
            {
              kind: 'learner_profile',
              profileId: same,
              profile: {
                profileId: same,
                creatorAccountSnapshotId: creator,
                status: 'active',
                admissionState: 'ready',
                detailsVersion: 1,
                createdAt: generation,
                custody: { kind: 'family_account', familyId },
                registrationKind: 'custody',
              },
            },
          ]
    const rawLifecycle = LearningEventDeliveryLifecycleSchema.parse({
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request,
      records,
      checkedAt,
      validUntil,
      snapshotHash: '0'.repeat(64),
    })
    const lifecycle = {
      ...rawLifecycle,
      snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(rawLifecycle)),
    }
    const actor = { userId: authorizer, profileId: same, sessionId: sid }
    const frames: HubActorIdentityFrames =
      kind === 'adult_account'
        ? {
            kind,
            session: {
              state: 'resolved',
              request: { purpose: 'own_regular_session', actor: { userId: same, sessionId: sid } },
              accountId: same,
              role,
              userVersion: 1,
              checkedAt,
              validUntil,
            },
            lifecycle,
          }
        : {
            kind,
            study: {
              state: 'resolved',
              actor,
              verifiedActor: {
                actorId: authorizer,
                sessionId: sid,
                familyId,
                kind: 'learner',
                effectiveProfileId: same,
                supportCaseId: null,
                authorizationVersion: 1,
              },
              identity: { kind, profileId: same, creatorAccountSnapshotId: creator },
              authorizationVersion: 1,
              checkedAt,
              validUntil,
            },
            origin: {
              state: 'resolved',
              request: { purpose: 'learner_legacy_access_origin_v2', actor },
              identity: { kind, profileId: same, creatorAccountSnapshotId: creator },
              authorizationVersion: 1,
              family: { familyId, legacyAccountId: null },
              financialOrigin: { kind: 'family_legacy', familyId, accountId: null },
              checkedAt,
              validUntil,
            },
            lifecycle,
          }
    const accept = (): HubActorIdentityContext => capture.accept(frames, async () => accept())
    return accept()
  }
  return {
    same,
    creator,
    authorizer,
    clock,
    setTime: (value: number) => {
      time = value
    },
    started,
    adult: (role: 'customer' | 'staff' | 'admin' | 'superadmin' = 'customer') =>
      subject('adult_account', role),
    child: () => subject('learner_profile'),
  }
}
