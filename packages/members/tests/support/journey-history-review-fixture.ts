import { randomUUID } from 'node:crypto'
import {
  canonicalHistoryIdentityRecords,
  canonicalLearningEventDeliveryLifecycle,
  HistoryIdentityInspectionSchema,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  JourneyHistoryReviewContext,
  JourneyReviewSelectionSchema,
} from '../../src/domain/gamification/journey-history-review'

/** Fontes sintéticas declaradas; SQL usa as tabelas reais. O aceite remoto usa os produtores Auth. */
export function journeyHistoryReviewFixture(
  options: {
    subjectId?: string
    profile?: boolean
    creator?: string
    operatorId?: string
    operationId?: string
    now?: number
    domains?: ('gamification' | 'curriculum' | 'persona' | 'creations')[]
  } = {},
) {
  let now = options.now ?? Date.parse('2027-01-10T15:00:00.000Z')
  const clock = () => new Date(now)
  const id = options.subjectId ?? randomUUID()
  const creator = options.creator ?? id
  const birth = '2026-11-01T12:00:00.123456Z'
  const actor = { userId: options.operatorId ?? randomUUID(), sessionId: randomUUID() }
  const selection = JourneyReviewSelectionSchema.parse({
    operationId: options.operationId ?? randomUUID(),
    domains: options.domains ?? ['gamification', 'curriculum'],
    subject: options.profile
      ? { kind: 'learner_profile', profileId: id }
      : { kind: 'adult_account', accountId: id },
  })
  const request = { actor, ids: [id] }
  const window = {
    checkedAt: clock().toISOString(),
    validUntil: new Date(now + 2000).toISOString(),
  }
  const records = [
    {
      id,
      account: options.profile
        ? null
        : { id, createdAt: birth, status: 'active', version: 1, removalMarked: false },
      profile: options.profile
        ? {
            id,
            recordCreatorAccountId: creator,
            createdAt: birth,
            status: 'active',
            detailsVersion: 1,
          }
        : null,
      creation: options.profile
        ? { profileId: id, creatorAccountId: creator, requestId: randomUUID(), createdAt: birth }
        : null,
    },
  ]
  const inspection = HistoryIdentityInspectionSchema.parse({
    request,
    records,
    operator: {
      state: 'resolved',
      request: { actor, action: 'manage' },
      role: 'admin',
      userVersion: 1,
      ...window,
    },
    snapshotHash: sha256Hex(canonicalHistoryIdentityRecords(records)),
  })
  const rawLifecycle = {
    source: 'auth-learning-event-delivery-lifecycle-v1',
    request: {
      purpose: 'learning_event_delivery_lifecycle',
      operationId: selection.operationId,
      subjects: [selection.subject],
    },
    records: options.profile
      ? [
          {
            kind: 'learner_profile',
            profileId: id,
            profile: {
              profileId: id,
              creatorAccountSnapshotId: creator,
              createdAt: birth,
              status: 'active',
              admissionState: 'ready',
              detailsVersion: 1,
              custody: null,
              registrationKind: 'legacy_private',
            },
          },
        ]
      : [{ kind: 'adult_account', accountId: id, account: { active: true, createdAt: birth } }],
    ...window,
  }
  const lifecycle = LearningEventDeliveryLifecycleSchema.parse({
    ...rawLifecycle,
    snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle(rawLifecycle)),
  })
  const context = () =>
    JourneyHistoryReviewContext.capture({ inspection, lifecycle, request, selection, clock })
  return {
    id,
    creator,
    birth,
    actor,
    selection,
    inspection,
    lifecycle,
    clock,
    context,
    advance(ms: number) {
      now += ms
    },
  }
}
