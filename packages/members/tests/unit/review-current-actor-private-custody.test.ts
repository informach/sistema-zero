import { expect, test } from 'bun:test'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearnerStorageScopeSchema,
  LearningDeliveryActorSchema,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import {
  beginCurrentLearningActor,
  CurrentLearningActorUnavailableError,
} from '@sistemazero/core/learning-identity/current-actor'
import { LearnerLegacyAccessOriginV2ScopeSchema } from '@sistemazero/core/learning-identity/legacy-access-origin-v2'
import { sha256Hex } from '@sistemazero/core/security'

test('captura não combina origem privada antiga com custódia institucional de família null', () => {
  const creator = '11111111-1111-4111-8111-111111111111',
    profileId = '22222222-2222-4222-8222-222222222222'
  const checkedAt = '2027-01-01T00:00:00.000Z',
    validUntil = '2027-01-01T00:00:02.000Z'
  const actor = LearningDeliveryActorSchema.parse({
    kind: 'learner_profile',
    actor: {
      userId: creator,
      profileId,
      sessionId: '33333333-3333-4333-8333-333333333333',
    },
    sessionExpiresAt: '2027-01-01T00:01:00.000Z',
  })
  if (actor.kind !== 'learner_profile') throw new Error('Ator incorreto na fixture.')
  const identity = { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creator }
  const capture = beginCurrentLearningActor(
    actor,
    () => new Date(checkedAt),
    '44444444-4444-4444-8444-444444444444',
  )
  const study = LearnerStorageScopeSchema.parse({
    state: 'resolved',
    actor: actor.actor,
    verifiedActor: {
      actorId: creator,
      sessionId: actor.actor.sessionId,
      familyId: null,
      kind: 'learner',
      effectiveProfileId: profileId,
      supportCaseId: null,
      authorizationVersion: 1,
    },
    identity,
    authorizationVersion: 1,
    checkedAt,
    validUntil,
  })
  const origin = LearnerLegacyAccessOriginV2ScopeSchema.parse({
    state: 'resolved',
    request: { purpose: 'learner_legacy_access_origin_v2', actor: actor.actor },
    identity,
    authorizationVersion: 1,
    family: null,
    financialOrigin: { kind: 'legacy_private', accountId: creator },
    checkedAt,
    validUntil,
  })
  const facts = {
    source: 'auth-learning-event-delivery-lifecycle-v1',
    request: capture.lifecycleRequest,
    records: [
      {
        kind: 'learner_profile',
        profileId,
        profile: {
          profileId,
          creatorAccountSnapshotId: creator,
          status: 'active',
          admissionState: 'ready',
          detailsVersion: 2,
          createdAt: '2020-01-01T00:00:00.123456Z',
          custody: {
            kind: 'institutional_provisional',
            institutionId: '55555555-5555-4555-8555-555555555555',
            registrationId: '66666666-6666-4666-8666-666666666666',
          },
          registrationKind: 'custody',
        },
      },
    ],
    checkedAt,
    validUntil,
  }
  const lifecycle = LearningEventDeliveryLifecycleSchema.parse({
    ...facts,
    snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(facts)),
  })
  expect(() =>
    capture.accept({ kind: 'learner_profile', study, origin, lifecycle }, async () => {
      throw new Error('A reprodução não pede recaptura.')
    }),
  ).toThrow(CurrentLearningActorUnavailableError)
})
