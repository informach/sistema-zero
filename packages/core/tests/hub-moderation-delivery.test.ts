import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalHubModerationDeliverySource,
  HubModerationDeliveryPurposeSchema,
  HubModerationDeliveryRequestSchema,
  HubSubjectSnapshotSchema,
} from '../src/hub-moderation-delivery'

function fixture() {
  const decisionId = randomUUID()
  return {
    purpose: 'hub_moderation_delivery_purpose_v1' as const,
    request: {
      purpose: 'hub_moderation_delivery_v1' as const,
      deliveryId: randomUUID(),
      payloadHash: 'a'.repeat(64),
    },
    decisionId,
    decisionAction: 'approve' as const,
    moderatorId: randomUUID(),
    acceptedAt: '2027-01-01T00:00:00.123456Z',
    effect: {
      kind: 'community_contribution' as const,
      contribution: 'thread' as const,
      subject: {
        subjectKind: 'learner_profile' as const,
        subjectId: randomUUID(),
        creatorAccountSnapshotId: randomUUID(),
        subjectCreatedAt: '2026-01-01T00:00:00.123456Z',
      },
      contentId: randomUUID(),
      channelId: randomUUID(),
      transitionId: decisionId,
    },
    sourceHash: 'b'.repeat(64),
    checkedAt: '2027-01-01T00:00:01.000Z',
    validUntil: '2027-01-01T00:00:03.000Z',
  }
}
test('intenção de moderação vem do ledger; campos de sessão ou efeito por conta são recusados', () => {
  const f = fixture()
  expect(HubModerationDeliveryPurposeSchema.safeParse(f).success).toBe(true)
  expect(
    HubModerationDeliveryRequestSchema.safeParse({ ...f.request, sessionId: randomUUID() }).success,
  ).toBe(false)
  expect(
    HubModerationDeliveryPurposeSchema.safeParse({ ...f, decisionId: randomUUID() }).success,
  ).toBe(false)
  expect(
    HubModerationDeliveryPurposeSchema.safeParse({ ...f, decisionAction: 'hide' }).success,
  ).toBe(false)
  expect(
    HubModerationDeliveryPurposeSchema.safeParse({
      ...f,
      effect: {
        ...f.effect,
        subject: {
          subjectKind: 'adult_account',
          subjectId: f.moderatorId,
          creatorAccountSnapshotId: f.moderatorId,
          subjectCreatedAt: null,
        },
      },
    }).success,
  ).toBe(false)
  expect(
    HubSubjectSnapshotSchema.safeParse({ ...f.effect.subject, subjectCreatedAt: null }).success,
  ).toBe(false)
})
test('janela de consulta não altera intenção aceita nem confunde uma geração UTC6', () => {
  const f = fixture(),
    hashInput = canonicalHubModerationDeliverySource(f)
  expect(
    canonicalHubModerationDeliverySource({
      ...f,
      checkedAt: '2027-01-01T00:00:02.000Z',
      validUntil: '2027-01-01T00:00:04.000Z',
    }),
  ).toBe(hashInput)
  expect(
    canonicalHubModerationDeliverySource({
      ...f,
      effect: {
        ...f.effect,
        subject: { ...f.effect.subject, subjectCreatedAt: '2026-01-01T00:00:00.123457Z' },
      },
    }),
  ).not.toBe(hashInput)
  expect(
    HubModerationDeliveryPurposeSchema.safeParse({ ...f, validUntil: '2027-01-01T00:00:03.001Z' })
      .success,
  ).toBe(false)
  expect(
    HubModerationDeliveryPurposeSchema.safeParse({
      ...f,
      acceptedAt: '2027-01-01T00:00:02.000001Z',
    }).success,
  ).toBe(false)
})
