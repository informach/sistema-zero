import { randomUUID } from 'node:crypto'
import type { UserRole } from '@sistemazero/core/identity'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import { beginCurrentLearningActor } from '@sistemazero/core/learning-identity/current-actor'
import { sha256Hex } from '@sistemazero/core/security'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'

type Common = { clock: () => Date; authCreatedAtUTC6: string }
type Input = Common &
  (
    | { kind: 'adult_account'; accountId: string; role: UserRole }
    | {
        kind: 'learner_profile'
        profileId: string
        creatorAccountSnapshotId: string
        authorizerAccountId: string
        familyId: string
        financialOriginAccountId: string | null
      }
  )
/** Frames sintéticos de contrato, validados pelo capturador real. Não é emissão ou autorização Auth real. */
export function learningCreationContextFixture(input: Input) {
  const now = input.clock().getTime(),
    checkedAt = new Date(now).toISOString(),
    validUntil = new Date(now + 2000).toISOString(),
    sessionId = randomUUID(),
    actor = LearningDeliveryActorSchema.parse(
      input.kind === 'adult_account'
        ? {
            kind: 'adult_account',
            accountId: input.accountId,
            sessionId,
            sessionExpiresAt: new Date(now + 60000).toISOString(),
          }
        : {
            kind: 'learner_profile',
            actor: { userId: input.authorizerAccountId, profileId: input.profileId, sessionId },
            sessionExpiresAt: new Date(now + 60000).toISOString(),
          },
    ),
    capture = beginCurrentLearningActor(actor, input.clock, randomUUID()),
    records =
      input.kind === 'adult_account'
        ? [
            {
              kind: 'adult_account',
              accountId: input.accountId,
              account: { active: true, createdAt: input.authCreatedAtUTC6 },
            },
          ]
        : [
            {
              kind: 'learner_profile',
              profileId: input.profileId,
              profile: {
                profileId: input.profileId,
                creatorAccountSnapshotId: input.creatorAccountSnapshotId,
                status: 'active',
                admissionState: 'ready',
                detailsVersion: 1,
                createdAt: input.authCreatedAtUTC6,
                custody: { kind: 'family_account', familyId: input.familyId },
                registrationKind: 'custody',
              },
            },
          ],
    facts = {
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request: capture.lifecycleRequest,
      records,
      checkedAt,
      validUntil,
    },
    lifecycle = {
      ...facts,
      snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(facts)),
    },
    recapture = async () => {
      throw new Error('Esta fixture SQL não simula uma RPC Auth.')
    }
  if (input.kind === 'adult_account') {
    const source = capture.accept(
      {
        kind: 'adult_account',
        lifecycle,
        session: {
          state: 'resolved',
          request: {
            purpose: 'own_regular_session',
            actor: { userId: input.accountId, sessionId },
          },
          accountId: input.accountId,
          role: input.role,
          userVersion: 1,
          checkedAt,
          validUntil,
        },
      },
      recapture,
    )
    return LearningCreationContext.capture(source, input.clock)
  }
  const subject = {
      kind: 'learner_profile',
      profileId: input.profileId,
      creatorAccountSnapshotId: input.creatorAccountSnapshotId,
    },
    studyActor = { userId: input.authorizerAccountId, profileId: input.profileId, sessionId },
    source = capture.accept(
      {
        kind: 'learner_profile',
        lifecycle,
        study: {
          state: 'resolved',
          actor: studyActor,
          identity: subject,
          authorizationVersion: 1,
          checkedAt,
          validUntil,
          verifiedActor: {
            kind: 'learner',
            actorId: input.authorizerAccountId,
            sessionId,
            effectiveProfileId: input.profileId,
            familyId: input.familyId,
            supportCaseId: null,
            authorizationVersion: 1,
          },
        },
        origin: {
          state: 'resolved',
          request: { purpose: 'learner_legacy_access_origin_v2', actor: studyActor },
          identity: subject,
          authorizationVersion: 1,
          family: { familyId: input.familyId, legacyAccountId: input.financialOriginAccountId },
          financialOrigin: {
            kind: 'family_legacy',
            familyId: input.familyId,
            accountId: input.financialOriginAccountId,
          },
          checkedAt,
          validUntil,
        },
      },
      recapture,
    )
  return LearningCreationContext.capture(source, input.clock)
}
