import {
  canonicalLearningEventDeliveryLifecycle,
  type LearningEventDeliveryLifecycleRequest,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { NativeStudioPublicationProvenanceSchema } from '@sistemazero/core/multiplayer'
import { sha256Hex } from '@sistemazero/core/security'

export const publicationId = '11111111-1111-4111-a111-111111111111'
export const profileId = '22222222-2222-4222-a222-222222222222'
export const accountId = '33333333-3333-4333-a333-333333333333'
export const operationId = '44444444-4444-4444-a444-444444444444'
export const createdAt = '2026-01-01T00:00:00.123456Z'
export const revision = 'a'.repeat(64)
export const at = Date.parse('2026-12-04T00:00:00.000Z')

export function source(adult = false) {
  return NativeStudioPublicationProvenanceSchema.parse({
    version: 2,
    publication: {
      version: 1,
      publicationId,
      reservationId: operationId,
      threadId: accountId,
      authorId: adult ? accountId : profileId,
      accountId,
      authorIdentity: adult ? 'account' : 'profile',
      audience: adult ? 'adult' : 'kids',
      snapshotHash: 'b'.repeat(64),
      context: { kind: 'free', audience: adult ? 'adult' : 'kids' },
      space: { kind: 'public', id: null },
    },
    origin: {
      version: 1,
      identity: adult
        ? { kind: 'adult_account', accountId }
        : { kind: 'learner_profile', profileId, creatorAccountSnapshotId: accountId },
      learnerProfileCreatedAt: adult ? null : createdAt,
      acceptedAt: '2026-12-01T00:00:00.000000Z',
      courseId: null,
    },
  })
}
export function lifecycle(request: LearningEventDeliveryLifecycleRequest, adult = false) {
  const records = adult
    ? [{ kind: 'adult_account', accountId, account: { active: true, createdAt } }]
    : [
        {
          kind: 'learner_profile',
          profileId,
          profile: {
            profileId,
            creatorAccountSnapshotId: accountId,
            status: 'active',
            admissionState: 'ready',
            detailsVersion: 2,
            createdAt,
            registrationKind: 'custody',
            custody: { kind: 'family_account', familyId: operationId },
          },
        },
      ]
  return LearningEventDeliveryLifecycleSchema.parse({
    source: 'auth-learning-event-delivery-lifecycle-v1',
    request,
    records,
    checkedAt: new Date(at).toISOString(),
    validUntil: new Date(at + 1_000).toISOString(),
    snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle({ request, records })),
  })
}
