import type { InstitutionalLearningProvenance } from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import type { HubSubjectSnapshot } from '../../../domain/identity/hub-general-context'
import type {
  GeneralModerationEffect,
  GeneralModerationReceipt,
} from '../../../domain/moderation/general-moderation-decision'

const hub = pgSchema('hub')

/** NULL somente no legado; novos efeitos exigem o contexto factual completo. */
export function generalSubjectColumns() {
  return {
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    subjectCreatedAt: text('subject_created_at'),
    subjectProvenance: jsonb('subject_provenance').$type<InstitutionalLearningProvenance>(),
  }
}
export function generalSubjectConstraint(
  name: string,
  columns: {
    subjectKind: AnyPgColumn
    creatorAccountSnapshotId: AnyPgColumn
    subjectCreatedAt: AnyPgColumn
    subjectProvenance: AnyPgColumn
  },
  userId: AnyPgColumn,
) {
  return check(
    name,
    sql`(((${columns.subjectKind} is null and ${columns.creatorAccountSnapshotId} is null and ${columns.subjectCreatedAt} is null and ${columns.subjectProvenance} is null)
      or (${columns.subjectKind}='adult_account' and ${columns.creatorAccountSnapshotId}=${userId} and ${columns.creatorAccountSnapshotId} is not null and ${columns.subjectCreatedAt} is null and ${columns.subjectProvenance} is null)
      or (${columns.subjectKind}='learner_profile' and ${columns.subjectCreatedAt} is not null and ${columns.subjectCreatedAt} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\.[0-9]{6}Z$'
        and ((${columns.creatorAccountSnapshotId} is not null and ${columns.subjectProvenance} is null)
          or (${columns.creatorAccountSnapshotId} is null and ${columns.subjectProvenance} is not null
            and jsonb_typeof(${columns.subjectProvenance})='object'
            and ${columns.subjectProvenance}->>'kind'='institution'
            and (${columns.subjectProvenance}->>'institutionId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and (${columns.subjectProvenance}->>'registrationId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
            and (${columns.subjectProvenance}-'kind'-'institutionId'-'registrationId')='{}'::jsonb)))) is true)`,
  )
}
export const generalContentSubjects = hub.table(
  'general_content_subjects',
  {
    targetKind: text('target_kind')
      .$type<'thread' | 'comment' | 'attachment' | 'report' | 'appeal'>()
      .notNull(),
    targetId: uuid('target_id').notNull(),
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    subjectCreatedAt: text('subject_created_at'),
    subjectProvenance: jsonb('subject_provenance').$type<InstitutionalLearningProvenance>(),
    subjectHash: text('subject_hash').notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.targetKind, t.targetId] }),
    index('general_content_subjects_owner_idx').on(t.subjectKind, t.subjectId),
    check(
      'general_content_subjects_target_ck',
      sql`${t.targetKind} in ('thread','comment','attachment','report','appeal')`,
    ),
    generalSubjectConstraint('general_content_subjects_owner_ck', t, t.subjectId),
    check('general_content_subjects_hash_ck', sql`${t.subjectHash} ~ '^[0-9a-f]{64}$'`),
  ],
)
export const generalModerationSeen = hub.table(
  'general_moderation_seen',
  {
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    subjectCreatedAt: text('subject_created_at'),
    subjectProvenance: jsonb('subject_provenance').$type<InstitutionalLearningProvenance>(),
    seenAt: timestamp('seen_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.subjectKind, t.subjectId] }),
    generalSubjectConstraint('general_moderation_seen_owner_ck', t, t.subjectId),
  ],
)
export const generalModerationDecisions = hub.table(
  'general_moderation_decisions',
  {
    id: uuid('id').primaryKey(),
    moderatorId: uuid('moderator_id').notNull(),
    targetType: text('target_type').$type<'thread' | 'comment' | 'report' | 'subject'>().notNull(),
    targetId: uuid('target_id').notNull(),
    expectedVersion: integer('expected_version'),
    action: text('action').notNull(),
    subject: jsonb('subject').$type<HubSubjectSnapshot>(),
    legacyState: text('legacy_state').$type<'known' | 'classification_pending'>().notNull(),
    commandHash: text('command_hash').notNull(),
    result: jsonb('result').$type<GeneralModerationReceipt>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    index('general_moderation_decisions_target_idx').on(t.targetType, t.targetId),
    unique('general_decision_effect_subject_action_uq').on(t.id, t.subject, t.action),
    check(
      'general_moderation_decisions_legacy_ck',
      sql`(${t.subject} is null and ${t.legacyState}='classification_pending' and ${t.action} in ('hide','delete','report_resolve','report_dismiss')) or (${t.subject} is not null and jsonb_typeof(${t.subject})='object' and ${t.legacyState}='known')`,
    ),
    check(
      'general_moderation_decisions_target_ck',
      sql`${t.targetType} in ('thread','comment','report','subject')`,
    ),
    check(
      'general_moderation_decisions_version_ck',
      sql`(${t.targetType} in ('thread','comment') and ${t.expectedVersion} is not null and ${t.expectedVersion}>=0) or (${t.targetType} in ('report','subject') and ${t.expectedVersion} is null)`,
    ),
  ],
)
export const generalModerationOutbox = hub.table(
  'general_moderation_outbox',
  {
    id: uuid('id').primaryKey(),
    decisionId: uuid('decision_id').notNull(),
    decisionAction: text('decision_action').notNull(),
    subject: jsonb('subject').$type<HubSubjectSnapshot>().notNull(),
    payload: jsonb('payload').$type<GeneralModerationEffect>().notNull(),
    payloadHash: text('payload_hash').notNull(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      name: 'general_outbox_qualified_decision_fk',
      columns: [t.decisionId, t.subject, t.decisionAction],
      foreignColumns: [
        generalModerationDecisions.id,
        generalModerationDecisions.subject,
        generalModerationDecisions.action,
      ],
    }).onDelete('restrict'),
    check(
      'general_outbox_qualified_payload_ck',
      sql`${t.payload} ? 'subject' and ${t.payload}->'subject'=${t.subject} and ${t.payload}->>'kind' is not null and ((${t.payload}->>'kind' in ('community_contribution','mural_comment') and ${t.decisionAction} in ('approve','appeal_accept')) or (${t.payload}->>'kind'='mural_moderation_message' and ${t.decisionAction} in ('hide','reject')))`,
    ),
    index('general_moderation_outbox_due_idx')
      .on(t.nextAttemptAt)
      .where(sql`${t.deliveredAt} is null`),
  ],
)
