import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalConversationDeliveryLifecycle,
  canonicalLearningEventDeliveryLifecycle,
  LearningEventDeliveryLifecycleRequestSchema,
  LearningEventDeliveryLifecycleSchema,
  LearningEventProfileLifecycleSchema,
} from '../src/learning-identity'

function fixture() {
  const id = randomUUID(),
    request = LearningEventDeliveryLifecycleRequestSchema.parse({
      purpose: 'learning_event_delivery_lifecycle',
      operationId: randomUUID(),
      subjects: [
        { kind: 'adult_account', accountId: id },
        { kind: 'learner_profile', profileId: id },
      ],
    }),
    profile = {
      profileId: id,
      creatorAccountSnapshotId: randomUUID(),
      status: 'active' as const,
      admissionState: 'ready' as const,
      detailsVersion: 1,
      createdAt: '2026-12-02T12:00:00.123456Z',
      custody: { kind: 'family_account' as const, familyId: randomUUID() },
    },
    records = [
      { kind: 'adult_account' as const, accountId: id, account: null },
      {
        kind: 'learner_profile' as const,
        profileId: id,
        profile: { ...profile, registrationKind: 'custody' as const },
      },
    ]
  return {
    request,
    records,
    profile,
    frame: {
      source: 'auth-learning-event-delivery-lifecycle-v1' as const,
      request,
      records,
      checkedAt: '2026-12-02T12:01:00.000Z',
      validUntil: '2026-12-02T12:01:02.000Z',
      snapshotHash: 'a'.repeat(64),
    },
  }
}
test('mesmo UUID em namespaces distintos é factual; duplicatas e campos de autoridade são recusados', () => {
  const f = fixture()
  expect(LearningEventDeliveryLifecycleSchema.safeParse(f.frame).success).toBe(true)
  expect(
    LearningEventDeliveryLifecycleRequestSchema.safeParse({
      ...f.request,
      subjects: [f.request.subjects[0], f.request.subjects[0]],
    }).success,
  ).toBe(false)
  expect(
    LearningEventDeliveryLifecycleRequestSchema.safeParse({
      ...f.request,
      actor: { userId: randomUUID(), sessionId: randomUUID() },
    }).success,
  ).toBe(false)
  expect(
    LearningEventDeliveryLifecycleRequestSchema.safeParse({
      ...f.request,
      purpose: 'conversation_delivery',
    }).success,
  ).toBe(false)
})
test('seleção, microprecisão e janela não podem ser trocadas pelo protocolo', () => {
  const f = fixture()
  expect(
    LearningEventDeliveryLifecycleSchema.safeParse({
      ...f.frame,
      records: [...f.records].reverse(),
    }).success,
  ).toBe(false)
  expect(
    LearningEventDeliveryLifecycleSchema.safeParse({
      ...f.frame,
      validUntil: '2026-12-02T12:01:02.001Z',
    }).success,
  ).toBe(false)
  expect(
    LearningEventDeliveryLifecycleSchema.safeParse({
      ...f.frame,
      records: [
        f.records[0],
        {
          ...f.records[1],
          profile: {
            ...f.profile,
            registrationKind: 'custody',
            createdAt: '2026-12-02T12:00:00.123Z',
          },
        },
      ],
    }).success,
  ).toBe(false)
  expect(canonicalLearningEventDeliveryLifecycle(f.frame)).not.toContain('sessionId')
})
test('a extração factual preserva os bytes canônicos da fonte de conversa já publicada', () => {
  const f = fixture(),
    request = {
      purpose: 'conversation_delivery' as const,
      operationId: randomUUID(),
      profileIds: [f.profile.profileId],
    },
    records = [{ profileId: f.profile.profileId, profile: f.profile }]
  expect(canonicalConversationDeliveryLifecycle({ request, records })).toBe(
    JSON.stringify({ purpose: 'conversation_delivery_lifecycle_snapshot_v1', request, records }),
  )
})

test('só o novo propósito qualifica registro privado legado; custódia nula não basta', () => {
  const f = fixture(),
    legacy = { ...f.profile, custody: null, registrationKind: 'legacy_private' }
  expect(LearningEventProfileLifecycleSchema.safeParse(legacy).success).toBe(true)
  for (const invalid of [
    f.profile,
    { ...legacy, registrationKind: 'custody' },
    { ...legacy, status: 'archived' },
    { ...legacy, admissionState: 'pending' },
    { ...legacy, registrationKind: 'guessed_legacy' },
    { ...f.profile, registrationKind: 'legacy_private' },
  ])
    expect(LearningEventProfileLifecycleSchema.safeParse(invalid).success).toBe(false)
  expect(canonicalLearningEventDeliveryLifecycle(f.frame)).toContain('"registrationKind":"custody"')
})
