import { sql } from 'drizzle-orm'
import { check, pgSchema, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core'
import { institutionalSubjectConstraints } from './schema'

/** Minimal immutable receipt; no session, authorizer, title or project payload. */
export const showcasePublicationReceipts = pgSchema('members').table(
  'showcase_publication_receipts',
  {
    threadId: uuid('thread_id').primaryKey(),
    factHash: varchar('fact_hash', { length: 64 }).notNull(),
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when creator_account_snapshot_id is null then subject_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    subjectCreatedAt: text('subject_created_at'),
    courseId: uuid('course_id').notNull(),
    state: text('state').$type<'applied' | 'ignored_subject_ended'>().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'showcase_publication_receipts',
      t,
      sql`${t.subjectKind}='learner_profile'`,
    ),
    check(
      'showcase_publication_receipts_kind_ck',
      sql`((${t.subjectKind}='adult_account' and ${t.creatorAccountSnapshotId}=${t.subjectId} and ${t.creatorAccountSnapshotId} is not null and ${t.subjectCreatedAt} is null) or (${t.subjectKind}='learner_profile' and ${t.subjectCreatedAt} is not null and ${t.subjectCreatedAt} ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\.[0-9]{6}Z$')) is true`,
    ),
    check('showcase_publication_receipts_hash_ck', sql`${t.factHash} ~ '^[a-f0-9]{64}$'`),
    check(
      'showcase_publication_receipts_state_ck',
      sql`${t.state} in ('applied','ignored_subject_ended')`,
    ),
  ],
)
