import { canonicalJson } from '@sistemazero/core/creations'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type HistoryIdentityInspection,
  type HistoryIdentityInspectionRequest,
  type LearningEventDeliveryLifecycle,
  type LearningStorageIdentity,
  LearningSubjectSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { SubjectDomainMetadataSnapshotSchema } from '@sistemazero/core/subject-domain-origin'
import { z } from 'zod'
import { captureHistoryIdentitySource } from '../conversations/history-identity-source'
import { captureLearningEventLifecycle } from '../learning/learning-event-lifecycle'

export const JourneyReviewDomainSchema = z.enum([
  'gamification',
  'curriculum',
  'persona',
  'creations',
])
export type JourneyReviewDomain = z.infer<typeof JourneyReviewDomainSchema>
export const JourneyReviewSelectionSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  subject: LearningSubjectSchema,
  domains: z
    .array(JourneyReviewDomainSchema)
    .min(1)
    .max(4)
    .refine((v) => new Set(v).size === v.length),
})
export const JourneyReviewApplySchema = JourneyReviewSelectionSchema.safeExtend({
  confirmPreservedHistory: z.literal(true),
  expectedSnapshots: z
    .array(
      z.strictObject({
        domain: JourneyReviewDomainSchema,
        snapshotHash: z.string().regex(/^[a-f0-9]{64}$/),
      }),
    )
    .min(1)
    .max(4),
})

export class JourneyHistoryReviewError extends DomainError {
  readonly code = 'JOURNEY_HISTORY_REVIEW_REQUIRED'
  constructor() {
    super('O histórico exige nova conferência antes da regularização.')
  }
}

/** Somente fatos Auth originais e operador administrativo atual; nunca inferência por audiência. */
export class JourneyHistoryReviewContext {
  private constructor(
    readonly inspection: HistoryIdentityInspection,
    readonly targetAuth: LearningEventDeliveryLifecycle,
    readonly identity: LearningStorageIdentity,
    readonly authCreatedAtUTC6: string,
    readonly operatorRole: 'superadmin' | 'admin',
    readonly sourceFrameSha256: string,
    readonly deadline: number,
    readonly assertCurrent: () => number,
  ) {}
  static capture(input: {
    inspection: HistoryIdentityInspection
    request: HistoryIdentityInspectionRequest
    lifecycle: LearningEventDeliveryLifecycle
    selection: z.infer<typeof JourneyReviewSelectionSchema>
    clock: () => Date
  }) {
    const selection = JourneyReviewSelectionSchema.parse(input.selection)
    const id =
      selection.subject.kind === 'adult_account'
        ? selection.subject.accountId
        : selection.subject.profileId
    if (input.request.ids.length !== 1 || input.request.ids[0] !== id)
      throw new JourneyHistoryReviewError()
    const source = captureHistoryIdentitySource(input.inspection, input.request, input.clock)
    const target = captureLearningEventLifecycle(
      input.lifecycle,
      {
        purpose: 'learning_event_delivery_lifecycle',
        operationId: selection.operationId,
        subjects: [selection.subject],
      },
      input.clock,
    )
    const record = source.inspection.records[0]
    const facts = target.facts.records[0]
    const role = source.inspection.operator.role
    if (
      !record ||
      !facts ||
      (role !== 'admin' && role !== 'superadmin') ||
      Boolean(record.account) === Boolean(record.profile)
    )
      throw new JourneyHistoryReviewError()
    let identity: LearningStorageIdentity
    let birth: string
    if (selection.subject.kind === 'adult_account') {
      if (
        record.account?.status !== 'active' ||
        record.account.removalMarked ||
        facts.kind !== 'adult_account' ||
        facts.account?.active !== true ||
        facts.account.createdAt !== record.account.createdAt
      )
        throw new JourneyHistoryReviewError()
      identity = { kind: 'adult_account', accountId: id }
      birth = record.account.createdAt
    } else {
      const profile = record.profile
      if (
        profile?.status !== 'active' ||
        facts.kind !== 'learner_profile' ||
        !facts.profile ||
        facts.profile.status !== 'active' ||
        facts.profile.admissionState !== 'ready' ||
        facts.profile.registrationKind === 'unproven' ||
        facts.profile.createdAt !== profile.createdAt ||
        facts.profile.creatorAccountSnapshotId !== profile.recordCreatorAccountId ||
        (record.creation &&
          (record.creation.creatorAccountId !== profile.recordCreatorAccountId ||
            record.creation.createdAt !== profile.createdAt))
      )
        throw new JourneyHistoryReviewError()
      identity = {
        kind: 'learner_profile',
        profileId: id,
        creatorAccountSnapshotId: profile.recordCreatorAccountId,
      }
      birth = profile.createdAt
    }
    const assertCurrent = () => Math.max(source.assertCurrent(), target.assertCurrent())
    assertCurrent()
    return new JourneyHistoryReviewContext(
      source.inspection,
      target.facts,
      identity,
      birth,
      role,
      sha256Hex(canonicalJson({ inspection: source.inspection, target: target.facts })),
      Math.min(
        Date.parse(source.inspection.operator.validUntil),
        Date.parse(target.facts.validUntil),
      ),
      assertCurrent,
    )
  }
  key(domain: JourneyReviewDomain) {
    this.assertCurrent()
    return { identity: this.identity, authCreatedAtUTC6: this.authCreatedAtUTC6, domain }
  }
  operatorWindow() {
    this.assertCurrent()
    return { ...this.inspection.operator, validUntil: new Date(this.deadline).toISOString() }
  }
  get subjectId() {
    return this.identity.kind === 'adult_account'
      ? this.identity.accountId
      : this.identity.profileId
  }
  get creatorAccountId() {
    const value =
      this.identity.kind === 'adult_account'
        ? this.identity.accountId
        : this.identity.creatorAccountSnapshotId
    if (!value) throw new JourneyHistoryReviewError()
    return value
  }
  checkSnapshot(input: unknown) {
    const snapshot = SubjectDomainMetadataSnapshotSchema.parse(input)
    const domain = JourneyReviewDomainSchema.parse(snapshot.key.domain)
    if (
      canonicalJson(snapshot.key) !== canonicalJson(this.key(domain)) ||
      snapshot.tables.some((table) =>
        table.origins.some(
          (origin) =>
            (origin.subjectId !== null && origin.subjectId !== this.subjectId) ||
            (origin.namespace !== 'unclassified' && origin.namespace !== this.identity.kind) ||
            (origin.creatorAccountSnapshotId !== null &&
              origin.creatorAccountSnapshotId !== this.creatorAccountId) ||
            (origin.authCreatedAtUTC6 !== null &&
              origin.authCreatedAtUTC6 !== this.authCreatedAtUTC6),
        ),
      )
    )
      throw new JourneyHistoryReviewError()
    const requiredOrigin = new Set([
      'members.gamification_profiles',
      'members.creator_journey_course_grants',
      'members.mastery_submissions',
      'members.mastery_awards',
      'members.kids_journey_earned',
      'members.avatar_configs',
      'members.room_state',
      'members.morada_houses',
    ])
    if (
      snapshot.tables.some(
        (table) =>
          requiredOrigin.has(table.table) &&
          table.origins.some((origin) => origin.creatorAccountSnapshotId !== this.creatorAccountId),
      )
    )
      throw new JourneyHistoryReviewError()
    if (
      domain === 'gamification' &&
      snapshot.tables.find((table) => table.table === 'members.gamification_profiles')?.rowCount ===
        0 &&
      snapshot.tables.some((table) => table.rowCount > 0)
    )
      throw new JourneyHistoryReviewError()
    this.assertCurrent()
    return { ...snapshot, key: { ...snapshot.key, domain } }
  }
}
