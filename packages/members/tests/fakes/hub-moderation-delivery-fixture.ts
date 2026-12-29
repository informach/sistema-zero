/** Fontes de protocolo simuladas e declaradas; nunca cria Study ou prova Auth. */
import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import {
  canonicalHubModerationDeliverySource,
  HubModerationDeliveryPurposeSchema,
} from '@sistemazero/core/hub-moderation-delivery'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { AcceptedHubModerationScope } from '../../src/domain/learning/hub-moderation-delivery'

export function hubModerationDeliveryFixture(
  message = false,
  ended = false,
  clock: () => Date = () => new Date(),
) {
  const started = clock().getTime(),
    profileId = randomUUID(),
    origin = randomUUID(),
    decisionId = randomUUID(),
    request = {
      purpose: 'hub_moderation_delivery_v1' as const,
      deliveryId: randomUUID(),
      payloadHash: '0'.repeat(64),
    },
    subject = {
      subjectKind: 'learner_profile' as const,
      subjectId: profileId,
      creatorAccountSnapshotId: origin,
      subjectCreatedAt: '2020-01-01T00:00:00.123456Z',
    },
    common = {
      subject,
      contentId: randomUUID(),
      channelId: randomUUID(),
      transitionId: decisionId,
    },
    effect = message
      ? {
          ...common,
          kind: 'mural_moderation_message' as const,
          reason: 'Reveja a apresentação do seu jogo.',
          title: 'Meu jogo',
          moderatorName: 'Equipe QA',
        }
      : { ...common, kind: 'community_contribution' as const, contribution: 'thread' as const }
  request.payloadHash = sha256Hex(canonicalJson(effect))
  const raw = HubModerationDeliveryPurposeSchema.parse({
      purpose: 'hub_moderation_delivery_purpose_v1',
      request,
      decisionId,
      decisionAction: message ? 'hide' : 'approve',
      moderatorId: randomUUID(),
      acceptedAt: new Date(started - 1000).toISOString().replace('Z', '000Z'),
      effect,
      sourceHash: '0'.repeat(64),
      checkedAt: new Date(started).toISOString(),
      validUntil: new Date(started + 2000).toISOString(),
    }),
    source = HubModerationDeliveryPurposeSchema.parse({
      ...raw,
      sourceHash: sha256Hex(canonicalHubModerationDeliverySource(raw)),
    }),
    lifecycleRequest = {
      purpose: 'learning_event_delivery_lifecycle' as const,
      operationId: request.deliveryId,
      subjects: [{ kind: 'learner_profile' as const, profileId }],
    },
    records = [
      {
        kind: 'learner_profile' as const,
        profileId,
        profile: {
          profileId,
          creatorAccountSnapshotId: origin,
          status: 'active' as const,
          admissionState: 'ready' as const,
          createdAt: ended ? '2020-01-01T00:00:00.123457Z' : subject.subjectCreatedAt,
          detailsVersion: 1,
          registrationKind: 'custody' as const,
          custody: { kind: 'family_account' as const, familyId: randomUUID() },
        },
      },
    ],
    lifecycle = LearningEventDeliveryLifecycleSchema.parse({
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request: lifecycleRequest,
      records,
      checkedAt: raw.checkedAt,
      validUntil: raw.validUntil,
      snapshotHash: sha256Hex(
        canonicalLearningEventDeliveryLifecycle({ request: lifecycleRequest, records }),
      ),
    })
  return {
    request,
    source,
    lifecycle,
    profileId,
    origin,
    scope: () => AcceptedHubModerationScope.capture({ source, request, lifecycle, started, clock }),
  }
}
