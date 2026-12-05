/** Synthetic Hub/ Auth transports, actual Core capture. Never supplies a fabricated Study principal. */
import { randomUUID } from 'node:crypto'
import { hubSubjectSnapshotForIdentity } from '@sistemazero/core/hub-moderation-delivery'
import { showcasePublicationFact } from '@sistemazero/core/hub-showcase-delivery'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { AcceptedShowcasePublicationScope } from '../../src/domain/learning/showcase-publication-delivery'

export function showcasePublicationFixture() {
  const started = Date.now(),
    birth = '2026-01-01T00:00:00.123456Z'
  let time = started
  const clock = () => new Date(time),
    identity = {
      kind: 'learner_profile' as const,
      profileId: randomUUID(),
      creatorAccountSnapshotId: null,
      provenance: {
        kind: 'institution' as const,
        institutionId: randomUUID(),
        registrationId: randomUUID(),
      },
    }
  const fact = showcasePublicationFact({
    protocol: 'hub-showcase-publication-v1',
    threadId: randomUUID(),
    subject: hubSubjectSnapshotForIdentity(identity, birth),
    courseId: randomUUID(),
    audience: 'kids',
    publishedAt: new Date(started - 1000).toISOString(),
  })
  const request = {
    purpose: 'learning_event_delivery_lifecycle' as const,
    operationId: fact.threadId,
    subjects: [{ kind: 'learner_profile' as const, profileId: identity.profileId }],
  }
  const records = [
    {
      kind: 'learner_profile' as const,
      profileId: identity.profileId,
      profile: {
        profileId: identity.profileId,
        creatorAccountSnapshotId: null,
        provenance: identity.provenance,
        status: 'active',
        admissionState: 'ready',
        detailsVersion: 1,
        createdAt: birth,
        registrationKind: 'custody',
        custody: { kind: 'family_account', familyId: randomUUID() },
      },
    },
  ]
  const lifecycle = LearningEventDeliveryLifecycleSchema.parse({
    source: 'auth-learning-event-delivery-lifecycle-v1',
    request,
    records,
    checkedAt: new Date(started).toISOString(),
    validUntil: new Date(started + 2000).toISOString(),
    snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle({ request, records })),
  })
  return {
    fact,
    lifecycle,
    identity,
    birth,
    clock,
    advance: (ms: number) => {
      time = started + ms
    },
    scope: () => AcceptedShowcasePublicationScope.capture(fact, lifecycle, started, clock),
  }
}
